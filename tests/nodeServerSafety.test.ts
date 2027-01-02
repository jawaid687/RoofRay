/**
 * Node host (server/server.ts) safety, from the 2027-01-02 review:
 * - a client cannot pick its own rate-limit address with X-Forwarded-For unless a proxy is trusted;
 * - a rejected Solar Buddy request does not use up the daily quota (as on the Worker);
 * - listing and deleting saved projects is not open to any remote caller.
 * No Gemini call is made: every advisor request here is invalid and rejected before it.
 */
import type { AddressInfo } from 'net';
import type http from 'http';
import { server, resolveClientIp, canManageProjects, getDailyAiRequestsCount } from '../server/server';

export async function runNodeServerSafetyTests() {
  console.log('🛡️ Starting Node server safety suite...\n');
  let passed = 0;
  let failed = 0;
  function assert(condition: boolean, testName: string, detail?: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName} ${detail ? `(${detail})` : ''}`);
      failed++;
    }
  }

  const fakeReq = (remoteAddress: string, headers: Record<string, string> = {}) =>
    ({ headers, socket: { remoteAddress } }) as unknown as http.IncomingMessage;

  const savedTrust = process.env.TRUST_PROXY;
  const savedToken = process.env.PROJECTS_API_TOKEN;
  delete process.env.TRUST_PROXY;
  delete process.env.PROJECTS_API_TOKEN;

  assert(
    resolveClientIp(fakeReq('203.0.113.9', { 'x-forwarded-for': '1.2.3.4' })) === '203.0.113.9',
    'IP: X-Forwarded-For is ignored when no proxy is trusted'
  );
  process.env.TRUST_PROXY = '1';
  assert(
    resolveClientIp(fakeReq('127.0.0.1', { 'x-forwarded-for': '1.2.3.4, 10.0.0.1' })) === '1.2.3.4',
    'IP: behind a trusted proxy the first forwarded address is used'
  );
  delete process.env.TRUST_PROXY;

  assert(canManageProjects(fakeReq('127.0.0.1'), '127.0.0.1'), 'Projects: a local caller can list and delete');
  assert(canManageProjects(fakeReq('::1'), '::1'), 'Projects: a local IPv6 caller can list and delete');
  assert(!canManageProjects(fakeReq('203.0.113.9'), '203.0.113.9'), 'Projects: a remote caller cannot list or delete');
  process.env.PROJECTS_API_TOKEN = 'a-long-test-token-123';
  assert(
    canManageProjects(fakeReq('203.0.113.9', { authorization: 'Bearer a-long-test-token-123' }), '203.0.113.9'),
    'Projects: a remote caller with the configured token can list and delete'
  );
  assert(
    !canManageProjects(fakeReq('203.0.113.9', { authorization: 'Bearer wrong' }), '203.0.113.9'),
    'Projects: a wrong token is refused'
  );
  delete process.env.PROJECTS_API_TOKEN;

  // A real request: an invalid advisor payload must not count against the daily quota
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  try {
    const port = (server.address() as AddressInfo).port;
    const before = getDailyAiRequestsCount();
    const res = await fetch(`http://127.0.0.1:${port}/api/ai/solar-advisor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ not: 'a valid advisor request' }),
    });
    assert(res.status === 400, 'Quota: an invalid advisor request is rejected', `status=${res.status}`);
    assert(getDailyAiRequestsCount() === before, 'Quota: a rejected request does not use up the daily quota', `${before} -> ${getDailyAiRequestsCount()}`);
    const bad = await fetch(`http://127.0.0.1:${port}/api/ai/solar-advisor`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{not json',
    });
    assert(bad.status === 400 && getDailyAiRequestsCount() === before, 'Quota: invalid JSON does not use up the daily quota');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  if (savedTrust !== undefined) process.env.TRUST_PROXY = savedTrust;
  if (savedToken !== undefined) process.env.PROJECTS_API_TOKEN = savedToken;

  console.log(`\n========================================`);
  console.log(`Node Server Safety Tests: ${passed} passed, ${failed} failed.`);
  console.log(`========================================\n`);
  return { passed, failed };
}
