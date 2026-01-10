import { z } from 'zod';
import logger from '../lib/logger';
import { CreateCompanyData, UpdateCompanyData, CompanyFilters } from '../models/company.model';

/**
 * 会社作成リクエストのバリデーションスキーマ
 */
export const createCompanySchema = z.object({
  name: z
    .string()
    .min(1, '会社名は必須です')
    .max(100, '会社名は100文字以内で入力してください')
    .trim(),
  code: z
    .string()
    .min(2, '会社コードは2文字以上で入力してください')
    .max(10, '会社コードは10文字以内で入力してください')
    .regex(/^[A-Z0-9]+$/, '会社コードは大文字の英数字のみで入力してください'),
  is_active: z
    .boolean()
    .optional()
    .default(true),
});

/**
 * 会社更新リクエストのバリデーションスキーマ
 */
export const updateCompanySchema = z.object({
  name: z
    .string()
    .min(1, '会社名は必須です')
    .max(100, '会社名は100文字以内で入力してください')
    .trim()
    .optional(),
  code: z
    .string()
    .min(2, '会社コードは2文字以上で入力してください')
    .max(10, '会社コードは10文字以内で入力してください')
    .regex(/^[A-Z0-9]+$/, '会社コードは大文字の英数字のみで入力してください')
    .optional(),
  is_active: z
    .boolean()
    .optional(),
});

/**
 * 会社検索フィルターのバリデーションスキーマ
 */
export const companyFiltersSchema = z.object({
  is_active: z
    .boolean()
    .optional(),
  name_contains: z
    .string()
    .max(50, '検索文字列は50文字以内で入力してください')
    .optional(),
});

/**
 * 会社バリデーター
 */
export class CompanyValidator {
  /**
   * 会社作成リクエストをバリデーションする
   */
  static validateCreateCompany(data: unknown): {
    success: boolean;
    data?: CreateCompanyData;
    errors: string[];
  } {
    try {
      const validated = createCompanySchema.parse(data);

      logger.debug('会社作成リクエストバリデーション成功', {
        name: validated.name,
        code: validated.code,
        is_active: validated.is_active,
      });

      return {
        success: true,
        data: validated,
        errors: [],
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => err.message);

        logger.warn('会社作成リクエストバリデーション失敗', {
          errors,
          receivedData: typeof data === 'object' ? data : { type: typeof data },
        });

        return {
          success: false,
          errors,
        };
      }

      logger.error('会社作成リクエストバリデーションエラー', {
        error: error instanceof Error ? error.message : String(error),
      });

      return {
        success: false,
        errors: ['バリデーション処理でエラーが発生しました'],
      };
    }
  }

  /**
   * 会社更新リクエストをバリデーションする
   */
  static validateUpdateCompany(data: unknown): {
    success: boolean;
    data?: UpdateCompanyData;
    errors: string[];
  } {
    try {
      const validated = updateCompanySchema.parse(data);

      logger.debug('会社更新リクエストバリデーション成功', {
        name: validated.name,
        code: validated.code,
        is_active: validated.is_active,
      });

      return {
        success: true,
        data: validated as UpdateCompanyData,
        errors: [],
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => err.message);

        logger.warn('会社更新リクエストバリデーション失敗', {
          errors,
          receivedData: typeof data === 'object' ? data : { type: typeof data },
        });

        return {
          success: false,
          errors,
        };
      }

      logger.error('会社更新リクエストバリデーションエラー', {
        error: error instanceof Error ? error.message : String(error),
      });

      return {
        success: false,
        errors: ['バリデーション処理でエラーが発生しました'],
      };
    }
  }

  /**
   * 会社検索フィルターをバリデーションする
   */
  static validateCompanyFilters(data: unknown): {
    success: boolean;
    data?: CompanyFilters;
    errors: string[];
  } {
    try {
      const validated = companyFiltersSchema.parse(data);

      logger.debug('会社検索フィルターバリデーション成功', {
        is_active: validated.is_active,
        name_contains: validated.name_contains,
      });

      return {
        success: true,
        data: validated as CompanyFilters,
        errors: [],
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => err.message);

        logger.warn('会社検索フィルターバリデーション失敗', {
          errors,
          receivedData: typeof data === 'object' ? data : { type: typeof data },
        });

        return {
          success: false,
          errors,
        };
      }

      logger.error('会社検索フィルターバリデーションエラー', {
        error: error instanceof Error ? error.message : String(error),
      });

      return {
        success: false,
        errors: ['バリデーション処理でエラーが発生しました'],
      };
    }
  }

  /**
   * 会社名の正規化
   */
  static normalizeCompanyName(name: string): string {
    return name
      .trim()
      .replace(/\s+/g, ' ') // 連続した空白を1つに正規化
      .replace(/[　\u200B-\u200D\uFEFF]/g, ''); // 全角スペースと不可視文字を除去
  }

  /**
   * 会社コードの正規化
   */
  static normalizeCompanyCode(code: string): string {
    return code
      .replace(/[^A-Z0-9]/g, '') // 英数字以外を除去
      .toUpperCase(); // 大文字変換
  }

  /**
   * 会社データの前処理（正規化）
   */
  static preprocessCompanyData(data: any): any {
    if (typeof data !== 'object' || data === null) {
      return data;
    }

    const processed = { ...data };

    if (typeof processed.name === 'string') {
      processed.name = this.normalizeCompanyName(processed.name);
    }

    if (typeof processed.code === 'string') {
      processed.code = this.normalizeCompanyCode(processed.code);
    }

    return processed;
  }

  /**
   * セキュリティ強化: 悪意のある入力パターンをチェック
   */
  static detectMaliciousInput(data: any): { isSafe: boolean; issues: string[] } {
    const issues: string[] = [];

    // SQLインジェクション疑義のあるパターン
    const sqlPatterns = [
      /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER)\b)/i,
      /(UNION\s+SELECT)/i,
      /(\b(OR|AND)\s+\d+\s*=\s*\d+)/i,
      /'(\s*OR\s*')/i,
    ];

    // XSS疑義のあるパターン
    const xssPatterns = [
      /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
      /javascript:/gi,
      /on\w+\s*=/gi,
    ];

    // 全フィールドをチェック
    const checkValue = (value: any, fieldName: string): void => {
      if (typeof value === 'string') {
        // SQLインジェクションチェック
        for (const pattern of sqlPatterns) {
          if (pattern.test(value)) {
            issues.push(`${fieldName}にSQLインジェクション疑義のある入力が検出されました`);
            break;
          }
        }

        // XSSチェック
        for (const pattern of xssPatterns) {
          if (pattern.test(value)) {
            issues.push(`${fieldName}にXSS疑義のある入力が検出されました`);
            break;
          }
        }

        // 異常に長い文字列
        if (value.length > 200) {
          issues.push(`${fieldName}の入力が異常に長すぎます`);
        }
      }
    };

    if (typeof data === 'object' && data !== null) {
      for (const [key, value] of Object.entries(data)) {
        checkValue(value, key);
      }
    }

    if (issues.length > 0) {
      logger.warn('悪意のある入力パターンを検出', {
        issues,
        dataType: typeof data,
      });
    }

    return {
      isSafe: issues.length === 0,
      issues,
    };
  }
}