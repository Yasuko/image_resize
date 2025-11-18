import React from 'react';
import { login } from '../lib/keycloak';

/**
 * ログイン画面コンポーネント
 * - Keycloak によるログイン処理を簡単に呼び出すための UI を提供します。
 * - ここでは簡潔にボタン一つで Keycloak のログイン画面へ遷移します。
 */
const LoginScreen: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-100">
      <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-8 py-12 text-center">
        <h1 className="text-lg font-semibold">画像変換ツールへようこそ</h1>
        <p className="mt-2 text-sm text-slate-400">続行するには Keycloak でログインしてください。</p>
        <div className="mt-6">
          <button
            className="rounded-md bg-sky-500 px-6 py-2 text-sm font-semibold text-white hover:bg-sky-400"
            onClick={() => login()}
          >
            ログイン
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;
