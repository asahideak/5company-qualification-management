/**
 * テスト専用ブルーランプサービス
 * フォールバック機能を無効化し、外部API失敗時はテストを失敗させる
 */
import { BlueLampSearchRequest, BlueLampSearchResponse, BlueLampQualification } from '../../src/types';
import logger from '../../src/lib/logger';

export interface HttpCommunicationLog {
  url: string;
  method: string;
  requestHeaders: Record<string, string>;
  requestBody: string;
  responseStatus: number;
  responseHeaders: Record<string, string>;
  responseBody: string;
  responseTime: number;
  timestamp: number;
  success: boolean;
  errorMessage?: string;
}

export class TestBlueLampService {
  private readonly baseUrl: string;
  private readonly timeout: number = 5000; // 5 seconds
  private readonly maxRetries: number = 2;
  private readonly communicationLogs: HttpCommunicationLog[] = [];

  // 静的なモックデータ管理
  private static mockSearchResponse: BlueLampSearchResponse | null = null;

  constructor() {
    this.baseUrl = process.env.BLUELAMP_API_ENDPOINT || 'http://localhost:8722/mock/bluelamp';
    logger.info('TestBlueLampService initialized', { baseUrl: this.baseUrl });

    // テスト環境では必ず外部APIエンドポイントを要求
    if (!process.env.BLUELAMP_API_ENDPOINT) {
      logger.warn('BLUELAMP_API_ENDPOINT not set, using default mock endpoint');
    }
  }

  /**
   * ブルーランプAPIで資格検索を実行（フォールバック無効）
   * 外部API失敗時はエラーをそのまま投げる
   */
  async searchQualifications(request: BlueLampSearchRequest): Promise<BlueLampSearchResponse> {
    logger.info('BlueLamp search started (test mode - no fallback)', {
      searchQuery: request.searchQuery
    });

    try {
      // 外部API呼び出し（リトライ機能付き）
      const result = await this.callExternalApiWithRetry(request);

      logger.info('BlueLamp search completed successfully', {
        searchQuery: request.searchQuery,
        resultCount: result.qualifications.length,
        communicationLogsCount: this.communicationLogs.length
      });

      return result;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);

      logger.error('BlueLamp search failed in test mode', {
        searchQuery: request.searchQuery,
        error: errorMessage,
        communicationLogsCount: this.communicationLogs.length
      });

      // テストモードではフォールバックを使わず、エラーをそのまま投げる
      throw new Error(`
🚨 EXTERNAL API COMMUNICATION FAILED 🚨

External API call failed and fallback is disabled in test mode.
This ensures tests verify real HTTP communication.

Original error: ${errorMessage}

Communication logs: ${this.communicationLogs.length} entries
Last log: ${this.getLastCommunicationSummary()}

To fix:
1. Ensure mock server is running
2. Check network connectivity
3. Verify API endpoint configuration
      `.trim());
    }
  }

  /**
   * 外部API呼び出し（リトライ機能付き）
   * 全てのHTTP通信を詳細にログ記録
   */
  private async callExternalApiWithRetry(
    request: BlueLampSearchRequest,
    retryCount: number = 0
  ): Promise<BlueLampSearchResponse> {
    const startTime = Date.now();
    const url = `${this.baseUrl}/search`;
    const requestBody = JSON.stringify({ query: request.searchQuery });
    const requestHeaders = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
      'User-Agent': 'BlueLamp-Test-Suite/1.0',
      'X-Test-Retry-Count': retryCount.toString(),
      'X-Test-Request-Id': `test-${Date.now()}-${Math.random().toString(36).substring(7)}`
    };

    let communicationLog: HttpCommunicationLog = {
      url,
      method: 'POST',
      requestHeaders,
      requestBody,
      responseStatus: 0,
      responseHeaders: {},
      responseBody: '',
      responseTime: 0,
      timestamp: startTime,
      success: false
    };

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      logger.info('Making HTTP request to external API', {
        url,
        retryCount,
        timeout: this.timeout
      });

      const response = await fetch(url, {
        method: 'POST',
        headers: requestHeaders,
        body: requestBody,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      const responseTime = Date.now() - startTime;

      // レスポンスヘッダーを記録
      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      const responseBody = await response.text();

      // 通信ログを更新
      communicationLog = {
        ...communicationLog,
        responseStatus: response.status,
        responseHeaders,
        responseBody,
        responseTime,
        success: response.ok
      };

      this.communicationLogs.push(communicationLog);

      if (!response.ok) {
        const error = new Error(`External API HTTP error: ${response.status} ${response.statusText}`);
        communicationLog.errorMessage = error.message;
        throw error;
      }

      logger.info('External API response received', {
        status: response.status,
        responseTime,
        bodyLength: responseBody.length
      });

      let data;
      try {
        data = JSON.parse(responseBody);
      } catch (parseError) {
        const error = new Error(`Invalid JSON response: ${parseError instanceof Error ? parseError.message : String(parseError)}`);
        communicationLog.errorMessage = error.message;
        communicationLog.success = false;
        throw error;
      }

      // レスポンスの正規化
      const normalizedResponse = this.normalizeResponse(data);

      // 成功時の詳細ログ
      logger.info('External API call successful', {
        responseTime,
        qualificationsCount: normalizedResponse.qualifications.length,
        totalCount: normalizedResponse.totalCount
      });

      return normalizedResponse;

    } catch (error) {
      const responseTime = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);

      // エラー情報を通信ログに追加
      communicationLog = {
        ...communicationLog,
        responseTime,
        errorMessage,
        success: false
      };

      this.communicationLogs.push(communicationLog);

      logger.warn(`External API call failed (attempt ${retryCount + 1}/${this.maxRetries + 1})`, {
        error: errorMessage,
        responseTime,
        url
      });

      if (retryCount < this.maxRetries) {
        // 指数バックオフ（1秒、2秒）
        const delay = Math.pow(2, retryCount) * 1000;
        logger.info('Retrying external API call', { delay, nextAttempt: retryCount + 2 });
        await this.delay(delay);
        return await this.callExternalApiWithRetry(request, retryCount + 1);
      }

      throw error;
    }
  }

  /**
   * レスポンスの正規化
   */
  private normalizeResponse(rawData: any): BlueLampSearchResponse {
    try {
      // 外部APIのレスポンス形式を統一形式に変換
      if (rawData.success && Array.isArray(rawData.qualifications)) {
        return {
          success: true,
          qualifications: rawData.qualifications.map((item: any) => this.normalizeQualification(item)),
          totalCount: rawData.totalCount || rawData.qualifications.length,
        };
      }

      // 成功フラグがfalseまたは存在しない場合
      if (rawData.success === false) {
        return {
          success: false,
          qualifications: [],
          totalCount: 0,
        };
      }

      // データ構造が予期せぬ形式の場合
      logger.warn('Unexpected response structure from external API', {
        hasSuccess: 'success' in rawData,
        hasQualifications: 'qualifications' in rawData,
        qualificationsType: typeof rawData.qualifications
      });

      return {
        success: false,
        qualifications: [],
        totalCount: 0,
      };

    } catch (error) {
      logger.error('Response normalization failed', {
        error: error instanceof Error ? error.message : String(error),
        rawDataType: typeof rawData
      });

      return {
        success: false,
        qualifications: [],
        totalCount: 0,
      };
    }
  }

  /**
   * 単一の資格データを正規化
   */
  private normalizeQualification(item: any): BlueLampQualification {
    return {
      id: item.id || item.qualification_id || `bl-${Date.now()}-${Math.random()}`,
      name: item.name || item.qualification_name || '',
      category: item.category || item.type || 'その他',
      issuer: item.issuer || item.issuingOrganization || item.issuing_organization || '',
      validityPeriod: (item.validityPeriod || item.validity_period) ? {
        years: Number(item.validityPeriod?.years || item.validity_period?.years || 0),
        description: String(item.validityPeriod?.description || item.validity_period?.description || '')
      } : { years: 0, description: '' },
      description: item.description || '',
    };
  }

  /**
   * 指定ミリ秒待機
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * HTTP通信ログを取得
   */
  getCommunicationLogs(): HttpCommunicationLog[] {
    return [...this.communicationLogs];
  }

  /**
   * 通信ログをクリア
   */
  clearCommunicationLogs(): void {
    this.communicationLogs.length = 0;
    logger.info('Communication logs cleared');
  }

  /**
   * 最後の通信のサマリーを取得
   */
  private getLastCommunicationSummary(): string {
    if (this.communicationLogs.length === 0) {
      return 'No communication logs available';
    }

    const lastLog = this.communicationLogs[this.communicationLogs.length - 1];
    if (!lastLog) {
      return 'No communication logs available';
    }
    return `${lastLog.method} ${lastLog.url} -> ${lastLog.responseStatus} (${lastLog.responseTime}ms)`;
  }

  /**
   * HTTP通信統計を取得
   */
  getCommunicationStats(): {
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    averageResponseTime: number;
    maxResponseTime: number;
    minResponseTime: number;
  } {
    if (this.communicationLogs.length === 0) {
      return {
        totalRequests: 0,
        successfulRequests: 0,
        failedRequests: 0,
        averageResponseTime: 0,
        maxResponseTime: 0,
        minResponseTime: 0
      };
    }

    const responseTimes = this.communicationLogs.map(log => log.responseTime);
    const successfulRequests = this.communicationLogs.filter(log => log.success).length;

    return {
      totalRequests: this.communicationLogs.length,
      successfulRequests,
      failedRequests: this.communicationLogs.length - successfulRequests,
      averageResponseTime: responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length,
      maxResponseTime: Math.max(...responseTimes),
      minResponseTime: Math.min(...responseTimes)
    };
  }

  /**
   * 特定のHTTPステータスコードの通信ログを取得
   */
  getLogsByStatusCode(statusCode: number): HttpCommunicationLog[] {
    return this.communicationLogs.filter(log => log.responseStatus === statusCode);
  }

  /**
   * 成功した通信ログのみを取得
   */
  getSuccessfulLogs(): HttpCommunicationLog[] {
    return this.communicationLogs.filter(log => log.success);
  }

  /**
   * 失敗した通信ログのみを取得
   */
  getFailedLogs(): HttpCommunicationLog[] {
    return this.communicationLogs.filter(log => !log.success);
  }

  /**
   * モック資格データを作成
   */
  static createMockQualification(data: {
    id: string;
    name: string;
    category: string;
    issuer?: string;
    validityPeriod?: { years: number; description: string };
  }): BlueLampQualification {
    return {
      id: data.id,
      name: data.name,
      category: data.category,
      issuer: data.issuer || 'テスト機関',
      validityPeriod: data.validityPeriod || { years: 0, description: '無期限' },
      description: `${data.name}のテスト用資格データ`,
    };
  }

  /**
   * モック検索レスポンスを設定（モックサーバーに送信）
   */
  static async setMockSearchResponse(response: BlueLampSearchResponse): Promise<void> {
    TestBlueLampService.mockSearchResponse = response;

    // モックサーバーに動的データを設定
    try {
      const mockServerUrl = process.env.BLUELAMP_API_ENDPOINT?.replace('/mock/bluelamp', '') || 'http://localhost:8722';

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);

      const fetchResponse = await fetch(`${mockServerUrl}/test/set-mock-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(response),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!fetchResponse.ok) {
        throw new Error(`Mock server responded with status ${fetchResponse.status}`);
      }

      const result = await fetchResponse.json();
      logger.info('Dynamic mock data set successfully', {
        qualificationCount: result.qualificationCount
      });

    } catch (error) {
      logger.warn('Failed to set dynamic mock data on server', {
        error: error instanceof Error ? error.message : String(error)
      });
      // フォールバックとして静的な設定は保持
    }
  }

  /**
   * モック検索レスポンスを取得
   */
  static getMockSearchResponse(): BlueLampSearchResponse | null {
    return TestBlueLampService.mockSearchResponse;
  }

  /**
   * モック設定をクリア
   */
  static clearMockData(): void {
    TestBlueLampService.mockSearchResponse = null;
  }
}

/**
 * テスト専用ブルーランプサービスインスタンス
 */
export const testBlueLampService = new TestBlueLampService();