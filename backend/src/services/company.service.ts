import { Company as PrismaCompany } from '@prisma/client';
import { CompanyRepository } from '../repositories/company.repository';
import { CreateCompanyData, UpdateCompanyData, CompanyFilters, CompanyOption } from '../models/company.model';
import logger, { transactionContext, PerformanceTracker } from '../lib/logger';

/**
 * 会社サービス
 * - 会社マスター管理のビジネスロジック
 * - フィルター用データ提供
 * - 権限チェック（管理者のみの操作）
 */
export class CompanyService {
  /**
   * 会社一覧取得（フィルター付き）
   * - 認証済みユーザーのみアクセス可能
   */
  static async getCompanies(filters?: CompanyFilters, isAdmin: boolean = false): Promise<{
    success: boolean;
    data?: PrismaCompany[];
    message: string;
    errors?: string[];
  }> {
    const tracker = new PerformanceTracker('CompanyService.getCompanies');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('会社一覧取得処理開始', {
        filters,
        is_admin: isAdmin,
        transaction_id: txnId,
      });

      // 1. フィルターのバリデーション
      if (filters) {
        if (filters.name_contains && filters.name_contains.length > 100) {
          logger.warn('会社一覧取得失敗（検索文字列が長すぎる）', {
            name_contains_length: filters.name_contains.length,
            transaction_id: txnId,
          });

          return {
            success: false,
            message: '検索文字列は100文字以内で入力してください',
            errors: ['検索文字列が長すぎます'],
          };
        }
      }

      // 2. データベースから会社一覧を取得
      let companies: PrismaCompany[];
      try {
        companies = await CompanyRepository.findMany(filters);
      } catch (error) {
        logger.error('会社一覧取得エラー', {
          error: error instanceof Error ? error.message : String(error),
          filters,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '会社一覧の取得に失敗しました',
          errors: ['データベースエラーが発生しました'],
        };
      }

      // 3. 一般ユーザーの場合は詳細情報を制限（必要に応じて）
      if (!isAdmin) {
        // 現在の仕様では制限なし（フィルター用途のため）
        logger.debug('会社一覧を一般ユーザー向けに取得', {
          company_count: companies.length,
          transaction_id: txnId,
        });
      }

      logger.info('会社一覧取得完了', {
        company_count: companies.length,
        has_filters: !!filters,
        is_admin: isAdmin,
        transaction_id: txnId,
      });

      tracker.end({
        company_count: companies.length,
        has_filters: !!filters,
        is_admin: isAdmin,
      });

      return {
        success: true,
        data: companies,
        message: `${companies.length}件の会社情報を取得しました`,
      };
    } catch (error) {
      logger.error('会社一覧取得処理エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        filters,
        is_admin: isAdmin,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        filters,
        is_admin: isAdmin,
      });

      return {
        success: false,
        message: '会社一覧の取得でエラーが発生しました',
        errors: ['システムエラーが発生しました'],
      };
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * フロントエンド用の会社オプション一覧を取得
   * - 認証済みユーザーのみアクセス可能
   */
  static async getCompanyOptions(): Promise<{
    success: boolean;
    data?: CompanyOption[];
    message: string;
    errors?: string[];
  }> {
    const tracker = new PerformanceTracker('CompanyService.getCompanyOptions');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('会社オプション取得処理開始', {
        transaction_id: txnId,
      });

      // データベースから会社オプションを取得
      let options: CompanyOption[];
      try {
        options = await CompanyRepository.getCompanyOptions();
      } catch (error) {
        logger.error('会社オプション取得エラー', {
          error: error instanceof Error ? error.message : String(error),
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '会社オプションの取得に失敗しました',
          errors: ['データベースエラーが発生しました'],
        };
      }

      logger.info('会社オプション取得完了', {
        option_count: options.length,
        transaction_id: txnId,
      });

      tracker.end({
        option_count: options.length,
      });

      return {
        success: true,
        data: options,
        message: `${options.length}件の会社オプションを取得しました`,
      };
    } catch (error) {
      logger.error('会社オプション取得処理エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
      });

      return {
        success: false,
        message: '会社オプションの取得でエラーが発生しました',
        errors: ['システムエラーが発生しました'],
      };
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 会社情報を取得（ID指定）
   * - 管理者のみアクセス可能
   */
  static async getCompanyById(id: string, isAdmin: boolean): Promise<{
    success: boolean;
    data?: PrismaCompany;
    message: string;
    errors?: string[];
  }> {
    const tracker = new PerformanceTracker('CompanyService.getCompanyById');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('会社情報取得処理開始（ID指定）', {
        company_id: id,
        is_admin: isAdmin,
        transaction_id: txnId,
      });

      // 1. 権限チェック（管理者のみ）
      if (!isAdmin) {
        logger.warn('会社情報取得拒否（権限不足）', {
          company_id: id,
          is_admin: isAdmin,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '会社情報へのアクセス権限がありません',
          errors: ['管理者権限が必要です'],
        };
      }

      // 2. ID形式の検証
      if (!id || id.trim().length === 0) {
        return {
          success: false,
          message: '会社IDが指定されていません',
          errors: ['会社IDは必須です'],
        };
      }

      // 3. データベースから会社情報を取得
      let company: PrismaCompany | null;
      try {
        company = await CompanyRepository.findById(id);
      } catch (error) {
        logger.error('会社情報取得エラー（ID指定）', {
          error: error instanceof Error ? error.message : String(error),
          company_id: id,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '会社情報の取得に失敗しました',
          errors: ['データベースエラーが発生しました'],
        };
      }

      if (!company) {
        logger.warn('会社情報が見つかりませんでした', {
          company_id: id,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '指定された会社が見つかりませんでした',
          errors: ['会社が存在しません'],
        };
      }

      logger.info('会社情報取得完了（ID指定）', {
        company_id: company.id,
        company_name: company.name,
        is_active: company.is_active,
        transaction_id: txnId,
      });

      tracker.end({
        company_id: company.id,
        found: true,
      });

      return {
        success: true,
        data: company,
        message: '会社情報を取得しました',
      };
    } catch (error) {
      logger.error('会社情報取得処理エラー（ID指定）', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        company_id: id,
        is_admin: isAdmin,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        company_id: id,
      });

      return {
        success: false,
        message: '会社情報の取得でエラーが発生しました',
        errors: ['システムエラーが発生しました'],
      };
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 会社情報を作成
   * - 管理者のみアクセス可能
   */
  static async createCompany(companyData: CreateCompanyData, isAdmin: boolean): Promise<{
    success: boolean;
    data?: PrismaCompany;
    message: string;
    errors?: string[];
  }> {
    const tracker = new PerformanceTracker('CompanyService.createCompany');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('会社作成処理開始', {
        company_name: companyData.name,
        company_code: companyData.code,
        is_admin: isAdmin,
        transaction_id: txnId,
      });

      // 1. 権限チェック（管理者のみ）
      if (!isAdmin) {
        logger.warn('会社作成拒否（権限不足）', {
          company_name: companyData.name,
          is_admin: isAdmin,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '会社作成の権限がありません',
          errors: ['管理者権限が必要です'],
        };
      }

      // 2. 重複チェック
      const existingByName = await CompanyRepository.findByName(companyData.name);
      if (existingByName) {
        logger.warn('会社作成失敗（会社名重複）', {
          company_name: companyData.name,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '指定された会社名は既に登録されています',
          errors: ['会社名が重複しています'],
        };
      }

      const existingByCode = await CompanyRepository.findByCode(companyData.code);
      if (existingByCode) {
        logger.warn('会社作成失敗（会社コード重複）', {
          company_code: companyData.code,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '指定された会社コードは既に登録されています',
          errors: ['会社コードが重複しています'],
        };
      }

      // 3. 会社を作成
      let company: PrismaCompany;
      try {
        company = await CompanyRepository.create(companyData);
      } catch (error) {
        logger.error('会社作成エラー', {
          error: error instanceof Error ? error.message : String(error),
          company_data: companyData,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '会社の作成に失敗しました',
          errors: ['データベースエラーが発生しました'],
        };
      }

      logger.info('会社作成完了', {
        company_id: company.id,
        company_name: company.name,
        company_code: company.code,
        transaction_id: txnId,
      });

      tracker.end({
        company_id: company.id,
        company_name: company.name,
      });

      return {
        success: true,
        data: company,
        message: '会社を作成しました',
      };
    } catch (error) {
      logger.error('会社作成処理エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        company_data: companyData,
        is_admin: isAdmin,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        company_data: companyData,
      });

      return {
        success: false,
        message: '会社の作成でエラーが発生しました',
        errors: ['システムエラーが発生しました'],
      };
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 会社情報を更新
   * - 管理者のみアクセス可能
   */
  static async updateCompany(id: string, updateData: UpdateCompanyData, isAdmin: boolean): Promise<{
    success: boolean;
    data?: PrismaCompany;
    message: string;
    errors?: string[];
  }> {
    const tracker = new PerformanceTracker('CompanyService.updateCompany');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('会社更新処理開始', {
        company_id: id,
        update_data: updateData,
        is_admin: isAdmin,
        transaction_id: txnId,
      });

      // 1. 権限チェック（管理者のみ）
      if (!isAdmin) {
        logger.warn('会社更新拒否（権限不足）', {
          company_id: id,
          is_admin: isAdmin,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '会社情報更新の権限がありません',
          errors: ['管理者権限が必要です'],
        };
      }

      // 2. 会社の存在確認
      const existingCompany = await CompanyRepository.findById(id);
      if (!existingCompany) {
        logger.warn('会社更新失敗（会社が見つからない）', {
          company_id: id,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '更新対象の会社が見つかりませんでした',
          errors: ['会社が存在しません'],
        };
      }

      // 3. 重複チェック（名前またはコードが変更される場合）
      if (updateData.name && updateData.name !== existingCompany.name) {
        const duplicateByName = await CompanyRepository.findByName(updateData.name);
        if (duplicateByName) {
          logger.warn('会社更新失敗（会社名重複）', {
            company_id: id,
            new_name: updateData.name,
            transaction_id: txnId,
          });

          return {
            success: false,
            message: '指定された会社名は既に登録されています',
            errors: ['会社名が重複しています'],
          };
        }
      }

      if (updateData.code && updateData.code !== existingCompany.code) {
        const duplicateByCode = await CompanyRepository.findByCode(updateData.code);
        if (duplicateByCode) {
          logger.warn('会社更新失敗（会社コード重複）', {
            company_id: id,
            new_code: updateData.code,
            transaction_id: txnId,
          });

          return {
            success: false,
            message: '指定された会社コードは既に登録されています',
            errors: ['会社コードが重複しています'],
          };
        }
      }

      // 4. 会社情報を更新
      let company: PrismaCompany;
      try {
        company = await CompanyRepository.update(id, updateData);
      } catch (error) {
        logger.error('会社更新エラー', {
          error: error instanceof Error ? error.message : String(error),
          company_id: id,
          update_data: updateData,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '会社情報の更新に失敗しました',
          errors: ['データベースエラーが発生しました'],
        };
      }

      logger.info('会社更新完了', {
        company_id: company.id,
        company_name: company.name,
        company_code: company.code,
        transaction_id: txnId,
      });

      tracker.end({
        company_id: company.id,
        updated_fields: Object.keys(updateData),
      });

      return {
        success: true,
        data: company,
        message: '会社情報を更新しました',
      };
    } catch (error) {
      logger.error('会社更新処理エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        company_id: id,
        update_data: updateData,
        is_admin: isAdmin,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        company_id: id,
      });

      return {
        success: false,
        message: '会社情報の更新でエラーが発生しました',
        errors: ['システムエラーが発生しました'],
      };
    } finally {
      transactionContext.current = null;
    }
  }

  /**
   * 会社情報を削除
   * - 管理者のみアクセス可能
   */
  static async deleteCompany(id: string, isAdmin: boolean): Promise<{
    success: boolean;
    message: string;
    errors?: string[];
  }> {
    const tracker = new PerformanceTracker('CompanyService.deleteCompany');
    const txnId = transactionContext.generateId();
    transactionContext.current = txnId;

    try {
      logger.info('会社削除処理開始', {
        company_id: id,
        is_admin: isAdmin,
        transaction_id: txnId,
      });

      // 1. 権限チェック（管理者のみ）
      if (!isAdmin) {
        logger.warn('会社削除拒否（権限不足）', {
          company_id: id,
          is_admin: isAdmin,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '会社削除の権限がありません',
          errors: ['管理者権限が必要です'],
        };
      }

      // 2. 会社の存在確認
      const existingCompany = await CompanyRepository.findById(id);
      if (!existingCompany) {
        logger.warn('会社削除失敗（会社が見つからない）', {
          company_id: id,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '削除対象の会社が見つかりませんでした',
          errors: ['会社が存在しません'],
        };
      }

      // 3. 会社を削除
      try {
        await CompanyRepository.delete(id);
      } catch (error) {
        logger.error('会社削除エラー', {
          error: error instanceof Error ? error.message : String(error),
          company_id: id,
          transaction_id: txnId,
        });

        return {
          success: false,
          message: '会社の削除に失敗しました',
          errors: ['データベースエラーが発生しました'],
        };
      }

      logger.info('会社削除完了', {
        company_id: id,
        company_name: existingCompany.name,
        transaction_id: txnId,
      });

      tracker.end({
        company_id: id,
        company_name: existingCompany.name,
      });

      return {
        success: true,
        message: '会社を削除しました',
      };
    } catch (error) {
      logger.error('会社削除処理エラー', {
        error: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
        company_id: id,
        is_admin: isAdmin,
        transaction_id: txnId,
      });

      tracker.end({
        error: true,
        company_id: id,
      });

      return {
        success: false,
        message: '会社の削除でエラーが発生しました',
        errors: ['システムエラーが発生しました'],
      };
    } finally {
      transactionContext.current = null;
    }
  }
}