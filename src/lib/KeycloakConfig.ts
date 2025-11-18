// keycloak.json を TypeScript モジュールに変換したもの
// 既存の keycloak.json の値を用いて Keycloak が期待する形にマップしています。

const keycloakConfig = {
  url: 'https://oauth.uzaya.net/',
  realm: 'infotec',
  clientId: 'infotec-api',
  // 以下は keycloak.json の値を参考としてそのまま残しています（必要に応じて利用してください）
  'ssl-required': 'external',
  'public-client': true,
  'verify-token-audience': true,
  'use-resource-role-mappings': true,
  'confidential-port': 0
};

export default keycloakConfig;
