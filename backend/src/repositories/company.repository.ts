import { Company as PrismaCompany, PrismaClient } from '@prisma/client';
import DatabaseConnection from '../lib/database';
import logger, { transactionContext, PerformanceTracker } from '../lib/logger';
import { CreateCompanyData, UpdateCompanyData, CompanyFilters, CompanyOption } from '../models/company.model';

/**
 * 会社データアクセスリポジトリ
 */
export class CompanyRepository {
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
   * 会社ID で会社情報を検索
   */
  static async findById(id: string): Promise<PrismaCompany | null> {
    const tracker = new PerformanceTracker('CompanyRepository.findById');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.debug('会社検索開始（ID指定）', {
        company_id: id,
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();
      const company = await prisma.company.findUnique({
        where: {
          id: id,
        },
      });

      if (company) {
        logger.info('会社検索成功（ID指定）', {
          company_id: id,
          company_name: company.name,
          is_active: company.is_active,
          transaction_id: txnId,
        });
      } else {
        logger.debug('会社が見つかりませんでした（ID指定）', {
          company_id: id,
          transaction_id: txnId,
        });
      }

      tracker.end({
        found: !!company,
        company_id: id,
      });

      return company;
    } catch (error) {
      logger.error('会社検索エラー（ID指定）', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        company_id: id,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        company_id: id,
      });

      throw new Error('会社情報の取得に失敗しました');
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 会社名で会社情報を検索
   */
  static async findByName(name: string): Promise<PrismaCompany | null> {
    const tracker = new PerformanceTracker('CompanyRepository.findByName');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.debug('会社検索開始（名前指定）', {
        company_name: name,
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();
      const company = await prisma.company.findUnique({
        where: {
          name: name,
        },
      });

      if (company) {
        logger.info('会社検索成功（名前指定）', {
          company_id: company.id,
          company_name: company.name,
          is_active: company.is_active,
          transaction_id: txnId,
        });
      } else {
        logger.debug('会社が見つかりませんでした（名前指定）', {
          company_name: name,
          transaction_id: txnId,
        });
      }

      tracker.end({
        found: !!company,
        company_name: name,
      });

      return company;
    } catch (error) {
      logger.error('会社検索エラー（名前指定）', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        company_name: name,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        company_name: name,
      });

      throw new Error('会社情報の取得に失敗しました');
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 会社コードで会社情報を検索
   */
  static async findByCode(code: string): Promise<PrismaCompany | null> {
    const tracker = new PerformanceTracker('CompanyRepository.findByCode');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.debug('会社検索開始（コード指定）', {
        company_code: code,
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();
      const company = await prisma.company.findUnique({
        where: {
          code: code,
        },
      });

      if (company) {
        logger.info('会社検索成功（コード指定）', {
          company_id: company.id,
          company_name: company.name,
          company_code: company.code,
          is_active: company.is_active,
          transaction_id: txnId,
        });
      } else {
        logger.debug('会社が見つかりませんでした（コード指定）', {
          company_code: code,
          transaction_id: txnId,
        });
      }

      tracker.end({
        found: !!company,
        company_code: code,
      });

      return company;
    } catch (error) {
      logger.error('会社検索エラー（コード指定）', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        company_code: code,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        company_code: code,
      });

      throw new Error('会社情報の取得に失敗しました');
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 会社一覧を取得（フィルター付き）
   */
  static async findMany(filters?: CompanyFilters): Promise<PrismaCompany[]> {
    const tracker = new PerformanceTracker('CompanyRepository.findMany');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.debug('会社一覧取得開始', {
        filters,
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();

      const whereClause: any = {};

      // アクティブフラグフィルター
      if (filters?.is_active !== undefined) {
        whereClause.is_active = filters.is_active;
      }

      // 会社名部分一致フィルター
      if (filters?.name_contains) {
        whereClause.name = {
          contains: filters.name_contains,
          mode: 'insensitive', // 大文字小文字を区別しない
        };
      }

      const companies = await prisma.company.findMany({
        where: whereClause,
        orderBy: [
          { is_active: 'desc' }, // アクティブな会社を先頭に
          { name: 'asc' },       // 会社名昇順
        ],
      });

      logger.info('会社一覧取得完了', {
        found_count: companies.length,
        filters,
        transaction_id: txnId,
      });

      tracker.end({
        found_count: companies.length,
        has_filters: !!filters,
      });

      return companies;
    } catch (error) {
      logger.error('会社一覧取得エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        filters,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        filters,
      });

      throw new Error('会社一覧の取得に失敗しました');
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * フロントエンド用の会社オプション一覧を取得
   */
  static async getCompanyOptions(): Promise<CompanyOption[]> {
    const tracker = new PerformanceTracker('CompanyRepository.getCompanyOptions');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.debug('会社オプション一覧取得開始', {
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();

      const companies = await prisma.company.findMany({
        where: {
          is_active: true, // アクティブな会社のみ
        },
        select: {
          name: true,
        },
        orderBy: {
          name: 'asc',
        },
      });

      const options: CompanyOption[] = companies.map(company => ({
        value: company.name,
        label: company.name,
      }));

      logger.info('会社オプション一覧取得完了', {
        option_count: options.length,
        transaction_id: txnId,
      });

      tracker.end({
        option_count: options.length,
      });

      return options;
    } catch (error) {
      logger.error('会社オプション一覧取得エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
      });

      throw new Error('会社オプション一覧の取得に失敗しました');
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 新しい会社を作成
   */
  static async create(companyData: CreateCompanyData): Promise<PrismaCompany> {
    const tracker = new PerformanceTracker('CompanyRepository.create');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('会社作成開始', {
        company_name: companyData.name,
        company_code: companyData.code,
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();

      const company = await prisma.company.create({
        data: {
          name: companyData.name,
          code: companyData.code,
          is_active: companyData.is_active ?? true,
        },
      });

      logger.info('会社作成完了', {
        company_id: company.id,
        company_name: company.name,
        company_code: company.code,
        is_active: company.is_active,
        transaction_id: txnId,
      });

      tracker.end({
        company_id: company.id,
        company_name: company.name,
      });

      return company;
    } catch (error) {
      logger.error('会社作成エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        company_data: companyData,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        company_data: companyData,
      });

      // Prismaエラーの詳細解析
      if (error instanceof Error && 'code' in error) {
        if (error.message.includes('Unique constraint failed')) {
          if (error.message.includes('name')) {
            throw new Error('指定された会社名は既に登録されています');
          } else if (error.message.includes('code')) {
            throw new Error('指定された会社コードは既に登録されています');
          }
        }
      }

      throw new Error('会社情報の作成に失敗しました');
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 会社情報を更新
   */
  static async update(id: string, updateData: UpdateCompanyData): Promise<PrismaCompany> {
    const tracker = new PerformanceTracker('CompanyRepository.update');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('会社更新開始', {
        company_id: id,
        update_data: updateData,
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();

      const company = await prisma.company.update({
        where: {
          id: id,
        },
        data: updateData,
      });

      logger.info('会社更新完了', {
        company_id: company.id,
        company_name: company.name,
        company_code: company.code,
        is_active: company.is_active,
        transaction_id: txnId,
      });

      tracker.end({
        company_id: company.id,
        update_fields: Object.keys(updateData),
      });

      return company;
    } catch (error) {
      logger.error('会社更新エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        company_id: id,
        update_data: updateData,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        company_id: id,
      });

      // Prismaエラーの詳細解析
      if (error instanceof Error && 'code' in error) {
        if (error.message.includes('Record to update not found')) {
          throw new Error('更新対象の会社が見つかりませんでした');
        } else if (error.message.includes('Unique constraint failed')) {
          if (error.message.includes('name')) {
            throw new Error('指定された会社名は既に登録されています');
          } else if (error.message.includes('code')) {
            throw new Error('指定された会社コードは既に登録されています');
          }
        }
      }

      throw new Error('会社情報の更新に失敗しました');
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 会社情報を削除（物理削除）
   */
  static async delete(id: string): Promise<void> {
    const tracker = new PerformanceTracker('CompanyRepository.delete');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('会社削除開始', {
        company_id: id,
        transaction_id: txnId,
      });

      const prisma = await this.getPrismaClient();

      await prisma.company.delete({
        where: {
          id: id,
        },
      });

      logger.info('会社削除完了', {
        company_id: id,
        transaction_id: txnId,
      });

      tracker.end({
        company_id: id,
      });
    } catch (error) {
      logger.error('会社削除エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        company_id: id,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        company_id: id,
      });

      // Prismaエラーの詳細解析
      if (error instanceof Error && 'code' in error) {
        if (error.message.includes('Record to delete does not exist')) {
          throw new Error('削除対象の会社が見つかりませんでした');
        }
      }

      throw new Error('会社情報の削除に失敗しました');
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