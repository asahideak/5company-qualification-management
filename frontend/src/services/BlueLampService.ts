import {
  API_PATHS,
  BlueLampSearchRequest,
  BlueLampSearchResponse,
  ApiResponse
} from '@/types';
import { authClient } from '@/lib/authClient';
import { logger } from '@/lib/logger';

/**
 * ブルーランプ検索APIサービス
 * 実API統合版
 */
export class BlueLampService {
  /**
   * ブルーランプ検索API呼び出し
   */
  async searchQualifications(request: BlueLampSearchRequest): Promise<BlueLampSearchResponse> {
    const startTime = Date.now();

    try {
      logger.debug('Calling BlueLamp search API', {
        query: request.searchQuery,
        endpoint: API_PATHS.BLUELAMP.SEARCH
      });

      const httpResponse = await authClient.post(
        API_PATHS.BLUELAMP.SEARCH,
        request
      );

      if (!httpResponse.ok) {
        throw new Error(`HTTP ${httpResponse.status}: ${httpResponse.statusText}`);
      }

      // APIレスポンスのparseを安全に行う
      let response: any;
      try {
        response = await httpResponse.json();
      } catch (parseError) {
        logger.error('Failed to parse API response as JSON', parseError);
        throw new Error('Invalid JSON response from API');
      }

      const searchTime = (Date.now() - startTime) / 1000;

      // デバッグ: 生のレスポンスの詳細ログ出力
      console.log('🔍 Raw HTTP response JSON:', response);
      console.log('🔍 Response type:', typeof response);
      console.log('🔍 Response keys:', response ? Object.keys(response) : 'null');

      // APIレスポンス形式の検証
      if (!response || typeof response !== 'object') {
        logger.error('Invalid response format from API', { response });
        return {
          success: false,
          qualifications: [],
          totalCount: 0,
          searchTime,
          fallbackUsed: true
        };
      }

      // APIレスポンス形式: {"success":true,"data":{"success":true,"qualifications":[...]},"message":"..."}
      if (response.success === true && response.data) {
        const actualData = response.data;

        // 内側のsuccessもチェック（二重success構造対応）
        if (actualData.success === false) {
          logger.error('BlueLamp search API inner data returned error', {
            innerSuccess: actualData.success,
            outerSuccess: response.success,
            message: response.message
          });

          return {
            success: false,
            qualifications: [],
            totalCount: 0,
            searchTime,
            fallbackUsed: true
          };
        }

        logger.info('BlueLamp search API call successful', {
          resultCount: actualData.qualifications?.length || 0,
          searchTime: `${searchTime}s`,
          query: request.searchQuery,
          outerSuccess: response.success,
          innerSuccess: actualData.success,
          message: response.message
        });

        // 成功レスポンスを返す
        return {
          success: true,
          qualifications: actualData.qualifications || [],
          totalCount: actualData.totalCount || 0,
          searchTime,
          fallbackUsed: false
        };

      } else {
        // APIエラーレスポンスの場合
        logger.error('BlueLamp search API returned error', {
          success: response.success,
          message: response.message,
          errors: response.errors
        });

        return {
          success: false,
          qualifications: [],
          totalCount: 0,
          searchTime,
          fallbackUsed: true
        };
      }

    } catch (error) {
      const searchTime = (Date.now() - startTime) / 1000;
      const errorMessage = error instanceof Error ? error.message : String(error);

      logger.error('BlueLamp search API call failed', {
        error: errorMessage,
        searchTime: `${searchTime}s`,
        query: request.searchQuery,
        endpoint: API_PATHS.BLUELAMP.SEARCH
      });

      // エラー時のフォールバック対応
      return {
        success: false,
        qualifications: [],
        totalCount: 0,
        searchTime,
        fallbackUsed: true
      };
    }
  }

  /**
   * ブルーランプAPI ヘルスチェック
   */
  async healthCheck(): Promise<{ status: 'healthy' | 'unhealthy'; timestamp: string }> {
    try {
      logger.debug('Checking BlueLamp API health');

      const httpResponse = await authClient.get('/api/bluelamp/health');

      if (!httpResponse.ok) {
        throw new Error(`HTTP ${httpResponse.status}: ${httpResponse.statusText}`);
      }

      const response: ApiResponse<{ status: string; timestamp: string }> = await httpResponse.json();

      const result = {
        status: response.success ? 'healthy' as const : 'unhealthy' as const,
        timestamp: response.data?.timestamp || new Date().toISOString()
      };

      logger.info('BlueLamp health check completed', result);

      return result;

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);

      logger.error('BlueLamp health check failed', {
        error: errorMessage
      });

      return {
        status: 'unhealthy',
        timestamp: new Date().toISOString()
      };
    }
  }
}

// シングルトンインスタンス
export const blueLampService = new BlueLampService();