import { FastifyRequest, FastifyReply } from 'fastify';
import { AuthService } from '../services/auth.service';
import { AuthValidator } from '../validators/auth.validator';
import logger, { transactionContext, PerformanceTracker } from '../lib/logger';

interface AuthenticatedRequest extends FastifyRequest {
  user?: {
    employee_id: string;
    name: string;
    company: string;
    department: string;
    is_admin: boolean;
    permissions: string[];
  };
}

/**
 * 認証コントローラー
 */
export class AuthController {
  /**
   * POST /api/auth/login
   * ログイン処理
   */
  static async login(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const tracker = new PerformanceTracker('AuthController.login');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('ログインAPI呼び出し開始', {
        ip: request.ip,
        userAgent: request.headers['user-agent'],
        transaction_id: txnId,
      });

      // 1. セキュリティチェック
      const securityCheck = AuthValidator.detectMaliciousInput(request.body);
      if (!securityCheck.isSafe) {
        logger.warn('悪意のある入力検出', {
          issues: securityCheck.issues,
          ip: request.ip,
          transaction_id: txnId,
        });

        await reply.code(400).send({
          success: false,
          message: 'リクエストに不正な入力が含まれています',
          errors: securityCheck.issues,
        });
        return;
      }

      // 2. 入力データの前処理
      const preprocessedData = AuthValidator.preprocessLoginData(request.body);

      // 3. バリデーション実行
      const validation = AuthValidator.validateLoginRequest(preprocessedData);
      if (!validation.success) {
        logger.warn('ログインリクエストバリデーション失敗', {
          errors: validation.errors,
          ip: request.ip,
          transaction_id: txnId,
        });

        await reply.code(400).send({
          success: false,
          message: '入力データが無効です',
          errors: validation.errors,
        });
        return;
      }

      // 4. 認証サービスの実行
      const result = await AuthService.login(validation.data!);

      // 5. レスポンスの送信
      const statusCode = result.success ? 200 : 400;
      await reply.code(statusCode).send(result);

      logger.info('ログインAPI呼び出し完了', {
        success: result.success,
        employee_id: validation.data?.employee_id,
        status_code: statusCode,
        transaction_id: txnId,
      });

      tracker.end({
        success: result.success,
        employee_id: validation.data?.employee_id,
        status_code: statusCode,
      });
    } catch (error) {
      logger.error('ログインAPIエラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        ip: request.ip,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        ip: request.ip,
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバー内部エラーが発生しました',
        errors: ['ログイン処理中にエラーが発生しました'],
      });
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * GET /api/auth/me
   * 現在のユーザー情報取得
   */
  static async getCurrentUser(request: AuthenticatedRequest, reply: FastifyReply): Promise<void> {
    const tracker = new PerformanceTracker('AuthController.getCurrentUser');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      if (!request.user) {
        logger.warn('認証情報が見つかりません', {
          ip: request.ip,
          transaction_id: txnId,
        });

        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証トークンが無効です'],
        });
        return;
      }

      logger.debug('ユーザー情報取得API呼び出し開始', {
        employee_id: request.user.employee_id,
        ip: request.ip,
        transaction_id: txnId,
      });

      // 認証サービスの実行
      const result = await AuthService.getCurrentUser(request.user.employee_id);

      // レスポンスの送信
      const statusCode = result.success ? 200 : 404;
      await reply.code(statusCode).send(result);

      logger.debug('ユーザー情報取得API呼び出し完了', {
        success: result.success,
        employee_id: request.user.employee_id,
        status_code: statusCode,
        transaction_id: txnId,
      });

      tracker.end({
        success: result.success,
        employee_id: request.user.employee_id,
        status_code: statusCode,
      });
    } catch (error) {
      logger.error('ユーザー情報取得APIエラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        employee_id: request.user?.employee_id,
        ip: request.ip,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: request.user?.employee_id,
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバー内部エラーが発生しました',
        errors: ['ユーザー情報の取得中にエラーが発生しました'],
      });
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * POST /api/auth/refresh
   * リフレッシュトークン処理
   */
  static async refreshToken(request: FastifyRequest, reply: FastifyReply): Promise<void> {
    const tracker = new PerformanceTracker('AuthController.refreshToken');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.debug('リフレッシュトークンAPI呼び出し開始', {
        ip: request.ip,
        transaction_id: txnId,
      });

      // 1. セキュリティチェック
      const securityCheck = AuthValidator.detectMaliciousInput(request.body);
      if (!securityCheck.isSafe) {
        logger.warn('悪意のある入力検出（リフレッシュトークン）', {
          issues: securityCheck.issues,
          ip: request.ip,
          transaction_id: txnId,
        });

        await reply.code(400).send({
          success: false,
          message: 'リクエストに不正な入力が含まれています',
          errors: securityCheck.issues,
        });
        return;
      }

      // 2. バリデーション実行
      const validation = AuthValidator.validateRefreshTokenRequest(request.body);
      if (!validation.success) {
        logger.warn('リフレッシュトークンリクエストバリデーション失敗', {
          errors: validation.errors,
          ip: request.ip,
          transaction_id: txnId,
        });

        await reply.code(400).send({
          success: false,
          message: '入力データが無効です',
          errors: validation.errors,
        });
        return;
      }

      // 3. 認証サービスの実行
      const result = await AuthService.refreshToken(validation.data!);

      // 4. レスポンスの送信
      const statusCode = result.success ? 200 : 401;
      await reply.code(statusCode).send(result);

      logger.debug('リフレッシュトークンAPI呼び出し完了', {
        success: result.success,
        status_code: statusCode,
        transaction_id: txnId,
      });

      tracker.end({
        success: result.success,
        status_code: statusCode,
      });
    } catch (error) {
      logger.error('リフレッシュトークンAPIエラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        ip: request.ip,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバー内部エラーが発生しました',
        errors: ['トークン更新中にエラーが発生しました'],
      });
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * POST /api/auth/logout
   * ログアウト処理
   */
  static async logout(request: AuthenticatedRequest, reply: FastifyReply): Promise<void> {
    const tracker = new PerformanceTracker('AuthController.logout');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      if (!request.user) {
        logger.warn('認証情報が見つかりません（ログアウト）', {
          ip: request.ip,
          transaction_id: txnId,
        });

        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証トークンが無効です'],
        });
        return;
      }

      logger.info('ログアウトAPI呼び出し開始', {
        employee_id: request.user.employee_id,
        ip: request.ip,
        transaction_id: txnId,
      });

      // 認証サービスの実行
      const result = await AuthService.logout(request.user.employee_id);

      // レスポンスの送信
      const statusCode = result.success ? 200 : 500;
      await reply.code(statusCode).send(result);

      logger.info('ログアウトAPI呼び出し完了', {
        success: result.success,
        employee_id: request.user.employee_id,
        status_code: statusCode,
        transaction_id: txnId,
      });

      tracker.end({
        success: result.success,
        employee_id: request.user.employee_id,
        status_code: statusCode,
      });
    } catch (error) {
      logger.error('ログアウトAPIエラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        employee_id: request.user?.employee_id,
        ip: request.ip,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: request.user?.employee_id,
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバー内部エラーが発生しました',
        errors: ['ログアウト処理中にエラーが発生しました'],
      });
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * GET /api/health
   * ヘルスチェック
   */
  static async healthCheck(_request: FastifyRequest, reply: FastifyReply): Promise<void> {
    try {
      const dbStatus = await AuthService.healthCheck();

      const response = {
        status: 'ok',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        database: dbStatus,
        environment: process.env.NODE_ENV || 'unknown',
        version: process.env.npm_package_version || '1.0.0',
      };

      await reply.send(response);
    } catch (error) {
      logger.error('ヘルスチェックエラー', {
        error: error instanceof Error ? error.message : String(error),
      });

      await reply.code(503).send({
        status: 'error',
        timestamp: new Date().toISOString(),
        message: 'Service unavailable',
      });
    }
  }
}