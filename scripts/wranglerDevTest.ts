/**
 * RoofRay - Wrangler Dev Local Integration Test
 * 
 * Tests the live Wrangler server:
 * 1. Static asset serving (GET /)
 * 2. SPA routing (GET /app)
 * 3. AI Health check (GET /api/ai/health)
 * 4. AI Solar Advisor API (POST /api/ai/solar-advisor)
 */

import { spawn, ChildProcess } from 'child_process';
import http from 'http';

const TEST_PORT = 8790;
const BASE_URL = `http://127.0.0.1:${TEST_PORT}`;

function fetchHttp(url: string, options: http.RequestOptions = {}, postData?: string): Promise<{ status: number; headers: http.IncomingHttpHeaders; body: string }> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url);
    const req = http.request(
      {
        hostname: parsed.hostname,
        port: parsed.port,
        path: parsed.pathname + parsed.search,
        method: options.method || 'GET',
        headers: options.headers || {},
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => resolve({ status: res.statusCode || 0, headers: res.headers, body }));
      }
    );
    req.on('error', reject);
    if (postData) {
      req.write(postData);
    }
    req.end();
  });
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runWranglerDevTest() {
  console.log('🚀 Spawning Wrangler dev server on port', TEST_PORT);

  // Spawn wrangler dev
  const isWindows = process.platform === 'win32';
  const npxCmd = isWindows ? 'npx.cmd' : 'npx';
  const child = spawn(npxCmd, ['wrangler', 'dev', '--port', String(TEST_PORT), '--ip', '127.0.0.1'], {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: true,
  });

  let serverReady = false;
  let stdoutData = '';

  child.stdout?.on('data', (chunk) => {
    const text = chunk.toString();
    stdoutData += text;
    if (text.includes('Ready on') || text.includes(`127.0.0.1:${TEST_PORT}`) || text.includes('localhost:')) {
      serverReady = true;
    }
  });

  child.stderr?.on('data', (chunk) => {
    stdoutData += chunk.toString();
  });

  // Wait for wrangler dev to boot (up to 15 seconds)
  const startTime = Date.now();
  while (!serverReady && Date.now() - startTime < 15000) {
    await sleep(500);
    // Also try polling the port
    try {
      const res = await fetchHttp(`${BASE_URL}/api/ai/health`);
      if (res.status === 200) {
        serverReady = true;
        break;
      }
    } catch {
      // Still booting
    }
  }

  if (!serverReady) {
    console.error('Wrangler dev failed to start within 15 seconds. Logs:\n', stdoutData);
    child.kill();
    process.exit(1);
  }

  console.log('✨ Wrangler dev server is ready! Executing HTTP tests...\n');

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, desc: string, extra?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${desc}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${desc} ${extra || ''}`);
      failed++;
    }
  }

  try {
    // 1. Root index.html check
    const rootRes = await fetchHttp(`${BASE_URL}/`);
    assert(rootRes.status === 200, 'GET / returns 200 OK');
    assert(rootRes.body.includes('RoofRay'), 'Root response contains RoofRay HTML');

    // 2. SPA route /app and deep link check
    const appRes = await fetchHttp(`${BASE_URL}/app`);
    assert(appRes.status === 200, 'GET /app (SPA routing) returns 200 OK');
    assert(appRes.body.includes('RoofRay'), 'SPA route serves index.html properly');

    const deepLinkRes = await fetchHttp(`${BASE_URL}/app?location=Dhaka`);
    assert(deepLinkRes.status === 200, 'GET /app?location=Dhaka (direct refresh) returns 200 OK');
    assert(deepLinkRes.body.includes('RoofRay'), 'Deep link serves index.html properly');

    // 3. Health check
    const healthRes = await fetchHttp(`${BASE_URL}/api/ai/health`);
    assert(healthRes.status === 200, 'GET /api/ai/health returns 200 OK');
    assert(healthRes.headers['cache-control'] === 'no-store', 'Health response has Cache-Control: no-store');
    const healthData = JSON.parse(healthRes.body);
    assert(healthData.status === 'ok', 'Health status is ok');
    assert(healthData.platform.includes('Cloudflare Workers'), 'Platform is Cloudflare Workers');
    assert(typeof healthData.isolateQuota === 'object', 'Health data contains isolateQuota');
    assert(healthData.isolateQuota.scope.includes('isolate counter'), 'isolateQuota indicates ephemeral isolate scope');

    // 4. Unknown API route guard (Must return JSON 404, NOT index.html)
    const unknownApiRes = await fetchHttp(`${BASE_URL}/api/nonexistent-endpoint`);
    assert(unknownApiRes.status === 404, 'GET /api/nonexistent-endpoint returns 404');
    assert(unknownApiRes.headers['content-type']?.includes('application/json') === true, 'Unknown API route returns JSON');
    assert(unknownApiRes.headers['cache-control'] === 'no-store', 'Unknown API 404 includes Cache-Control: no-store');
    const unknownData = JSON.parse(unknownApiRes.body);
    assert(unknownData.error === 'NOT_FOUND', 'Unknown API returns NOT_FOUND code');

    // 5. Advisor API call
    const advisorPayload = {
      selectedBuilding: { id: 'bldg-1', width: 20, length: 20, height: 10, roofType: 'flat', obstaclesCount: 0 },
      location: { city: 'Dhaka', country: 'Bangladesh', latitude: 23.81, longitude: 90.41, timezone: 'Asia/Dhaka' },
      energyProfile: { installedCapacityKW: 10, panelCount: 20, annualGenerationKWh: 15000, annualConsumptionKWh: 12000, solarCoveragePercent: 125, surplusKWh: 3000 },
      financialResult: { totalSystemCost: 10000, currency: 'BDT', paybackYears: 5, roiPercent: 20 },
      environmentalResult: { annualCO2ReductionTonnes: 9.3, equivalentTreesPlanted: 155 },
      panelConfig: { panelName: 'Standard 500W Mono', wattage: 500, tiltDegrees: 20, orientation: 'South' },
      userQuestion: 'Advise on net metering 2025 in Bangladesh',
    };
    const bodyStr = JSON.stringify(advisorPayload);

    const advisorRes = await fetchHttp(
      `${BASE_URL}/api/ai/solar-advisor`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(bodyStr),
        },
      },
      bodyStr
    );

    if (advisorRes.status !== 200) {
      console.error('Advisor POST failed with status', advisorRes.status, 'body:\n', advisorRes.body);
      console.error('Wrangler logs:\n', stdoutData);
    }
    assert(advisorRes.status === 200, 'POST /api/ai/solar-advisor returns 200 OK');
    assert(advisorRes.headers['cache-control'] === 'no-store', 'Advisor response includes Cache-Control: no-store');
    const advisorData = JSON.parse(advisorRes.body);
    assert(Array.isArray(advisorData.sources) && advisorData.sources.length > 0, 'Advisory returned RAG grounded sources');
  } finally {
    // Graceful kill
    if (isWindows) {
      spawn('taskkill', ['/pid', String(child.pid), '/f', '/t']);
    } else {
      child.kill('SIGTERM');
    }
  }

  console.log(`\nWrangler Dev Integration Results: ${passed} Passed, ${failed} Failed\n`);
  if (failed > 0) {
    process.exit(1);
  }
}

runWranglerDevTest().catch((err) => {
  console.error('Wrangler dev test error:', err);
  process.exit(1);
});
