/**
 * Mockサーバー起動チェッカー
 * テスト実行前にMockサーバーの起動を必須化
 */
import logger from '../../src/lib/logger';

export interface MockServerConfig {
  host: string;
  port: number;
  healthEndpoint: string;
  timeout: number;
}

export class MockServerChecker {
  private config: MockServerConfig;

  constructor(config: MockServerConfig) {
    this.config = config;
  }

  /**
   * Mockサーバーの起動確認
   * 起動していない場合はテストを停止する
   */
  async ensureMockServerRunning(): Promise<void> {
    const url = `http://${this.config.host}:${this.config.port}${this.config.healthEndpoint}`;

    logger.info('Checking mock server status', { url });

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

      const response = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          'User-Agent': 'BlueLamp-Test-Suite/1.0'
        }
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`Mock server returned ${response.status}: ${response.statusText}`);
      }

      const body = await response.text();
      logger.info('Mock server is running', {
        status: response.status,
        bodyLength: body.length
      });

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);

      logger.error('Mock server check failed', {
        url,
        error: errorMessage
      });

      // テスト停止のための詳細なエラーメッセージ
      throw new Error(`
🚨 MOCK SERVER NOT RUNNING 🚨

External API integration tests require a running mock server.

Expected server: ${url}
Error: ${errorMessage}

To fix this:
1. Start the mock server: npm run mock-server
2. Verify it's accessible at: ${url}
3. Re-run the tests

Tests cannot proceed without external API connection.
This ensures real HTTP communication verification.
      `.trim());
    }
  }

  /**
   * Mockサーバーの詳細ステータス確認
   */
  async getMockServerStatus(): Promise<{
    isRunning: boolean;
    responseTime: number;
    statusCode?: number;
    error?: string;
  }> {
    const url = `http://${this.config.host}:${this.config.port}${this.config.healthEndpoint}`;
    const startTime = Date.now();

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

      const response = await fetch(url, {
        method: 'GET',
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      const responseTime = Date.now() - startTime;

      return {
        isRunning: response.ok,
        responseTime,
        statusCode: response.status
      };

    } catch (error) {
      const responseTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);

      return {
        isRunning: false,
        responseTime,
        error: errorMessage
      };
    }
  }

  /**
   * 特定のエンドポイントへの接続確認
   */
  async checkEndpoint(path: string, method: 'GET' | 'POST' = 'GET'): Promise<{
    success: boolean;
    statusCode?: number;
    responseTime: number;
    error?: string;
  }> {
    const url = `http://${this.config.host}:${this.config.port}${path}`;
    const startTime = Date.now();

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

      const response = await fetch(url, {
        method,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'User-Agent': 'BlueLamp-Test-Suite/1.0'
        },
        ...(method === 'POST' && {
          body: JSON.stringify({ query: 'test' })
        })
      });

      clearTimeout(timeoutId);
      const responseTime = Date.now() - startTime;

      return {
        success: response.ok,
        statusCode: response.status,
        responseTime
      };

    } catch (error) {
      const responseTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);

      return {
        success: false,
        responseTime,
        error: errorMessage
      };
    }
  }
}

/**
 * ブルーランプMockサーバーチェッカーのファクトリー
 */
export function createBlueLampMockChecker(): MockServerChecker {
  // 環境変数またはデフォルト値からMockサーバー設定を取得
  const mockEndpoint = process.env.BLUELAMP_API_ENDPOINT || 'http://localhost:8722/mock/bluelamp';
  const url = new URL(mockEndpoint);

  return new MockServerChecker({
    host: url.hostname,
    port: parseInt(url.port) || 8722,
    healthEndpoint: '/health',
    timeout: 5000
  });
}

/**
 * テスト実行前のグローバルセットアップ用チェック
 */
export async function ensureBlueLampMockServerRunning(): Promise<void> {
  const checker = createBlueLampMockChecker();
  await checker.ensureMockServerRunning();

  // 検索エンドポイントも確認
  const searchCheck = await checker.checkEndpoint('/search', 'POST');
  if (!searchCheck.success) {
    throw new Error(`
🚨 MOCK SERVER SEARCH ENDPOINT NOT ACCESSIBLE 🚨

Search endpoint check failed:
Status: ${searchCheck.statusCode || 'N/A'}
Error: ${searchCheck.error || 'Unknown error'}
Response time: ${searchCheck.responseTime}ms

Ensure your mock server properly implements:
- POST /search endpoint
- JSON request/response handling
- Proper CORS headers
    `.trim());
  }

  logger.info('Mock server validation complete', {
    searchEndpoint: searchCheck
  });
}