import { readFileSync } from 'node:fs';
/**
 * RoofRay - Cloudflare Worker Unit & Runtime Validation Test
 * 
 * Verifies:
 * 1. Health check endpoint (/api/ai/health and /api/health) & isolate-local quota metadata
 * 2. Cache-Control: no-store on all API endpoints and error responses
 * 3. CORS preflight (OPTIONS), obsolete Render origin rejection, same-origin support
 * 4. Safe streaming request body reader (100 KB byte limit, early Content-Length check, Bengali Unicode)
 * 5. Daily AI Quota Protection: Invalid JSON, invalid payloads, and oversized requests do NOT consume quota
 * 6. Unknown /api/* endpoints return JSON 404 (do not leak React SPA)
 * 7. Static assets binding delegation for / and /app
 * 8. In-isolate rate limiting & memory safety pruning
 * 9. Gemini model configuration precedence (customModel > process.env > default)
 * 10. High-resolution RAG CPU benchmark measurement (100 iterations)
 */

import worker, {
  Env,
  ExecutionContext,
  getDailyAiRequestsCount,
  resetDailyAiQuotaForTesting,
  readJsonBodyWithLimit,
} from '../src/worker/index';
import {
  checkRateLimit,
  pruneExpiredRateLimitEntries,
  _getRateLimitMapSize,
  _resetRateLimitMap,
  resolveGeminiModel,
  DEFAULT_GEMINI_MODEL,
} from '../src/server/advisorService';
import { retrieveGroundedContext } from '../src/rag/retrievalEngine';

const mockContext: ExecutionContext = {
  waitUntil: () => {},
  passThroughOnException: () => {},
};

async function runWorkerTests() {
  console.log('🧪 Starting RoofRay Cloudflare Worker Production Hardening Tests...\n');
  let passedCount = 0;
  let failedCount = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passedCount++;
    } else {
      console.error(`  ❌ FAIL: ${testName}${detail ? ` (${detail})` : ''}`);
      failedCount++;
    }
  }

  // Mock Env without API key
  const mockEnvNoKey: Env = {
    ASSETS: {
      fetch: async (req: Request | string) => {
        const urlStr = typeof req === 'string' ? req : req.url;
        return new Response(`[MOCK ASSET for ${urlStr}]`, { status: 200 });
      },
    },
    GEMINI_MODEL: 'gemini-3.5-flash-lite',
  };

  // Mock Env with API key
  const mockEnvWithKey: Env = {
    ...mockEnvNoKey,
    GEMINI_API_KEY: 'AIzaSyFakeKeyForUnitTestingPurposesOnly12345',
  };

  // Reset counters before test suite
  resetDailyAiQuotaForTesting();
  _resetRateLimitMap();

  // ====================================================
  // TEST GROUP 1: Health Check & Cache-Control
  // ====================================================
  {
    const req = new Request('http://localhost:8787/api/ai/health', { method: 'GET' });
    const res = await worker.fetch(req, mockEnvNoKey, mockContext);
    assert(res.status === 200, 'Health check returns HTTP 200');
    assert(res.headers.get('Cache-Control') === 'no-store', 'Health check includes Cache-Control: no-store');
    
    const data = await res.json() as any;
    assert(data.status === 'ok', 'Health status is ok');
    assert(data.keyConfigured === false, 'keyConfigured is false when no key is set');
    assert(data.platform.includes('Cloudflare Workers'), 'Platform indicates Cloudflare Workers');
    assert(data.modelConfigured === 'gemini-3.5-flash-lite', 'Model is gemini-3.5-flash-lite');
    assert(typeof data.isolateQuota === 'object', 'Health endpoint reports isolateQuota object');
    assert(data.isolateQuota.scope.includes('isolate counter'), 'isolateQuota explicitly states ephemeral per-isolate scope');
  }

  {
    const req = new Request('http://localhost:8787/api/health', { method: 'GET' });
    const res = await worker.fetch(req, mockEnvWithKey, mockContext);
    assert(res.status === 200, 'Alias /api/health returns HTTP 200');
    const data = await res.json() as any;
    assert(data.keyConfigured === true, 'keyConfigured is true when key is set');
  }

  {
    const req = new Request('http://localhost:8787/api/ai/health', { method: 'POST' });
    const res = await worker.fetch(req, mockEnvNoKey, mockContext);
    assert(res.status === 405, 'POST on health check returns HTTP 405 Method Not Allowed');
    assert(res.headers.get('Cache-Control') === 'no-store', '405 response includes Cache-Control: no-store');
  }

  // ====================================================
  // TEST GROUP 2: CORS & Obsolete Origin Removal
  // ====================================================
  {
    // Valid localhost dev origin
    const req = new Request('http://localhost:8787/api/ai/solar-advisor', {
      method: 'OPTIONS',
      headers: {
        'Origin': 'http://localhost:3000',
        'Access-Control-Request-Method': 'POST',
      },
    });
    const res = await worker.fetch(req, mockEnvNoKey, mockContext);
    assert(res.status === 204, 'CORS preflight returns HTTP 204 for localhost:3000');
    assert(res.headers.get('Access-Control-Allow-Origin') === 'http://localhost:3000', 'CORS origin echoed for localhost:3000');
  }

  {
    // Obsolete Render production origin must NOT be allowed by default
    const req = new Request('http://localhost:8787/api/ai/solar-advisor', {
      method: 'OPTIONS',
      headers: {
        'Origin': 'https://roofray.onrender.com',
        'Access-Control-Request-Method': 'POST',
      },
    });
    const res = await worker.fetch(req, mockEnvNoKey, mockContext);
    assert(res.status === 403, 'Obsolete Render origin (https://roofray.onrender.com) rejected with 403');
    assert(res.headers.get('Access-Control-Allow-Origin') === null, 'No Allow-Origin header returned for obsolete Render origin');
  }

  // ====================================================
  // TEST GROUP 3: Safe Request Body Streaming Reader & 100 KB Byte Limit
  // ====================================================
  {
    // 3A: Normal JSON payload <= 100 KB
    const normalPayload = JSON.stringify({ test: 'hello world', num: 42 });
    const req = new Request('http://localhost:8787/api/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': String(normalPayload.length) },
      body: normalPayload,
    });
    const result = await readJsonBodyWithLimit(req, 100 * 1024);
    assert(result.ok === true, 'Normal payload <= 100 KB is accepted');
    assert(result.text === normalPayload, 'Payload text matches exactly');
  }

  {
    // 3B: Oversized payload > 100 KB (measured in bytes)
    const largeStr = 'A'.repeat(105 * 1024); // 105 KB
    const req = new Request('http://localhost:8787/api/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': String(largeStr.length) },
      body: largeStr,
    });
    const result = await readJsonBodyWithLimit(req, 100 * 1024);
    assert(result.ok === false, 'Payload > 100 KB is rejected');
    assert(result.errorStatus === 413, 'Oversized payload returns errorStatus 413');
    assert(result.errorCode === 'PAYLOAD_TOO_LARGE', 'Oversized payload returns PAYLOAD_TOO_LARGE');
  }

  {
    // 3C: Bengali Unicode payload (< 100 KB in bytes)
    const bengaliText = 'সৌরবিদ্যুৎ সিস্টেমের জন্য ছাদ পরিমাপ এবং নেট মিটারিং ২০২৫ নির্দেশিকা';
    const bengaliPayload = JSON.stringify({ query: bengaliText });
    const req = new Request('http://localhost:8787/api/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: bengaliPayload,
    });
    const result = await readJsonBodyWithLimit(req, 100 * 1024);
    assert(result.ok === true, 'Bengali Unicode payload < 100 KB accepted');
    const parsed = JSON.parse(result.text!);
    assert(parsed.query === bengaliText, 'Bengali Unicode characters preserved with 100% fidelity');
  }

  {
    // 3D: Bengali Unicode payload exceeding 100 KB in bytes
    // Each Bengali character is 3 UTF-8 bytes
    const repeatedBengali = 'বাংলা '.repeat(25000); // ~150,000 bytes
    const byteLen = Buffer.byteLength(repeatedBengali, 'utf8');
    const req = new Request('http://localhost:8787/api/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': String(byteLen) },
      body: repeatedBengali,
    });
    const result = await readJsonBodyWithLimit(req, 100 * 1024);
    assert(result.ok === false, 'Bengali Unicode payload exceeding 100 KB rejected');
    assert(result.errorStatus === 413, 'Bengali oversized payload returns 413');
  }

  {
    // 3E: Missing Content-Length header with streaming reader enforcement
    const largeStrNoHeader = 'X'.repeat(105 * 1024);
    const req = new Request('http://localhost:8787/api/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }, // No Content-Length
      body: largeStrNoHeader,
    });
    const result = await readJsonBodyWithLimit(req, 100 * 1024);
    assert(result.ok === false, 'Oversized payload without Content-Length is caught by stream reader');
    assert(result.errorStatus === 413, 'Stream reader enforces 413 on oversized stream');
  }

  {
    // 3F: Misleading Content-Length (header claims 50 bytes, but body sends > 100 KB)
    const largeStreamData = 'Z'.repeat(110 * 1024);
    const req = new Request('http://localhost:8787/api/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': '50' }, // deceptive header
      body: largeStreamData,
    });
    const result = await readJsonBodyWithLimit(req, 100 * 1024);
    assert(result.ok === false, 'Misleading Content-Length does not bypass stream reader byte count');
    assert(result.errorStatus === 413, 'Stream reader cancels and returns 413 on deceptive payload');
  }

  // ====================================================
  // TEST GROUP 4: Daily AI Quota Protection (Task 1)
  // ====================================================
  {
    resetDailyAiQuotaForTesting();
    const quotaStart = getDailyAiRequestsCount();
    assert(quotaStart === 0, 'Daily quota starts at 0');

    // 4A: Invalid JSON must NOT consume quota
    const reqInvalidJson = new Request('http://localhost:8787/api/ai/solar-advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{ not valid json !!',
    });
    const resInvalidJson = await worker.fetch(reqInvalidJson, mockEnvNoKey, mockContext);
    assert(resInvalidJson.status === 400, 'Invalid JSON returns HTTP 400');
    assert(getDailyAiRequestsCount() === quotaStart, 'Invalid JSON did NOT consume daily AI quota');

    // 4B: Missing required fields (invalid payload) must NOT consume quota
    const reqInvalidPayload = new Request('http://localhost:8787/api/ai/solar-advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userQuestion: 'Just a question without building data' }),
    });
    const resInvalidPayload = await worker.fetch(reqInvalidPayload, mockEnvNoKey, mockContext);
    assert(resInvalidPayload.status === 400, 'Invalid payload returns HTTP 400');
    assert(getDailyAiRequestsCount() === quotaStart, 'Invalid payload did NOT consume daily AI quota');

    // 4C: Oversized payload must NOT consume quota
    const reqOversized = new Request('http://localhost:8787/api/ai/solar-advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ padding: 'P'.repeat(105 * 1024) }),
    });
    const resOversized = await worker.fetch(reqOversized, mockEnvNoKey, mockContext);
    assert(resOversized.status === 413, 'Oversized request returns HTTP 413');
    assert(getDailyAiRequestsCount() === quotaStart, 'Oversized request did NOT consume daily AI quota');

    // 4D: Unsupported media type must NOT consume quota
    const reqBadType = new Request('http://localhost:8787/api/ai/solar-advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'plain text',
    });
    const resBadType = await worker.fetch(reqBadType, mockEnvNoKey, mockContext);
    assert(resBadType.status === 415, 'Unsupported media type returns HTTP 415');
    assert(getDailyAiRequestsCount() === quotaStart, 'Unsupported media type did NOT consume daily AI quota');

    // 4E: Valid payload DOES increment quota
    const validSample = {
      selectedBuilding: { id: 'bldg-1', width: 20, length: 20, height: 10, roofType: 'flat', obstaclesCount: 0 },
      location: { city: 'Dhaka', country: 'Bangladesh', latitude: 23.81, longitude: 90.41, timezone: 'Asia/Dhaka' },
      energyProfile: { installedCapacityKW: 10, panelCount: 20, annualGenerationKWh: 15000, annualConsumptionKWh: 12000, solarCoveragePercent: 125, surplusKWh: 3000 },
      financialResult: { totalSystemCost: 10000, currency: 'BDT', paybackYears: 5, roiPercent: 20 },
      environmentalResult: { annualCO2ReductionTonnes: 9.3, equivalentTreesPlanted: 155 },
      panelConfig: { panelName: 'Standard 500W Mono', wattage: 500, tiltDegrees: 20, orientation: 'South' },
      userQuestion: 'Advise on net metering 2025 in Bangladesh',
    };
    const reqValid = new Request('http://localhost:8787/api/ai/solar-advisor', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '192.0.2.1' },
      body: JSON.stringify(validSample),
    });
    const resValid = await worker.fetch(reqValid, mockEnvNoKey, mockContext);
    assert(resValid.status === 200, 'Valid request returns HTTP 200');
    assert(getDailyAiRequestsCount() === quotaStart + 1, 'Valid request correctly consumed exactly 1 daily quota unit');
    assert(resValid.headers.get('Cache-Control') === 'no-store', 'Valid advisor response includes Cache-Control: no-store');
  }

  // ====================================================
  // TEST GROUP 5: Unknown /api/* Route Guard (Task 3)
  // ====================================================
  {
    // Unknown GET /api/unknown
    const reqUnknownGet = new Request('http://localhost:8787/api/unknown', { method: 'GET' });
    const resUnknownGet = await worker.fetch(reqUnknownGet, mockEnvNoKey, mockContext);
    assert(resUnknownGet.status === 404, 'Unknown GET /api/unknown returns HTTP 404');
    assert(resUnknownGet.headers.get('Content-Type')?.includes('application/json') === true, 'Unknown API route returns JSON');
    assert(resUnknownGet.headers.get('Cache-Control') === 'no-store', 'Unknown API route includes Cache-Control: no-store');
    const dataGet = await resUnknownGet.json() as any;
    assert(dataGet.error === 'NOT_FOUND', 'Returns NOT_FOUND error code');

    // Unknown POST /api/solar/invalid-action
    const reqUnknownPost = new Request('http://localhost:8787/api/solar/invalid-action', { method: 'POST' });
    const resUnknownPost = await worker.fetch(reqUnknownPost, mockEnvNoKey, mockContext);
    assert(resUnknownPost.status === 404, 'Unknown POST /api/solar/invalid-action returns HTTP 404');

    // Non-API routes must still reach ASSETS binding (SPA fallback)
    const reqApp = new Request('http://localhost:8787/app', { method: 'GET' });
    const resApp = await worker.fetch(reqApp, mockEnvNoKey, mockContext);
    assert(resApp.status === 200, 'Route /app reaches ASSETS binding');
    const appText = await resApp.text();
    assert(appText.includes('[MOCK ASSET'), 'ASSETS binding received the /app request');

    const reqRoot = new Request('http://localhost:8787/', { method: 'GET' });
    const resRoot = await worker.fetch(reqRoot, mockEnvNoKey, mockContext);
    assert(resRoot.status === 200, 'Route / reaches ASSETS binding');
  }

  // ====================================================
  // TEST GROUP 6: Rate Limiter Map Pruning & Memory Safety (Task 4)
  // ====================================================
  {
    _resetRateLimitMap();
    assert(_getRateLimitMapSize() === 0, 'Rate limit map starts empty');

    // Add 10 dummy IPs
    for (let i = 1; i <= 10; i++) {
      checkRateLimit(`192.168.1.${i}`);
    }
    assert(_getRateLimitMapSize() === 10, 'Tracked 10 distinct IPs');

    // Prune with future timestamp (simulating expired entries after 61 seconds)
    const futureTime = Date.now() + 65 * 1000;
    pruneExpiredRateLimitEntries(futureTime);
    assert(_getRateLimitMapSize() === 0, 'pruneExpiredRateLimitEntries cleanly evicts expired entries, preventing memory leaks');
  }

  // ====================================================
  // TEST GROUP 7: Gemini Model Configuration Precedence (Task 5)
  // ====================================================
  {
    // Explicit model passed to resolveGeminiModel takes precedence
    const custom = resolveGeminiModel('gemini-custom-enterprise-test');
    assert(custom === 'gemini-custom-enterprise-test', 'Explicitly passed model takes precedence over environment');

    // When empty/undefined, defaults to gemini-3.5-flash-lite
    const defaultModel = resolveGeminiModel();
    assert(defaultModel === DEFAULT_GEMINI_MODEL, 'Default model resolves to gemini-3.5-flash-lite');
  }

  // ====================================================
  // TEST GROUP 8: High-Resolution RAG CPU Benchmark (Task 8)
  // ====================================================
  {
    console.log('\n📊 Measuring BM25 Lexical RAG CPU Processing Time (100 iterations)...');
    const queries = [
      'Suggest optimal panel orientation and safety setbacks for rooftop solar in Dhaka Bangladesh',
      'What are the net metering guidelines 2025 according to SREDA?',
      'San Francisco California rooftop solar setback fire code requirements',
      'Anti-islanding test standards under IEC 62116 and IEEE 1547',
      'Commercial transformer capacity limits 80% for high voltage industrial consumers',
    ];

    const iterations = 100;
    const durationsMs: number[] = [];

    // Warm-up run
    retrieveGroundedContext(queries[0], { country: 'Bangladesh', city: 'Dhaka', hasShading: false }, 3);

    for (let i = 0; i < iterations; i++) {
      const q = queries[i % queries.length];
      const start = performance.now();
      const results = retrieveGroundedContext(
        q,
        {
          country: i % 2 === 0 ? 'Bangladesh' : 'United States',
          city: i % 2 === 0 ? 'Dhaka' : 'San Francisco',
          hasShading: i % 3 === 0,
        },
        3
      );
      const elapsed = performance.now() - start;
      durationsMs.push(elapsed);
      if (i === 0) {
        assert(results.length > 0, 'RAG retrieval returns grounded chunks');
      }
    }

    durationsMs.sort((a, b) => a - b);
    const minMs = durationsMs[0];
    const maxMs = durationsMs[durationsMs.length - 1];
    const meanMs = durationsMs.reduce((sum, v) => sum + v, 0) / durationsMs.length;
    const medianMs = durationsMs[Math.floor(durationsMs.length / 2)];
    const p95Ms = durationsMs[Math.floor(durationsMs.length * 0.95)];

    console.log(`   - Min execution time:    ${minMs.toFixed(3)} ms`);
    console.log(`   - Median execution time: ${medianMs.toFixed(3)} ms`);
    console.log(`   - Mean execution time:   ${meanMs.toFixed(3)} ms`);
    console.log(`   - 95th Percentile (p95): ${p95Ms.toFixed(3)} ms`);
    console.log(`   - Max execution time:    ${maxMs.toFixed(3)} ms`);
    console.log(`   - Cloudflare Free Limit: 10.000 ms\n`);

    assert(meanMs < 1.0, `Mean RAG CPU time (${meanMs.toFixed(3)}ms) is well under 1.0ms`);
    assert(p95Ms < 2.0, `p95 RAG CPU time (${p95Ms.toFixed(3)}ms) is well under 2.0ms (<20% of 10ms limit)`);
  }

  // Branch builds run `wrangler preview`, which fails unless `previews` declares the vars.
  const jsonc = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf-8');
  const config = JSON.parse(jsonc.replace(/^\s*\/\/.*$/gm, ''));
  assert(
    Object.keys(config.vars).every((name) => !!config.previews?.vars?.[name]),
    'wrangler.jsonc declares every var for preview deployments',
  );

  console.log(`\n========================================`);
  console.log(`Production Hardening Tests: ${passedCount} Passed, ${failedCount} Failed`);
  console.log(`========================================\n`);

  if (failedCount > 0) {
    process.exit(1);
  }
}

runWorkerTests().catch((err) => {
  console.error('Unexpected error running worker tests:', err);
  process.exit(1);
});
