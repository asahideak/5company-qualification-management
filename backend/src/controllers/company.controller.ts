import { FastifyRequest, FastifyReply } from 'fastify';
import { CompanyService } from '../services/company.service';
import { CompanyValidator } from '../validators/company.validator';
import { CompanyFilters } from '../models/company.model';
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
 * 会社コントローラー
 */
export class CompanyController {
  /**
   * GET /api/companies
   * 会社一覧取得（フィルター用データ）
   * - 認証済みユーザーのみアクセス可能
   */
  static async getCompanies(request: AuthenticatedRequest, reply: FastifyReply): Promise<void> {
    const tracker = new PerformanceTracker('CompanyController.getCompanies');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('会社一覧取得API呼び出し開始', {
        ip: request.ip,
        employee_id: request.user?.employee_id,
        is_admin: request.user?.is_admin,
        query_params: request.query,
        transaction_id: txnId,
      });

      // 1. 認証チェック
      if (!request.user) {
        logger.warn('未認証のアクセス', {
          ip: request.ip,
          transaction_id: txnId,
        });

        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証情報が無効です'],
        });
        return;
      }

      // 2. クエリパラメーターの処理
      const queryParams = request.query as any;
      let filters: CompanyFilters | undefined = undefined;

      if (queryParams.is_active !== undefined || queryParams.name_contains !== undefined) {
        const filterValidation = CompanyValidator.validateCompanyFilters(queryParams);
        if (!filterValidation.success) {
          logger.warn('フィルターバリデーション失敗', {
            errors: filterValidation.errors,
            employee_id: request.user.employee_id,
            transaction_id: txnId,
          });

          await reply.code(400).send({
            success: false,
            message: 'フィルターの形式が無効です',
            errors: filterValidation.errors,
          });
          return;
        }
        filters = filterValidation.data;
      }

      // 3. 会社一覧取得サービスの実行
      const result = await CompanyService.getCompanies(filters, request.user.is_admin);

      // 4. レスポンス送信
      const statusCode = result.success ? 200 : 400;
      await reply.code(statusCode).send(result);

      logger.info('会社一覧取得API呼び出し完了', {
        success: result.success,
        employee_id: request.user.employee_id,
        company_count: result.data?.length || 0,
        has_filters: !!filters,
        status_code: statusCode,
        transaction_id: txnId,
      });

      tracker.end({
        success: result.success,
        employee_id: request.user.employee_id,
        company_count: result.data?.length || 0,
        status_code: statusCode,
      });
    } catch (error) {
      logger.error('会社一覧取得APIエラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        ip: request.ip,
        employee_id: request.user?.employee_id,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: request.user?.employee_id,
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバーエラーが発生しました',
        errors: ['システムエラーが発生しました'],
      });
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * GET /api/companies/options
   * 会社オプション一覧取得（フロントエンド用）
   * - 認証済みユーザーのみアクセス可能
   */
  static async getCompanyOptions(request: AuthenticatedRequest, reply: FastifyReply): Promise<void> {
    const tracker = new PerformanceTracker('CompanyController.getCompanyOptions');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('会社オプション取得API呼び出し開始', {
        ip: request.ip,
        employee_id: request.user?.employee_id,
        transaction_id: txnId,
      });

      // 1. 認証チェック
      if (!request.user) {
        logger.warn('未認証のアクセス', {
          ip: request.ip,
          transaction_id: txnId,
        });

        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証情報が無効です'],
        });
        return;
      }

      // 2. 会社オプション取得サービスの実行
      const result = await CompanyService.getCompanyOptions();

      // 3. レスポンス送信
      const statusCode = result.success ? 200 : 400;
      await reply.code(statusCode).send(result);

      logger.info('会社オプション取得API呼び出し完了', {
        success: result.success,
        employee_id: request.user.employee_id,
        option_count: result.data?.length || 0,
        status_code: statusCode,
        transaction_id: txnId,
      });

      tracker.end({
        success: result.success,
        employee_id: request.user.employee_id,
        option_count: result.data?.length || 0,
        status_code: statusCode,
      });
    } catch (error) {
      logger.error('会社オプション取得APIエラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        ip: request.ip,
        employee_id: request.user?.employee_id,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: request.user?.employee_id,
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバーエラーが発生しました',
        errors: ['システムエラーが発生しました'],
      });
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * GET /api/companies/:id
   * 会社詳細取得
   * - 管理者のみアクセス可能
   */
  static async getCompanyById(request: AuthenticatedRequest, reply: FastifyReply): Promise<void> {
    const tracker = new PerformanceTracker('CompanyController.getCompanyById');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      const params = request.params as { id: string };
      const companyId = params.id;

      logger.info('会社詳細取得API呼び出し開始', {
        ip: request.ip,
        employee_id: request.user?.employee_id,
        is_admin: request.user?.is_admin,
        company_id: companyId,
        transaction_id: txnId,
      });

      // 1. 認証チェック
      if (!request.user) {
        logger.warn('未認証のアクセス', {
          ip: request.ip,
          company_id: companyId,
          transaction_id: txnId,
        });

        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証情報が無効です'],
        });
        return;
      }

      // 2. 会社詳細取得サービスの実行
      const result = await CompanyService.getCompanyById(companyId, request.user.is_admin);

      // 3. レスポンス送信
      const statusCode = result.success ? 200 : result.errors?.includes('管理者権限が必要です') ? 403 : 404;
      await reply.code(statusCode).send(result);

      logger.info('会社詳細取得API呼び出し完了', {
        success: result.success,
        employee_id: request.user.employee_id,
        company_id: companyId,
        found: !!result.data,
        status_code: statusCode,
        transaction_id: txnId,
      });

      tracker.end({
        success: result.success,
        employee_id: request.user.employee_id,
        company_id: companyId,
        status_code: statusCode,
      });
    } catch (error) {
      logger.error('会社詳細取得APIエラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        ip: request.ip,
        employee_id: request.user?.employee_id,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: request.user?.employee_id,
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバーエラーが発生しました',
        errors: ['システムエラーが発生しました'],
      });
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * POST /api/companies
   * 会社作成
   * - 管理者のみアクセス可能
   */
  static async createCompany(request: AuthenticatedRequest, reply: FastifyReply): Promise<void> {
    const tracker = new PerformanceTracker('CompanyController.createCompany');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('会社作成API呼び出し開始', {
        ip: request.ip,
        employee_id: request.user?.employee_id,
        is_admin: request.user?.is_admin,
        transaction_id: txnId,
      });

      // 1. 認証チェック
      if (!request.user) {
        logger.warn('未認証のアクセス', {
          ip: request.ip,
          transaction_id: txnId,
        });

        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証情報が無効です'],
        });
        return;
      }

      // 2. セキュリティチェック
      const securityCheck = CompanyValidator.detectMaliciousInput(request.body);
      if (!securityCheck.isSafe) {
        logger.warn('悪意のある入力検出', {
          issues: securityCheck.issues,
          ip: request.ip,
          employee_id: request.user.employee_id,
          transaction_id: txnId,
        });

        await reply.code(400).send({
          success: false,
          message: 'リクエストに不正な入力が含まれています',
          errors: securityCheck.issues,
        });
        return;
      }

      // 3. 入力データの前処理
      const preprocessedData = CompanyValidator.preprocessCompanyData(request.body);

      // 4. バリデーション実行
      const validation = CompanyValidator.validateCreateCompany(preprocessedData);
      if (!validation.success) {
        logger.warn('会社作成リクエストバリデーション失敗', {
          errors: validation.errors,
          employee_id: request.user.employee_id,
          transaction_id: txnId,
        });

        await reply.code(400).send({
          success: false,
          message: '入力データが無効です',
          errors: validation.errors,
        });
        return;
      }

      // 5. 会社作成サービスの実行
      const result = await CompanyService.createCompany(validation.data!, request.user.is_admin);

      // 6. レスポンス送信
      const statusCode = result.success ? 201 : result.errors?.includes('管理者権限が必要です') ? 403 : 400;
      await reply.code(statusCode).send(result);

      logger.info('会社作成API呼び出し完了', {
        success: result.success,
        employee_id: request.user.employee_id,
        company_name: validation.data?.name,
        status_code: statusCode,
        transaction_id: txnId,
      });

      tracker.end({
        success: result.success,
        employee_id: request.user.employee_id,
        company_name: validation.data?.name,
        status_code: statusCode,
      });
    } catch (error) {
      logger.error('会社作成APIエラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        ip: request.ip,
        employee_id: request.user?.employee_id,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: request.user?.employee_id,
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバーエラーが発生しました',
        errors: ['システムエラーが発生しました'],
      });
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * PUT /api/companies/:id
   * 会社更新
   * - 管理者のみアクセス可能
   */
  static async updateCompany(request: AuthenticatedRequest, reply: FastifyReply): Promise<void> {
    const tracker = new PerformanceTracker('CompanyController.updateCompany');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      const params = request.params as { id: string };
      const companyId = params.id;

      logger.info('会社更新API呼び出し開始', {
        ip: request.ip,
        employee_id: request.user?.employee_id,
        is_admin: request.user?.is_admin,
        company_id: companyId,
        transaction_id: txnId,
      });

      // 1. 認証チェック
      if (!request.user) {
        logger.warn('未認証のアクセス', {
          ip: request.ip,
          company_id: companyId,
          transaction_id: txnId,
        });

        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証情報が無効です'],
        });
        return;
      }

      // 2. セキュリティチェック
      const securityCheck = CompanyValidator.detectMaliciousInput(request.body);
      if (!securityCheck.isSafe) {
        logger.warn('悪意のある入力検出', {
          issues: securityCheck.issues,
          ip: request.ip,
          employee_id: request.user.employee_id,
          company_id: companyId,
          transaction_id: txnId,
        });

        await reply.code(400).send({
          success: false,
          message: 'リクエストに不正な入力が含まれています',
          errors: securityCheck.issues,
        });
        return;
      }

      // 3. 入力データの前処理
      const preprocessedData = CompanyValidator.preprocessCompanyData(request.body);

      // 4. バリデーション実行
      const validation = CompanyValidator.validateUpdateCompany(preprocessedData);
      if (!validation.success) {
        logger.warn('会社更新リクエストバリデーション失敗', {
          errors: validation.errors,
          employee_id: request.user.employee_id,
          company_id: companyId,
          transaction_id: txnId,
        });

        await reply.code(400).send({
          success: false,
          message: '入力データが無効です',
          errors: validation.errors,
        });
        return;
      }

      // 5. 会社更新サービスの実行
      const result = await CompanyService.updateCompany(companyId, validation.data!, request.user.is_admin);

      // 6. レスポンス送信
      const statusCode = result.success ? 200 : result.errors?.includes('管理者権限が必要です') ? 403 : 404;
      await reply.code(statusCode).send(result);

      logger.info('会社更新API呼び出し完了', {
        success: result.success,
        employee_id: request.user.employee_id,
        company_id: companyId,
        status_code: statusCode,
        transaction_id: txnId,
      });

      tracker.end({
        success: result.success,
        employee_id: request.user.employee_id,
        company_id: companyId,
        status_code: statusCode,
      });
    } catch (error) {
      logger.error('会社更新APIエラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        ip: request.ip,
        employee_id: request.user?.employee_id,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: request.user?.employee_id,
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバーエラーが発生しました',
        errors: ['システムエラーが発生しました'],
      });
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * DELETE /api/companies/:id
   * 会社削除
   * - 管理者のみアクセス可能
   */
  static async deleteCompany(request: AuthenticatedRequest, reply: FastifyReply): Promise<void> {
    const tracker = new PerformanceTracker('CompanyController.deleteCompany');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      const params = request.params as { id: string };
      const companyId = params.id;

      logger.info('会社削除API呼び出し開始', {
        ip: request.ip,
        employee_id: request.user?.employee_id,
        is_admin: request.user?.is_admin,
        company_id: companyId,
        transaction_id: txnId,
      });

      // 1. 認証チェック
      if (!request.user) {
        logger.warn('未認証のアクセス', {
          ip: request.ip,
          company_id: companyId,
          transaction_id: txnId,
        });

        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証情報が無効です'],
        });
        return;
      }

      // 2. 会社削除サービスの実行
      const result = await CompanyService.deleteCompany(companyId, request.user.is_admin);

      // 3. レスポンス送信
      const statusCode = result.success ? 200 : result.errors?.includes('管理者権限が必要です') ? 403 : 404;
      await reply.code(statusCode).send(result);

      logger.info('会社削除API呼び出し完了', {
        success: result.success,
        employee_id: request.user.employee_id,
        company_id: companyId,
        status_code: statusCode,
        transaction_id: txnId,
      });

      tracker.end({
        success: result.success,
        employee_id: request.user.employee_id,
        company_id: companyId,
        status_code: statusCode,
      });
    } catch (error) {
      logger.error('会社削除APIエラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        ip: request.ip,
        employee_id: request.user?.employee_id,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: request.user?.employee_id,
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバーエラーが発生しました',
        errors: ['システムエラーが発生しました'],
      });
    } finally {
      transactionContext.current = null;
    }
  }
}