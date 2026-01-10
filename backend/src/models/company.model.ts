import { Company } from '@prisma/client';

/**
 * 会社モデル
 * - 会社マスター管理
 * - フィルター用データ提供
 */

export interface CompanyModel extends Company {
  // 基本的にはPrismaのCompanyモデルをそのまま使用
}

/**
 * 会社作成用データ型
 */
export interface CreateCompanyData {
  name: string;         // 会社名（一意）
  code: string;         // 会社コード（一意）
  is_active?: boolean;  // アクティブフラグ（デフォルト: true）
}

/**
 * 会社更新用データ型
 */
export interface UpdateCompanyData {
  name?: string;
  code?: string;
  is_active?: boolean;
}

/**
 * 会社検索フィルター
 */
export interface CompanyFilters {
  is_active?: boolean;  // アクティブフラグでフィルター
  name_contains?: string; // 会社名部分一致検索
}

/**
 * 会社オプション型（フロントエンド用）
 */
export interface CompanyOption {
  value: string;   // 会社名
  label: string;   // 表示名
}