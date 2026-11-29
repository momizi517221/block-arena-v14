# AZULIKE V81

ブラウザFPS/TPS。Node.js 22以上、WebSocket (ws)、PC・スマートフォン・ゲームパッド対応。V81は2026-11-29に共有されたpublic側の最新版を基準にした構造整理版です。

## 起動

```sh
npm ci
npm test
npm start
```

http://localhost:3000/ を開きます。ローカルの単体プレイは public/index.html からも確認できます（ブラウザによる制限あり）。オンラインはHTTPサーバー経由が必要です。

## フォルダの丸ごと交換（既存GitHub・Renderを継続する場合）

1. 対戦とローカルサーバーを停止。既存リポジトリの作業を保存し、未コミットの変更や未プッシュのコミットを確認する。
2. 旧フォルダを別名に変更してバックアップとして残す。ZIPを展開し、AZULIKE_V81フォルダを旧フォルダと同じ場所・名前にする。
3. 旧フォルダから新フォルダへ隠しフォルダ `.git` をコピーする。必要なローカル設定 `.env` 等がある場合はそれも個別にコピーする。node_modulesや旧ソース・旧testフォルダはコピーしない。Git worktree等で `.git` がファイルの場合は、この方法を使わず通常のクローン内で手動置換する。
4. 新フォルダで `git status --short` と `git remote -v` を確認し、意図しない削除や秘密情報がないことを確認する。`npm ci`、`npm test`、`npm start` で動作を確認する。
5. サーバーを停止して `UpdateGame.bat` を実行。変更一覧・remoteを確認してYを選択する。Renderで自動デプロイの成功と `/health` のversion V81を確認する。バックアップは公開後の確認が終わるまで残す。

上書きだけでは旧ファイルが残ります。`.git` を削除すると既存リポジトリの履歴・設定を失うため、必ず保護してください。追加で存在する旧ファイルがGit管理下にある場合は、必要性を確認してから `git add -u -- 対象パス` で削除をステージしてください。バッチは既知のゲーム関連パスだけをステージします。

## 構成

- public/index.html: HTMLとUIの構造（唯一のHTML入口）
- public/style.css: 最新HTMLから抽出した18個のスタイルブロックを順序通り結合
- public/shared.js: サーバー・クライアント共通のステージ、物理、武器、能力、パケット
- public/models.js: 最新モデル生成
- public/audio.js: 最新効果音
- public/game.js: 最新クライアント・UI・入力・通信・描画
- server.js: HTTP/WebSocket、管理者バランス設定。旧 `/client.html` は同じindex.htmlを返す。
- simulation.js / rooms.js: 対戦シミュレーションとルーム管理（変更なし）
- balance.example.json: 設定例（変更なし）
- test/: 回帰テスト
- UpdateGame.bat: mainへの更新（既知の旧ファイル削除にも対応）
- render.yaml: 既存Render設定（変更なし）

管理者トークン BERSERK_ADMIN_TOKEN はサーバー環境変数で管理する。秘密情報を公開ファイルに入れない。

## 検証と制限

Node.js 22で回帰テスト54件成功。全JS構文検査成功。分離した4スクリプトと18スタイルブロックの元HTMLとの内容一致、共有JSのバイト一致確認済み。旧テストは添付されていないため、以前のV80 ZIPから復元・適応したものであり、Codexが残した16件そのものではない。削除済みマップエディタに依存するテストは除外し、現行ファイル構成に合わせたテストを追加した。wsのキャッシュが無くnpm ci --offlineは失敗。サーバー起動、ブラウザ描画、オンライン接続、Windowsバッチ実行、Render公開は未検証。
