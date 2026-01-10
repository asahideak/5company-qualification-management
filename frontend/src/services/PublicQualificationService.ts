import {
  API_PATHS,
  QualificationRegistrationRequest,
  QualificationRegistrationResponse,
  ApiResponse
} from '@/types';
import { logger } from '@/lib/logger';

/**
 * パブリック資格登録サービス
 * 認証不要でアクセス可能な資格登録API用のHTTPクライアント
 */
export class PublicQualificationService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8721';
  }

  /**
   * 公開API経由で資格を登録します（認証不要）
   * 実API統合: POST /api/qualifications
   */
  async registerQualification(request: QualificationRegistrationRequest): Promise<QualificationRegistrationResponse> {
    logger.debug('Registering qualification via public API', {
      employeeId: request.employeeId,
      qualificationId: request.qualificationId,
      endpoint: '/api/public/qualifications'
    });

    try {
      const response = await fetch(`${this.baseUrl}/api/public/qualifications`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          employee_id: request.employeeId,
          qualification_id: request.qualificationId,
          obtained_date: request.acquisitionDate,
          certificate_number: request.certificateNumber
        }),
      });

      const result: ApiResponse<QualificationRegistrationResponse> = await response.json();

      if (!response.ok) {
        const errorMessage = result.message || `HTTP ${response.status}: ${response.statusText}`;
        throw new Error(errorMessage);
      }

      if (!result.success || !result.data) {
        throw new Error(result.message || '資格登録に失敗しました');
      }

      logger.info('Qualification registered successfully via public API', {
        qualificationId: result.data.qualificationId,
        employeeId: request.employeeId
      });

      return result.data;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to register qualification via public API', {
        error: error.message,
        employeeId: request.employeeId,
        qualificationId: request.qualificationId,
        endpoint: '/api/public/qualifications'
      });
      throw error;
    }
  }
}

// シングルトンインスタンスをエクスポート
export const publicQualificationService = new PublicQualificationService();