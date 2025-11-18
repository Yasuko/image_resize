import React, { useEffect, useState } from 'react';
import App from './App';
import LoginScreen from './components/LoginScreen';
import { initializeKeycloak, isLoggedIn, onAuthStateChange } from './lib/keycloak';

/**
 * 認証ラッパー
 * - アプリ起動時に Keycloak を初期化し、認証状態に応じてログイン画面またはアプリ本体を表示します。
 */
const AuthWrapper: React.FC = () => {
  const [initialized, setInitialized] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);

  useEffect(() => {
    let mounted = true;
    let unsubscribe: (() => void) | undefined;

    (async () => {
      try {
        await initializeKeycloak();
        if (!mounted) return;
        setInitialized(true);
        setAuthenticated(isLoggedIn());

        // 認証状態の監視
        unsubscribe = onAuthStateChange((a) => setAuthenticated(!!a));
      } catch (err) {
        console.error('Keycloak 初期化エラー', err);
        if (!mounted) return;
        setInitialized(true);
      }
    })();

    return () => {
      unsubscribe?.();
      mounted = false;
    };
  }, []);

  if (!initialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-slate-400">
        認証を初期化中…
      </div>
    );
  }

  return authenticated ? <App /> : <LoginScreen />;
};

export default AuthWrapper;
