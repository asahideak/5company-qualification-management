// 共通型定義
export interface Employee {
  employee_id: string;
  name: string;
  company: string;
  department: string;
  email?: string;
  is_admin?: boolean;
}

export interface Qualification {
  id: string;
  name: string;
  category: string;
  obtained_date: string;
  expiry_date?: string;
  certificate_number?: string;
  employee_id: string;
  created_at: string;
  updated_at: string;
}

export interface QualificationMaster {
  id: string;
  name: string;
  category: string;
  validity_period_months?: number;
  issuing_organization: string;
  description?: string;
}

export interface AuthUser {
  employee: Employee;
  permissions: string[];
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: string[];
}

export interface QualificationSearchRequest {
  query: string;
  category?: string;
  limit?: number;
}

export interface QualificationSearchResult {
  qualifications: QualificationMaster[];
  total: number;
}

export interface DeviceInfo {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  userAgent: string;
}

export interface SaveOptions {
  saveToLocal: boolean;
  expiresAt?: Date;
}

// ==========================================
// APIエンドポイント定数
// ==========================================
export const API_PATHS = {
  AUTH: {
    LOGIN: '/api/auth/login',
    ME: '/api/auth/me',
    REFRESH: '/api/auth/refresh',
  },
  EMPLOYEES: {
    PROFILE: '/api/employees/profile',
    UPDATE_PROFILE: '/api/employees/profile',
  },
  QUALIFICATIONS: {
    SEARCH: '/api/qualifications/search',
    LIST: '/api/qualifications',
    CREATE: '/api/qualifications',
    DETAIL: (id: string): string => `/api/qualifications/${id}`,
    LIST_WITH_FILTERS: '/api/qualifications/list',
    STATISTICS: '/api/qualifications/statistics',
    EXPORT_CSV: '/api/qualifications/export/csv',
  },
  BLUELAMP: {
    SEARCH: '/api/bluelamp/search',
  },
  COMPANIES: {
    LIST: '/api/companies',
  },
} as const;

// ==========================================
// 認証関連型定義
// ==========================================
export interface LoginRequest {
  employee_id: string;
  name: string;
  company: string;
  department: string;
}

export interface LoginResponse {
  success: boolean;
  data?: {
    token: string;
    refreshToken: string;
    employee: Employee;
    permissions: string[];
  };
  message?: string;
  errors?: string[];
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface RefreshTokenResponse {
  success: boolean;
  data?: {
    token: string;
    refreshToken: string;
  };
  message?: string;
  errors?: string[];
}

export interface MeResponse {
  success: boolean;
  data?: AuthUser;
  message?: string;
  errors?: string[];
}

// ==========================================
// JWT関連型定義
// ==========================================
export interface JWTPayload {
  employee_id: string;
  name: string;
  company: string;
  department: string;
  is_admin: boolean;
  iat: number;
  exp: number;
}

export interface RefreshTokenPayload {
  employee_id: string;
  tokenVersion: number;
  iat: number;
  exp: number;
}

// ==========================================
// 社員プロフィール管理
// ==========================================
export interface EmployeeProfile {
  employeeId: string;
  name: string;
  company: string;
  department: string;
  metadata: EmployeeMetadata;
}

export interface EmployeeMetadata {
  saveSettings: SaveSettings;
  deviceType: DeviceType;
  lastAccessDate: Date;
}

export interface SaveSettings {
  saveToLocal: boolean;
  isPersonalDevice: boolean;
}

export type DeviceType = 'personal' | 'shared' | 'unknown';

// ==========================================
// ブルーランプ検索関連
// ==========================================
export interface BlueLampSearchRequest {
  searchQuery: string;
}

export interface BlueLampSearchResponse {
  success: boolean;
  qualifications: BlueLampQualification[];
  totalCount: number;
  searchTime?: number;
  fallbackUsed?: boolean;
}

export interface BlueLampQualification {
  id: string;
  name: string;
  category: string;
  issuer: string;
  validityPeriod?: {
    years: number;
    description: string;
  };
  description?: string;
}

// ==========================================
// 資格登録フォーム
// ==========================================
export interface QualificationRegistrationForm {
  employeeProfile: EmployeeProfile;
  selectedQualification: BlueLampQualification | null;
  acquisitionDate: string;
  certificateNumber: string;
  saveChoice: SaveChoice;
}

export type SaveChoice = 'save' | 'nosave';

export interface QualificationRegistrationRequest {
  employeeId: string;
  qualificationId: string;
  acquisitionDate: string;
  certificateNumber?: string; // exactOptionalPropertyTypes対応: undefined | string
}

export interface QualificationRegistrationResponse {
  success: boolean;
  qualificationId: string;
  message: string;
  redirectUrl?: string;
}

// ==========================================
// UIステート管理
// ==========================================
export interface QualificationSearchUIState {
  employeeForm: EmployeeFormState;
  searchForm: SearchFormState;
  searchResults: SearchResultsState;
  registrationForm: RegistrationFormState;
}

export interface EmployeeFormState {
  employeeId: string;
  name: string;
  company: string;
  department: string;
  saveChoice: SaveChoice;
  isValid: boolean;
}

export interface SearchFormState {
  query: string;
  isSearching: boolean;
  hasSearched: boolean;
}

export interface SearchResultsState {
  isVisible: boolean;
  results: BlueLampQualification[];
  selectedQualificationId: string | null;
  total: number;
  error: string | null;
}

export interface RegistrationFormState {
  isVisible: boolean;
  acquisitionDate: string;
  certificateNumber: string;
  isValid: boolean;
  isSubmitting: boolean;
}

// ==========================================
// バリデーション関連
// ==========================================
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface FormValidationRules {
  required: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: RegExp;
  customValidator?: (value: string) => ValidationResult;
}

// ==========================================
// エラーハンドリング
// ==========================================
export interface FormError {
  field: string;
  message: string;
  type: ErrorType;
}

export type ErrorType = 'required' | 'format' | 'length' | 'api' | 'network' | 'validation';

export interface SearchError {
  message: string;
  type: 'bluelamp_timeout' | 'bluelamp_error' | 'network_error' | 'fallback_failed';
  retryable: boolean;
}

// ==========================================
// 型ガード関数
// ==========================================
export function isEmployeeProfile(obj: unknown): obj is EmployeeProfile {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }
  const profile = obj as Record<string, unknown>;
  return (
    typeof profile.employeeId === 'string' &&
    typeof profile.name === 'string' &&
    typeof profile.company === 'string' &&
    typeof profile.department === 'string' &&
    isEmployeeMetadata(profile.metadata)
  );
}

export function isEmployeeMetadata(obj: unknown): obj is EmployeeMetadata {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }
  const metadata = obj as Record<string, unknown>;
  return (
    isSaveSettings(metadata.saveSettings) &&
    isDeviceType(metadata.deviceType) &&
    metadata.lastAccessDate instanceof Date
  );
}

export function isSaveSettings(obj: unknown): obj is SaveSettings {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }
  const settings = obj as Record<string, unknown>;
  return (
    typeof settings.saveToLocal === 'boolean' &&
    typeof settings.isPersonalDevice === 'boolean'
  );
}

export function isDeviceType(value: unknown): value is DeviceType {
  return typeof value === 'string' && ['personal', 'shared', 'unknown'].includes(value);
}

export function isBlueLampQualification(obj: unknown): obj is BlueLampQualification {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }
  const qual = obj as Record<string, unknown>;
  return (
    typeof qual.id === 'string' &&
    typeof qual.name === 'string' &&
    typeof qual.category === 'string' &&
    typeof qual.issuer === 'string'
  );
}

export function isSaveChoice(value: unknown): value is SaveChoice {
  return typeof value === 'string' && ['save', 'nosave'].includes(value);
}

export function isValidationResult(obj: unknown): obj is ValidationResult {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }
  const result = obj as Record<string, unknown>;
  return (
    typeof result.isValid === 'boolean' &&
    Array.isArray(result.errors) &&
    result.errors.every(error => typeof error === 'string')
  );
}

// ==========================================
// 資格一覧・期限管理ページ（P-002）
// ==========================================

// 権限管理
export type UserRole = 'admin' | 'employee';

export interface UserInfo {
  employeeId: string;
  name: string;
  company: string;
  department: string;
  role: UserRole;
}

// 統計情報（管理者用ダッシュボード）
export interface QualificationStatistics {
  totalQualifications: number;
  totalEmployees: number;
  expiringUrgent: number;
  newRegistrationsThisMonth: number;
}

// 期限状態管理
export type QualificationStatus = 'valid' | 'warning' | 'urgent' | 'expired';

export interface QualificationStatusInfo {
  status: QualificationStatus;
  daysUntilExpiry: number;
  renewalRecommendedDate?: string;
}

// 資格一覧表示用の拡張型
export interface QualificationListItem {
  id: string;
  name: string;
  obtainedDate: string;
  expiryDate?: string;
  renewalDate?: string;
  certificateNumber?: string;
  employee: {
    employeeId: string;
    name: string;
    company: string;
    department: string;
  };
  statusInfo: QualificationStatusInfo;
}

// フィルター・検索条件
export interface QualificationListFilters {
  qualificationName?: string;
  company?: string;
  status?: QualificationStatus | '';
  employeeId?: string;
  department?: string;
}

// 資格一覧検索リクエスト
export interface QualificationListRequest {
  filters: QualificationListFilters;
  page?: number;
  limit?: number;
  sortBy?: QualificationSortField;
  sortOrder?: 'asc' | 'desc';
}

export type QualificationSortField = 'name' | 'obtainedDate' | 'expiryDate' | 'employeeName' | 'company';

// 資格一覧レスポンス
export interface QualificationListResponse {
  success: boolean;
  data: {
    qualifications: QualificationListItem[];
    total: number;
    page: number;
    totalPages: number;
    statistics?: QualificationStatistics; // 管理者の場合のみ
  };
  message?: string;
}

// CSV出力関連
export interface CSVExportRequest {
  filters: QualificationListFilters;
  includeExpired?: boolean;
  includeStatistics?: boolean;
}

export interface CSVExportResponse {
  success: boolean;
  data?: {
    downloadUrl: string;
    filename: string;
    expiresAt: string;
  };
  message?: string;
}

// UIステート（資格一覧ページ）
export interface QualificationListUIState {
  userInfo: UserInfo;
  filters: QualificationListFilters;
  qualifications: QualificationListItem[];
  statistics?: QualificationStatistics;
  isLoading: boolean;
  isSearching: boolean;
  isExporting: boolean;
  pagination: {
    page: number;
    total: number;
    totalPages: number;
    limit: number;
  };
  sorting: {
    field: QualificationSortField;
    order: 'asc' | 'desc';
  };
  error: string | null;
}

// 期限切迫アラート
export interface ExpiryAlert {
  qualificationId: string;
  qualificationName: string;
  employeeName: string;
  expiryDate: string;
  daysUntilExpiry: number;
  alertType: 'warning' | 'urgent';
}

// 会社リスト（フィルター用）
export interface CompanyOption {
  value: string;
  label: string;
  employeeCount: number;
}

// ==========================================
// 型ガード関数（資格一覧ページ）
// ==========================================
export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && ['admin', 'employee'].includes(value);
}

export function isQualificationStatus(value: unknown): value is QualificationStatus {
  return typeof value === 'string' && ['valid', 'warning', 'urgent', 'expired'].includes(value);
}

export function isQualificationSortField(value: unknown): value is QualificationSortField {
  return typeof value === 'string' &&
    ['name', 'obtainedDate', 'expiryDate', 'employeeName', 'company'].includes(value);
}

export function isUserInfo(obj: unknown): obj is UserInfo {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }
  const user = obj as Record<string, unknown>;
  return (
    typeof user.employeeId === 'string' &&
    typeof user.name === 'string' &&
    typeof user.company === 'string' &&
    typeof user.department === 'string' &&
    isUserRole(user.role)
  );
}

export function isQualificationStatusInfo(obj: unknown): obj is QualificationStatusInfo {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }
  const status = obj as Record<string, unknown>;
  return (
    isQualificationStatus(status.status) &&
    typeof status.daysUntilExpiry === 'number' &&
    (status.renewalRecommendedDate === undefined || typeof status.renewalRecommendedDate === 'string')
  );
}

export function isQualificationListItem(obj: unknown): obj is QualificationListItem {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }
  const item = obj as Record<string, unknown>;
  return (
    typeof item.id === 'string' &&
    typeof item.name === 'string' &&
    typeof item.obtainedDate === 'string' &&
    (item.expiryDate === undefined || typeof item.expiryDate === 'string') &&
    (item.renewalDate === undefined || typeof item.renewalDate === 'string') &&
    (item.certificateNumber === undefined || typeof item.certificateNumber === 'string') &&
    typeof item.employee === 'object' && item.employee !== null &&
    isQualificationStatusInfo(item.statusInfo)
  );
}

// ==========================================
// 型ガード関数（認証関連）
// ==========================================
export function isLoginRequest(obj: unknown): obj is LoginRequest {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }
  const req = obj as Record<string, unknown>;
  return (
    typeof req.employee_id === 'string' &&
    typeof req.name === 'string' &&
    typeof req.company === 'string' &&
    typeof req.department === 'string'
  );
}

export function isRefreshTokenRequest(obj: unknown): obj is RefreshTokenRequest {
  if (typeof obj !== 'object' || obj === null) {
    return false;
  }
  const req = obj as Record<string, unknown>;
  return typeof req.refreshToken === 'string';
}