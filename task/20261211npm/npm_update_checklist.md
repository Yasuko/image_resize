# npm 更新作業チェックリスト

計画・判定基準は [更新計画](npm_update_plan.md)、作業日の結果は [進捗チェックシート](npm_update_status.md) に管理番号で転記する。ここでのチェックは作業手順用。初回調査で実行済みの項目と、実際の適用時に再実行する項目を分ける。

## 調査・基準の採取

- [x] **NPM-P01**　npm audit、npm audit --json、npm audit --omit=dev --json、npm outdated、監査修正のドライランを実行。件数、終了コード、直接／推移の区分、現行版と候補を計画へ記録。
- [x] **NPM-P02**　現行コミットの独立コピーで、クリーン導入・型チェック込みビルド・開発／プレビューの配信・ローカルモックを使ったブラウザースモークを確認。
- [x] **NPM-P03**　互換更新、Sucrase 経路、Vite の候補を分離して試算。最終候補をクリーン導入し、ビルド、2種類の監査、現行と同条件でのブラウザースモークを比較。

## 適用の準備と実行

- [x] **NPM-A01**　別作業を含まない専用作業ツリーを用意。起点、OS／CPU、Node／npm、レジストリ、NODE_ENV、npm の include／omit、試験ブラウザーを記録。通常／本番依存の現行監査を再取得する。
- [x] **NPM-A02**　cross-spawn の先行更新。現行の重大指摘の解消、想定した残存指摘、Windows のクリーン導入・ビルド・起動を確認して保存点を作る。
- [x] **NPM-A03**　互換範囲内の NPM-M02〜M12 を更新。開発・ビルド・生成 CSS を直前の保存点と比べ、既知残件を記録する。
- [x] **NPM-A04**　Sucrase の経路を置換。Vite 5 と Tailwind 3.4.17 を維持し、glob／minimatch／cross-spawn／brace-expansion の除去と既存の設定読込・CSS の生成を比較。
- [ ] **NPM-A05**　Vite 6.4 系の保守状況と候補パッチを再確認。Vite の指定だけを変更し、React プラグインの peer 範囲と実際のビルド環境の Node 要件、esbuild 0.21 系の不在、解決後の両監査を確認する。
- [ ] **NPM-A06**　最終のマニフェストとロックで NPM-V01〜V07 をレビューし、開発環境での採用と、NPM-V08 の本番反映判断を別々に記録する。中間成果物の配信や一時コピーの合格の流用はしない。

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

# 各保存点と最終候補（比較前に Node.js／npm、NODE_ENV と設定を揃える）
git diff -- package.json package-lock.json
npm ci --include=dev --no-audit --no-fund
npm ls --include=dev --all
npm run build
npm audit --include=dev --audit-level=low --json
# include に dev が設定されていない環境で実行する
npm audit --omit=dev --audit-level=low --json
~~~

npm update は調査後に別の版を解決し得る。保存点ごとのマニフェスト・ロック、ロックの SHA-256（改行形式を含むファイルそのもの）、監査 JSON、対象名、コマンド、終了コードを紐付ける。npm ci 後にもロックが変わっていないことを確認。差分では全 package-lock.json の配置パスを見て、推移依存の意図しない追加・重複、除去対象の入れ子残存、その他の直接依存の宣言・確定版変更を確認する。Windows で他 OS 用の任意依存が未導入なのは正常。

各コマンドの終了コードは実行直後に $LASTEXITCODE で記録する。更新、導入、完全ツリーの検査またはビルドが失敗したら止める。通常監査では有効な JSON の件数と報告対象名を比較し、中間の既知指摘の残存だけなら次段階へ進める。通信・設定・解析のエラーは合格扱いしない。npm の include は omit に優先するため、本番依存監査の前に include に dev がないことを確認する。条件を揃えられなければ判定を保留し、グローバル設定は変更しない。npm audit fix --force や不要な overrides は使わない。[npm audit の設定](https://docs.npmjs.com/cli/v10/commands/npm-audit/)

## モジュール別の確認

- [x] **NPM-M01**　cross-spawn は先行版で 7.1.2、NPM-A04 で除去。既知の重大指摘が再出現しない。Windows の既存 npm スクリプトで共通スモークを行う。
- [ ] **NPM-M02**　PostCSS 8.5.34。Tailwind、Autoprefixer、Vite の組合せで CSS の生成と表示が正常。
- [x] **NPM-M03**　nanoid 3.3.20。PostCSS のロック経路、通常監査、CSS を含む標準ビルドで確認。
- [x] **NPM-M04**　source-map-js 1.3.0。CSS 読み込みに新規エラーなし。マップを利用する対象環境または新規警告がある場合だけ、一時設定で正常なマップを確認。
- [ ] **NPM-M05**　browserslist 4.29.6。既定クエリーの解決一覧を生成 CSS と照合し、Vite の build.target と分けて記録する。
- [ ] **NPM-M06**　baseline-browser-mapping 2.11.44。データ差・警告を NPM-M05 の比較と共用する。
- [ ] **NPM-M07**　@babel/core 7.29.17。現行 React プラグインの JSX 描画と Fast Refresh が動作。
- [x] **NPM-M08**　brace-expansion は中間 2.1.8、NPM-A04 で除去。minimatch 配下の指摘解消を確認。
- [ ] **NPM-M09**　picomatch 2.3.2 と 4.0.7 の配置を確認。NPM-A04 の tinyglobby 経路と NPM-A05 の Vite 本体経路を区別し、NPM-V02 の検出・監視を確認。
- [ ] **NPM-M10**　postcss-selector-parser 6.1.6。hover、focus-visible、disabled、レスポンシブ用の代表セレクターが有効。
- [ ] **NPM-M11**　Rollup 4.70.2。Windows 用依存とビルド出力参照・配信が正常。
- [x] **NPM-M12**　YAML 2.9.1。現行の JavaScript 設定のままビルドできる。
- [ ] **NPM-M13**　Sucrase 3.35.1。Tailwind 3.4.17 の設定読込と、fast-glob を使う既存 content の CSS 生成を確認。Sucrase CLI は試験対象外。
- [ ] **NPM-M14**　glob の入れ子を含む全ロック上の旧パスは除去。fast-glob の維持を確認。
- [ ] **NPM-M15**　minimatch の入れ子を含む全ロック上の旧パスは除去。監査に残らないことを確認。
- [ ] **NPM-M16**　Vite 6.4.6。現在の React プラグイン、ESM／PostCSS 設定、base、出力ターゲット、依存最適化、dev／HMR／build／preview を比較。
- [ ] **NPM-M17**　esbuild 0.25.12。旧版なし。試験機に合うバイナリと、TSX 変換・縮小後の実行を確認。
- [ ] **NPM-M18**　tinyglobby 0.2.17。Sucrase CLI と Vite の経路を確認し、Vite のエントリー・依存検出を比較。
- [ ] **NPM-M19**　fdir 6.5.0。tinyglobby／Vite の配置と、既存の入れ子の src が開発・ビルドに入ることを確認。

## 回帰試験と完了判定

- [ ] **NPM-V01**　現行と更新候補を別の一時作業ツリーに用意し、既存 dist を流用せずクリーンにビルドする。出力された HTML の入口 JS／CSS が同じビルドの成果物に対応し、プレビューで正しい Content-Type と HTTP 200 を返すことを確認。サイズ・警告・差の理由を記録し、ハッシュ変更だけで不合格にしない。ソースの index.html と追跡済み dist/index.html を混同しない。
- [ ] **NPM-V02**　dev と preview を明示的に 127.0.0.1 の別ポートに起動。dev のクリーン起動で画面と依存最適化後の読込を確認。試験コピーだけで既存 TSX の文言・CSS を編集し、入力値を保持する Fast Refresh と、新規の入れ子 TSX に追加した既存未使用クラスの生成を確認。新規ファイルは読み込むか content に含め、試験後に差分を破棄。再読込や例外は現行版と比較し、細かい探索診断は差が出た段階でだけ行う。
- [ ] **NPM-V03**　原則 Chrome・Edge の dev／preview で NPM-V06 の模擬ログイン、既定サイズの画像1枚の変換・保存を各1回。寸法の詳細試験は同一ブラウザーの preview で実施し、差が出た経路でのみ広げる。320×200 の透明 PNG は左半分を有色、右半分を透明にして同一ファイルを再使用する。初期 JPG 1920×1080、PNG 横160→160×100、縦50→80×50、33%→106×66 を比較。実形式、復号後寸法、PNG の透過と有色部、元サイズ表示、ファイル名を確認。初期プリセット以外は表示される選択肢と正方形1080×1080の代表1件を確認する。入力形式として JPEG を1件追加し、読み込めることも確認。
- [ ] **NPM-V04**　画像未選択と寸法の空欄・0で変換不可。ファイル選択とドロップで正常画像を追加し、破損・非画像を混ぜて非画像の無視、破損だけエラー、読み込み・完了件数、成功分のみの一括ダウンロードを確認。出力名は 元名_幅x高さ.jpg または .png。複数保存の許可条件を前後で揃える。バイナリの完全一致は要求しない。
- [ ] **NPM-V05**　既存ログイン・画像画面の狭幅と広幅、代表の hover・focus-visible・disabled・ドラッグ中スタイルを確認。代表ブレークポイントの前後（例 639／640 px、1023／1024 px）で画像カードの列数と主要操作を比較。既定クエリーの Browserslist 解決一覧（開発・本番）、既存の CSS セレクター／プレフィックス、Vite の実効 build.target／cssTarget を別々に記録。データ一覧の差だけでサポート縮小とは判定しない。差が疑わしい場合のみ対象ブラウザーで確認する。
- [ ] **NPM-V06**　同一ブラウザー設定と模擬 OIDC 応答で、初期化中／未認証案内、クリックによるログインと PKCE S256、ログイン後の画像画面、再読込、ログアウト後の案内を比較。preview で模擬トークン更新の成功／失敗と、初期化失敗時の既存挙動を確認する。ネットワークの結果・画面状態・例外を区別し、新しい無限遷移、未認証時の画像画面表示、既存の操作を妨げる例外は不可。実認証を代替したとは判定しない。
- [ ] **NPM-V07**　最終ロックで通常／本番依存の両監査を実行し、既知16件の解消を確認する。通常／本番依存とも0件が合格。新規は重大度別に分離し、低・中だけでも未判断のまま合格にしない。依存配置と直接依存の維持を照合し、ブラウザー挙動の合否は NPM-V01〜V06 と別に記録する。
- [ ] **NPM-V08**　対象環境の配信元・配置パス・サポート対象 OS／ブラウザーとビルド環境を確認。実 Keycloak と許可済みテストアカウントで未認証／既存 SSO、Cookie 制約、ログイン・ログアウトの戻り先、更新成功／失敗、TLS／Web Origins を確認。実配信で生成 HTML と対応アセットの組を検証し、組単位で戻せることを確認。必要環境が不明・未確認なら本番反映のみ保留し、現行の認証・配信・ブラウザー設定を維持する。
- [ ] **NPM-R01**　保存点のマニフェストとロックを対で戻す。共有済みは依存する後続から逆順に revert。配信は旧 HTML と対応するアセットの組を戻す。クリーン導入、ビルド、該当回帰と監査を行い、機能回復と既知指摘の再出現を別々に記録する。

### NPM-V06 のローカル模擬条件

実アプリと Keycloak JS は差し替えず、試験用ブラウザーの認証先への要求だけを横取りし、合成データで応答する。未定義の要求は外へ転送しない。dev／preview は別のループバックオリジンとし、ケースごとに独立したブラウザー状態か、明示的に初期化した模擬セッションを使う。

| 条件 | 模擬する応答 | 比較する結果 |
| --- | --- | --- |
| 未認証 → ログイン → 再読込 | 未認証の check-sso は未ログイン応答。クリック後に試験用コードを返す。認証後の再読込に限り模擬既存セッションを返す。 | ログイン案内→画像画面→再読込後の画像画面。未認証中は画像画面を表示しない。 |
| 更新成功／失敗 | 期限を短くした合成トークンを使い、認可コード交換と更新要求を区別。成功と失敗は別ケースで返す。失敗時の再認証先は試験用ページのまま終える。 | 成功時は画像画面を維持。失敗時は現行版と同様に再認証へ進むことを、要求の種別と画面の両方で確認。固定秒の待機だけでは判定しない。 |
| 初期化しない／ログアウト | 初期化失敗では Cookie 確認用の iframe に正常応答を返さない。ログアウトの成功ケースでは模擬セッションを消して戻す。 | 現行の待機と案内への遷移、ログアウト後の案内を比較。想定したネットワークエラーをアプリの新規例外と混同しない。 |

この試験は Cookie 制約のある経路を模擬できるが、実 Cookie のサポート判定、実 Keycloak の既存 SSO やセッション失効を保証しない。NPM-V08 の結果と分ける。
