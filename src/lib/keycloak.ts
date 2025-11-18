/**
 * Keycloak 認証ライブラリ
 *
 * このモジュールは `keycloak-js` の公式クライアントをラップした簡易ユーティリティです。
 * React コンポーネントから呼び出して使えるように設計されています。
 * プロジェクトルートの `keycloak.json` を読み込み、realm や auth サーバの URL、クライアント情報を利用します。
 *
 * 実装されている機能:
 * - initializeKeycloak(): Keycloak クライアントの初期化（check-sso での自動ログイン確認を含む）
 * - isLoggedIn(): ログイン済みかどうかを返す
 * - login(): ログイン処理を開始
 * - logout(): ログアウト（必要に応じてリダイレクト）
 * - updateToken(): トークンの更新
 * - getToken(): 生のアクセストークンを取得
 * - onAuthStateChange(): 認証状態変更の購読/解除
 *
 * 使用例:
 * import { initializeKeycloak, isLoggedIn, login, logout, updateToken, getToken }
 *    from '@/lib/keycloak';
 *
 * await initializeKeycloak();
 * if (!isLoggedIn()) { await login(); }
 * const token = await getToken();
 *
 * 注意事項:
 * - このモジュールは `keycloak.json` をプロジェクトルートで利用することを想定しています。
 *   TypeScript の `resolveJsonModule` で設定ファイルをインポートしています。
 * - `initializeKeycloak()` はアプリ起動時など一度呼んでください（複数回呼んでも安全です）。
 * - トークン更新は `keycloak.updateToken` を利用した簡易的なポーリングを行っています。運用環境ではよりイベント駆動な実装へ置き換えることを推奨します。
 * - このモジュールを使用するには `keycloak-js` がインストールされている必要があります（`npm install keycloak-js`）。
 */

import Keycloak, { KeycloakInitOptions, KeycloakInstance, KeycloakConfig } from 'keycloak-js';
import kcConfig from './KeycloakConfig';

type AuthChangeCallback = (authenticated: boolean) => void;

let keycloak: KeycloakInstance | null = null;
let tokenRefreshTimer: number | null = null;
const listeners: Set<AuthChangeCallback> = new Set();

/** Keycloak インスタンスを初期化します。
 *
 * オプション:
 * - onLoad のデフォルトは 'check-sso' （リダイレクト無しでセッションを確認）
 */
export async function initializeKeycloak(options?: Partial<KeycloakInitOptions>) {
  if (keycloak) return keycloak;

  // `keycloak.json` にある `auth-server-url` やその他のフィールドをそのまま読み込みます。
  // TypeScript の `resolveJsonModule` により JSON をインポートしています。
  // `keycloak.json` は Keycloak の設定ファイルなので KeycloakConfig として扱います。
  // 最新の keycloak-js (v26.x) はこの型を受け付けるためキャストします。
  const config = kcConfig as unknown as KeycloakConfig;

  keycloak = new Keycloak(config);
  const k = keycloak!; // non-null shortcut for this scope

  const defaultInit: KeycloakInitOptions = {
    onLoad: 'check-sso',
    checkLoginIframe: true,
    enableLogging: false,
    pkceMethod: 'S256'
  };

  const initOptions: KeycloakInitOptions = { ...defaultInit, ...options };

  try {
    const authenticated = await k.init(initOptions);
    // Keycloak v26 ではイベントハンドラが利用可能です。適切に購読して状態変化を通知します。
    k.onAuthSuccess = () => notifyListeners(true);
    k.onAuthError = () => notifyListeners(false);
    k.onAuthLogout = () => notifyListeners(false);
    k.onAuthRefreshSuccess = () => notifyListeners(!!k?.authenticated);
    k.onAuthRefreshError = async () => {
      // リフレッシュに失敗した場合は再ログインを試みる
      notifyListeners(false);
      try {
        await k.login();
      } catch (err) {
        console.warn('Keycloak リフレッシュ失敗、再ログインに失敗しました', err);
      }
    };
    keycloak.onTokenExpired = async () => {
      try {
        // トークン期限切れ時は即時更新を試みる
        await k.updateToken(0);
        notifyListeners(!!keycloak?.authenticated);
      } catch (err) {
        console.warn('トークンの自動更新に失敗しました', err);
      }
    };
    notifyListeners(!!authenticated);
    scheduleTokenRefresh();
    return keycloak;
  } catch (err) {
    console.error('Keycloak の初期化に失敗しました', err);
    throw err;
  }
}

export function isInitialized() {
  return keycloak !== null;
}

export function isLoggedIn(): boolean {
  return !!keycloak?.authenticated;
}

export async function login(redirectUri?: string) {
  ensureInitialized();
  const options: Record<string, any> = {};
  if (redirectUri) options.redirectUri = redirectUri;
  return keycloak!.login(options);
}

export async function logout(redirectUri?: string) {
  ensureInitialized();
  const options: Record<string, any> = {};
  if (redirectUri) options.redirectUri = redirectUri;
  const result = await keycloak!.logout(options);
  // ログアウトを通知
  notifyListeners(false);
  return result;
}

export async function getToken(): Promise<string | undefined> {
  ensureInitialized();
  // トークンを返す前に短時間で期限切れになっていないか確認する
  await keycloak!.updateToken(10).catch(() => {});
  return keycloak?.token;
}

/** トークンを返し、残存期間が短ければ更新を試みます。 */
export async function updateToken(minValiditySeconds = 30) {
  ensureInitialized();
  if (!keycloak) return false;

  try {
    const refreshed = await keycloak.updateToken(minValiditySeconds);
    if (refreshed) {
      notifyListeners(true);
    }
    return refreshed;
  } catch (e) {
    // トークン更新に失敗した場合、再認証に誘導するためログイン処理へ移行
    console.warn('Keycloak のトークン更新に失敗しました', e);
    // 直接 login() の呼び出しはユーザー体験を損なうことがあるため、リダイレクト先を指定して遷移
    try {
      await login();
    } catch (err) {
      console.warn('再ログインへの遷移に失敗しました', err);
    }
    return false;
  }
}

export function getUsername(): string | undefined {
  ensureInitialized();
  return keycloak?.tokenParsed?.preferred_username as string | undefined;
}

export function onAuthStateChange(handler: AuthChangeCallback) {
  listeners.add(handler);
  return () => listeners.delete(handler);
}

function notifyListeners(authenticated: boolean) {
  for (const l of listeners) {
    try {
      l(authenticated);
    } catch (e) {
      console.warn('認証リスナーでエラーが発生しました', e);
    }
  }
}

function ensureInitialized() {
  if (!keycloak) throw new Error('Keycloak が初期化されていません。先に initializeKeycloak() を呼んでください。');
}

function scheduleTokenRefresh() {
  if (!keycloak) return;

  // 前回のタイマーをクリア
  if (tokenRefreshTimer) {
    clearInterval(tokenRefreshTimer);
    tokenRefreshTimer = null;
  }

  // 定期的にトークン更新を試みます。Keycloak の `updateToken` が期限切れ処理を行います。
  tokenRefreshTimer = setInterval(async () => {
    try {
      // 有効期限が短くなったトークンを更新するよう試みます。
      // 更新が成功すると true を返します。
      await keycloak!.updateToken(10);
      notifyListeners(!!keycloak!.authenticated);
    } catch (err) {
      console.warn('トークンの更新中にエラーが発生しました', err);
    }
  }, 15_000); // 15秒ごと
}

export default {
  initializeKeycloak,
  isInitialized,
  isLoggedIn,
  login,
  logout,
  updateToken,
  getToken,
  getUsername,
  onAuthStateChange
};
