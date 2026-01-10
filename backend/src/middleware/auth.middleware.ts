import { FastifyRequest, FastifyReply } from 'fastify';
import { JWTService } from '../lib/jwt';
import { EmployeeRepository } from '../repositories/employee.repository';
import { EmployeeModel } from '../models/employee.model';
import logger, { transactionContext } from '../lib/logger';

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
 * JWT認証ミドルウェア
 */
export async function authenticateToken(
  request: AuthenticatedRequest,
  reply: FastifyReply
): Promise<void> {
  const txnId = transactionContext.generateId();
  transactionContext.current = txnId;

  try {
    // Authorizationヘッダーから Bearer トークンを抽出
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      logger.warn('認証ヘッダーが見つかりません', {
        ip: request.ip,
        url: request.url,
        method: request.method,
        transaction_id: txnId,
      });

      await reply.code(401).send({
        success: false,
        message: '認証トークンが必要です',
        errors: ['Authorization ヘッダーに Bearer トークンを指定してください'],
      });
      return;
    }

    const token = authHeader.substring(7); // "Bearer " を除去

    // JWTトークンの検証
    let tokenPayload;
    try {
      tokenPayload = JWTService.verifyAccessToken(token);
    } catch (error) {
      logger.warn('JWT認証失敗', {
        error: error instanceof Error ? error.message : String(error),
        ip: request.ip,
        url: request.url,
        method: request.method,
        transaction_id: txnId,
      });

      await reply.code(401).send({
        success: false,
        message: '認証トークンが無効です',
        errors: ['トークンの検証に失敗しました'],
      });
      return;
    }

    // データベースから最新の社員情報を取得（権限の再確認のため）
    let employee;
    try {
      employee = await EmployeeRepository.findByEmployeeId(tokenPayload.employee_id);
    } catch (error) {
      logger.error('社員情報取得エラー（認証ミドルウェア）', {
        error: error instanceof Error ? error.message : String(error),
        employee_id: tokenPayload.employee_id,
        transaction_id: txnId,
      });

      await reply.code(500).send({
        success: false,
        message: 'ユーザー情報の確認に失敗しました',
        errors: ['サーバー内部エラーが発生しました'],
      });
      return;
    }

    if (!employee) {
      logger.warn('社員情報が見つかりません（認証ミドルウェア）', {
        employee_id: tokenPayload.employee_id,
        ip: request.ip,
        transaction_id: txnId,
      });

      await reply.code(401).send({
        success: false,
        message: 'ユーザー情報が見つかりません',
        errors: ['無効なユーザーです'],
      });
      return;
    }

    // 権限情報の生成
    const permissions = EmployeeModel.getPermissions(employee);
    const isAdmin = EmployeeModel.isAdmin(employee);

    // リクエストオブジェクトにユーザー情報を追加
    request.user = {
      employee_id: employee.employee_id,
      name: employee.name,
      company: employee.company,
      department: employee.department,
      is_admin: isAdmin,
      permissions,
    };

    logger.debug('JWT認証成功', {
      employee_id: employee.employee_id,
      is_admin: isAdmin,
      url: request.url,
      method: request.method,
      transaction_id: txnId,
    });
  } catch (error) {
    logger.error('認証ミドルウェアエラー', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      ip: request.ip,
      url: request.url,
      method: request.method,
      transaction_id: txnId,
    });

    await reply.code(500).send({
      success: false,
      message: '認証処理中にエラーが発生しました',
      errors: ['サーバー内部エラーが発生しました'],
    });
  } finally {
    transactionContext.current = null;
  }
}

/**
 * 権限チェックミドルウェアを生成する関数
 */
export function requirePermission(requiredPermission: string) {
  return async (request: AuthenticatedRequest, reply: FastifyReply): Promise<void> => {
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      if (!request.user) {
        logger.warn('認証されていないリクエストが権限チェックミドルウェアに到達', {
          url: request.url,
          method: request.method,
          required_permission: requiredPermission,
          transaction_id: txnId,
        });

        await reply.code(401).send({
          success: false,
          message: '認証が必要です',
          errors: ['認証トークンが無効です'],
        });
        return;
      }

      // 権限チェック
      const hasPermission = request.user.permissions.includes(requiredPermission);
      if (!hasPermission) {
        logger.warn('権限不足', {
          employee_id: request.user.employee_id,
          required_permission: requiredPermission,
          user_permissions: request.user.permissions,
          url: request.url,
          method: request.method,
          transaction_id: txnId,
        });

        await reply.code(403).send({
          success: false,
          message: 'この操作を実行する権限がありません',
          errors: [`必要な権限: ${requiredPermission}`],
        });
        return;
      }

      logger.debug('権限チェック成功', {
        employee_id: request.user.employee_id,
        required_permission: requiredPermission,
        url: request.url,
        method: request.method,
        transaction_id: txnId,
      });
    } catch (error) {
      logger.error('権限チェックミドルウェアエラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        employee_id: request.user?.employee_id,
        required_permission: requiredPermission,
        url: request.url,
        method: request.method,
        transaction_id: txnId,
      });

      await reply.code(500).send({
        success: false,
        message: '権限確認中にエラーが発生しました',
        errors: ['サーバー内部エラーが発生しました'],
      });
    } finally {
      transactionContext.current = null;
    }
  };
}

/**
 * 管理者権限が必要なエンドポイント用のミドルウェア
 */
export const requireAdmin = requirePermission('qualification:read:all');

/**
 * オプショナル認証ミドルウェア（認証エラーでも処理を継続）
 */
export async function optionalAuth(
  request: AuthenticatedRequest,
  _reply: FastifyReply
): Promise<void> {
  const txnId = transactionContext.generateId();
  transactionContext.current = txnId;

  try {
    const authHeader = request.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // 認証ヘッダーがない場合は未認証のまま処理を継続
      logger.debug('認証ヘッダーなし（オプショナル認証）', {
        url: request.url,
        method: request.method,
        transaction_id: txnId,
      });
      return;
    }

    const token = authHeader.substring(7);

    try {
      const tokenPayload = JWTService.verifyAccessToken(token);
      const employee = await EmployeeRepository.findByEmployeeId(tokenPayload.employee_id);

      if (employee) {
        const permissions = EmployeeModel.getPermissions(employee);
        const isAdmin = EmployeeModel.isAdmin(employee);

        request.user = {
          employee_id: employee.employee_id,
          name: employee.name,
          company: employee.company,
          department: employee.department,
          is_admin: isAdmin,
          permissions,
        };

        logger.debug('オプショナル認証成功', {
          employee_id: employee.employee_id,
          url: request.url,
          method: request.method,
          transaction_id: txnId,
        });
      } else {
        logger.debug('オプショナル認証: 社員情報なし', {
          employee_id: tokenPayload.employee_id,
          transaction_id: txnId,
        });
      }
    } catch (error) {
      logger.debug('オプショナル認証: トークン検証失敗（処理継続）', {
        error: error instanceof Error ? error.message : String(error),
        transaction_id: txnId,
      });
    }
  } catch (error) {
    logger.warn('オプショナル認証ミドルウェアエラー（処理継続）', {
      error: error instanceof Error ? error.message : String(error),
      url: request.url,
      method: request.method,
      transaction_id: txnId,
    });
  } finally {
    transactionContext.current = null;
  }
}