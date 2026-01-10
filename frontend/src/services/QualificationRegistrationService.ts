import {
  API_PATHS,
  QualificationRegistrationRequest,
  QualificationRegistrationResponse,
  ApiResponse
} from '@/types';
import { authClient } from '@/lib/authClient';
import { logger } from '@/lib/logger';

export class QualificationRegistrationService {
  /**
   * 資格を登録します
   * 実API統合: POST /api/qualifications
   */
  async registerQualification(request: QualificationRegistrationRequest): Promise<QualificationRegistrationResponse> {
    logger.debug('Registering qualification via API', {
      employeeId: request.employeeId,
      qualificationId: request.qualificationId,
      endpoint: API_PATHS.QUALIFICATIONS.CREATE
    });

    try {
      const response = await authClient.post(
        API_PATHS.QUALIFICATIONS.CREATE,
        {
          employee_id: request.employeeId,
          qualification_id: request.qualificationId,
          obtained_date: request.acquisitionDate,
          certificate_number: request.certificateNumber
        }
      );

      const result: ApiResponse<QualificationRegistrationResponse> = await response.json();

      if (!result.success || !result.data) {
        throw new Error(result.message || '資格登録に失敗しました');
      }

      logger.info('Qualification registered successfully via API', {
        qualificationId: result.data.qualificationId,
        employeeId: request.employeeId
      });

      return result.data;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to register qualification via API', {
        error: error.message,
        employeeId: request.employeeId,
        qualificationId: request.qualificationId,
        endpoint: API_PATHS.QUALIFICATIONS.CREATE
      });
      throw error;
    }
  }
}

// シングルトンインスタンスをエクスポート
export const qualificationRegistrationService = new QualificationRegistrationService();