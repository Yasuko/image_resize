# npm 更新の実行記録

計画は [更新計画](npm_update_plan.md)、手順は [更新チェックリスト](npm_update_checklist.md)、状態は [進捗チェックシート](npm_update_status.md)。この記録は実適用時の証跡であり、計画レビューで用いた一時候補とは区別する。管理番号先頭の Git コミットで各結果を追跡できる。

更新前の基準は 57d0e66。検証は Windows の独立作業ツリーを用いて行う。記録した SHA-256 は取得時のロックファイルの生バイトで、Git の改行変換後の値とは異なる場合がある。詳細なコマンド出力と監査 JSON は本実行のローカル証跡フォルダーに保管した。実認証のトークンや資格情報は扱わない。

## NPM-A01　更新前の監査と開発・ビルドの基準を保存

main の 57d0e66 から work/npm-update-20261211 を独立した Git 作業ツリーとして作成した。Windows 11 Pro 10.0.26300 x64、Node.js v24.19.0 x64、npm 10.2.5、npm 公開レジストリを使用した。NODE_ENV は未指定、npm の include／omit の既定は空。試験対象は Chrome 158.0.8127.109 と Edge 158.0.4370.61。既存の未追跡ファイルは元の作業ツリーに残し、対象外とした。

起点の package-lock.json SHA-256 は 2DF24E7E8FD817B8E6AA82AD3C7527A58EDD15495B28945DA364CF6295E2E8E2。npm ci --include=dev、npm ls --include=dev --all、npm run build はすべて終了0で、導入前後のロックは同じ。通常監査は終了1で重大1、高10、中4、低1の16件。本番依存監査は終了0で0件。Windows のループバックで dev の HTML、Vite クライアント、TSX と、preview の生成 HTML／JS／CSS を HTTP 200 と正しい MIME で確認した。ブラウザーデータの経年警告は更新前から存在する。
