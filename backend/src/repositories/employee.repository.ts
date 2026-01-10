import { Employee as PrismaEmployee, PrismaClient } from '@prisma/client';
import DatabaseConnection from '../lib/database';
import logger, { transactionContext, PerformanceTracker } from '../lib/logger';

/**
 * 社員データアクセスリポジトリ
 */
export class EmployeeRepository {
  private static prisma: PrismaClient | null = null;

  /**
   * Prismaクライアントインスタンスを取得
   */
  private static async getPrismaClient(): Promise<PrismaClient> {
    if (!this.prisma) {
      this.prisma = await DatabaseConnection.getInstance();
    }
    return this.prisma;
  }

  /**
   * 社員番号で社員情報を検索
   */
  static async findByEmployeeId(employeeId: string): Promise<PrismaEmployee | null> {
    const tracker = new PerformanceTracker('EmployeeRepository.findByEmployeeId');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.debug('社員検索開始', {
        employee_id: employeeId,
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();
      const employee = await prisma.employee.findUnique({
        where: {
          employee_id: employeeId,
        },
      });

      if (employee) {
        logger.info('社員検索成功', {
          employee_id: employeeId,
          company: employee.company,
          department: employee.department,
          is_admin: employee.is_admin,
          transaction_id: txnId,
        });
      } else {
        logger.debug('社員が見つかりませんでした', {
          employee_id: employeeId,
          transaction_id: txnId,
        });
      }

      tracker.end({
        found: !!employee,
        employee_id: employeeId,
      });

      return employee;
    } catch (error) {
      logger.error('社員検索エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        employee_id: employeeId,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: employeeId,
      });

      throw new Error('社員情報の取得に失敗しました');
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 新しい社員を作成または更新（upsert）
   */
  static async createOrUpdateEmployee(employeeData: {
    employee_id: string;
    name: string;
    company: string;
    department: string;
    email?: string;
  }): Promise<PrismaEmployee> {
    const tracker = new PerformanceTracker('EmployeeRepository.createOrUpdateEmployee');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('社員作成/更新開始', {
        employee_id: employeeData.employee_id,
        company: employeeData.company,
        department: employeeData.department,
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();

      const employee = await prisma.employee.upsert({
        where: {
          employee_id: employeeData.employee_id,
        },
        update: {
          name: employeeData.name,
          company: employeeData.company,
          department: employeeData.department,
          email: employeeData.email ?? null,
          last_login: new Date(),
          updated_at: new Date(),
        },
        create: {
          employee_id: employeeData.employee_id,
          name: employeeData.name,
          company: employeeData.company,
          department: employeeData.department,
          email: employeeData.email ?? null,
          last_login: new Date(),
          token_version: 1,
        },
      });

      logger.info('社員作成/更新完了', {
        employee_id: employee.employee_id,
        company: employee.company,
        department: employee.department,
        was_created: !employee.updated_at || employee.created_at.getTime() === employee.updated_at.getTime(),
        transaction_id: txnId,
      });

      tracker.end({
        employee_id: employee.employee_id,
        operation: 'upsert',
      });

      return employee;
    } catch (error) {
      logger.error('社員作成/更新エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        employee_id: employeeData.employee_id,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: employeeData.employee_id,
      });

      throw new Error('社員情報の保存に失敗しました');
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 社員のトークンバージョンを更新（リフレッシュトークンの無効化用）
   */
  static async incrementTokenVersion(employeeId: string): Promise<number> {
    const tracker = new PerformanceTracker('EmployeeRepository.incrementTokenVersion');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.debug('トークンバージョン更新開始', {
        employee_id: employeeId,
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();

      const employee = await prisma.employee.update({
        where: {
          employee_id: employeeId,
        },
        data: {
          token_version: {
            increment: 1,
          },
          updated_at: new Date(),
        },
        select: {
          token_version: true,
        },
      });

      logger.info('トークンバージョン更新完了', {
        employee_id: employeeId,
        new_token_version: employee.token_version,
        transaction_id: txnId,
      });

      tracker.end({
        employee_id: employeeId,
        new_version: employee.token_version,
      });

      return employee.token_version;
    } catch (error) {
      logger.error('トークンバージョン更新エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        employee_id: employeeId,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: employeeId,
      });

      throw new Error('トークンバージョンの更新に失敗しました');
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 社員の最終ログイン時刻を更新
   */
  static async updateLastLogin(employeeId: string): Promise<void> {
    const tracker = new PerformanceTracker('EmployeeRepository.updateLastLogin');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.debug('最終ログイン時刻更新開始', {
        employee_id: employeeId,
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();

      await prisma.employee.update({
        where: {
          employee_id: employeeId,
        },
        data: {
          last_login: new Date(),
          updated_at: new Date(),
        },
      });

      logger.debug('最終ログイン時刻更新完了', {
        employee_id: employeeId,
        login_time: new Date().toISOString(),
        transaction_id: txnId,
      });

      tracker.end({
        employee_id: employeeId,
      });
    } catch (error) {
      logger.error('最終ログイン時刻更新エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        employee_id: employeeId,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        employee_id: employeeId,
      });

      // 最終ログイン時刻の更新失敗は致命的エラーではないため、ログのみ
      logger.warn('最終ログイン時刻の更新に失敗しましたが、認証処理を続行します', {
        employee_id: employeeId,
        transaction_id: txnId,
      });
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 複数の社員を一括検索（管理者機能用）
   */
  static async findManyEmployees(filters?: {
    company?: string;
    department?: string;
    isAdmin?: boolean;
    limit?: number;
    offset?: number;
  }): Promise<{ employees: PrismaEmployee[]; total: number }> {
    const tracker = new PerformanceTracker('EmployeeRepository.findManyEmployees');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.debug('社員一覧検索開始', {
        filters,
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();

      const whereClause: any = {};

      if (filters?.company) {
        whereClause.company = filters.company;
      }

      if (filters?.department) {
        whereClause.department = filters.department;
      }

      if (filters?.isAdmin !== undefined) {
        whereClause.is_admin = filters.isAdmin;
      }

      const [employees, total] = await Promise.all([
        prisma.employee.findMany({
          where: whereClause,
          orderBy: {
            updated_at: 'desc',
          },
          take: filters?.limit || 50,
          skip: filters?.offset || 0,
        }),
        prisma.employee.count({
          where: whereClause,
        }),
      ]);

      logger.info('社員一覧検索完了', {
        found_count: employees.length,
        total_count: total,
        filters,
        transaction_id: txnId,
      });

      tracker.end({
        found_count: employees.length,
        total_count: total,
      });

      return { employees, total };
    } catch (error) {
      logger.error('社員一覧検索エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        filters,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        filters,
      });

      throw new Error('社員一覧の取得に失敗しました');
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * データベース接続状態のヘルスチェック
   */
  static async healthCheck(): Promise<{ status: 'ok' | 'error'; message: string }> {
    try {
      const prisma = await this.getPrismaClient();
      await prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', message: 'Database connection is healthy' };
    } catch (error) {
      logger.error('データベースヘルスチェック失敗', {
        error: error instanceof Error ? error.message : String(error),
      });
      return {
        status: 'error',
        message: `Database health check failed: ${error instanceof Error ? error.message : String(error)}`
      };
    }
  }
}