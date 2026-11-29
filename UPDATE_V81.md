# V81 構造整理

基準: 今回共有されたCodex整理後のpublic/index.html、public/shared.js。ルート側の古い複製は採用しない。V80再現ZIPより今回のpublic側を優先。

- HTML内部の4スクリプトを外部化し、共有コードを一元化。18スタイルブロックを元の順番で結合。
- ルートのindex.html/client.html/shared.js、public/client.html、旧外部JS/CSSを除去または最新コードに置換。
- server.jsは旧client.html URLをindex.htmlへ割当、health表示V81。その他のサーバー処理は維持。
- HTML内表示・npmメタデータをV81に更新。Render設定は維持。
- 更新batの旧ファイル削除ステージングを対応。README更新。
- 以前のV80 ZIPからテストを復元。旧HTML入口依存のテストを新構成へ移行し、削除済みエディタAPI依存の5テストを除外（船の開口検査を含む）。構造・ステージ・HUDを確認する3テストを追加。旧テストの完全復元ではない。

検証: 54/54テスト成功、全JS構文成功、抽出したコードとCSSの一致、共有JSバイト一致。ステージ三角形数: training 3790 / skypark 69574 / port 70942 / onsen 149347。npm ci --offlineはws未キャッシュで失敗。実ブラウザ・HTTP/WebSocket・Windows・Renderは未検証。
