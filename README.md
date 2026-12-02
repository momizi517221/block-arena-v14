# AZULIKE V98（統合・整合性修正版）
Node.js 22以上。既存V97をバックアップしてからZIP内の同名ファイルを上書きしてください。以前のV98は不要です。既存の .git、.env、未添付のファイルは削除しないでください。

## 起動・確認
- `npm ci`
- `npm test`
- `npm start`
- http://localhost:3000/ を開く。公開前にFPS/TPS、タッチ、コントローラー、オンラインを確認。
- 問題がなければ既存Sourcetreeでコミット・プッシュ、または UpdateGame.bat を使用。Renderのデプロイと /health のV98を確認。

## 操作・回復
独立ADS・手動回復なし。SRのみ長押しチャージ、解放で射撃。FPSは3倍、TPSは1.25倍。標準射程 SMG15、SG13、AR25、SR30m。自動回復は射撃していない状態で1秒ごと20HP、従来の自然回復も維持。キル時最大HP50%、有効ダメージ10につきHP1。詳細は UPDATE_V98.md。

## 注意
管理者用JSONは更新された balance.example.json を使用してください。旧JSONを読み込むと旧数値を意図的に設定することになるため使用しないでください。管理者トークンは環境変数 BERSERK_ADMIN_TOKEN に設定。秘密情報を公開しないこと。
