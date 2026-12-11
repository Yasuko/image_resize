# npm 更新の実行記録

計画は [更新計画](npm_update_plan.md)、手順は [更新チェックリスト](npm_update_checklist.md)、状態は [進捗チェックシート](npm_update_status.md)。この記録は実適用時の証跡であり、計画レビューで用いた一時候補とは区別する。管理番号先頭の Git コミットで各結果を追跡できる。

更新前の基準は 57d0e66。検証は Windows の独立作業ツリーを用いて行う。記録した SHA-256 は取得時のロックファイルの生バイトで、Git の改行変換後の値とは異なる場合がある。詳細なコマンド出力と監査 JSON は本実行のローカル証跡フォルダーに保管した。実認証のトークンや資格情報は扱わない。

## NPM-A01　更新前の監査と開発・ビルドの基準を保存

main の 57d0e66 から work/npm-update-20261211 を独立した Git 作業ツリーとして作成した。Windows 11 Pro 10.0.26300 x64、Node.js v24.19.0 x64、npm 10.2.5、npm 公開レジストリを使用した。NODE_ENV は未指定、npm の include／omit の既定は空。試験対象は Chrome 158.0.8127.109 と Edge 158.0.4370.61。既存の未追跡ファイルは元の作業ツリーに残し、対象外とした。

起点の package-lock.json SHA-256 は 2DF24E7E8FD817B8E6AA82AD3C7527A58EDD15495B28945DA364CF6295E2E8E2。npm ci --include=dev、npm ls --include=dev --all、npm run build はすべて終了0で、導入前後のロックは同じ。通常監査は終了1で重大1、高10、中4、低1の16件。本番依存監査は終了0で0件。Windows のループバックで dev の HTML、Vite クライアント、TSX と、preview の生成 HTML／JS／CSS を HTTP 200 と正しい MIME で確認した。ブラウザーデータの経年警告は更新前から存在する。

## NPM-A02　cross-spawnを先行更新してWindowsの重大指摘を解消

npm update --package-lock-only --ignore-scripts --no-audit --no-fund cross-spawn を適用した。ロックの版差分は 7.0.6 から 7.1.2 への1ノードだけで、package.json・他の直接依存・本番依存の確定版は変更していない。新ロックの SHA-256 は 30E6F586EB90D7C13204E3D256CAED35DD81AD43896F5846E4746BCBC74ACB99。

新ロックで npm ci、全体の npm ls、型検査込みビルドと dev／preview の HTTP スモークが成功した。生成 CSS／JS の SHA-256 は更新前と一致。通常監査は既知15件のみで重大は0件、本番依存は0件。中間保存点からは配信せず、残る指摘の対応へ進む。cross-spawn の除去自体は NPM-A04／NPM-M01 で追跡する。

## NPM-A03　互換範囲内でCSS・変換・バンドル依存を選択更新

既存の宣言範囲で PostCSS、nanoid、source-map-js、Browserslist 関連、Babel、brace-expansion、picomatch、セレクター解析、Rollup、YAML を選択更新した。ロックの配置パス単位で版差分59件と同版メタデータ差分6件を確認し、付随する Babel 7系・ブラウザーデータ・Rollup のプラットフォーム別依存を含む。直接依存で解決版が変わったのは PostCSS のみで、宣言と本番依存の確定版は維持した。ロックの SHA-256 は 328193253D338B8270179FE3A0F2E4C1B2932D5B9F0327D9B23F6BCEE4356BB9。

直前の保存点と比較し、npm ci／全依存ツリー／型検査を含むビルドがすべて終了0。CSS／JS の SHA-256 は直前と同一で、ブラウザーデータの経年警告は消えた。dev の TSX と preview の生成物は正しい MIME で HTTP 200。通常監査の残存は既知の Vite、esbuild、glob、minimatch の4件のみ。本番依存は0件。各モジュールの残る機能検証は対応する管理番号で記録する。

## NPM-M03　PostCSS配下のnanoid更新を検証

NPM-A03 のロックで PostCSS の内部依存 nanoid が 3.3.20 に解決され、通常監査の対象から消えた。標準ビルドが成功し、CSS は前段階と同じ SHA-256 の成果物を配信した。

画像 ID はアプリ側の crypto.randomUUID または既存フォールバックが生成するため、nanoid の動作と混同しない。複数画像の受け付けは NPM-V04 で独立検証する。

## NPM-M04　source-map-js更新後の通常CSS配信を検証

NPM-A03 で PostCSS の source-map-js が 1.3.0 に解決され、監査指摘が消えた。既存設定のまま標準ビルドと preview の CSS 配信が成功し、バンドルの CSS は前段階と同じだった。変更後のビルドに新規警告はなかった。

既存の Vite 構成で本番の sourcemap は無効。マップを使う対象環境や新規警告がないため、計画どおり臨時のマップ設定は追加していない。

## NPM-M12　YAML更新後も既存のJavaScript設定を維持

Tailwind 側の PostCSS 設定ローダー配下の YAML を 2.9.1 に更新した。NPM-A03 のロックと通常監査で旧指摘が消え、現行の JavaScript 設定を変えず npm run build が終了0。CSS／JS の生成出力は直前と同一だった。

このアプリは YAML 設定を使用しないため、YAML 入力の新規機能試験や設定変更は追加していない。

## NPM-A04　Sucraseの依存経路を置き換えて旧探索依存を除去

Tailwind 3.4.17 の既存範囲内で Sucrase を 3.35.1 に更新した。Sucrase CLI の glob 経路が消え、glob・minimatch・cross-spawn・brace-expansion が入れ子も含めてロックにないことを検証した。新規は tinyglobby 0.2.17、配下の fdir 6.5.0 と picomatch 4.0.7。Tailwind の設定変換経路と content 用 fast-glob、および Vite 5.4.20 を維持。ロック SHA-256 は C290069EA6A27B5BCABC919BDEF8534D047FE57F5C027D8FD931D555163139E1。

クリーン導入、全ツリー、型検査込みビルド、Windows 上の dev／preview の確認が成功した。CSS／JS は A03 と生バイトのハッシュが一致。監査は Vite と esbuild の既知2件のみ、本番依存は0件。

## NPM-M01　cross-spawnの先行解消と最終除去を確認

NPM-A02 で Windows の指摘を持つ cross-spawn を 7.1.2 にし、重大指摘が0件となったことを確認した。NPM-A04 で Sucrase CLI→glob→foreground-child の旧経路が消え、cross-spawn の全パスがロックから除去された。

両段階の Windows 上の標準 npm スクリプトでクリーン導入・ビルド・dev／preview 起動が成功し、監査の重大指摘は再出現していない。アプリや起動設定の変更、CLI の脆弱性再現は行っていない。

## NPM-M08　brace-expansionの中間解決と旧経路除去を確認

minimatch 配下の brace-expansion を A03 で 2.1.8 に更新し、通常監査の当該指摘が消えた。A04 の Sucrase 選択更新後は入れ子を含めて brace-expansion がインストール対象のロックにない。

この経路は Tailwind content の fast-glob とは別で、実際の CSS 出力は A03 と A04 で同一だった。

## NPM-M13　Sucrase更新後のTailwind設定読み込みを検証

Tailwind 3.4.17 の範囲内で Sucrase 3.35.1 を採用し、Vite 5 のままクリーン導入と ESM の既存 Tailwind／PostCSS 設定を使ったビルドを実行した。A03 と A04 の CSS／JS は SHA-256 同一で、preview の配信も成功した。

glob から tinyglobby への置換は Sucrase CLI 側。アプリが使用しない CLI 自体の機能追加や試験はせず、Tailwind の content 探索の fast-glob も変更しなかった。

## NPM-M14　globの旧依存だけを除去したことを確認

NPM-A04 のロック全パスと npm ls で高指摘対象の glob 10.4.5 が除去され、通常監査からも消えたことを確認した。Tailwind 側の別モジュール fast-glob は同じ確定版のままで、CSS の生成ハッシュにも差はない。

glob のメジャーを overrides で強制したのではなく、呼出し元 Sucrase の範囲内更新で旧依存を外した。

## NPM-M15　minimatchの推移経路と監査指摘の除去を確認

glob 配下に存在した minimatch 9.0.5 は、NPM-A04 で入れ子を含む全ロックから消失した。npm ls の対象経路に残らず、通常監査の残存は Vite と esbuild のみ。

互換性を優先して minimatch のメジャー上書きは行わず、Sucrase の依存経路の除去を使った。

## NPM-A05　Viteを6.4.6へ更新し通常と本番依存の監査を0件にする

Vite の [リリース方針](https://vite.dev/releases) と npm レジストリを再確認した。6.4 はセキュリティ修正対象で、6.4.6 は確認時点の 6.4 系の最新安定版。package.json の Vite の指定だけを ^5.2.0 から 6.4.6 に変更した。esbuild 0.25.12 と Windows 用バイナリを確認し、0.21 系は残っていない。React プラグイン 4.7.0 の peer 要件と Vite の Node.js 要件を実機の Node.js v24.19.0 が満たす。

新ロックの SHA-256 は 87A2F1A36E83F6CC632993ADBA756B051F5793CE15F8E549125FD99EA82C34DC。npm ci、全依存ツリー、型検査込みビルド、ループバックの dev と preview の配信が成功。通常監査、本番依存監査ともに終了0・0件。現行の base、出力ターゲット、縮小と sourcemap の設定は維持し、アプリ実装や配信物は変更していない。ブラウザー回帰は後続の管理番号で確認する。

## NPM-V01　クリーンビルドと生成物一式のローカル配信を検証

起点と最終ロックを別の一時コピーに取り出し、既存の dist/index.html を流用せずクリーン導入から型検査込みビルドを実行した。両版とも成功し、preview の HTML が同じ生成回の JS／CSS を参照し、HTTP 200 と正しい Content-Type で応答の実バイトが生成ファイルに一致した。

非圧縮で CSS は 11,177→11,171 バイト、JS は 186,945→188,212 バイト。Vite 更新で生成物名・サイズが変わることを記録し。A03 以降、旧ブラウザーデータ警告は出ていない。Git で追跡済みの dist/index.html は更新せず、実配信は NPM-V08 と分離した。

## NPM-V07　最終ロックの監査・配置・直接依存を照合

最終ロック 87A2F1A36E83F6CC632993ADBA756B051F5793CE15F8E549125FD99EA82C34DC で npm audit --include=dev --audit-level=low --json と npm audit --omit=dev --audit-level=low --json を実行し、両方で有効な JSON、終了0、指摘0件を確認した。通常監査は16→15→4→2→0と既知対象が減り、新規報告はない。

ロックの入れ子も含めて glob、minimatch、cross-spawn、brace-expansion と esbuild 0.21 系が残っていないことを照合した。実行時依存の配置と確定版を維持し、直接依存の宣言は Vite のみ変更。直接依存で解決版を変更したのは計画の Vite と PostCSS のみ。npm ci 前後のロックも同じだった。

## NPM-M05　Browserslistの解決差と生成CSSの互換性を分離して確認

Browserslist 4.29.6 の既定クエリーを開発と本番モードで別に評価した。両モードとも現行30→候補34項目で、候補側27項目と現行側23項目が相互に差分となった。A03、A04、A05 で同じリストを得た。

生成 CSS の既存セレクター142件とプレフィックスをメディア条件の空白を正規化して比較し、追加・消失がないことを確認した。Vite の実効 build.target／cssTarget は別に比較して同一。解決一覧の変化を未試験ブラウザーの動作保証とはしない。

## NPM-M06　baseline-browser-mappingの更新とデータ警告を確認

baseline-browser-mapping 2.11.44 を Browserslist から解決し、通常監査の当該指摘がなくなった。現行のビルドに存在したデータ経年警告は A03 以降に出ていない。

NPM-M05 のブラウザーデータと CSS の独立比較を共用した。この間にブラウザーデータの解決リストは変化したが、Vite の出力ターゲットは維持されている。

## NPM-M11　Rollup更新とWindows用ネイティブ依存を検証

NPM-A03 で Rollup 4.70.2 を4系のまま解決し、実機の win32-x64-msvc のネイティブモジュールの解決と npm run build の成功を確認した。A03 の Vite 5 と最終の Vite 6 の両ビルドで 4.70.2 を使用した。

preview の生成 HTML、参照 CSS／JS と実際の応答バイトが一致し、通常監査に Rollup の指摘は残っていない。他の OS 用の任意依存を Windows に強制導入していない。

## NPM-V03　画像寸法4モードとJPG・PNG出力を更新前後で確認

Chrome 158.0.8127.109／Edge 158.0.4370.61 のそれぞれで、現行・候補の dev／preview 計8経路を試した。同じ模擬ログインと同じ 320×200 の透明 PNG を使い、既定 JPG 1920×1080 の変換、ダウンロード名、JPEG の実形式、復号後寸法、ログアウトを確認した。

Chrome の現行・候補 preview では全プリセットの選択肢を照合し、正方形 PNG 1080×1080、横幅160→160×100、縦幅50→80×50、33%→106×66 を検証した。元サイズ表示、実ファイル形式、復号寸法、有色部と透過、名前はいずれも期待どおり。JPEG 入力による変換と保存も確認し、Canvas やアプリの変換設定は変更していない。

## NPM-V04　空入力・混在ドロップと複数保存の回帰を検証

Chrome の現行・候補プレビューで画像未選択、寸法の空欄と0のときは変換不可。正常な PNG と JPEG を選択し、正常 PNG、破損 PNG、非画像をドロップした。非画像は追加されず、読込4件、完了3件、破損の画像だけに既存の読み込みエラーが出た。

同じブラウザー設定での一括保存では camera_106x66.png、dropped_106x66.png、sample_106x66.png の成功した3件だけを受領した。選択・ドラッグ・保存の操作とエラー条件は双方で一致した。

## NPM-V06　模擬OIDC認証のログイン・更新・失敗時の回帰を確認

Chrome の現行・候補 preview で、初期化失敗から未認証の案内、PKCE S256 のログインと模擬既存セッションの再読込、トークン更新成功、更新失敗から再認証の4ケースを各版で実行した。再読込は試験用認可コード交換2回と認証済み表示、更新成功は更新要求1回と表示維持、失敗は更新要求1回と再認証1回を確認。ログアウト後は案内に戻り、未認証時に画像画面を表示しなかった。

認証先への要求をブラウザー内で模擬し、未定義の要求を外部へ転送していない。実アカウントと実 Keycloak は使用せず、外部環境確認は NPM-V08 に残す。

## NPM-V05　画面のレスポンシブ表示・状態スタイル・CSS対象を比較

Chrome で現行・候補のログイン画面を360／1100 pxで比較し、文字、パネル、ボタンの色と横あふれの不在を確認した。画像画面のカード列は 360／639／640／1023／1024／1279／1280 pxで 1／1／2／2／3／3／4。通常色、hover 色、focus-visible の 2 px アウトライン、disabled 時の not-allowed、ドラッグ中と解除後のスタイルが現行と一致した。

既定の Browserslist 解決は開発・本番とも30→34項目。一方、メディア条件の空白を正規化した生成 CSS のセレクター142件とプレフィックス、および Vite の build.target／cssTarget（es2020、edge88、firefox78、chrome87、safari14）は変わらなかった。実測はローカルの Chrome を対象とし、別ブラウザーエンジンの保証とはしない。

## NPM-M02　PostCSS更新後のTailwind・Autoprefixer併用を検証

PostCSS 8.5.34 を既存の 8 系宣言範囲内で解決し、Vite、Tailwind 3.4.17 と Autoprefixer 10.4.21 が使う経路で同版を確認した。監査指摘は消失。互換更新時点では CSS の SHA-256 は現行と同一で、Vite 6 の最終成果物も正しい Content-Type で配信された。

NPM-V05 のローカル回帰でログイン・画像画面の代表表示、入力と状態のスタイルに退行がないと確認した。PostCSS／Tailwind 設定やアプリの CSS は変更していない。

## NPM-M10　セレクターパーサー更新後の既存クラスを検証

postcss-selector-parser 6.1.6 と cssesc の付随除去をロックで確認し、通常監査の当該指摘が消えた。生成 CSS の正規化比較でセレクターの脱落はない。

既存の hover、focus-visible、disabled、カード列のブレークポイントを実ブラウザーで確認した。スラッシュ付きユーティリティを使うログインパネルの半透明背景も、Chrome の現行・候補で同じ計算値となった。

## NPM-R01　起点のマニフェストとロックによる切り戻しを予行

独立コピーに 57d0e66 のマニフェストとロックを対で取り出し、npm ci、全依存ツリー、ビルド、ループバックの dev／preview と、Chrome の模擬ログイン→JPG 1920×1080 変換・保存→ログアウトを確認した。生成 CSS／JS のハッシュは NPM-A01 の基準と一致した。

機能回復の予行は合格。ただし起点で通常監査16件（重大1）・本番依存0件が再出現することを別判定に記録する。実際の更新ブランチを revert しておらず、本番資材の切り戻しも行っていない。

## NPM-V08　実環境試験を保留しローカル検証と区別

今回の検証範囲はユーザーの指定によりローカルまでとする。実 Keycloak の SSO、Cookie、戻り先、トークンの更新、TLS／Web Origins、実配信元と配置パス・資材組、および対象 OS／ブラウザーの動作は未判定のまま保留する。

模擬認証の合格は実環境試験に代用しない。本番配信・リモート push・実アカウント操作は行わず、現行設定と本番の実装・機能を維持する。ローカル main のマージは配信とは別扱いとする。

## NPM-V02　dev・previewとFast Refresh・新規TSX検出を検証

現行・候補の dev／preview をループバックで別ポートに起動し、最終 dev は依存最適化をやり直した。Chrome の現行 Vite 5.4.20、互換更新 A03、最終 Vite 6.4.6 の dev で、既存 TSX 文言と CSS 変数の変更が HMR 経由で反映された。Fast Refresh 後に割合入力73が維持され、ページの全体再読込とアプリ例外はなかった。

新規の入れ子 TSX を一時コピーに置くだけでは、観測中にそのクラスは3環境とも反映しなかった。計画どおりそのファイルを読み込むと、要素と初出の Tailwind クラスが3環境すべてで反映され、入力も保持された。試験用編集と新規ファイルはすべて取り除いた。

## NPM-M07　Babel更新後のTSX描画とFast Refreshを検証

React プラグイン 4.7.0 配下の @babel/core を 7.29.17 に更新し、内部の Babel 依存も7系を維持。通常監査で当該指摘が消えた。

Chrome の A03（Vite 5）と最終版（Vite 6）で TSX 描画と変更反映を確認し、現行と同じく Fast Refresh で割合入力73を維持した。ブラウザー対象や本番バンドルの縮小処理を Babel 単独の結果とは扱っていない。

## NPM-M09　picomatchの2系と4系の経路・探索を検証

Tailwind 側の picomatch は 2.3.2。A04 は tinyglobby で 4.0.7 を導入し、A05 で Vite 自身の経路も 4.0.7 を使用する。入れ子のロック配置を確認し、2系を4系に強制統一しなかった。

NPM-V02 の現行／A03／候補比較で、既存 TSX の変更と新規の入れ子 TSX の読み込み、CSS 再生成が同じ条件で作動した。通常監査に指摘は残っていない。

## NPM-M16　Vite 6の既存設定・依存最適化と画面回帰を確認

Vite 6.4.6 と React プラグイン 4.7.0 の peer 範囲に収まり、Node.js v24.19.0 は Vite の engines を満たした。既存の ESM 設定と JavaScript の PostCSS 設定を維持し、base /、build.target と cssTarget、esbuild による縮小、sourcemap 無効が現行と同じであることを実測した。

強制再最適化後の dev、Fast Refresh、型検査込み build、同一ビルドの preview を確認した。現行と候補で画像の変換／保存、模擬認証、表示の回帰がなく、Vite の監査指摘はない。実配信の動作はここで判定しない。

## NPM-M17　esbuild更新とWindowsバイナリ・変換を検証

Vite の依存として esbuild を 0.25.12 に更新し、ロック全体で旧0.21系がないことを確認した。win32-x64 の実バイナリを解決し、ネイティブでの TSX 変換、dev での実アプリの TSX 読込、縮小された本番ビルドの preview 実行が成功した。

esbuild の直接追加・単独 override、他 OS 用の任意パッケージの強制導入はしていない。通常監査に旧指摘は残っていない。

## NPM-M18　tinyglobby追加後のViteエントリー・依存検出を検証

tinyglobby 0.2.17 は A04 で Sucrase CLI の経路に追加され、A05 で Vite も利用する。ロックと npm ls で両経路を確認した。既存の Vite エントリー、依存最適化、入れ子の TSX モジュールの読込と HMR がローカルで動作した。

Tailwind の fast-glob は既存のまま。未使用の import.meta.glob や Sucrase CLI をアプリの新規試験対象にしていない。

## NPM-M19　fdirの配置とWindows上のファイル走査を検証

fdir 6.5.0 は A04 の tinyglobby 配下で解決され、A05 では Vite 本体の経路にも現れる。ロックの両配置と既存ビルドの成功を照合した。

Windows の実行環境で既存の入れ子の src と、試験用に新規作成し import した入れ子 TSX の読込を確認した。未参照ファイルを置くだけの挙動は現行と同条件であり、設定・ディレクトリー構成を変えていない。

## NPM-A06　現行機能を維持したローカル更新の採用判定を記録

最終ロック 87A2F1A36E83F6CC632993ADBA756B051F5793CE15F8E549125FD99EA82C34DC について、NPM-V01〜V07 がすべて合格し、対象の19モジュールが完了したことを確認した。通常監査と本番依存監査はともに0件。変更前後を独立してクリーン導入・型検査・ビルドし、Chrome／Edge の画像スモーク、Chrome の寸法・保存・異常入力・模擬認証、状態表示と Fast Refresh が計画の判定条件を満たすことを確認した。

NPM-R01 の切り戻しは独立コピーでの予行のみ。NPM-V08 はユーザー指定で保留。本番反映、実アカウント操作、リモートへの push はせず、ローカル main へのマージだけを行う。package.json の Vite 指定と依存ロック、管理資料以外の変更はなく、ソース・認証設定・配信設定と追跡済み配信物は維持した。

計画の37番号のうち、既存の調査3件と今回のローカル作業・予行33件を完了、実環境試験1件を保留とする。今回の完了・保留は番号ごとの別コミットで記録した。
