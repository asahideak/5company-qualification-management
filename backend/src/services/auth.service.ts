import { Employee as PrismaEmployee } from '@prisma/client';
import { AuthUser, LoginRequest, LoginResponse, RefreshTokenRequest, RefreshTokenResponse, MeResponse } from '../types';
import { EmployeeRepository } from '../repositories/employee.repository';
import { EmployeeModel } from '../models/employee.model';
import { JWTService } from '../lib/jwt';
import logger, { transactionContext, PerformanceTracker } from '../lib/logger';

/**
 * 認証サービス
 */
export class AuthService {
  /**
   * ログイン処理
   */
  static async login(loginData: LoginRequest): Promise<LoginResponse> {
    const tracker = new PerformanceTracker('AuthService.login');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('ログイン処理開始', {
        employee_id: loginData.employee_id,
        company: loginData.company,
        department: loginData.department,
        transaction_id: txnId,
      });

      // 1. 入力値の検証と正規化
      const validation = EmployeeModel.validateEmployeeInput(loginData);
      if (!validation.isValid) {
        logger.warn('ログイン入力値検証失敗', {
          employee_id: loginData.employee_id,
          errors: validation.errors,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: 'ユーザー情報に不正があります',
          errors: validation.errors,
        };
      }

      const normalizedData = EmployeeModel.normalizeEmployeeInput(loginData);

      // 2. 社員情報の作成または更新
      let employee: PrismaEmployee;
      try {
        employee = await EmployeeRepository.createOrUpdateEmployee(normalizedData);
      } catch (error) {
        logger.error('社員情報作成/更新エラー', {
          error: error instanceof Error ? error.message : String(error),
          employee_id: normalizedData.employee_id,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: 'ユーザー情報の保存に失敗しました',
          errors: ['データベースエラーが発生しました'],
        };
      }

      // 3. 管理者権限の判定と権限配列の生成
      const isAdmin = EmployeeModel.isAdmin(employee);
      const permissions = EmployeeModel.getPermissions(employee);

      logger.info('権限判定完了', {
        employee_id: employee.employee_id,
        is_admin: isAdmin,
        permissions_count: permissions.length,
        transaction_id: txnId,
      });

      // 4. JWTトークンの生成
      let accessToken: string;
      let refreshToken: string;

      try {
        accessToken = JWTService.generateAccessToken({
          employee_id: employee.employee_id,
          name: employee.name,
          company: employee.company,
          department: employee.department,
          is_admin: isAdmin,
        });

        refreshToken = JWTService.generateRefreshToken({
          employee_id: employee.employee_id,
          tokenVersion: employee.token_version,
        });
      } catch (error) {
        logger.error('JWT生成エラー', {
          error: error instanceof Error ? error.message : String(error),
          employee_id: employee.employee_id,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '認証情報の生成に失敗しました',
          errors: ['サーバー内部エラーが発生しました'],
        };
      }

      // 5. 最終ログイン時刻の更新（エラーでもログインは継続）
      try {
        await EmployeeRepository.updateLastLogin(employee.employee_id);
      } catch (error) {
        logger.warn('最終ログイン時刻更新失敗（処理続行）', {
          error: error instanceof Error ? error.message : String(error),
          employee_id: employee.employee_id,
          transaction_id: txnId,
        });
      }

      // 6. APIレスポンス形式に変換
      const apiEmployee = EmployeeModel.toApiEmployee(employee);

      const response: LoginResponse = {
        success: true,
        data: {
          token: accessToken,
          refreshToken,
          employee: apiEmployee,
          permissions,
        },
        message: 'ログインに成功しました',
      };

      logger.info('ログイン処理完了', {
        employee_id: employee.employee_id,
        is_admin: isAdmin,
        permissions_count: permissions.length,
        transaction_id: txnId,
      });

      tracker.end({
        employee_id: employee.employee_id,
        is_admin: isAdmin,
        success: true,
      });

      return response;
    } catch (error) {
      logger.error('ログイン処理エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        employee_id: loginData.employee_id,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: loginData.employee_id,
      });

      return {
        success: false,
        message: 'ログイン処理中にエラーが発生しました',
        errors: ['サーバー内部エラーが発生しました'],
      };
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * ユーザー情報取得
   */
  static async getCurrentUser(employeeId: string): Promise<MeResponse> {
    const tracker = new PerformanceTracker('AuthService.getCurrentUser');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.debug('ユーザー情報取得開始', {
        employee_id: employeeId,
        transaction_id: txnId,
      });

      // 社員情報の取得
      const employee = await EmployeeRepository.findByEmployeeId(employeeId);

      if (!employee) {
        logger.warn('ユーザー情報が見つかりません', {
          employee_id: employeeId,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: 'ユーザー情報が見つかりません',
          errors: ['無効なユーザーです'],
        };
      }

      // 権限情報の生成
      const permissions = EmployeeModel.getPermissions(employee);
      const apiEmployee = EmployeeModel.toApiEmployee(employee);

      const authUser: AuthUser = {
        employee: apiEmployee,
        permissions,
      };

      logger.debug('ユーザー情報取得完了', {
        employee_id: employeeId,
        is_admin: apiEmployee.is_admin,
        transaction_id: txnId,
      });

      tracker.end({
        employee_id: employeeId,
        is_admin: apiEmployee.is_admin,
        success: true,
      });

      return {
        success: true,
        data: authUser,
        message: 'ユーザー情報を取得しました',
      };
    } catch (error) {
      logger.error('ユーザー情報取得エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        employee_id: employeeId,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: employeeId,
      });

      return {
        success: false,
        message: 'ユーザー情報の取得に失敗しました',
        errors: ['サーバー内部エラーが発生しました'],
      };
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * リフレッシュトークン処理
   */
  static async refreshToken(refreshData: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    const tracker = new PerformanceTracker('AuthService.refreshToken');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.debug('リフレッシュトークン処理開始', {
        transaction_id: txnId,
      });

      // 1. リフレッシュトークンの検証
      let refreshTokenPayload;
      try {
        refreshTokenPayload = JWTService.verifyRefreshToken(refreshData.refreshToken);
      } catch (error) {
        logger.warn('リフレッシュトークン検証失敗', {
          error: error instanceof Error ? error.message : String(error),
          transaction_id: txnId,
        });

        return {
          success: false,
          message: 'リフレッシュトークンが無効です',
          errors: ['再度ログインしてください'],
        };
      }

      // 2. 社員情報の取得
      const employee = await EmployeeRepository.findByEmployeeId(refreshTokenPayload.employee_id);

      if (!employee) {
        logger.warn('リフレッシュトークンに対応する社員が見つかりません', {
          employee_id: refreshTokenPayload.employee_id,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: 'ユーザー情報が見つかりません',
          errors: ['再度ログインしてください'],
        };
      }

      // 3. トークンバージョンの確認
      if (employee.token_version !== refreshTokenPayload.tokenVersion) {
        logger.warn('トークンバージョンが不一致', {
          employee_id: employee.employee_id,
          current_version: employee.token_version,
          token_version: refreshTokenPayload.tokenVersion,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: 'トークンが無効です',
          errors: ['再度ログインしてください'],
        };
      }

      // 4. 新しいトークンペアの生成
      const isAdmin = EmployeeModel.isAdmin(employee);

      let newAccessToken: string;
      let newRefreshToken: string;

      try {
        newAccessToken = JWTService.generateAccessToken({
          employee_id: employee.employee_id,
          name: employee.name,
          company: employee.company,
          department: employee.department,
          is_admin: isAdmin,
        });

        newRefreshToken = JWTService.generateRefreshToken({
          employee_id: employee.employee_id,
          tokenVersion: employee.token_version,
        });
      } catch (error) {
        logger.error('新規トークン生成エラー', {
          error: error instanceof Error ? error.message : String(error),
          employee_id: employee.employee_id,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '新しい認証情報の生成に失敗しました',
          errors: ['サーバー内部エラーが発生しました'],
        };
      }

      // 5. 最終ログイン時刻の更新
      try {
        await EmployeeRepository.updateLastLogin(employee.employee_id);
      } catch (error) {
        logger.warn('最終ログイン時刻更新失敗（処理続行）', {
          error: error instanceof Error ? error.message : String(error),
          employee_id: employee.employee_id,
          transaction_id: txnId,
        });
      }

      logger.info('リフレッシュトークン処理完了', {
        employee_id: employee.employee_id,
        transaction_id: txnId,
      });

      tracker.end({
        employee_id: employee.employee_id,
        success: true,
      });

      return {
        success: true,
        data: {
          token: newAccessToken,
          refreshToken: newRefreshToken,
        },
        message: '認証情報を更新しました',
      };
    } catch (error) {
      logger.error('リフレッシュトークン処理エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
      });

      return {
        success: false,
        message: '認証情報の更新に失敗しました',
        errors: ['サーバー内部エラーが発生しました'],
      };
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * ログアウト処理（トークンバージョンの無効化）
   */
  static async logout(employeeId: string): Promise<{ success: boolean; message: string }> {
    const tracker = new PerformanceTracker('AuthService.logout');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('ログアウト処理開始', {
        employee_id: employeeId,
        transaction_id: txnId,
      });

      // トークンバージョンをインクリメントして既存のリフレッシュトークンを無効化
      await EmployeeRepository.incrementTokenVersion(employeeId);

      logger.info('ログアウト処理完了', {
        employee_id: employeeId,
        transaction_id: txnId,
      });

      tracker.end({
        employee_id: employeeId,
        success: true,
      });

      return {
        success: true,
        message: 'ログアウトしました',
      };
    } catch (error) {
      logger.error('ログアウト処理エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        employee_id: employeeId,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: employeeId,
      });

      return {
        success: false,
        message: 'ログアウト処理中にエラーが発生しました',
      };
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 権限チェックヘルパー
   */
  static hasPermission(permissions: string[], requiredPermission: string): boolean {
    return permissions.includes(requiredPermission);
  }

  /**
   * 管理者権限チェックヘルパー
   */
  static isAdminUser(permissions: string[]): boolean {
    return this.hasPermission(permissions, 'qualification:read:all');
  }

  /**
   * ヘルスチェック
   */
  static async healthCheck(): Promise<{ status: 'ok' | 'error'; message: string }> {
    try {
      return await EmployeeRepository.healthCheck();
    } catch (error) {
      logger.error('AuthService ヘルスチェックエラー', {
        error: error instanceof Error ? error.message : String(error),
      });
      return {
        status: 'error',
        message: `Health check failed: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }
}