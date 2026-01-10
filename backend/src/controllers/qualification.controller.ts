import { FastifyRequest, FastifyReply } from 'fastify';
import type {
  QualificationRegistrationRequest,
  ApiResponse,
  QualificationListResponse,
  QualificationStatistics
} from '../types/index';
import {
  qualificationListSchema,
  csvExportSchema
} from '../validators/qualification.validator';
import QualificationService from '../services/qualification.service';
import { database } from '../lib/database';
import logger, { transactionContext } from '../lib/logger';

// 認証されたリクエスト型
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
 * 資格コントローラークラス
 */
export class QualificationController {
  private qualificationService: QualificationService;

  constructor() {
    this.qualificationService = new QualificationService(null as any);
    this.initializeService();
  }

  private async initializeService(): Promise<void> {
    const prisma = await database.initialize();
    this.qualificationService = new QualificationService(prisma);
  }

  /**
   * 資格登録エンドポイント
   * POST /api/qualifications
   */
  async registerQualification(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ): Promise<void> {
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('Qualification registration request received', {
        employee_id: request.user?.employee_id,
        transaction_id: txnId,
        ip: request.ip,
        userAgent: request.headers['user-agent']
      });

      // 認証チェック（ミドルウェアで確認済みだが念のため）
      if (!request.user) {
        logger.warn('Unauthenticated request in qualification controller', { transaction_id: txnId });
        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証トークンが無効です']
        } satisfies ApiResponse<never>);
        return;
      }

      // リクエストボディの型チェック
      const requestBody = request.body as unknown;
      if (
        !requestBody ||
        typeof requestBody !== 'object' ||
        !('qualificationId' in requestBody) ||
        !('acquisitionDate' in requestBody)
      ) {
        logger.warn('Invalid request body for qualification registration', {
          transaction_id: txnId,
          employee_id: request.user.employee_id
        });
        await reply.code(400).send({
          success: false,
          message: 'リクエストボディが不正です',
          errors: ['qualificationId と acquisitionDate は必須です']
        } satisfies ApiResponse<never>);
        return;
      }

      const registrationData = requestBody as QualificationRegistrationRequest;

      // 社員IDの整合性チェック（登録者は自分の資格のみ登録可能、管理者は例外）
      if (!request.user.is_admin && registrationData.employeeId !== request.user.employee_id) {
        logger.warn('Employee ID mismatch in qualification registration', {
          transaction_id: txnId,
          authenticated_employee_id: request.user.employee_id,
          request_employee_id: registrationData.employeeId,
          is_admin: request.user.is_admin
        });
        await reply.code(403).send({
          success: false,
          message: '他の社員の資格を登録する権限がありません',
          errors: ['自分の資格のみ登録可能です']
        } satisfies ApiResponse<never>);
        return;
      }

      // ブルーランプ資格情報の取得（検索クエリが必要）
      const searchQuery = (request.query as any)?.searchQuery || registrationData.qualificationId;

      let blueLampQualification;
      try {
        blueLampQualification = await this.qualificationService.getBlueLampQualificationById(
          registrationData.qualificationId,
          searchQuery
        );
      } catch (error) {
        logger.error('Failed to fetch BlueLamp qualification data', {
          transaction_id: txnId,
          qualification_id: registrationData.qualificationId,
          search_query: searchQuery,
          error: error instanceof Error ? error.message : 'Unknown error'
        });
        await reply.code(400).send({
          success: false,
          message: 'ブルーランプ資格データの取得に失敗しました',
          errors: [error instanceof Error ? error.message : '外部システムエラー']
        } satisfies ApiResponse<never>);
        return;
      }

      // 資格登録処理の実行
      try {
        const registrationResult = await this.qualificationService.registerQualification(
          registrationData,
          blueLampQualification
        );

        const response = QualificationService.convertToApiResponse(registrationResult);

        logger.info('Qualification registration completed successfully', {
          transaction_id: txnId,
          qualification_id: response.qualificationId,
          employee_id: registrationData.employeeId,
          has_warnings: (registrationResult.warnings?.length ?? 0) > 0
        });

        await reply.code(201).send(response);
        return;

      } catch (registrationError) {
        logger.error('Qualification registration failed', {
          transaction_id: txnId,
          employee_id: registrationData.employeeId,
          qualification_id: registrationData.qualificationId,
          error: registrationError instanceof Error ? registrationError.message : 'Unknown error'
        });

        const errorResponse = QualificationService.convertErrorToApiResponse(
          registrationError instanceof Error ? registrationError : new Error('登録処理中にエラーが発生しました')
        );

        await reply.code(400).send(errorResponse);
        return;
      }

    } catch (error) {
      logger.error('Qualification controller error', {
        transaction_id: txnId,
        employee_id: request.user?.employee_id,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバー内部エラーが発生しました',
        errors: ['システムエラーが発生しました。しばらく時間をおいて再試行してください。']
      } satisfies ApiResponse<never>);
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 社員の資格一覧取得エンドポイント
   * GET /api/qualifications?employeeId={employeeId}
   */
  async getEmployeeQualifications(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ): Promise<void> {
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('Get employee qualifications request received', {
        employee_id: request.user?.employee_id,
        transaction_id: txnId
      });

      // 認証チェック
      if (!request.user) {
        logger.warn('Unauthenticated request in get qualifications', { transaction_id: txnId });
        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証トークンが無効です']
        } satisfies ApiResponse<never>);
        return;
      }

      // クエリパラメータから社員IDを取得
      const queryParams = request.query as { employeeId?: string };
      const targetEmployeeId = queryParams.employeeId || request.user.employee_id;

      // 権限チェック（自分の資格のみ閲覧可能、管理者は例外）
      if (!request.user.is_admin && targetEmployeeId !== request.user.employee_id) {
        logger.warn('Unauthorized access to other employee qualifications', {
          transaction_id: txnId,
          authenticated_employee_id: request.user.employee_id,
          target_employee_id: targetEmployeeId,
          is_admin: request.user.is_admin
        });
        await reply.code(403).send({
          success: false,
          message: '他の社員の資格を閲覧する権限がありません',
          errors: ['自分の資格のみ閲覧可能です']
        } satisfies ApiResponse<never>);
        return;
      }

      // 資格一覧の取得
      try {
        const qualifications = await this.qualificationService.getEmployeeQualifications(targetEmployeeId);

        logger.info('Employee qualifications retrieved successfully', {
          transaction_id: txnId,
          employee_id: targetEmployeeId,
          qualification_count: qualifications.length
        });

        await reply.code(200).send({
          success: true,
          data: qualifications,
          message: '資格一覧を正常に取得しました'
        } satisfies ApiResponse<typeof qualifications>);
        return;

      } catch (error) {
        logger.error('Failed to get employee qualifications', {
          transaction_id: txnId,
          employee_id: targetEmployeeId,
          error: error instanceof Error ? error.message : 'Unknown error'
        });

        await reply.code(500).send({
          success: false,
          message: '資格一覧の取得に失敗しました',
          errors: [error instanceof Error ? error.message : 'データベースエラー']
        } satisfies ApiResponse<never>);
        return;
      }

    } catch (error) {
      logger.error('Get qualifications controller error', {
        transaction_id: txnId,
        employee_id: request.user?.employee_id,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバー内部エラーが発生しました',
        errors: ['システムエラーが発生しました。しばらく時間をおいて再試行してください。']
      } satisfies ApiResponse<never>);
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 重複チェックエンドポイント
   * POST /api/qualifications/check-duplication
   */
  async checkDuplication(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ): Promise<void> {
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('Check duplication request received', {
        employee_id: request.user?.employee_id,
        transaction_id: txnId
      });

      // 認証チェック
      if (!request.user) {
        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証トークンが無効です']
        });
        return;
      }

      // リクエストボディの検証
      const requestBody = request.body as unknown;
      if (
        !requestBody ||
        typeof requestBody !== 'object' ||
        !('qualificationName' in requestBody) ||
        !('acquisitionDate' in requestBody) ||
        !('employeeId' in requestBody)
      ) {
        await reply.code(400).send({
          success: false,
          message: 'リクエストボディが不正です',
          errors: ['qualificationName, acquisitionDate, employeeId は必須です']
        });
        return;
      }

      const {
        qualificationName,
        acquisitionDate,
        employeeId,
        certificateNumber
      } = requestBody as {
        qualificationName: string;
        acquisitionDate: string;
        employeeId: string;
        certificateNumber?: string;
      };

      // 権限チェック（自分の資格のみチェック可能、管理者は例外）
      if (!request.user.is_admin && employeeId !== request.user.employee_id) {
        await reply.code(403).send({
          success: false,
          message: '他の社員の資格をチェックする権限がありません',
          errors: ['自分の資格のみチェック可能です']
        });
        return;
      }

      // 重複チェック実行
      const duplicationResult = await this.qualificationService.checkQualificationDuplication(
        employeeId,
        qualificationName,
        acquisitionDate,
        certificateNumber
      );

      logger.info('Duplication check completed', {
        transaction_id: txnId,
        employee_id: employeeId,
        is_duplicate: duplicationResult.isDuplicate
      });

      await reply.code(200).send({
        success: true,
        data: duplicationResult,
        message: '重複チェックが完了しました'
      });

    } catch (error) {
      logger.error('Check duplication controller error', {
        transaction_id: txnId,
        employee_id: request.user?.employee_id,
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      await reply.code(500).send({
        success: false,
        message: '重複チェック中にエラーが発生しました',
        errors: ['システムエラーが発生しました']
      });
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 資格一覧取得エンドポイント（フィルター・ページネーション・ソート対応）
   * POST /api/qualifications/list
   */
  async getQualificationList(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ): Promise<void> {
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('Get qualification list request received', {
        employee_id: request.user?.employee_id,
        transaction_id: txnId,
        ip: request.ip
      });

      // 認証チェック
      if (!request.user) {
        logger.warn('Unauthenticated request in get qualification list', { transaction_id: txnId });
        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証トークンが無効です']
        } satisfies ApiResponse<never>);
        return;
      }

      // リクエストボディのバリデーション
      try {
        const validatedData = qualificationListSchema.parse(request.body);

        // フィルター条件のundefined除去
        const filters = {
          ...(validatedData.filters.qualificationName && { qualificationName: validatedData.filters.qualificationName }),
          ...(validatedData.filters.company && { company: validatedData.filters.company }),
          ...(validatedData.filters.status && { status: validatedData.filters.status }),
          ...(validatedData.filters.employeeId && { employeeId: validatedData.filters.employeeId }),
          ...(validatedData.filters.department && { department: validatedData.filters.department })
        };

        // 権限別の結果取得
        const result = await this.qualificationService.getQualificationList(
          filters,
          validatedData.page,
          validatedData.limit,
          validatedData.sortBy,
          validatedData.sortOrder,
          request.user.is_admin,
          request.user.employee_id
        );

        // 管理者の場合は統計情報も含める
        let statistics: QualificationStatistics | undefined;
        if (request.user.is_admin) {
          try {
            statistics = await this.qualificationService.getStatistics(true);
          } catch (statsError) {
            logger.warn('Failed to get statistics, continuing without them', {
              transaction_id: txnId,
              error: statsError instanceof Error ? statsError.message : 'Unknown error'
            });
          }
        }

        const totalPages = Math.ceil(result.total / validatedData.limit);

        const response: QualificationListResponse = {
          success: true,
          data: {
            qualifications: result.qualifications,
            total: result.total,
            page: validatedData.page,
            totalPages,
            ...(statistics && { statistics })
          },
          message: '資格一覧を正常に取得しました'
        };

        logger.info('Qualification list retrieved successfully', {
          transaction_id: txnId,
          total: result.total,
          returned: result.qualifications.length,
          page: validatedData.page,
          is_admin: request.user.is_admin,
          has_statistics: !!statistics
        });

        await reply.code(200).send(response);
        return;

      } catch (validationError) {
        logger.warn('Invalid qualification list request', {
          transaction_id: txnId,
          employee_id: request.user.employee_id,
          error: validationError instanceof Error ? validationError.message : 'Validation error'
        });

        await reply.code(400).send({
          success: false,
          message: 'リクエストデータが不正です',
          errors: ['フィルター条件またはページネーション設定を確認してください']
        } satisfies ApiResponse<never>);
        return;
      }

    } catch (error) {
      logger.error('Get qualification list controller error', {
        transaction_id: txnId,
        employee_id: request.user?.employee_id,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバー内部エラーが発生しました',
        errors: ['システムエラーが発生しました。しばらく時間をおいて再試行してください。']
      } satisfies ApiResponse<never>);
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 管理者統計情報取得エンドポイント
   * GET /api/qualifications/statistics
   */
  async getStatistics(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ): Promise<void> {
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('Get statistics request received', {
        employee_id: request.user?.employee_id,
        transaction_id: txnId,
        ip: request.ip
      });

      // 認証チェック
      if (!request.user) {
        logger.warn('Unauthenticated request in get statistics', { transaction_id: txnId });
        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証トークンが無効です']
        } satisfies ApiResponse<never>);
        return;
      }

      // 管理者権限チェック
      if (!request.user.is_admin) {
        logger.warn('Non-admin access attempt to statistics', {
          transaction_id: txnId,
          employee_id: request.user.employee_id,
          is_admin: request.user.is_admin
        });
        await reply.code(403).send({
          success: false,
          message: '統計情報にアクセスする権限がありません',
          errors: ['管理者権限が必要です']
        } satisfies ApiResponse<never>);
        return;
      }

      // 統計情報取得
      try {
        const statistics = await this.qualificationService.getStatistics(true);

        logger.info('Statistics retrieved successfully', {
          transaction_id: txnId,
          employee_id: request.user.employee_id,
          statistics
        });

        await reply.code(200).send({
          success: true,
          data: statistics,
          message: '統計情報を正常に取得しました'
        } satisfies ApiResponse<QualificationStatistics>);
        return;

      } catch (error) {
        logger.error('Failed to get statistics', {
          transaction_id: txnId,
          employee_id: request.user.employee_id,
          error: error instanceof Error ? error.message : 'Unknown error'
        });

        await reply.code(500).send({
          success: false,
          message: '統計情報の取得に失敗しました',
          errors: [error instanceof Error ? error.message : 'データベースエラー']
        } satisfies ApiResponse<never>);
        return;
      }

    } catch (error) {
      logger.error('Get statistics controller error', {
        transaction_id: txnId,
        employee_id: request.user?.employee_id,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバー内部エラーが発生しました',
        errors: ['システムエラーが発生しました。しばらく時間をおいて再試行してください。']
      } satisfies ApiResponse<never>);
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * CSV出力エンドポイント（管理者専用）
   * POST /api/qualifications/export/csv
   */
  async exportCSV(
    request: AuthenticatedRequest,
    reply: FastifyReply
  ): Promise<void> {
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('CSV export request received', {
        employee_id: request.user?.employee_id,
        transaction_id: txnId,
        ip: request.ip
      });

      // 認証チェック
      if (!request.user) {
        logger.warn('Unauthenticated request in CSV export', { transaction_id: txnId });
        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証トークンが無効です']
        } satisfies ApiResponse<never>);
        return;
      }

      // 管理者権限チェック
      if (!request.user.is_admin) {
        logger.warn('Non-admin access attempt to CSV export', {
          transaction_id: txnId,
          employee_id: request.user.employee_id,
          is_admin: request.user.is_admin
        });
        await reply.code(403).send({
          success: false,
          message: 'CSV出力にアクセスする権限がありません',
          errors: ['管理者権限が必要です']
        } satisfies ApiResponse<never>);
        return;
      }

      // リクエストボディのバリデーション
      try {
        const validatedData = csvExportSchema.parse(request.body);

        // フィルター条件のundefined除去
        const filters = {
          ...(validatedData.filters.qualificationName && { qualificationName: validatedData.filters.qualificationName }),
          ...(validatedData.filters.company && { company: validatedData.filters.company }),
          ...(validatedData.filters.status && { status: validatedData.filters.status }),
          ...(validatedData.filters.employeeId && { employeeId: validatedData.filters.employeeId }),
          ...(validatedData.filters.department && { department: validatedData.filters.department })
        };

        const csvRequest = {
          filters,
          includeExpired: validatedData.includeExpired,
          includeStatistics: validatedData.includeStatistics
        };

        // CSV生成
        const csvResult = await this.qualificationService.generateCSVData(csvRequest, true);

        logger.info('CSV export completed successfully', {
          transaction_id: txnId,
          employee_id: request.user.employee_id,
          filename: csvResult.filename,
          content_length: csvResult.csvContent.length
        });

        // CSVファイルとしてレスポンス
        await reply
          .code(200)
          .header('Content-Type', 'text/csv; charset=utf-8')
          .header('Content-Disposition', `attachment; filename="${csvResult.filename}"`)
          .header('Cache-Control', 'no-cache, no-store, must-revalidate')
          .header('Pragma', 'no-cache')
          .header('Expires', '0')
          .send(`\uFEFF${csvResult.csvContent}`); // UTF-8 BOM付きでExcel対応

        return;

      } catch (validationError) {
        logger.warn('Invalid CSV export request', {
          transaction_id: txnId,
          employee_id: request.user.employee_id,
          error: validationError instanceof Error ? validationError.message : 'Validation error'
        });

        await reply.code(400).send({
          success: false,
          message: 'リクエストデータが不正です',
          errors: ['フィルター条件を確認してください']
        } satisfies ApiResponse<never>);
        return;
      }

    } catch (error) {
      logger.error('CSV export controller error', {
        transaction_id: txnId,
        employee_id: request.user?.employee_id,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });

      await reply.code(500).send({
        success: false,
        message: 'CSV出力中にエラーが発生しました',
        errors: ['システムエラーが発生しました。しばらく時間をおいて再試行してください。']
      } satisfies ApiResponse<never>);
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * パブリック資格登録エンドポイント（認証不要）
   * POST /api/public/qualifications
   */
  async registerPublicQualification(
    request: FastifyRequest,
    reply: FastifyReply
  ): Promise<void> {
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('Public qualification registration request received', {
        transaction_id: txnId,
        url: request.url,
        method: request.method,
        body: request.body
      });

      // リクエストボディの型安全性チェック
      const body = request.body as any;

      if (!body || typeof body !== 'object') {
        logger.warn('Invalid request body', {
          transaction_id: txnId,
          body: request.body
        });

        await reply.code(400).send({
          success: false,
          message: 'リクエストボディが不正です',
          errors: ['JSONオブジェクトが期待されます']
        } satisfies ApiResponse<never>);
        return;
      }

      // 必須フィールドの検証
      const requiredFields = ['employee_id', 'qualification_id', 'obtained_date'];
      const missingFields = requiredFields.filter(field => !body[field]);

      if (missingFields.length > 0) {
        logger.warn('Missing required fields', {
          transaction_id: txnId,
          missingFields,
          body
        });

        await reply.code(400).send({
          success: false,
          message: 'フィールド漏れがあります',
          errors: missingFields.map(field => `${field}は必須です`)
        } satisfies ApiResponse<never>);
        return;
      }

      // リクエストデータの構築
      const qualificationData: QualificationRegistrationRequest = {
        employeeId: body.employee_id,
        qualificationId: body.qualification_id,
        acquisitionDate: body.obtained_date,
        certificateNumber: body.certificate_number || undefined
      };

      logger.debug('Public qualification registration data prepared', {
        transaction_id: txnId,
        employeeId: qualificationData.employeeId,
        qualificationId: qualificationData.qualificationId,
        acquisitionDate: qualificationData.acquisitionDate
      });

      // 資格登録処理（認証なし）
      try {
        const registrationResult = await this.qualificationService.registerQualificationPublic(
          qualificationData.employeeId,
          qualificationData.qualificationId,
          qualificationData.acquisitionDate,
          qualificationData.certificateNumber
        );

        logger.info('Public qualification registration completed successfully', {
          transaction_id: txnId,
          employeeId: qualificationData.employeeId,
          qualificationId: registrationResult.qualificationId,
          result: registrationResult
        });

        await reply.code(201).send({
          success: true,
          data: {
            qualificationId: registrationResult.qualificationId,
            message: registrationResult.message,
            success: true
          },
          message: '資格が正常に登録されました'
        } satisfies ApiResponse<{
          qualificationId: string;
          message: string;
          success: boolean;
        }>);
        return;

      } catch (serviceError) {
        logger.error('Public qualification registration service error', {
          transaction_id: txnId,
          employeeId: qualificationData.employeeId,
          qualificationId: qualificationData.qualificationId,
          error: serviceError instanceof Error ? serviceError.message : 'Unknown error',
          stack: serviceError instanceof Error ? serviceError.stack : undefined
        });

        // サービス層からのエラーメッセージを使用
        const errorMessage = serviceError instanceof Error ?
          serviceError.message :
          '資格登録中にエラーが発生しました';

        await reply.code(400).send({
          success: false,
          message: errorMessage,
          errors: [errorMessage]
        } satisfies ApiResponse<never>);
        return;
      }

    } catch (error) {
      logger.error('Public qualification registration controller error', {
        transaction_id: txnId,
        error: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined
      });

      await reply.code(500).send({
        success: false,
        message: 'サーバー内部エラーが発生しました',
        errors: ['システムエラーが発生しました。しばらく時間をおいて再試行してください。']
      } satisfies ApiResponse<never>);
    } finally {
      transactionContext.current = null;
    }
  }
}

export const qualificationController = new QualificationController();