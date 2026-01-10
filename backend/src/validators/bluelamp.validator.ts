import { z } from 'zod';
import logger from '../lib/logger';
import { BlueLampSearchRequest } from '../types';

// ブルーランプ検索リクエストのバリデーションスキーマ
export const BlueLampSearchRequestSchema = z.object({
  searchQuery: z.string()
    .min(1, '検索クエリは必須です')
    .max(100, '検索クエリは100文字以内で入力してください')
    .trim()
    .refine((value) => value.length > 0, {
      message: '検索クエリは空文字列にできません'
    })
    .refine((value) => !/^\s+$/.test(value), {
      message: '検索クエリは空白文字のみにできません'
    })
    .refine((value) => {
      // 危険な文字列をチェック
      const dangerousPatterns = [
        /<script/i,
        /javascript:/i,
        /on\w+=/i,
        /%3c/i,
        /%3e/i
      ];
      return !dangerousPatterns.some(pattern => pattern.test(value));
    }, {
      message: '無効な文字が含まれています'
    })
});

/**
 * ブルーランプ検索リクエストを検証
 */
export function validateBlueLampSearchRequest(data: unknown): {
  isValid: boolean;
  data?: BlueLampSearchRequest;
  errors?: string[]
} {
  try {
    const validated = BlueLampSearchRequestSchema.parse(data);

    logger.debug('BlueLamp search request validation successful', {
      searchQuery: validated.searchQuery
    });

    return {
      isValid: true,
      data: validated
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errors = error.errors.map(err => err.message);

      logger.warn('BlueLamp search request validation failed', {
        errors,
        receivedData: data
      });

      return {
        isValid: false,
        errors
      };
    }

    logger.error('Unexpected validation error', {
      error: error instanceof Error ? error.message : String(error)
    });

    return {
      isValid: false,
      errors: ['バリデーションエラーが発生しました']
    };
  }
}

/**
 * 検索クエリをサニタイズ
 */
export function sanitizeSearchQuery(query: string): string {
  return query
    .trim()
    .replace(/[<>]/g, '') // HTMLタグの開始・終了文字を除去
    .replace(/javascript:/gi, '') // JavaScript URLを除去
    .replace(/on\w+=/gi, '') // イベントハンドラを除去
    .replace(/[^\w\s\u3040-\u309F\u30A0-\u30FF\u4E00-\u9FAF]/g, '') // 日本語・英数字・スペース以外を除去
    .substring(0, 100); // 最大長制限
}

/**
 * 検索クエリが有効かチェック
 */
export function isValidSearchQuery(query: unknown): query is string {
  if (typeof query !== 'string') {
    return false;
  }

  const sanitized = sanitizeSearchQuery(query);
  return sanitized.length > 0 && sanitized.length <= 100;
}

/**
 * バリデーション結果のヘルパー関数
 */
export function createValidationError(message: string): { isValid: false; errors: string[] } {
  return {
    isValid: false,
    errors: [message]
  };
}

export function createValidationSuccess<T>(data: T): { isValid: true; data: T } {
  return {
    isValid: true,
    data
  };
}