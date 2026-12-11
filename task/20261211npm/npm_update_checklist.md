# npm 更新作業チェックリスト

計画・判定基準は [更新計画](npm_update_plan.md)、作業日の結果は [進捗チェックシート](npm_update_status.md) に管理番号で転記する。ここでのチェックは作業手順用。初回調査で実行済みの項目と、実際の適用時に再実行する項目を分ける。

## 調査・基準の採取

- [x] **NPM-P01**　npm audit、npm audit --json、npm audit --omit=dev --json、npm outdated、監査修正のドライランを実行。件数、終了コード、直接／推移の区分、現行版と候補を計画へ記録。
- [x] **NPM-P02**　現行コミットの独立コピーで、クリーン導入・型チェック込みビルド・開発／プレビューの配信・ローカルモックを使ったブラウザースモークを確認。
- [x] **NPM-P03**　互換更新、Sucrase 経路、Vite の候補を分離して試算。最終候補をクリーン導入し、ビルド、2種類の監査、現行と同条件でのブラウザースモークを比較。

## 適用の準備と実行

- [ ] **NPM-A01**　専用の作業ツリーまたはブランチを作り、起点、Node／npm、レジストリ、試験ブラウザーを記録する。現行ロックの監査を再取得。別作業の変更を対象外にする。
- [ ] **NPM-A02**　以下の先行更新を適用。重大0、Windows でのクリーン導入・ビルド・起動を確認して保存点を作る。
- [ ] **NPM-A03**　互換範囲の更新を適用。NPM-M02〜M12 を照合し、依存差分と回帰を確認後に保存点を作る。
- [ ] **NPM-A04**　Sucrase の経路を置換。Tailwind 3.4.17 を維持し、glob／minimatch が消え、Vite 5 の指摘が分離されることを確認する。
- [ ] **NPM-A05**　Vite 6.4.6 を適用。現行プラグインの peer 範囲と Node 要件に収まり、esbuild 0.21 系が残らないことを確認する。
- [ ] **NPM-A06**　最終候補で NPM-V01〜V08 の結果をレビューし、実行できなかった項目に理由を記録する。0件や合格の根拠は一時コピーの結果と混同しない。

一時コピーで用いた npm 操作を基にした適用コマンド。**一括ではなく、行のまとまりごとに停止して差分と試験結果を確認する。** リポジトリの更新は本計画の適用時に行う。

~~~powershell
# NPM-A02
npm update --package-lock-only --ignore-scripts --no-audit --no-fund cross-spawn

# NPM-A03
npm update --package-lock-only --ignore-scripts --no-audit --no-fund postcss nanoid source-map-js browserslist baseline-browser-mapping '@babel/core' brace-expansion picomatch postcss-selector-parser rollup yaml

# NPM-A04
npm update --package-lock-only --ignore-scripts --no-audit --no-fund sucrase
npm ls --package-lock-only --all sucrase glob minimatch cross-spawn brace-expansion tinyglobby

# NPM-A05
npm install --save-dev --save-exact --package-lock-only --ignore-scripts --no-audit --no-fund vite@6.4.6
npm ls --package-lock-only --all vite '@vitejs/plugin-react' esbuild rollup picomatch

# 各保存点と最終候補
git diff -- package.json package-lock.json
npm ci --no-audit --no-fund
npm run build
npm audit --json
npm audit --omit=dev --json
~~~

npm update は調査後に別の版を解決し得る。表の候補と異なる場合は差分を再レビューする。各コマンドの終了コードは実行直後に $LASTEXITCODE で記録する。監査が指摘ありで1を返す中間状態と、通信などの実行エラーは区別する。ツリー照合で除去対象が表示されないことは、対象パスがロックにないことと併せて判断する。npm audit fix --force や不要な overrides は使わない。

## モジュール別の確認

- [ ] **NPM-M01**　cross-spawn が先行版で 7.1.2、最後は除去され、各段階で重大0。Windows の npm スクリプトが起動できる。
- [ ] **NPM-M02**　PostCSS 8.5.34。Tailwind、Autoprefixer、Vite の組合せで CSS の生成と表示が正常。
- [ ] **NPM-M03**　nanoid 3.3.20。PostCSS のビルドが成功し、画像複数追加の表示・状態管理に退行がない。
- [ ] **NPM-M04**　source-map-js 1.3.0。ビルド・開発時の CSS 読み込みにエラーなし。必要な場合は一時設定でマップを確認。
- [ ] **NPM-M05**　browserslist 4.29.6。対象ブラウザーの差と代表プレフィックスを説明できる。
- [ ] **NPM-M06**　baseline-browser-mapping 2.11.44。ブラウザーデータ更新の差と警告を記録。
- [ ] **NPM-M07**　@babel/core 7.29.17。現行 React プラグインの JSX 描画と Fast Refresh が動作。
- [ ] **NPM-M08**　brace-expansion は中間 2.1.8、最終的に除去。既存の CSS 探索に退行がない。
- [ ] **NPM-M09**　picomatch は既存探索用 2.3.2、追加経路用 4.0.7。両系列の導入理由と探索結果を確認。
- [ ] **NPM-M10**　postcss-selector-parser 6.1.6。hover、focus-visible、disabled、レスポンシブ用の代表セレクターが有効。
- [ ] **NPM-M11**　Rollup 4.70.2。Windows 用依存とビルド出力参照・配信が正常。
- [ ] **NPM-M12**　YAML 2.9.1。現行の JavaScript 設定のままビルドできる。
- [ ] **NPM-M13**　Sucrase 3.35.1。Tailwind 3.4.17 のまま content と設定を読み込む。
- [ ] **NPM-M14**　glob の該当経路が除去され、CSS クラスの探索結果を維持。
- [ ] **NPM-M15**　minimatch の該当経路が除去され、既存 TSX のクラスが欠落しない。
- [ ] **NPM-M16**　Vite 6.4.6。React プラグインを変えず、dev、HMR、build、preview を確認。
- [ ] **NPM-M17**　esbuild 0.25.12。旧版と Windows バイナリの不整合がなく、TSX 変換が正常。
- [ ] **NPM-M18**　tinyglobby 0.2.17／fdir 6.5.0。現行の探索・監視を維持し、追加された依存が想定経路に限られる。

## 回帰試験と完了判定

- [ ] **NPM-V01**　現行と更新候補を別の一時作業ツリーに用意。npm ci と npm run build を完走し、エラー、警告、HTML から CSS／JS への参照、取得時の HTTP ステータスを記録。生成物のハッシュ変更だけで不合格にしない。
- [ ] **NPM-V02**　dev と preview をループバックの別ポートで起動し、画面を表示。dev で一時コピーの TSX 文言・CSS を変更し、HMR／Fast Refresh、追加・更新した TSX クラスの検出、更新後の画面と例外の有無を確認。編集は試験後に破棄する。
- [ ] **NPM-V03**　開発版／プレビューの両方で Chrome と Edge を使い、同じ 320×200 の透明 PNG を選択。初期 JPG 1920×1080、PNG 横160→160×100、縦50→80×50、33%→106×66 を順に実施。元サイズ・変換後サイズ、MIME に対応する実ファイル形式、再読込後の寸法、PNG の透過と保存名を確認する。
- [ ] **NPM-V04**　画像未選択・無効値0で変換不可。正常画像、破損画像、非画像をドロップし、非画像は無視、破損だけエラー、成功分のみ一括ダウンロードを確認。複数保存の許可条件を前後で揃える。
- [ ] **NPM-V05**　広幅・狭幅のログイン画面と画像画面を比較。文字、フォーム、画像カードのレイアウトと色、hover・focus-visible・disabled を確認。Browserslist の既定の対象一覧を更新前後で取得し、想定外の対象縮小や見た目の差をレビュー。
- [ ] **NPM-V06**　模擬認証で未認証表示、PKCE S256、ログインから戻った画面、模擬トークン更新、ログアウトから戻った画面、初期化失敗後の案内を確認する。ブラウザーの例外を記録し、模擬試験と実環境の結果を混同しない。
- [ ] **NPM-V07**　通常／本番依存の両監査、ロック差分、意図した依存版、除去対象、直接依存と設定の維持を確認。監査0、プラットフォーム用依存の導入・同等の挙動を合格基準とする。実施時の新規アドバイザリは別管理にする。
- [ ] **NPM-V08**　現環境で確認できなかった対象を整理。実 Keycloak での未認証・既存 SSO・ログイン／ログアウト・トークン期限と更新失敗、実配信環境の Web Origins／リダイレクトと静的配信、未確認のブラウザー／OS のうち、対象環境で必要な項目は反映前に検証。未確認を合格と記録しない。
- [ ] **NPM-R01**　差分を戻す必要が生じたら、直前の保存点に戻し npm ci、npm run build、該当する回帰試験、再監査を実施。予行だけの場合も対象と結果を記録する。
