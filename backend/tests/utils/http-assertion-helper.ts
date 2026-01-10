/**
 * HTTP通信検証ヘルパー
 * 実際のHTTP通信の成功を厳密にアサートする
 */
import { TestBlueLampService, HttpCommunicationLog } from './test-bluelamp-service';
import logger from '../../src/lib/logger';

export interface HttpAssertionOptions {
  minResponseTime?: number;
  maxResponseTime?: number;
  expectedStatusCode?: number;
  requiredHeaders?: string[];
  minimumDataSize?: number;
  validateJsonResponse?: boolean;
}

export class HttpAssertionHelper {
  private testService: TestBlueLampService;

  constructor(testService: TestBlueLampService) {
    this.testService = testService;
  }

  /**
   * JSONレスポンスをパースする静的メソッド
   */
  static parseJsonResponse(response: any): any {
    if (!response.payload) {
      throw new Error('Response has no payload');
    }

    try {
      return JSON.parse(response.payload);
    } catch (error) {
      throw new Error(`Failed to parse JSON response: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  /**
   * HTTP通信が実際に行われたことを検証
   */
  assertHttpCommunicationOccurred(): void {
    const logs = this.testService.getCommunicationLogs();

    if (logs.length === 0) {
      throw new Error(`
🚨 NO HTTP COMMUNICATION DETECTED 🚨

Expected: At least one HTTP request/response
Actual: No communication logs found

This indicates the test is not actually making external HTTP calls.
Verify that the service is configured to use real HTTP endpoints.
      `.trim());
    }

    logger.info('HTTP communication verified', {
      communicationCount: logs.length
    });
  }

  /**
   * 最新のHTTP通信が成功したことを検証
   */
  assertLastHttpCommunicationSuccessful(options: HttpAssertionOptions = {}): void {
    const logs = this.testService.getCommunicationLogs();

    if (logs.length === 0) {
      throw new Error('No HTTP communications to verify');
    }

    const lastLog = logs[logs.length - 1];
    if (!lastLog) {
      throw new Error('No valid communication log found');
    }
    this.assertSingleCommunicationSuccessful(lastLog, options);
  }

  /**
   * 全てのHTTP通信が成功したことを検証
   */
  assertAllHttpCommunicationsSuccessful(options: HttpAssertionOptions = {}): void {
    const logs = this.testService.getCommunicationLogs();

    if (logs.length === 0) {
      throw new Error('No HTTP communications to verify');
    }

    const failedLogs = logs.filter(log => !log.success);

    if (failedLogs.length > 0) {
      const failureDetails = failedLogs.map(log =>
        `${log.method} ${log.url} -> ${log.responseStatus} (${log.errorMessage || 'Unknown error'})`
      ).join('\n');

      throw new Error(`
🚨 HTTP COMMUNICATION FAILURES DETECTED 🚨

Failed communications: ${failedLogs.length}/${logs.length}

Details:
${failureDetails}

All HTTP communications must succeed for test validity.
      `.trim());
    }

    // 各通信の詳細検証
    logs.forEach((log, index) => {
      try {
        this.assertSingleCommunicationSuccessful(log, options);
      } catch (error) {
        throw new Error(`HTTP communication #${index + 1} failed validation: ${error instanceof Error ? error.message : String(error)}`);
      }
    });

    logger.info('All HTTP communications verified successfully', {
      totalCommunications: logs.length
    });
  }

  /**
   * 単一のHTTP通信を検証
   */
  private assertSingleCommunicationSuccessful(log: HttpCommunicationLog, options: HttpAssertionOptions): void {
    // 基本的な成功検証
    if (!log.success) {
      throw new Error(`
🚨 HTTP COMMUNICATION FAILED 🚨

URL: ${log.url}
Method: ${log.method}
Status: ${log.responseStatus}
Error: ${log.errorMessage || 'Unknown error'}
Response time: ${log.responseTime}ms

Request headers: ${JSON.stringify(log.requestHeaders, null, 2)}
Response body: ${log.responseBody.substring(0, 200)}...
      `.trim());
    }

    // HTTPステータスコード検証
    const expectedStatus = options.expectedStatusCode || 200;
    if (log.responseStatus !== expectedStatus) {
      throw new Error(`Expected status ${expectedStatus}, but got ${log.responseStatus}`);
    }

    // レスポンスタイム検証
    if (options.minResponseTime && log.responseTime < options.minResponseTime) {
      throw new Error(`Response time ${log.responseTime}ms is below minimum ${options.minResponseTime}ms`);
    }

    if (options.maxResponseTime && log.responseTime > options.maxResponseTime) {
      throw new Error(`Response time ${log.responseTime}ms exceeds maximum ${options.maxResponseTime}ms`);
    }

    // 必須ヘッダー検証
    if (options.requiredHeaders) {
      const missingHeaders = options.requiredHeaders.filter(
        header => !(header.toLowerCase() in Object.keys(log.responseHeaders).map(h => h.toLowerCase()))
      );

      if (missingHeaders.length > 0) {
        throw new Error(`Missing required response headers: ${missingHeaders.join(', ')}`);
      }
    }

    // レスポンスボディサイズ検証
    if (options.minimumDataSize && log.responseBody.length < options.minimumDataSize) {
      throw new Error(`Response body size ${log.responseBody.length} bytes is below minimum ${options.minimumDataSize} bytes`);
    }

    // JSON形式検証
    if (options.validateJsonResponse) {
      try {
        JSON.parse(log.responseBody);
      } catch (error) {
        throw new Error(`Invalid JSON response: ${error instanceof Error ? error.message : String(error)}`);
      }
    }
  }

  /**
   * HTTP通信統計を検証
   */
  assertHttpCommunicationStats(expectedStats: {
    minimumRequests?: number;
    maximumRequests?: number;
    expectedSuccessRate?: number;
    maxAverageResponseTime?: number;
  }): void {
    const stats = this.testService.getCommunicationStats();

    if (expectedStats.minimumRequests && stats.totalRequests < expectedStats.minimumRequests) {
      throw new Error(`Expected at least ${expectedStats.minimumRequests} requests, but got ${stats.totalRequests}`);
    }

    if (expectedStats.maximumRequests && stats.totalRequests > expectedStats.maximumRequests) {
      throw new Error(`Expected at most ${expectedStats.maximumRequests} requests, but got ${stats.totalRequests}`);
    }

    if (expectedStats.expectedSuccessRate) {
      const actualSuccessRate = stats.totalRequests > 0 ? stats.successfulRequests / stats.totalRequests : 0;
      if (actualSuccessRate < expectedStats.expectedSuccessRate) {
        throw new Error(`Expected success rate >= ${expectedStats.expectedSuccessRate}, but got ${actualSuccessRate}`);
      }
    }

    if (expectedStats.maxAverageResponseTime && stats.averageResponseTime > expectedStats.maxAverageResponseTime) {
      throw new Error(`Average response time ${stats.averageResponseTime}ms exceeds limit ${expectedStats.maxAverageResponseTime}ms`);
    }

    logger.info('HTTP communication statistics verified', stats);
  }

  /**
   * 実データ検証（モックではない実際のデータ応答）
   */
  assertRealDataResponse(): void {
    const logs = this.testService.getSuccessfulLogs();

    if (logs.length === 0) {
      throw new Error('No successful HTTP communications to verify');
    }

    logs.forEach((log, index) => {
      try {
        const responseData = JSON.parse(log.responseBody);

        // モックデータの特徴を検出
        if (this.detectMockDataPatterns(responseData)) {
          throw new Error(`
🚨 MOCK DATA DETECTED IN RESPONSE 🚨

HTTP communication #${index + 1} appears to be returning mock data.
This test requires real external API responses.

Response patterns that indicate mock data:
- Static hardcoded qualification lists
- Predictable IDs or names
- Test-specific data patterns

URL: ${log.url}
Response preview: ${JSON.stringify(responseData, null, 2).substring(0, 300)}...
          `.trim());
        }

        // 実データの特徴を検証
        this.validateRealDataCharacteristics(responseData);

      } catch (parseError) {
        throw new Error(`Failed to parse response body for real data verification: ${parseError instanceof Error ? parseError.message : String(parseError)}`);
      }
    });

    logger.info('Real data response verified', {
      verifiedResponses: logs.length
    });
  }

  /**
   * モックデータパターンの検出
   */
  private detectMockDataPatterns(data: any): boolean {
    // 明らかなモックデータパターン
    const mockIndicators = [
      'test',
      'mock',
      'dummy',
      'sample',
      'fake',
      'example'
    ];

    const dataString = JSON.stringify(data).toLowerCase();

    // モックデータの典型的パターンをチェック
    return mockIndicators.some(indicator => dataString.includes(indicator)) ||
           this.hasStaticTestData(data);
  }

  /**
   * 静的テストデータの検出
   */
  private hasStaticTestData(data: any): boolean {
    if (data.qualifications && Array.isArray(data.qualifications)) {
      // 同じIDパターンや名前パターンの検出
      const ids = data.qualifications.map((q: any) => q.id || '');
      const names = data.qualifications.map((q: any) => q.name || '');

      // 連番IDや同じプレフィックスの検出
      const hasSequentialIds = ids.some((id: string) => id.includes('local-') || id.match(/^(test|mock)-\d+$/));
      const hasSimilarNames = names.length > 1 && names.every((name: string) => name.includes('基本情報') || name.includes('応用情報'));

      return hasSequentialIds || hasSimilarNames;
    }

    return false;
  }

  /**
   * 実データの特徴検証
   */
  private validateRealDataCharacteristics(data: any): void {
    if (!data.success) {
      throw new Error('Response indicates API failure');
    }

    if (!Array.isArray(data.qualifications)) {
      throw new Error('Response does not contain qualifications array');
    }

    // 実データの期待される特徴
    if (data.qualifications.length > 0) {
      const firstQual = data.qualifications[0];

      if (!firstQual.id || !firstQual.name || !firstQual.category) {
        throw new Error('Qualification data is missing required fields');
      }

      // IDが実際のデータらしいパターンかチェック
      if (firstQual.id.toString().startsWith('local-') || firstQual.id.toString().startsWith('test-')) {
        throw new Error(`Qualification ID "${firstQual.id}" appears to be mock data`);
      }
    }
  }

  /**
   * 通信ログの詳細レポートを生成
   */
  generateCommunicationReport(): string {
    const logs = this.testService.getCommunicationLogs();
    const stats = this.testService.getCommunicationStats();

    const report = `
HTTP COMMUNICATION REPORT
========================

Summary:
- Total requests: ${stats.totalRequests}
- Successful requests: ${stats.successfulRequests}
- Failed requests: ${stats.failedRequests}
- Success rate: ${((stats.successfulRequests / Math.max(stats.totalRequests, 1)) * 100).toFixed(2)}%
- Average response time: ${stats.averageResponseTime.toFixed(2)}ms
- Min response time: ${stats.minResponseTime}ms
- Max response time: ${stats.maxResponseTime}ms

Detailed Logs:
${logs.map((log, i) => `
${i + 1}. ${log.method} ${log.url}
   Status: ${log.responseStatus}
   Success: ${log.success}
   Response time: ${log.responseTime}ms
   Timestamp: ${new Date(log.timestamp).toISOString()}
   Request headers: ${Object.keys(log.requestHeaders).length} headers
   Response body size: ${log.responseBody.length} bytes
   ${log.errorMessage ? `Error: ${log.errorMessage}` : ''}
`).join('')}
    `.trim();

    return report;
  }
}

/**
 * テスト用HTTPアサーションヘルパーファクトリー
 */
export function createHttpAssertionHelper(testService: TestBlueLampService): HttpAssertionHelper {
  return new HttpAssertionHelper(testService);
}