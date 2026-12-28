// 本番と公開記録の照合。GAS は呼ばない。
//   引数なし：手元の dist/ が画面の公開記録と一致するか（公開版タグをチェックアウトしてビルドした状態で使う）
//   --live  ：公開中の画面が公開記録と一致するか（GET だけ。手元のビルドや、公開後の main の変更には左右されない）
// どちらも、記録したソースの指紋を公開版タグの中身と照合する。作業ツリーとは比べない。
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// 公開したら、対象の記録に切り替える。
export const FRONTEND_RECORD = 'releases/production-2026-11-13.json'
export const GAS_RECORD = 'releases/production-2026-12-28.json'

const root = fileURLToPath(new URL('../', import.meta.url))
const sha256 = data => createHash('sha256').update(data).digest('hex')
const readRecord = async file => JSON.parse(await fs.readFile(path.join(root, file), 'utf8'))

function readFromTag(ref, file) {
  try {
    return execFileSync('git', ['show', `${ref}:${file}`], { cwd: root, maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'pipe'] })
  } catch {
    throw new Error(`公開版タグの中身を読めません（git fetch --tags を試す）：${ref}:${file}`)
  }
}

export function verifySource(record, read = readFromTag) {
  const files = Object.entries(record.source_sha256)
  assert.ok(files.length, 'ソースの指紋が記録にありません')
  for (const [file, hash] of files) assert.equal(sha256(read(record.source_ref, file)), hash, `公開版タグのソースが記録と違います：${file}`)
}

function verifyAsset(asset, bytes, place) {
  assert.equal(sha256(bytes), asset.sha256, `${place}が公開記録と違います：${asset.file}`)
  assert.equal(bytes.length, asset.bytes, `${place}の大きさが公開記録と違います：${asset.file}`)
}

export async function verifyLive(record, fetchImpl = fetch) {
  assert.ok(record.assets?.length, '画面のファイルが記録にありません')
  await Promise.all(record.assets.map(async asset => {
    const url = new URL(asset.url_path, record.frontend_origin)
    const response = await fetchImpl(url, { signal: AbortSignal.timeout(30000), redirect: 'error' })
    assert.equal(response.status, 200, `HTTP ${response.status}：${url}`)
    verifyAsset(asset, Buffer.from(await response.arrayBuffer()), '本番の画面')
  }))
}

async function verifyBuild(record) {
  for (const asset of record.assets) verifyAsset(asset, await fs.readFile(path.join(root, 'dist', asset.file)), '手元のビルド')
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  assert.ok(args.every(arg => arg === '--live'), '使える引数：--live')
  const [frontend, gas] = await Promise.all([FRONTEND_RECORD, GAS_RECORD].map(readRecord))
  verifySource(frontend)
  verifySource(gas)
  console.log(`一致：公開版のソースと記録（画面 ${frontend.source_ref}・GAS ${gas.source_ref}）`)
  if (args.includes('--live')) {
    await verifyLive(frontend)
    console.log(`一致：本番の画面と記録（${frontend.assets.length}ファイル）`)
  } else {
    await verifyBuild(frontend)
    console.log('一致：手元のビルドと記録')
  }
  console.log(`GAS の公開バージョンは照合していません（記録ではバージョン${gas.gas_version}）。`)
}
