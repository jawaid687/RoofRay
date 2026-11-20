/**
 * RoofRay - Cloudflare Worker Entry Point
 * 
 * Unified production runtime for:
 * 1. Cloudflare Workers Static Assets (React 19, Three.js 3D Engine, SPA Routing)
 * 2. Serverless AI Solar Advisor API (Google Gemini 3.5 Flash-Lite, in-memory BM25 RAG)
 * 
 * Complies with Cloudflare Free Plan limits:
 * - 100,000 requests/day
 * - 10ms CPU time/request (in-memory BM25 takes <0.5ms; external fetch does not consume CPU time)
 * - 128 MB RAM (in-memory corpus occupies <1MB)
 */

import {
  handleSolarAdvisorRequest,
  validateAdvisorPayload,
  checkRateLimit,
  resolveGeminiModel,
  SolarAdvisorRequest,
} from '../server/advisorService';

export interface Fetcher {
  fetch(request: Request | string, init?: RequestInit): Promise<Response>;
}

export interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

export interface Env {
  ASSETS: Fetcher;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  ALLOWED_ORIGINS?: string;
}

// In-memory per-isolate daily AI request counter (resets every 24 hours per isolate)
// ARCHITECTURAL NOTICE: This counter is isolate-local and ephemeral. It does NOT guarantee
// an account-wide global daily quota across distributed Cloudflare edge data centers.
const MAX_DAILY_AI_REQUESTS = 500;
let dailyAiRequestsCount = 0;
let dailyAiResetTime = Date.now() + 24 * 60 * 60 * 1000;

function checkDailyAiQuota(): boolean {
  const now = Date.now();
  if (now > dailyAiResetTime) {
    dailyAiRequestsCount = 0;
    dailyAiResetTime = now + 24 * 60 * 60 * 1000;
  }
  if (dailyAiRequestsCount >= MAX_DAILY_AI_REQUESTS) {
    return false;
  }
  dailyAiRequestsCount++;
  return true;
}

export function getDailyAiRequestsCount(): number {
  return dailyAiRequestsCount;
}

export function resetDailyAiQuotaForTesting(): void {
  dailyAiRequestsCount = 0;
  dailyAiResetTime = Date.now() + 24 * 60 * 60 * 1000;
}

// Note: CORS headers enforce browser-level origin access restrictions;
// they do not authenticate callers or replace server-side API credentials.
const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:8787',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
  'http://127.0.0.1:8787',
];

function getCorsHeaders(request: Request, env: Env): Record<string, string> {
  const origin = request.headers.get('Origin');
  if (!origin) {
    return {};
  }

  const configured = env.ALLOWED_ORIGINS
    ? env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean)
    : [];

  const url = new URL(request.url);
  const isAllowed =
    origin === url.origin ||
    DEFAULT_ALLOWED_ORIGINS.includes(origin) ||
    configured.includes(origin);

  if (isAllowed) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Vary': 'Origin',
    };
  }

  return {};
}

function jsonResponse(data: unknown, status: number = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=UTF-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

const MAX_BODY_BYTES = 100 * 1024; // 100 KB in bytes (102,400 bytes)

export interface ReadBodyResult {
  ok: boolean;
  text?: string;
  errorStatus?: number;
  errorCode?: string;
  errorMessage?: string;
}

/**
 * Safely reads the request body stream up to maxBytes without buffering oversized payloads.
 * Handles early Content-Length checking, streaming chunk count, and UTF-8 multibyte (e.g. Bengali).
 */
export async function readJsonBodyWithLimit(request: Request, maxBytes: number = MAX_BODY_BYTES): Promise<ReadBodyResult> {
  // 1. Early Content-Length check if available
  const contentLengthHeader = request.headers.get('content-length');
  if (contentLengthHeader !== null) {
    const contentLength = parseInt(contentLengthHeader, 10);
    if (!isNaN(contentLength) && contentLength > maxBytes) {
      return {
        ok: false,
        errorStatus: 413,
        errorCode: 'PAYLOAD_TOO_LARGE',
        errorMessage: `Request payload exceeds ${maxBytes / 1024}KB limit`,
      };
    }
  }

  // 2. Stream reading with per-chunk byte limit enforcement
  if (!request.body) {
    return { ok: true, text: '' };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          // Immediately cancel reader to avoid buffering further data
          await reader.cancel('PAYLOAD_TOO_LARGE');
          return {
            ok: false,
            errorStatus: 413,
            errorCode: 'PAYLOAD_TOO_LARGE',
            errorMessage: `Request payload exceeds ${maxBytes / 1024}KB limit`,
          };
        }
        chunks.push(value);
      }
    }
  } catch {
    return {
      ok: false,
      errorStatus: 400,
      errorCode: 'PAYLOAD_READ_ERROR',
      errorMessage: 'Failed to read request body stream',
    };
  }

  // 3. Assemble bytes and decode UTF-8 safely
  const combined = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  const decoder = new TextDecoder('utf-8', { fatal: false });
  const text = decoder.decode(combined);
  return { ok: true, text };
}

export default {
  async fetch(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const corsHeaders = getCorsHeaders(request, env);

    // ==========================================
    // 1. CORS Preflight Handling (OPTIONS)
    // ==========================================
    if (request.method === 'OPTIONS') {
      const origin = request.headers.get('Origin');
      if (origin && Object.keys(corsHeaders).length === 0) {
        return jsonResponse({ error: 'CORS_FORBIDDEN', message: 'Disallowed CORS origin' }, 403);
      }
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    // ==========================================
    // 2. Health Check Endpoint (/api/ai/health & /api/health)
    // ==========================================
    if (url.pathname === '/api/ai/health' || url.pathname === '/api/health') {
      if (request.method !== 'GET') {
        return jsonResponse(
          { error: 'METHOD_NOT_ALLOWED', message: 'Only GET is allowed on health endpoint' },
          405,
          { ...corsHeaders, 'Allow': 'GET, OPTIONS' }
        );
      }

      const keyConfigured = Boolean(
        env.GEMINI_API_KEY &&
        env.GEMINI_API_KEY !== 'your_gemini_api_key_here' &&
        env.GEMINI_API_KEY.trim().length > 10
      );

      return jsonResponse(
        {
          status: 'ok',
          service: 'RoofRay AI Solar Advisor (Cloudflare Worker)',
          version: '3.3.0',
          platform: 'Cloudflare Workers (Edge Serverless)',
          timestamp: new Date().toISOString(),
          aiProvider: 'Google Gemini',
          modelConfigured: resolveGeminiModel(env.GEMINI_MODEL),
          keyConfigured,
          authMethod: 'x-goog-api-key header (secured)',
          isolateQuota: {
            limitPerIsolate: MAX_DAILY_AI_REQUESTS,
            consumedInIsolate: dailyAiRequestsCount,
            scope: 'ephemeral in-memory isolate counter (not a global quota)',
          },
        },
        200,
        corsHeaders
      );
    }

    // ==========================================
    // 3. Solar Advisor AI Endpoint (/api/ai/solar-advisor)
    // ==========================================
    if (url.pathname === '/api/ai/solar-advisor') {
      // Step 1: Validate HTTP Method
      if (request.method !== 'POST') {
        return jsonResponse(
          { error: 'METHOD_NOT_ALLOWED', message: 'Only POST requests are supported on this endpoint' },
          405,
          { ...corsHeaders, 'Allow': 'POST, OPTIONS' }
        );
      }

      // Step 2: Validate Content-Type
      const contentType = request.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return jsonResponse(
          { error: 'UNSUPPORTED_MEDIA_TYPE', message: 'Content-Type must be application/json' },
          415,
          corsHeaders
        );
      }

      // Step 3: Apply Per-IP Rate Limiting (Local Isolate Safeguard)
      const clientIp =
        request.headers.get('cf-connecting-ip') ||
        request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
        '127.0.0.1';

      if (!checkRateLimit(clientIp)) {
        return jsonResponse(
          {
            error: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests. Please wait a minute before requesting another solar advisory evaluation.',
          },
          429,
          corsHeaders
        );
      }

      // Step 4 & 5: Read Request Body Safely & Validate Size (<= 100 KB)
      const bodyResult = await readJsonBodyWithLimit(request, MAX_BODY_BYTES);
      if (!bodyResult.ok) {
        return jsonResponse(
          {
            error: bodyResult.errorCode,
            message: bodyResult.errorMessage,
          },
          bodyResult.errorStatus || 400,
          corsHeaders
        );
      }

      // Step 6: Parse JSON
      let payload: unknown;
      try {
        payload = JSON.parse(bodyResult.text || '');
      } catch {
        return jsonResponse(
          { error: 'INVALID_JSON', message: 'Request body is not valid JSON' },
          400,
          corsHeaders
        );
      }

      // Step 7: Validate Advisor Payload Schema
      const validation = validateAdvisorPayload(payload);
      if (!validation.valid) {
        return jsonResponse(
          { error: 'INVALID_PAYLOAD', message: validation.error },
          400,
          corsHeaders
        );
      }

      // Step 8: Check Daily AI Quota (ONLY AFTER PAYLOAD VALIDATION SUCCEEDS)
      if (!checkDailyAiQuota()) {
        return jsonResponse(
          {
            error: 'DAILY_QUOTA_EXCEEDED',
            message: 'Instance daily AI advisory quota reached. Please retry tomorrow or review server limits.',
          },
          429,
          corsHeaders
        );
      }

      // Step 9: Execute Gemini AI Request
      try {
        const advisorResult = await handleSolarAdvisorRequest(
          payload as SolarAdvisorRequest,
          env.GEMINI_API_KEY,
          env.GEMINI_MODEL
        );
        return jsonResponse(advisorResult, 200, corsHeaders);
      } catch {
        return jsonResponse(
          { error: 'SERVER_ERROR', message: 'An internal error occurred while processing the AI advisory.' },
          500,
          corsHeaders
        );
      }
    }

    // ==========================================
    // 4. Unknown /api/* Route Guard (JSON 404)
    // ==========================================
    if (url.pathname.startsWith('/api/')) {
      return jsonResponse(
        {
          error: 'NOT_FOUND',
          message: `API endpoint "${url.pathname}" not found`,
        },
        404,
        corsHeaders
      );
    }

    // ==========================================
    // 5. Cloudflare Workers Static Assets & SPA Routing
    // ==========================================
    // Serves /dist assets (HTML, JS, CSS, 3D assets) and routes client paths (/app, /)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('RoofRay API Worker active. Static assets binding not found.', { status: 404 });
  },
};
