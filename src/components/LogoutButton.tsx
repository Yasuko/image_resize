import React from 'react';
import { getUsername, logout } from '../lib/keycloak';

/**
 * ログアウトボタン
 * - クリックで Keycloak のログアウト処理を呼び出します。
 * - getUsername() を使って簡易的にユーザー名を表示します。
 */
const LogoutButton: React.FC = () => {
  const username = getUsername();

  return (
    <button
      type="button"
      className="rounded-md bg-rose-500 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-400"
      onClick={() => logout()}
      title={username ? `ログアウト (${username})` : 'ログアウト'}
    >
      ログアウト
    </button>
  );
};

export default LogoutButton;
