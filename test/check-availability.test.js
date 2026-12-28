import assert from 'node:assert/strict'
import test from 'node:test'
import { checkDiagnosis, checkWithRetry, DIAGNOSES } from '../scripts/check-availability.mjs'

const [pro, successor] = DIAGNOSES
const GAS = 'https://script.google.com/macros/s/TEST_id-1/exec'

function site(diagnosis, overrides = {}) {
  const calls = []
  const routes = {
    [diagnosis.page]: { body: `<iframe \n  src="${diagnosis.app}"\n width="100%">` },
    [diagnosis.app]: {
      body: `<title>${diagnosis.name} | ONE PLANET</title><script src="/assets/a.js"></script><link href="/assets/a.css">`,
      headers: { 'content-security-policy': "default-src 'none'; frame-ancestors 'self' https://1planet.jp; form-action 'none'" },
    },
    [`${diagnosis.app}assets/a.js`]: { body: `const u="${GAS}"` },
    [`${diagnosis.app}assets/a.css`]: { body: 'body{}' },
    [GAS]: { body: '{"status":"ok"}' },
    ...overrides,
  }
  return {
    calls,
    fetchImpl: async (url, options = {}) => {
      calls.push({ url: String(url), method: options.method ?? 'GET' })
      const route = routes[String(url)]
      return new Response(route?.body ?? 'not found', { status: route ? route.status ?? 200 : 404, headers: route?.headers })
    },
  }
}

for (const diagnosis of DIAGNOSES) {
  test(`availability: a healthy ${diagnosis.name} passes with GET only`, async () => {
    const { fetchImpl, calls } = site(diagnosis)
    await checkDiagnosis(diagnosis, fetchImpl)
    assert.equal(calls.length, 5)
    assert.ok(calls.every(call => call.method === 'GET'))
  })
}

const failures = [
  ['the home page is down', { [pro.page]: { status: 500 } }, /HTTP 500/],
  ['the embed was removed', { [pro.page]: { body: '<iframe src="https://example.com/"></iframe>' } }, /埋め込まれていません/],
  ['the app is down', { [pro.app]: { status: 503 } }, /HTTP 503/],
  ['another page is served', { [pro.app]: { body: '<title>Error</title>' } }, /題名が違います/],
  ['a script file is missing', { [`${pro.app}assets/a.js`]: { status: 404 } }, /HTTP 404/],
  ['the save endpoint is gone', { [GAS]: { status: 404 } }, /HTTP 404/],
  ['the save endpoint returns an error page', { [GAS]: { body: '<html>error</html>' } }, /正常と答えません/],
  ['embedding is refused', { [pro.app]: { body: `${pro.name}`, headers: { 'content-security-policy': "frame-ancestors 'self' https://www.1planet.jp" } } }, /許可されていません/],
]
for (const [title, overrides, message] of failures) {
  test(`availability: fails when ${title}`, async () => {
    await assert.rejects(checkDiagnosis(pro, site(pro, overrides).fetchImpl), message)
  })
}

test('availability: the successor diagnosis has no doGet, so HTTP 200 is enough', async () => {
  await checkDiagnosis(successor, site(successor, { [GAS]: { body: '<html>doGet</html>' } }).fetchImpl)
})

test('availability: one temporary failure is retried, a lasting one is reported', async () => {
  const healthy = site(pro).fetchImpl
  let first = true
  const flaky = async (...args) => {
    if (first) { first = false; throw new Error('network') }
    return healthy(...args)
  }
  await checkWithRetry(pro, { fetchImpl: flaky, waitMs: 0 })
  await assert.rejects(checkWithRetry(pro, { fetchImpl: site(pro, { [pro.app]: { status: 503 } }).fetchImpl, waitMs: 0 }), /HTTP 503/)
})
