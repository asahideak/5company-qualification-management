/// <reference types="vite/client" />

/**
 * Vite環境変数の型定義
 * ImportMeta.envで利用される環境変数の型安全性を確保
 */

interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_E2E_MODE?: string;
  readonly DEV: boolean;
  readonly PROD: boolean;
  readonly MODE: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}