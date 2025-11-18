# keycloak-js JavaScript Adapter 実装リファレンス（Copilot 向け）

公式ドキュメント: Keycloak JavaScript adapter  
- https://www.keycloak.org/securing-apps/javascript-adapter

このドキュメントは、`keycloak-js` を使ってフロントエンドアプリケーション（SPA/MPA）を保護する際に、Copilot などのコーディング支援ツールへそのまま渡せることを目的とした実装リファレンスです。

- モジュールのインストールとセットアップ
- 主な機能（メソッド・プロパティ・イベント）ごとの解説と実装パターン
- 認証フロー / セッション管理 / Cordova / カスタムアダプタ などの利用方法

---

## 1. インストール & 基本セットアップ

### 1.1 パッケージのインストール

```bash
npm install keycloak-js
```

TypeScript プロジェクトでも同じパッケージを利用します。

### 1.2 Keycloak サーバー側設定の前提

フロントエンド(JavaScript)から直接 Keycloak にアクセスするため、クライアントは **public クライアント** として設定します（クライアントシークレットを安全に保持できないため）。

Keycloak 管理コンソールで以下を確認 / 設定します。

- 対象 Realm 上でクライアントを作成
- Capability config 内の **Client authentication = Off**（public クライアント）
- **Valid Redirect URIs**
  - 認証後にブラウザが戻ってくる URL（Origin + パス）をできるだけ具体的に列挙
  - 例: `https://example.com/*` より `https://example.com/app/*` の方が安全
- **Web Origins**
  - アプリの Origin を指定（例: `https://example.com`）
  - 必要に応じて `+` ボタンから複数 Origin を追加

---

## 2. ブラウザ側の基本的な使い方

### 2.1 インスタンス生成

推奨パターンは、設定オブジェクトを直接渡す方法です。

```ts
import Keycloak from "keycloak-js";

const keycloak = new Keycloak({
  url: "https://your-keycloak.example.com",
  realm: "your-realm",
  clientId: "your-client-id",
});
```

#### 設定を JSON ファイルから読み込むパターン

```ts
import Keycloak from "keycloak-js";

const keycloak = new Keycloak("/keycloak.json");
// keycloak.json 例:
// {
//   "auth-server-url": "https://auth.example.com",
//   "realm": "my-realm",
//   "resource": "my-app"
// }
```

> JSON ファイルを使うと初期化前に 1 リクエスト増えるため、パフォーマンスを重視する場合はオブジェクト渡し推奨。

### 2.2 init() による初期化

最小構成:

```ts
const keycloak = new Keycloak({
  url: "https://your-keycloak.example.com",
  realm: "your-realm",
  clientId: "your-client-id",
});

async function bootstrap() {
  try {
    const authenticated = await keycloak.init();
    if (authenticated) {
      console.log("User is authenticated");
    } else {
      console.log("User is not authenticated");
    }
  } catch (error) {
    console.error("Failed to initialize Keycloak adapter", error);
  }
}

bootstrap();
```

`init(options)` の主なオプションは後述の「API リファレンス」を参照。

---

## 3. onLoad と認証フロー

`init()` に与える `onLoad` によって、画面ロード時の挙動を制御できます。

### 3.1 login-required

- ユーザーがログインしていなければ、**必ずログイン画面にリダイレクト**。
- ログイン必須な業務アプリ向け。

```ts
await keycloak.init({
  onLoad: "login-required",
});
```

### 3.2 check-sso（SSO チェック）

- すでに Keycloak にログイン済みなら認証状態にする。
- 未ログインなら、アプリにそのまま戻し「未ログイン状態」を維持。
- ログイン任意の SPA / Web サイト向け。

```ts
await keycloak.init({
  onLoad: "check-sso",
});
```

---

## 4. Silent SSO（hidden iframe）による check-sso

ブラウザのフルリダイレクトを避けるために、hidden iframe を使う silent SSO を有効化できます。

### 4.1 フロントエンド側設定

```ts
await keycloak.init({
  onLoad: "check-sso",
  silentCheckSsoRedirectUri: `${location.origin}/silent-check-sso.html`,
});
```

### 4.2 silent-check-sso.html の内容

アプリが配信する静的ページとして、以下のような最小の HTML を `/silent-check-sso.html` で提供します（Keycloak には含まれていないため、自アプリで用意する）。

```html
<!doctype html>
<html>
  <body>
    <script>
      parent.postMessage(location.href, location.origin);
    </script>
  </body>
</html>
```

このページは、Keycloak から返ってきた URL を親ウィンドウに渡すだけの役割を担います。

### 4.3 制約（モダンブラウザのトラッキング保護）

一部ブラウザ（特に Safari など）では 3rd Party Cookie 制限により、silent SSO や Session Status iframe が部分的／完全に利用不可になる場合があります。その場合:

- `silentCheckSsoFallback`（デフォルト `true`）により、silent SSO から通常の `check-sso` にフォールバック
- さらに制限が強い場合は `check-sso` 自体が無効化されることもある

---

## 5. ログイン・ログアウト・アカウント管理

### 5.1 login()

```ts
await keycloak.login();
// またはオプション付き:
await keycloak.login({
  redirectUri: "https://example.com/app/",
  prompt: "login", // login / consent / none
  maxAge: 3600,
  loginHint: "user@example.com",
  scope: "openid profile email",
  idpHint: "google", // 特定 IdP に直接飛ばしたい場合
  // ほか acr / acrValues / action / locale / cordovaOptions 等
});
```

主な用途:

- `prompt: "none"`: 画面を出さずに SSO 状態だけ確認したい（SSO 前提）
- `action: "register"`: 登録画面へ直接遷移（`register()` の shorthand）

### 5.2 logout()

```ts
await keycloak.logout({
  redirectUri: "https://example.com/",
});
```

### 5.3 register()

```ts
await keycloak.register({
  redirectUri: "https://example.com/app/",
});
```

内部的には `login({ action: "register" })` と同等です。

### 5.4 アカウント管理画面

```ts
// 直接遷移
await keycloak.accountManagement();

// リンクだけ生成
const accountUrl = keycloak.createAccountUrl({
  redirectUri: "https://example.com/app/",
});
```

---

## 6. トークン利用・API 呼び出し・更新

### 6.1 アクセストークンを使った API 呼び出し

```ts
async function fetchUsers() {
  const response = await fetch("/api/users", {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${keycloak.token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to fetch users");
  }
  return response.json();
}
```

### 6.2 トークン期限の確認と自動更新

アクセストークンは有効期限が短いため、API 呼び出し前に `updateToken()` を挟むのが定石です。

```ts
async function callWithFreshToken<T>(fn: () => Promise<T>): Promise<T> {
  try {
    // トークンが 30 秒未満で期限切れならリフレッシュ
    await keycloak.updateToken(30);
  } catch (error) {
    console.error("Failed to refresh token", error);
    throw error;
  }
  return fn();
}

async function fetchUsersWithRefresh() {
  return callWithFreshToken(fetchUsers);
}
```

`isTokenExpired(minValidity)` を使えば、更新ロジックをカスタマイズできます。

```ts
if (keycloak.isTokenExpired(60)) {
  await keycloak.updateToken(60);
}
```

### 6.3 トークンの保管方針

`keycloak-js` は **アクセストークン / リフレッシュトークンをメモリ上に保持し、永続化しません。**  
ローカルストレージ等に保存すると、XSS などによりトークンが窃取されるリスクがあるため、基本的に永続化しない設計になっています。

### 6.4 トークンクリア

```ts
keycloak.clearToken();
// → 認証状態とトークンをクリアし、onAuthLogout コールバックが呼び出される
```

---

## 7. ユーザー情報とロール

### 7.1 トークンから情報を取得

インスタンスには、以下のようなプロパティが用意されています。

```ts
if (keycloak.authenticated) {
  const accessToken = keycloak.token; // base64 エンコード文字列
  const accessTokenParsed = keycloak.tokenParsed; // デコード済みオブジェクト
  const idToken = keycloak.idToken;
  const idTokenParsed = keycloak.idTokenParsed;

  const subject = keycloak.subject; // ユーザー ID

  const realmAccess = keycloak.realmAccess; // realm ロール
  const resourceAccess = keycloak.resourceAccess; // クライアントロール
}
```

### 7.2 ロール判定

```ts
const isAdmin = keycloak.hasRealmRole("admin");

const canEdit = keycloak.hasResourceRole("editor", "my-resource-client");
// 第2引数省略時は clientId が利用される
```

### 7.3 ユーザープロファイル取得

```ts
try {
  const profile = await keycloak.loadUserProfile();
  console.log("User profile", profile);
} catch (error) {
  console.error("Failed to load user profile", error);
}
```

---

## 8. セッション状態監視 (Session Status iframe)

`init()` オプションのデフォルトでは、Keycloak は隠し iframe を使って SSO セッション状態（ログアウトなど）を監視します。

### 8.1 有効化 / 無効化

```ts
await keycloak.init({
  checkLoginIframe: true, // デフォルト true
  checkLoginIframeInterval: 5, // 秒（デフォルト 5）
});
```

- 有効な場合、Keycloak のステータス Cookie をチェックして、SLO（Single Logout）などを検知します。
- 3rd Party Cookie 制限が強いブラウザでは、この機能が自動的に無効化されることがあります。

### 8.2 無効化する場合

```ts
await keycloak.init({
  checkLoginIframe: false,
});
```

---

## 9. OpenID Connect フローと PKCE

### 9.1 フロー種類

`init({ flow })` で OpenID Connect フローを指定できます。

- `standard`（デフォルト）
  - Authorization Code Flow
  - ブラウザから返ってくるのは `code`。その後、JS アダプタがトークンを交換。
- `implicit`
  - 認証直後にアクセストークンが URL フラグメントで返却される。
  - 追加リクエスト不要で高速だが、URL からトークンが漏洩しやすく、セキュリティリスクがある。
  - リフレッシュトークンは発行されないため、有効期限が切れるたびに再度リダイレクトが必要。
- `hybrid`
  - `code` とトークンを両方返すフロー。
  - パフォーマンスと機能のバランスは良いが、トークンが URL に載る点は implicit と同様のリスクがある。
  - リフレッシュトークンは利用可能。

```ts
await keycloak.init({
  flow: "standard", // "implicit" / "hybrid"
});
```

### 9.2 responseMode

```ts
await keycloak.init({
  responseMode: "fragment", // または "query"
});
```

- デフォルトは `fragment`（URL フラグメント）で、`query` より安全とされる。
- iOS の Universal Links では `query` の方が安定するケースがある。

### 9.3 PKCE (Proof Key for Code Exchange)

```ts
await keycloak.init({
  pkceMethod: "S256", // デフォルト S256
  // pkceMethod: false とすると PKCE 無効
});
```

---

## 10. Cordova / ハイブリッドアプリ向けアダプタ

`keycloak-js` には Cordova 用のアダプタが組み込まれています。

### 10.1 adapter オプション

```ts
await keycloak.init({
  adapter: "cordova",        // InAppBrowser を利用
  // adapter: "cordova-native" // システムブラウザ + Deep Link を利用
});
```

#### "cordova" モード

- `window.cordova` が存在すると自動判定されるデフォルトモード。
- Cordova の InAppBrowser で Keycloak ログイン画面を開き、ログイン後 `http://localhost` にリダイレクトさせる。
- `http://localhost` をクライアントの Redirect URI に登録しておく必要がある。
- 端末の既定ブラウザではなく埋め込みブラウザのため、保存済みの資格情報などが共有されない、セキュリティ上の検討事項があるなどの欠点もある。

#### "cordova-native" モード

- 端末のシステムブラウザで Keycloak ログイン画面を開き、Deep Link / Universal Link によりアプリへ戻る方式。
- より安全かつユーザーの既定ブラウザ設定がそのまま使える。
- 追加プラグインが必要:

```text
cordova-plugin-browsertab  // システムブラウザを開く
cordova-plugin-deeplinks   // ブラウザからアプリに戻す Deep Link を処理
```

- iOS/Android ごとに Deep Link の設定が必要（`cordova-plugin-deeplinks` のドキュメント参照）。
- Android 側では `config.xml` に以下の設定を入れて新しいインスタンス生成を防ぐことが推奨される例あり:

```xml
<preference name="AndroidLaunchMode" value="singleTask" />
```

---

## 11. カスタムアダプタ

Capacitor など、公式で直接サポートされていない環境では、カスタムアダプタを渡すことができます。

### 11.1 カスタムアダプタを渡す例

```ts
import Keycloak from "keycloak-js";
import KeycloakCapacitorAdapter from "keycloak-capacitor-adapter"; // 仮の例

const keycloak = new Keycloak({
  url: "https://your-keycloak.example.com",
  realm: "your-realm",
  clientId: "your-client-id",
});

await keycloak.init({
  adapter: KeycloakCapacitorAdapter,
});
```

> 上記のパッケージ名は公式のものではなく、あくまで例示です。

### 11.2 TypeScript で KeycloakAdapter を実装する例

```ts
import Keycloak, { KeycloakAdapter } from "keycloak-js";

const MyCustomAdapter: KeycloakAdapter = {
  async login(options) {
    // カスタムログイン処理
  },
  async logout(options) {
    // カスタムログアウト処理
  },
  async register(options) {
    // 必要に応じて実装
  },
  async accountManagement() {
    // アカウント管理画面への遷移など
  },
  // その他必要なメソッドをすべて実装
};

const keycloak = new Keycloak({
  url: "https://your-keycloak.example.com",
  realm: "your-realm",
  clientId: "your-client-id",
});

await keycloak.init({
  adapter: MyCustomAdapter,
});
```

---

## 12. モダンブラウザのトラッキング防止機能への対応

一部ブラウザでは 3rd Party Cookie や SameSite 属性に関する制約が強くなっており、以下の機能に影響します。

- Session Status iframe
- silent `check-sso`
- 通常の `check-sso` の一部挙動

### 12.1 「SameSite=Lax by Default」ポリシーのブラウザ

- Keycloak 側・アプリ側の両方で HTTPS（TLS）を有効にすることで、ほぼすべての機能が動作する。

### 12.2 3rd Party Cookie がブロックされるブラウザ

- Session Status iframe は利用不可となり、自動的に無効化される。
  - 他ウィンドウでログアウトしても、トークン更新のタイミングまでアプリは気付かない場合がある。
  - 対策として、アクセストークンの有効期限を短めに設定するなどが推奨される。
- silent `check-sso` も利用不可となり、デフォルトでは通常の `check-sso` にフォールバック。
  - `silentCheckSsoFallback: false` を指定すると、`check-sso` 自体を無効にできる。
- Safari 13.1 以降などが代表例。

---

## 13. API リファレンス（実装用）

### 13.1 コンストラクタ

```ts
new Keycloak(config: KeycloakConfig | string);
```

- `config` にオブジェクトを渡す:
  - `url`: Keycloak のベース URL
  - `realm`: Realm 名
  - `clientId`: クライアント ID
- 文字列を渡す:
  - 設定 JSON への URL（例: `/keycloak.json`）

```ts
const keycloak = new Keycloak({
  url: "https://auth.example.com",
  realm: "my-realm",
  clientId: "my-app",
});
```

### 13.2 主なプロパティ

```ts
keycloak.authenticated: boolean;
keycloak.token: string | undefined;
keycloak.tokenParsed: any;
keycloak.subject: string | undefined;
keycloak.idToken: string | undefined;
keycloak.idTokenParsed: any;
keycloak.realmAccess: any;
keycloak.resourceAccess: any;
keycloak.refreshToken: string | undefined;
keycloak.refreshTokenParsed: any;
keycloak.timeSkew: number;
keycloak.responseMode: "fragment" | "query";
keycloak.flow: "standard" | "implicit" | "hybrid";
keycloak.adapter: "default" | "cordova" | "cordova-native" | "custom" | any;
keycloak.responseType: string;
```

### 13.3 init(options)

```ts
await keycloak.init({
  useNonce: true,
  onLoad: "login-required",        // or "check-sso"
  redirectUri: "https://app.example.com/",
  silentCheckSsoRedirectUri: "https://app.example.com/silent-check-sso.html",
  silentCheckSsoFallback: true,
  token: "<initial token>",
  refreshToken: "<initial refresh token>",
  idToken: "<initial id token>",
  scope: "openid profile email",
  timeSkew: 0,
  checkLoginIframe: true,
  checkLoginIframeInterval: 5,
  responseMode: "fragment",        // or "query"
  flow: "standard",                // or "implicit" | "hybrid"
  enableLogging: false,
  pkceMethod: "S256",              // or false
  messageReceiveTimeout: 10000,
  locale: "ja",
});
```

- 戻り値: `Promise<boolean>`（ユーザーが認証されているかどうか）

### 13.4 login(options)

```ts
await keycloak.login({
  redirectUri: "https://app.example.com/",
  prompt: "login", // "login" | "consent" | "none"
  maxAge: 3600,
  loginHint: "user@example.com",
  scope: "openid profile email",
  idpHint: "google",
  acr: { values: ["silver", "gold"], essential: true },
  acrValues: "some_acr_values",
  action: "register", // or "UPDATE_PASSWORD" などの Required Action
  locale: "ja",
  cordovaOptions: { zoom: "no", hardwareback: "yes" },
});
```

### 13.5 createLoginUrl(options)

```ts
const loginUrl = await keycloak.createLoginUrl({
  // login() と同じオプション
});
```

### 13.6 logout(options)

```ts
await keycloak.logout({
  redirectUri: "https://example.com/",
});
```

### 13.7 createLogoutUrl(options)

```ts
const logoutUrl = keycloak.createLogoutUrl({
  redirectUri: "https://example.com/",
});
```

### 13.8 register(options)

```ts
await keycloak.register({
  // login() と同じオプション（action は内部で "register" 固定）
});
```

### 13.9 createRegisterUrl(options)

```ts
const registerUrl = await keycloak.createRegisterUrl({
  // createLoginUrl() と同じオプション（action は "register" 固定）
});
```

### 13.10 accountManagement()

```ts
await keycloak.accountManagement();
```

### 13.11 createAccountUrl(options)

```ts
const url = keycloak.createAccountUrl({
  redirectUri: "https://app.example.com/",
});
```

### 13.12 hasRealmRole(role)

```ts
const hasAdminRole = keycloak.hasRealmRole("admin");
```

### 13.13 hasResourceRole(role, resource?)

```ts
const hasEditorRole = keycloak.hasResourceRole("editor", "my-client-id");
// resource 省略時は clientId が使用される
```

### 13.14 loadUserProfile()

```ts
const profile = await keycloak.loadUserProfile();
```

### 13.15 isTokenExpired(minValidity?)

```ts
const expired = keycloak.isTokenExpired(30); // 30 秒未満なら true
```

### 13.16 updateToken(minValidity?)

```ts
const refreshed = await keycloak.updateToken(30);
// refreshed === true: トークンが更新された
// refreshed === false: まだ十分に有効だった
```

### 13.17 clearToken()

```ts
keycloak.clearToken();
```

---

## 14. コールバックイベント

`init()` 呼び出し前にイベントハンドラを設定しておきます。

```ts
keycloak.onReady = (authenticated) => {
  console.log("Keycloak ready, authenticated:", authenticated);
};

keycloak.onAuthSuccess = () => {
  console.log("Auth success");
};

keycloak.onAuthError = (error) => {
  console.error("Auth error", error);
};

keycloak.onAuthRefreshSuccess = () => {
  console.log("Token refresh success");
};

keycloak.onAuthRefreshError = () => {
  console.error("Token refresh error");
};

keycloak.onAuthLogout = () => {
  console.log("User logged out");
};

keycloak.onTokenExpired = async () => {
  try {
    await keycloak.updateToken(0);
  } catch (e) {
    console.error("Failed to refresh on token expired", e);
  }
};
```

---

## 15. 典型的な SPA 初期化コード例

フレームワーク非依存の最小パターン例です。

```ts
import Keycloak from "keycloak-js";

const keycloak = new Keycloak({
  url: "https://auth.example.com",
  realm: "my-realm",
  clientId: "my-spa",
});

keycloak.onAuthSuccess = () => {
  console.log("Authenticated");
};

keycloak.onAuthLogout = () => {
  console.log("Logged out");
};

keycloak.onTokenExpired = async () => {
  try {
    await keycloak.updateToken(0);
  } catch (e) {
    console.error("Token refresh failed", e);
  }
};

export async function initKeycloak(): Promise<void> {
  const authenticated = await keycloak.init({
    onLoad: "check-sso",
    silentCheckSsoRedirectUri: `${location.origin}/silent-check-sso.html`,
    pkceMethod: "S256",
  });

  if (!authenticated) {
    console.log("Not authenticated, user may login optionally");
  }
}

export function getKeycloak() {
  return keycloak;
}
```

このファイルを Copilot に渡すことで、`keycloak-js` を利用した認証・認可処理のコード提案の質を高めることができます。
