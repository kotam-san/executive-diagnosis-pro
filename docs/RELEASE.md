# 公開版の管理と配備

工程2〜4（AI保護・復旧性・依存とヘッダーと運用）は、2026-10-26にGASバージョン18と画面として公開しました（下記「2026-10-26 工程2〜4の公開」）。設定とリリース条件は[AI-SECURITY.md](AI-SECURITY.md)、検証の経緯は[STEP3-VERIFICATION.md](STEP3-VERIFICATION.md)と[STEP4-VERIFICATION.md](STEP4-VERIFICATION.md)、運用上の残件（監視担当・同意／保持方針）は[OPERATIONS.md](OPERATIONS.md)を参照してください。

## 2026-10-19公開版のソース回収

2026-10-25、公開に使用された保存処理改善用の作業フォルダから元ソースを回収し、この診断専用リポジトリへ取り込みました。元フォルダのソースや配備済みのコードは変更していません。

回収したReactソースを再ビルドし、公開中の`index.html`・`index-BeyC8wox.js`・`index-DvOARLAL.css`の3ファイルとバイト単位のSHA-256一致を確認しました。依存関係のlockfileも回収元と一致しています。

GASの`Code.gs`は、2026-10-19の公開記録のSHA-256と一致します。2026-10-25の監査では、公開バージョン16とエディタのコードが完全一致すること、公開GAS URLが画面の参照先と一致することも確認しています。`gas/appsscript.json`は公開バージョン16で確認した設定を保存したものです。

`production-2026-10-19`タグは、この日に配備された版に対応するソースを指します。ソースのGitHub登録日と本番配備日は異なります。GitHubへ取り込むために本番を再配備する必要はありません。

## 2026-10-26 GAS単独の修正公開（バージョン17）

AIコーチを速くするため、10/19版のGASに次の変更だけを加え、バージョン17として公開しました。Sonnet 5.5への切り替え、思考オフ、記号なし・字数上限付きのプロンプト、文章部分だけを返す処理です。工程2〜4の変更は含みません。画面（Worker）は変更していません。

- ソース：`production-2026-10-26`タグ（PR #3でmainへ取り込み済み）
- 記録：[releases/production-2026-10-26.json](../releases/production-2026-10-26.json)
- 公開方法：エディタのコードが10/19の記録と一致することを確認し、修正版に置き換えて、置き換え後もSHA-256の一致を確認した。そのうえで既存のデプロイ（同じIDとURL）を新バージョンに更新した。
- 確認：本番画面で診断1回を実施し、記号なしの文章で表示された。応答時間は測っていない。

バージョン17は、保存処理がバージョン16と同じです（旧`save_only`と保存v2の両方に対応）。下記の復元の注意で「GAS16」とある箇所は、バージョン17にもそのまま当てはまります。

## 2026-10-26 工程2〜4の公開（GASバージョン18）

mainの`74bed2e`（PR #1・#2）を公開しました。GASを先に、画面を直後に反映しています。

- ソース：`production-2026-10-26-v18`タグ
- 記録：[releases/production-2026-10-26-v18.json](../releases/production-2026-10-26-v18.json)。画面アセットの指紋も含み、`scripts/verify-production-baseline.mjs`はこの記録と照合する。
- 事前設定：Turnstileウィジェット「executive-diagnosis-pro AI coach」（許可ホストは本番画面のみ、モードは管理）を作成。GASプロパティに`TURNSTILE_SECRET_KEY`と`AI_SESSION_SECRET`を追加し、値はチャット・ログ・Gitに出していない。利用上限は既定値のまま。
- GAS：エディタのコードがバージョン17と一致することを確かめてから、`Code.gs`と`appsscript.json`を`74bed2e`の内容に置き換えた。置き換え後もSHA-256で一致を確認し、既存のデプロイを新バージョンに更新した。権限の再承認画面は出なかった。
- 画面：`VITE_TURNSTILE_SITE_KEY`を付けて`npm run build:release`と`npm run deploy:built`を実行した（`deploy:built`の検査もこの変数を読むため、両方に付ける）。
- 確認：`npm run healthcheck -- --require-security-headers`が成功。所有者が本番画面でクイック診断を行い、人間確認・分析・プラン・通知メールが動いた。GASの実行はすべて完了し、`inspectOperations`とシートで保存2件・通知2件・AI生成2回を確認した。

## 2026-10-27 質問画面の戻るボタン（画面のみ）

mainの`c2328f4`（PR #10）を画面だけ公開しました。GASはバージョン18のまま変更していません。

- 内容：質問画面の2問目以降に「← 前の質問に戻る」、連絡先入力画面に「← 回答を見直す」（保存中・保存未確認のときは非表示）。
- ソース：`production-2026-10-27`タグ
- 記録：[releases/production-2026-10-27.json](../releases/production-2026-10-27.json)。`scripts/verify-production-baseline.mjs`の照合先もこの記録に切り替えた。
- 画面：マージ後に`npx wrangler versions list`で自動ビルドの新バージョンがないことを確かめ、`VITE_TURNSTILE_SITE_KEY`を付けて`npm run build:release`と`npm run deploy:built`を実行した。
- 確認：`npm run healthcheck -- --require-security-headers`と`npm run verify:baseline -- --live`が成功。本番画面で戻るボタンの表示と前の回答の強調を確かめた（保存・通知・AIは送っていない）。新画面での本番保存は未実施。

## 2026-11-13 デザイン直し 第1弾（画面のみ）

mainの`a020566`（PR #14）を画面だけ公開しました。GASはバージョン18のまま変更していません。

- 内容：表示の速さ、画面ごとに先頭へ戻す動き、スマホの余白と見出し、回答ボタンの見やすさ、連絡先入力の赤字の案内、結果の先頭の要約、スマホの横棒グラフ、1行に収まる面談ボタン。
- ソース：`production-2026-11-13`タグ
- 記録：[releases/production-2026-11-13.json](../releases/production-2026-11-13.json)。`scripts/verify-production-baseline.mjs`の照合先もこの記録に切り替えた。
- 画面：マージの前後に`npx wrangler versions list`で自動ビルドの新バージョンがないことを確かめ、`VITE_TURNSTILE_SITE_KEY`を付けて`npm run build:release`と`npm run deploy:built`を実行した。
- 確認：`npm run healthcheck -- --require-security-headers`と`npm run verify:baseline -- --live`が成功。本番画面の幅375で、最初の画面の案内と質問画面の説明を確かめた（保存・通知・AIは送っていない）。公開後、所有者がスマホ実機でホームページの埋め込みを最後まで通し、問題がないことを確かめた。パソコンでは埋め込みの枠が768px以上（画面幅1280で1163px）のため、レーダーチャートが出る。

## 2026-12-28 AIコーチを Sonnet 5.6 に（GASのみ・バージョン19）

PR #22のGASだけを公開しました。画面（Worker）は変更していません。

- 内容：既定モデルを`claude-sonnet-5-6`に変更。思考は`effort: "low"`で短くし、出力上限に思考の分を足した。モデルが回答を断ったときはエラー表示にする。
- ソース：`production-2026-12-28`タグ
- 記録：[releases/production-2026-12-28.json](../releases/production-2026-12-28.json)。GASだけの公開なので、画面の照合先は2026-11-13の記録のまま。
- 公開方法：`clasp`で本番のコードを取得し、記録とのSHA-256一致を確かめてから置き換え、バージョン19を作って既存のデプロイ（同じIDとURL）を更新した。
- 確認：公開後に取得し直したコードが一致。所有者が本番画面でクイック診断を1回行い、AIの回答に問題がないことを確かめた。シートの保存と通知メールも確認した。応答時間は測っていない。
- 戻し方：デプロイをバージョン18に戻す。または`CLAUDE_MODEL`に`claude-sonnet-5-5`を設定する。

## 現在の公開版

| 対象 | 現在の公開版 | 更新前の復元先 |
| --- | --- | --- |
| Cloudflare Worker | `6cdcc6b8-3ed4-4687-b0cf-779f4b5abe1c`（2026-11-13） | `8e25111f-cc93-4959-8f66-67ac1ee5fe54` |
| GAS | バージョン19（2026-12-28） | バージョン18 |

`8e25111f`へ戻すときは画面だけを戻せばよく、GASはバージョン19のままで動きます。工程2〜4以降のGAS（バージョン18・19）は、それより前の画面のAI呼び出しを受け付けません。画面を`e995022a`へ戻すときは、GASもバージョン17へ戻します（保存はどちらの組み合わせでも動く）。

## 現在のGit連携

2026-10-26、Cloudflareの「ビルドを無効化」をオンにしました。2026-12-09、Git接続（Workers Buildsのビルド設定）も`cf builds workers delete`で外しました。PRに即時終了する失敗チェックが付いていたためです。pushやマージで自動ビルド・配備は行われず、PRにWorkers Buildsのチェックも付きません。

配備は手元の`npm run deploy`（または下記の`deploy:built`）だけで行います。自動ビルドを再び使う場合は、Git接続を作り直し、ビルドコマンドを`npm run build:release`に、配備コマンドを`npx wrangler deploy`以外の`deploy:built`相当にし、ビルド用変数に`VITE_TURNSTILE_SITE_KEY`を設定してから有効にします。

## 今後の変更

1. mainから作業ブランチを作り、対象の変更を実装する。
2. `npm ci`、`npm test`、本番向けビルドを確認する。テストでは実サービスに保存・通知・AI生成をしない。
3. 差分を確認してGitへコミットし、GitHubで管理する。push前にCloudflareの自動配備条件を確認する。
4. 本番反映の対象・差分・未確認事項を確定し、承認済みの範囲で配備する。
5. GASを変更する場合は、フロントとの互換性を検証する。保存v2はGASのバージョン16以降が必要なため、今回と同じ構成ではGASを先に配備する。手順は下記「GASとフロントを続けて反映する」に従う。
6. 反映後、HTML・JS・CSSとGASの公開バージョンを確認し、`releases/`に記録する。`scripts/verify-production-baseline.mjs`の照合先（画面・GAS）を新しい記録に切り替える。
7. 対応するコミットに新しい公開版タグを付ける。既存の公開版タグは移動させない。

公開記録には、配備日時、Gitタグ、Workerバージョン、GASバージョン、静的アセットのハッシュ、復元先、実施した検証と未確認事項を含めます。秘密情報や診断回答者の情報は記録しません。

## GASとフロントを続けて反映する

新GASは旧画面のAI呼び出しを拒否し、旧GASは新画面にAI利用証明を返しません。切り替え中はAIが使えないため、次の順で間を空けずに行います。保存はどちらの組み合わせでも動きます。

1. **事前（本番に影響なし）**：`.env.production.local`等に公開用の`VITE_TURNSTILE_SITE_KEY`を設定し、`npm run build:release`で公開用ビルドと検査を済ませる。失敗したらここで止まり、本番は変わらない。
2. **GASプロパティ**：`TURNSTILE_SECRET_KEY`・`AI_SESSION_SECRET`と、必要なら上限値・`CLAUDE_MODEL`を設定する（既存の公開版16は新しいプロパティを読まないので影響しない）。
3. **GAS反映**：Apps Scriptの「デプロイを管理」で既存のWebアプリを編集し、新しいバージョンを選ぶ（URLを変えない）。マニフェストの`oauthScopes`により権限の再承認画面が出た場合は、スプレッドシート・メール送信・外部通信の3つだけであることを確認して承認する。
4. **直後にフロント反映**：`npm run deploy:built`。手順1で検査済みの`dist`を再ビルドせずに配備する（ここで作り直さないため、ビルド失敗で停止時間が延びない）。
5. **確認**：`npm run healthcheck -- --require-security-headers`、実画面の表示、承認済みの検証データでの保存・AI。

ロールバック：画面だけ戻す場合は前のWorkerバージョンへ戻す（新GASは保存v2を受け付けるので保存は続く。旧画面のAIは使えない）。GASも戻す場合は、GASの公開バージョンを前に戻してから画面を戻す。

## 復元の注意

本番の復元も本番操作です。GitのcheckoutだけではCloudflareやGASは切り替わりません。

画面だけを以前のWorkerバージョンへ戻す場合、GAS16は旧`save_only`にも対応しています。次回反映用のGASは旧`save_only`を受け付けません（2026-10-19版の画面は保存v2を使うため影響なし）。GASも15へ戻す場合は、保存v2を使う画面との不整合を避けるため、画面を先に戻します。既存の回答や送信ID列は削除しません。

`test/fixtures/Code.v15.gs`は互換性テスト用で、運用上の復元を自動実行するファイルではありません。
