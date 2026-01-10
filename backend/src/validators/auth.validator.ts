import { z } from 'zod';
import { LoginRequest, RefreshTokenRequest } from '../types';
import logger from '../lib/logger';

/**
 * ログインリクエストのバリデーションスキーマ
 */
export const loginRequestSchema = z.object({
  employee_id: z
    .string()
    .min(3, '社員番号は3文字以上で入力してください')
    .max(20, '社員番号は20文字以内で入力してください')
    .regex(/^[a-zA-Z0-9-]+$/, '社員番号は英数字とハイフンのみで入力してください'),
  name: z
    .string()
    .min(1, '氏名は必須です')
    .max(50, '氏名は50文字以内で入力してください')
    .trim(),
  company: z
    .string()
    .min(1, '所属会社は必須です')
    .max(100, '所属会社は100文字以内で入力してください')
    .trim(),
  department: z
    .string()
    .min(1, '部署は必須です')
    .max(100, '部署は100文字以内で入力してください')
    .trim(),
});

/**
 * リフレッシュトークンリクエストのバリデーションスキーマ
 */
export const refreshTokenRequestSchema = z.object({
  refreshToken: z
    .string()
    .min(1, 'リフレッシュトークンが必要です'),
});

/**
 * 認証バリデーター
 */
export class AuthValidator {
  /**
   * ログインリクエストをバリデーションする
   */
  static validateLoginRequest(data: unknown): {
    success: boolean;
    data?: LoginRequest;
    errors: string[];
  } {
    try {
      const validated = loginRequestSchema.parse(data);

      logger.debug('ログインリクエストバリデーション成功', {
        employee_id: validated.employee_id,
        company: validated.company,
        department: validated.department,
      });

      return {
        success: true,
        data: validated,
        errors: [],
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => err.message);

        logger.warn('ログインリクエストバリデーション失敗', {
          errors,
          receivedData: typeof data === 'object' ? data : { type: typeof data },
        });

        return {
          success: false,
          errors,
        };
      }

      logger.error('ログインリクエストバリデーションエラー', {
        error: error instanceof Error ? error.message : String(error),
      });

      return {
        success: false,
        errors: ['バリデーション処理でエラーが発生しました'],
      };
    }
  }

  /**
   * リフレッシュトークンリクエストをバリデーションする
   */
  static validateRefreshTokenRequest(data: unknown): {
    success: boolean;
    data?: RefreshTokenRequest;
    errors: string[];
  } {
    try {
      const validated = refreshTokenRequestSchema.parse(data);

      logger.debug('リフレッシュトークンリクエストバリデーション成功');

      return {
        success: true,
        data: validated,
        errors: [],
      };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => err.message);

        logger.warn('リフレッシュトークンリクエストバリデーション失敗', {
          errors,
        });

        return {
          success: false,
          errors,
        };
      }

      logger.error('リフレッシュトークンリクエストバリデーションエラー', {
        error: error instanceof Error ? error.message : String(error),
      });

      return {
        success: false,
        errors: ['バリデーション処理でエラーが発生しました'],
      };
    }
  }

  /**
   * 文字列の正規化（前後空白の除去、連続した空白の正規化等）
   */
  static normalizeStringField(input: string): string {
    return input
      .trim()
      .replace(/\s+/g, ' ') // 連続した空白を1つに正規化
      .replace(/[　\u200B-\u200D\uFEFF]/g, ''); // 全角スペースと不可視文字を除去
  }

  /**
   * 社員番号の正規化（英数字とハイフン以外を除去、大文字変換）
   */
  static normalizeEmployeeId(employeeId: string): string {
    return employeeId
      .replace(/[^a-zA-Z0-9-]/g, '') // 英数字とハイフン以外を除去
      .toUpperCase(); // 大文字変換
  }

  /**
   * 入力データの前処理（正規化）
   */
  static preprocessLoginData(data: any): any {
    if (typeof data !== 'object' || data === null) {
      return data;
    }

    const processed = { ...data };

    if (typeof processed.employee_id === 'string') {
      processed.employee_id = this.normalizeEmployeeId(processed.employee_id);
    }

    if (typeof processed.name === 'string') {
      processed.name = this.normalizeStringField(processed.name);
    }

    if (typeof processed.company === 'string') {
      processed.company = this.normalizeStringField(processed.company);
    }

    if (typeof processed.department === 'string') {
      processed.department = this.normalizeStringField(processed.department);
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
        if (value.length > 1000) {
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