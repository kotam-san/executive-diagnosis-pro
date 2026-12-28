// 毎日の動作確認。お客さんが使う診断2つを、ホームページの入口から登録先の入口まで GET だけで確かめる。
// 登録・通知メール・AI生成は呼ばない。登録の保存が最後まで通ることの証明ではない。
import { pathToFileURL } from 'node:url'

export const DIAGNOSES = [
  { name: '経営者の「器」診断 Pro', page: 'https://1planet.jp/keieishasindanpro', app: 'https://executive-diagnosis-pro.kota-m.workers.dev/', gasHealth: true },
  // この診断の GAS には doGet が無いので、入口が存在すること（HTTP 200）だけを見る。
  { name: '後継者準備度診断', page: 'https://1planet.jp/koukeishasindan', app: 'https://shindan-koukeisya.pages.dev/', gasHealth: false },
]

const GAS_URL = /https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec/

async function get(url, fetchImpl) {
  const response = await fetchImpl(url, { signal: AbortSignal.timeout(30000), redirect: 'follow' })
  if (response.status !== 200) throw new Error(`HTTP ${response.status}：${url}`)
  return { body: await response.text(), headers: response.headers }
}

function expect(condition, message) {
  if (!condition) throw new Error(message)
}

export async function checkDiagnosis({ name, page, app, gasHealth }, fetchImpl = fetch) {
  const origin = new URL(app).origin
  const home = await get(page, fetchImpl)
  const frames = [...home.body.matchAll(/<iframe[^>]*\ssrc=["']([^"']+)["']/g)].map(match => match[1])
  expect(frames.some(src => URL.canParse(src) && new URL(src).origin === origin), `ホームページに診断が埋め込まれていません：${page}`)

  const screen = await get(app, fetchImpl)
  expect(screen.body.includes(name), `診断の画面の題名が違います：${app}`)
  const ancestors = screen.headers.get('content-security-policy')?.match(/frame-ancestors ([^;]*)/)?.[1]
  expect(!ancestors || ancestors.split(/\s+/).includes(new URL(page).origin), `ホームページへの埋め込みが許可されていません：${app}`)

  const assets = [...screen.body.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(match => match[1])
  const script = assets.find(asset => asset.endsWith('.js'))
  expect(script && assets.some(asset => asset.endsWith('.css')), `診断の部品が見つかりません：${app}`)
  const files = new Map(await Promise.all(assets.map(async asset => [asset, (await get(new URL(asset, app), fetchImpl)).body])))

  // 公開中の画面が実際に使っている登録先を確かめる。
  const gasUrl = files.get(script).match(GAS_URL)?.[0]
  expect(gasUrl, `画面の中に登録先が見つかりません：${app}`)
  const gas = await get(gasUrl, fetchImpl)
  if (gasHealth) {
    let status
    try { status = JSON.parse(gas.body).status } catch { /* 下で失敗にする */ }
    expect(status === 'ok', `登録先が正常と答えません：${name}`)
  }
}

// 一時的な通信の乱れで知らせを出さないよう、間を空けて確かめ直す。
export async function checkWithRetry(diagnosis, { fetchImpl = fetch, attempts = 3, waitMs = 30000 } = {}) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await checkDiagnosis(diagnosis, fetchImpl)
    } catch (error) {
      if (attempt >= attempts) throw error
      console.log(`${diagnosis.name}：${attempt}回目は失敗（${error.message}）。確かめ直します`)
      await new Promise(resolve => setTimeout(resolve, waitMs))
    }
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const results = await Promise.allSettled(DIAGNOSES.map(diagnosis => checkWithRetry(diagnosis)))
  results.forEach((result, index) => {
    const { name } = DIAGNOSES[index]
    if (result.status === 'fulfilled') console.log(`正常：${name}`)
    else {
      console.log(`::error::${name} をお客さんが使えない可能性があります。${result.reason.message}`)
      process.exitCode = 1
    }
  })
}
