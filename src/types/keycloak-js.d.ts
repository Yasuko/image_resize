declare module 'keycloak-js' {
  /** 最小限の型定義（ライブラリの全 API を網羅しない） */
  export interface KeycloakInitOptions {
    onLoad?: 'login-required' | 'check-sso';
    checkLoginIframe?: boolean;
    enableLogging?: boolean;
    pkceMethod?: 'S256' | false;
    silentCheckSsoRedirectUri?: string;
    responseMode?: 'fragment' | 'query';
    flow?: 'standard' | 'implicit' | 'hybrid';
    [key: string]: any;
  }

  export interface KeycloakInstance {
    init(options?: KeycloakInitOptions): Promise<boolean>;
    login(options?: any): Promise<void>;
    logout(options?: any): Promise<void>;
    updateToken(minValidity?: number): Promise<boolean>;
    token?: string;
    tokenParsed?: any;
    authenticated?: boolean;
    onAuthSuccess?: () => void;
    onAuthError?: (error?: any) => void;
    onAuthRefreshSuccess?: () => void;
    onAuthRefreshError?: () => void;
    onAuthLogout?: () => void;
    onTokenExpired?: () => void;
  }

  export type KeycloakConfig = Record<string, any> | string;

  declare const Keycloak: {
    new (config?: KeycloakConfig): KeycloakInstance;
    (config?: KeycloakConfig): KeycloakInstance;
  };

  export default Keycloak;
}
