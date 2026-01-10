import { FastifyRequest, FastifyReply } from 'fastify';
import { blueLampService } from '../services/bluelamp.service';
import { validateBlueLampSearchRequest } from '../validators/bluelamp.validator';
import { BlueLampSearchRequest, BlueLampSearchResponse, ApiResponse } from '../types';
import logger from '../lib/logger';

/**
 * ブルーランプ資格検索コントローラー
 */
export class BlueLampController {
  /**
   * ブルーランプ検索API
   */
  async search(
    request: FastifyRequest<{ Body: BlueLampSearchRequest }>,
    reply: FastifyReply
  ): Promise<void> {
    const startTime = Date.now();

    try {
      logger.info('BlueLamp search request received', {
        userAgent: request.headers['user-agent'],
        ip: request.ip,
        body: request.body
      });

      // 権限チェック（認証ミドルウェアで既に確認済み）
      const user = (request as any).user;
      if (!user) {
        logger.warn('Unauthenticated access attempt to BlueLamp search');
        return reply.status(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['未認証のアクセスです']
        } as ApiResponse<BlueLampSearchResponse>);
      }

      logger.info('Authenticated user accessing BlueLamp search', {
        employeeId: user.employee_id,
        company: user.company
      });

      // リクエストデータの検証
      const validation = validateBlueLampSearchRequest(request.body);
      if (!validation.isValid) {
        logger.warn('BlueLamp search validation failed', {
          errors: validation.errors,
          receivedData: request.body,
          user: user.employee_id
        });

        return reply.status(400).send({
          success: false,
          message: '入力データが無効です',
          errors: validation.errors
        } as ApiResponse<BlueLampSearchResponse>);
      }

      // ブルーランプ検索実行
      const searchResult = await blueLampService.searchQualifications(validation.data!);

      const duration = Date.now() - startTime;

      logger.info('BlueLamp search completed successfully', {
        searchQuery: validation.data!.searchQuery,
        resultCount: searchResult.qualifications.length,
        duration: `${duration}ms`,
        user: user.employee_id
      });

      return reply.status(200).send({
        success: true,
        data: searchResult,
        message: `${searchResult.qualifications.length}件の資格が見つかりました`
      } as ApiResponse<BlueLampSearchResponse>);

    } catch (error) {
      const duration = Date.now() - startTime;

      logger.error('BlueLamp search failed with error', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        duration: `${duration}ms`,
        user: (request as any).user?.employee_id
      });

      // セキュリティの観点から、内部エラーの詳細は隠す
      return reply.status(500).send({
        success: false,
        message: '検索処理中にエラーが発生しました。しばらくしてから再度お試しください。',
        errors: ['内部サーバーエラー']
      } as ApiResponse<BlueLampSearchResponse>);
    }
  }

  /**
   * キャッシュクリア（管理者専用）
   */
  async clearCache(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    try {
      logger.info('Cache clear request received');

      // 権限チェック - 管理者のみ
      const user = (request as any).user;
      if (!user || !user.is_admin) {
        logger.warn('Unauthorized cache clear attempt', {
          user: user?.employee_id || 'unknown'
        });

        return reply.status(403).send({
          success: false,
          message: '管理者権限が必要です',
          errors: ['権限不足']
        } as ApiResponse<any>);
      }

      // キャッシュクリア実行
      blueLampService.clearCache();

      logger.info('Cache cleared successfully', {
        admin: user.employee_id
      });

      return reply.status(200).send({
        success: true,
        message: 'キャッシュをクリアしました'
      } as ApiResponse<any>);

    } catch (error) {
      logger.error('Cache clear failed', {
        error: error instanceof Error ? error.message : String(error),
        user: (request as any).user?.employee_id
      });

      return reply.status(500).send({
        success: false,
        message: 'キャッシュクリア中にエラーが発生しました',
        errors: ['内部サーバーエラー']
      } as ApiResponse<any>);
    }
  }

  /**
   * キャッシュ統計情報取得（管理者専用）
   */
  async getCacheStats(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    try {
      logger.info('Cache stats request received');

      // 権限チェック - 管理者のみ
      const user = (request as any).user;
      if (!user || !user.is_admin) {
        logger.warn('Unauthorized cache stats attempt', {
          user: user?.employee_id || 'unknown'
        });

        return reply.status(403).send({
          success: false,
          message: '管理者権限が必要です',
          errors: ['権限不足']
        } as ApiResponse<any>);
      }

      // キャッシュ統計取得
      const stats = blueLampService.getCacheStats();

      logger.info('Cache stats retrieved successfully', {
        admin: user.employee_id,
        cacheSize: stats.size
      });

      return reply.status(200).send({
        success: true,
        data: stats,
        message: 'キャッシュ統計情報を取得しました'
      } as ApiResponse<typeof stats>);

    } catch (error) {
      logger.error('Cache stats retrieval failed', {
        error: error instanceof Error ? error.message : String(error),
        user: (request as any).user?.employee_id
      });

      return reply.status(500).send({
        success: false,
        message: '統計情報取得中にエラーが発生しました',
        errors: ['内部サーバーエラー']
      } as ApiResponse<any>);
    }
  }

  /**
   * ヘルスチェック（ブルーランプAPI接続確認）
   */
  async healthCheck(
    _request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    try {
      logger.info('BlueLamp health check request received');

      // 簡易的な接続テスト（空のクエリで検索）
      const testResult = await blueLampService.searchQualifications({
        searchQuery: 'test'
      });

      const status = testResult.success ? 'healthy' : 'unhealthy';

      logger.info('BlueLamp health check completed', {
        status,
        apiResponded: testResult.success
      });

      return reply.status(testResult.success ? 200 : 503).send({
        success: testResult.success,
        data: { status, timestamp: new Date().toISOString() },
        message: testResult.success ? 'ブルーランプAPIは正常に動作しています' : 'ブルーランプAPIに接続できません'
      } as ApiResponse<{ status: string; timestamp: string }>);

    } catch (error) {
      logger.error('BlueLamp health check failed', {
        error: error instanceof Error ? error.message : String(error)
      });

      return reply.status(503).send({
        success: false,
        data: { status: 'unhealthy', timestamp: new Date().toISOString() },
        message: 'ブルーランプAPIヘルスチェックでエラーが発生しました',
        errors: ['外部API接続エラー']
      } as ApiResponse<{ status: string; timestamp: string }>);
    }
  }
}

export const blueLampController = new BlueLampController();