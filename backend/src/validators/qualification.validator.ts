import { z } from 'zod';
import type {
  QualificationRegistrationRequest,
  ValidationResult,
  BlueLampQualification
} from '../types/index.js';

/**
 * 資格登録リクエストのバリデーションスキーマ
 */
export const qualificationRegistrationSchema = z.object({
  employeeId: z
    .string()
    .min(1, '社員番号は必須です')
    .max(50, '社員番号は50文字以内で入力してください')
    .regex(/^[A-Z0-9_-]+$/i, '社員番号は英数字、ハイフン、アンダースコアのみ使用可能です'),

  qualificationId: z
    .string()
    .min(1, '資格IDは必須です')
    .max(100, '資格IDが不正です'),

  acquisitionDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, '取得日はYYYY-MM-DD形式で入力してください')
    .refine((date) => {
      const parsed = new Date(date);
      const today = new Date();
      const hundredYearsAgo = new Date(today.getFullYear() - 100, today.getMonth(), today.getDate());

      return parsed <= today && parsed >= hundredYearsAgo;
    }, '取得日は今日以前かつ過去100年以内の日付を入力してください'),

  certificateNumber: z
    .string()
    .max(100, '証明書番号は100文字以内で入力してください')
    .optional()
    .transform(val => val === '' ? undefined : val)
});

/**
 * ブルーランプ資格データのバリデーションスキーマ
 */
export const blueLampQualificationSchema = z.object({
  id: z.string().min(1, '資格IDは必須です'),
  name: z.string().min(1, '資格名は必須です'),
  category: z.string().min(1, 'カテゴリは必須です'),
  issuer: z.string().min(1, '発行機関は必須です'),
  validityPeriod: z.object({
    years: z.number().min(0, '有効期限年数は0以上である必要があります'),
    description: z.string()
  }).optional(),
  description: z.string().optional()
});

/**
 * 資格登録バリデータークラス
 */
export class QualificationValidator {
  /**
   * 資格登録リクエストをバリデーションする
   */
  static validateRegistrationRequest(data: unknown): ValidationResult {
    try {
      qualificationRegistrationSchema.parse(data);
      return { isValid: true, errors: [] };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => {
          const path = err.path.join('.');
          return `${path}: ${err.message}`;
        });
        return { isValid: false, errors };
      }
      return { isValid: false, errors: ['データ形式が不正です'] };
    }
  }

  /**
   * ブルーランプ資格データをバリデーションする
   */
  static validateBlueLampQualification(data: unknown): ValidationResult {
    try {
      blueLampQualificationSchema.parse(data);
      return { isValid: true, errors: [] };
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map(err => {
          const path = err.path.join('.');
          return `資格データ.${path}: ${err.message}`;
        });
        return { isValid: false, errors };
      }
      return { isValid: false, errors: ['ブルーランプ資格データが不正です'] };
    }
  }

  /**
   * 資格データの重複チェック用キーを生成
   */
  static generateDuplicationCheckKey(
    employeeId: string,
    qualificationName: string,
    acquisitionDate: string,
    certificateNumber?: string
  ): string {
    // 証明書番号がある場合は優先、ない場合は名前+日付で判定
    if (certificateNumber && certificateNumber.trim().length > 0) {
      return `cert_${certificateNumber.trim().toLowerCase()}`;
    }

    const normalizedName = qualificationName.trim().toLowerCase();
    const normalizedDate = acquisitionDate.trim();
    const normalizedEmployeeId = employeeId.trim().toLowerCase();

    return `emp_${normalizedEmployeeId}_${normalizedName}_${normalizedDate}`;
  }

  /**
   * 日付文字列をDateオブジェクトに変換（タイムゾーン考慮）
   */
  static parseDate(dateString: string): Date {
    // YYYY-MM-DD形式を強制的にUTC日付として解釈
    const parts = dateString.split('-');
    if (parts.length !== 3) {
      throw new Error(`Invalid date format: ${dateString}. Expected YYYY-MM-DD format.`);
    }

    const year = Number(parts[0]);
    const month = Number(parts[1]);
    const day = Number(parts[2]);

    if (isNaN(year) || isNaN(month) || isNaN(day)) {
      throw new Error(`Invalid date format: ${dateString}. All parts must be numbers.`);
    }

    if (year < 1000 || year > 9999 || month < 1 || month > 12 || day < 1 || day > 31) {
      throw new Error(`Invalid date values: ${dateString}. Year must be 1000-9999, month 1-12, day 1-31.`);
    }

    return new Date(Date.UTC(year, month - 1, day));
  }

  /**
   * 有効期限を計算する
   */
  static calculateExpiryDate(
    acquisitionDate: string,
    validityPeriodYears?: number
  ): Date | null {
    if (!validityPeriodYears || validityPeriodYears <= 0) {
      return null; // 無期限資格
    }

    const acquiredDate = this.parseDate(acquisitionDate);
    const expiryDate = new Date(acquiredDate);
    expiryDate.setFullYear(expiryDate.getFullYear() + validityPeriodYears);

    return expiryDate;
  }

  /**
   * 入力値のサニタイゼーション
   */
  static sanitizeInput(data: QualificationRegistrationRequest): QualificationRegistrationRequest {
    const sanitized: QualificationRegistrationRequest = {
      employeeId: data.employeeId.trim().toUpperCase(),
      qualificationId: data.qualificationId.trim(),
      acquisitionDate: data.acquisitionDate.trim()
    };

    // certificateNumberの処理 - exactOptionalPropertyTypes対応
    if (data.certificateNumber !== undefined) {
      const trimmed = data.certificateNumber.trim();
      if (trimmed.length > 0) {
        sanitized.certificateNumber = trimmed;
      }
    }

    return sanitized;
  }

  /**
   * ビジネスロジックバリデーション
   */
  static validateBusinessRules(
    request: QualificationRegistrationRequest,
    blueLampQual: BlueLampQualification
  ): ValidationResult {
    const errors: string[] = [];

    // 取得日が未来日でないかチェック（念のため再チェック）
    const acquisitionDate = this.parseDate(request.acquisitionDate);
    const today = new Date();
    if (acquisitionDate > today) {
      errors.push('取得日は今日以前の日付を入力してください');
    }

    // 資格データ整合性チェック
    if (!blueLampQual.id || blueLampQual.id !== request.qualificationId) {
      errors.push('選択された資格の情報が正しくありません');
    }

    // 証明書番号のフォーマットチェック（基本的な文字数・形式）
    if (request.certificateNumber) {
      const certNumber = request.certificateNumber.trim();
      if (certNumber.length > 0 && certNumber.length < 3) {
        errors.push('証明書番号は3文字以上で入力してください');
      }
    }

    return { isValid: errors.length === 0, errors };
  }
}

/**
 * 資格一覧リクエストバリデーションスキーマ
 */
export const qualificationListSchema = z.object({
  filters: z.object({
    qualificationName: z.string().max(200, '資格名は200文字以内です').optional(),
    company: z.string().max(100, '会社名は100文字以内です').optional(),
    status: z.enum(['valid', 'warning', 'urgent', 'expired', '']).optional(),
    employeeId: z.string().max(20, '社員IDは20文字以内です').optional(),
    department: z.string().max(100, '部署名は100文字以内です').optional()
  }),
  page: z.number().int().min(1, 'ページは1以上の整数である必要があります').default(1),
  limit: z.number().int().min(1, '取得件数は1以上である必要があります').max(1000, '取得件数は1000以下である必要があります').default(50),
  sortBy: z.enum(['name', 'obtainedDate', 'expiryDate', 'employeeName', 'company']).default('name'),
  sortOrder: z.enum(['asc', 'desc']).default('asc')
});

export type QualificationListInput = z.infer<typeof qualificationListSchema>;

/**
 * CSV出力リクエストバリデーションスキーマ
 */
export const csvExportSchema = z.object({
  filters: z.object({
    qualificationName: z.string().max(200, '資格名は200文字以内です').optional(),
    company: z.string().max(100, '会社名は100文字以内です').optional(),
    status: z.enum(['valid', 'warning', 'urgent', 'expired', '']).optional(),
    employeeId: z.string().max(20, '社員IDは20文字以内です').optional(),
    department: z.string().max(100, '部署名は100文字以内です').optional()
  }),
  includeExpired: z.boolean().default(true),
  includeStatistics: z.boolean().default(true)
});

export type CSVExportInput = z.infer<typeof csvExportSchema>;

/**
 * 型ガード関数
 */
export function isQualificationRegistrationRequest(data: unknown): data is QualificationRegistrationRequest {
  const validation = QualificationValidator.validateRegistrationRequest(data);
  return validation.isValid;
}

export default QualificationValidator;