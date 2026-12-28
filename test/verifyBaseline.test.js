import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import test from 'node:test'
import { FRONTEND_RECORD, GAS_RECORD, verifyLive, verifySource } from '../scripts/verify-production-baseline.mjs'

const sha256 = data => createHash('sha256').update(data).digest('hex')
const page = Buffer.from('<title>ok</title>')
const record = {
  source_ref: 'refs/tags/production-test',
  source_sha256: { 'src/App.jsx': sha256('released') },
  frontend_origin: 'https://example.test',
  assets: [{ file: 'index.html', url_path: '/', bytes: page.length, sha256: sha256(page) }],
}

test('baseline: source fingerprints are checked against the release tag, not the working tree', () => {
  const calls = []
  verifySource(record, (ref, file) => { calls.push([ref, file]); return 'released' })
  assert.deepEqual(calls, [['refs/tags/production-test', 'src/App.jsx']])
  assert.throws(() => verifySource(record, () => 'changed'), /記録と違います：src\/App\.jsx/)
})

test('baseline: a live page that matches passes, and a changed or missing one fails', async () => {
  await verifyLive(record, async () => new Response(page))
  await assert.rejects(verifyLive(record, async () => new Response('<title>ng</title>')), /本番の画面が公開記録と違います/)
  await assert.rejects(verifyLive(record, async () => new Response(page, { status: 404 })), /HTTP 404/)
  await assert.rejects(verifyLive({ ...record, assets: [] }), /記録にありません/)
})

test('baseline: the selected records are the newest ones of each kind', () => {
  const records = fs.readdirSync('releases').filter(name => name.endsWith('.json')).sort()
    .map(name => ({ name: `releases/${name}`, data: JSON.parse(fs.readFileSync(`releases/${name}`, 'utf8')) }))
  assert.equal(FRONTEND_RECORD, records.filter(({ data }) => data.assets && data.worker_changed !== false).at(-1).name)
  const gasVersion = Math.max(...records.map(({ data }) => data.gas_version ?? 0))
  assert.equal(JSON.parse(fs.readFileSync(GAS_RECORD, 'utf8')).gas_version, gasVersion)
})
