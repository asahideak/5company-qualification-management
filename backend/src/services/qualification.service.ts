import { PrismaClient } from '@prisma/client';
import type {
  QualificationRegistrationRequest,
  QualificationRegistrationResponse,
  BlueLampQualification,
  Qualification,
  QualificationListItem,
  QualificationListFilters,
  QualificationStatistics,
  QualificationSortField,
  CSVExportRequest
} from '../types/index.js';
import { QualificationValidator } from '../validators/qualification.validator';
import QualificationRepository, { DuplicationCheckResult, CreateQualificationData } from '../repositories/qualification.repository';
import { blueLampService } from './bluelamp.service';
import logger from '../lib/logger';

/**
 * 資格登録結果の詳細情報
 */
export interface QualificationRegistrationResult {
  qualification: Qualification;
  duplicationCheck: DuplicationCheckResult;
  message: string;
  warnings?: string[];
}

/**
 * 資格サービスクラス
 */
export class QualificationService {
  private qualificationRepository: QualificationRepository;

  constructor(prisma: PrismaClient) {
    this.qualificationRepository = new QualificationRepository(prisma);
  }

  /**
   * 資格登録のメイン処理
   */
  async registerQualification(
    request: QualificationRegistrationRequest,
    blueLampQualification: BlueLampQualification
  ): Promise<QualificationRegistrationResult> {
    try {
      logger.info('Qualification registration started', {
        employeeId: request.employeeId,
        qualificationId: request.qualificationId,
        acquisitionDate: request.acquisitionDate
      });

      // 1. 入力値のサニタイゼーション
      const sanitizedRequest = QualificationValidator.sanitizeInput(request);

      // 2. バリデーション実行
      const validationResult = QualificationValidator.validateRegistrationRequest(sanitizedRequest);
      if (!validationResult.isValid) {
        throw new Error(`入力値エラー: ${validationResult.errors.join(', ')}`);
      }

      // 3. ブルーランプ資格データのバリデーション
      const blueLampValidationResult = QualificationValidator.validateBlueLampQualification(blueLampQualification);
      if (!blueLampValidationResult.isValid) {
        throw new Error(`資格データエラー: ${blueLampValidationResult.errors.join(', ')}`);
      }

      // 4. ビジネスルールバリデーション
      const businessValidationResult = QualificationValidator.validateBusinessRules(
        sanitizedRequest,
        blueLampQualification
      );
      if (!businessValidationResult.isValid) {
        throw new Error(`ビジネスルールエラー: ${businessValidationResult.errors.join(', ')}`);
      }

      // 5. 重複チェック
      const duplicationCheck = await this.qualificationRepository.checkDuplication(
        sanitizedRequest.employeeId,
        blueLampQualification.name,
        sanitizedRequest.acquisitionDate,
        sanitizedRequest.certificateNumber
      );

      if (duplicationCheck.isDuplicate) {
        throw new Error(`重複エラー: ${duplicationCheck.message}`);
      }

      // 6. 資格マスター情報の取得または作成
      const qualificationMaster = await this.qualificationRepository.findOrCreateQualificationMaster(
        blueLampQualification
      );

      // 7. 有効期限の自動計算
      const expiryDate = this.calculateExpiryDate(
        sanitizedRequest.acquisitionDate,
        blueLampQualification.validityPeriod?.years || qualificationMaster?.validity_period_months
      );

      // 8. 資格情報の作成
      const createData: CreateQualificationData = {
        name: blueLampQualification.name,
        category: blueLampQualification.category,
        obtainedDate: QualificationValidator.parseDate(sanitizedRequest.acquisitionDate),
        employeeId: sanitizedRequest.employeeId
      };

      if (expiryDate) {
        createData.expiryDate = expiryDate;
      }

      if (sanitizedRequest.certificateNumber) {
        createData.certificateNumber = sanitizedRequest.certificateNumber;
      }

      if (qualificationMaster?.id) {
        createData.qualificationMasterId = qualificationMaster.id;
      }

      const qualification = await this.qualificationRepository.create(createData);

      // 9. 成功レスポンスの構築
      const warnings: string[] = [];
      if (duplicationCheck.message) {
        warnings.push(duplicationCheck.message);
      }
      if (!qualificationMaster) {
        warnings.push('資格マスター情報の作成に失敗しましたが、資格登録は完了しました');
      }

      const result: QualificationRegistrationResult = {
        qualification,
        duplicationCheck,
        message: '資格が正常に登録されました'
      };

      if (warnings.length > 0) {
        result.warnings = warnings;
      }

      logger.info('Qualification registration completed', {
        qualificationId: qualification.id,
        employeeId: qualification.employee_id,
        hasWarnings: !!result.warnings
      });

      return result;

    } catch (error) {
      logger.error('Qualification registration failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        employeeId: request.employeeId,
        qualificationId: request.qualificationId
      });

      throw error;
    }
  }

  /**
   * ブルーランプ検索結果から資格情報を取得
   */
  async getBlueLampQualificationById(qualificationId: string, searchQuery: string): Promise<BlueLampQualification> {
    try {
      logger.debug('Fetching BlueLamp qualification by ID', { qualificationId, searchQuery });

      // ブルーランプ検索を実行してIDに一致する資格を探す
      const searchResult = await blueLampService.searchQualifications({ searchQuery });

      if (!searchResult.success || searchResult.qualifications.length === 0) {
        throw new Error('ブルーランプ検索でデータが見つかりませんでした');
      }

      const qualification = searchResult.qualifications.find(q => q.id === qualificationId);
      if (!qualification) {
        throw new Error('指定された資格IDが見つかりませんでした');
      }

      return qualification;

    } catch (error) {
      logger.error('Failed to get BlueLamp qualification', {
        error: error instanceof Error ? error.message : 'Unknown error',
        qualificationId,
        searchQuery
      });
      throw error;
    }
  }

  /**
   * 社員の資格一覧を取得
   */
  async getEmployeeQualifications(employeeId: string): Promise<Qualification[]> {
    try {
      logger.debug('Getting employee qualifications', { employeeId });

      const qualifications = await this.qualificationRepository.findByEmployeeId(employeeId);

      logger.info('Employee qualifications retrieved', {
        employeeId,
        count: qualifications.length
      });

      return qualifications;

    } catch (error) {
      logger.error('Failed to get employee qualifications', {
        error: error instanceof Error ? error.message : 'Unknown error',
        employeeId
      });
      throw error;
    }
  }

  /**
   * 有効期限の自動計算
   */
  private calculateExpiryDate(
    acquisitionDate: string,
    validityData?: number
  ): Date | null {
    try {
      // validityDataは年数（BlueLamp）または月数（QualificationMaster）の可能性がある
      let validityYears: number | undefined;

      if (validityData && validityData > 0) {
        // 12以下の場合は年数、それより大きい場合は月数として扱う
        if (validityData <= 12) {
          validityYears = validityData; // BlueLampの年数データ
        } else {
          validityYears = Math.floor(validityData / 12); // QualificationMasterの月数データ
        }
      }

      if (!validityYears || validityYears <= 0) {
        logger.debug('No validity period, qualification has no expiry', {
          acquisitionDate,
          validityData
        });
        return null; // 無期限資格
      }

      const expiryDate = QualificationValidator.calculateExpiryDate(acquisitionDate, validityYears);

      logger.debug('Expiry date calculated', {
        acquisitionDate,
        validityYears,
        expiryDate: expiryDate?.toISOString().split('T')[0]
      });

      return expiryDate;

    } catch (error) {
      logger.warn('Failed to calculate expiry date, using no expiry', {
        error: error instanceof Error ? error.message : 'Unknown error',
        acquisitionDate,
        validityData
      });
      return null;
    }
  }

  /**
   * 資格の重複チェックのみを実行
   */
  async checkQualificationDuplication(
    employeeId: string,
    qualificationName: string,
    acquisitionDate: string,
    certificateNumber?: string
  ): Promise<DuplicationCheckResult> {
    try {
      return await this.qualificationRepository.checkDuplication(
        employeeId,
        qualificationName,
        acquisitionDate,
        certificateNumber
      );
    } catch (error) {
      logger.error('Duplication check service failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        employeeId,
        qualificationName
      });
      throw error;
    }
  }

  /**
   * 資格登録リクエストをAPIレスポンス形式に変換
   */
  static convertToApiResponse(result: QualificationRegistrationResult): QualificationRegistrationResponse {
    return {
      success: true,
      qualificationId: result.qualification.id,
      message: result.warnings && result.warnings.length > 0
        ? `${result.message} (注意: ${result.warnings.join(', ')})`
        : result.message,
      redirectUrl: '/dashboard' // ダッシュボードにリダイレクト
    };
  }

  /**
   * エラーをAPIレスポンス形式に変換
   */
  static convertErrorToApiResponse(error: Error): QualificationRegistrationResponse {
    return {
      success: false,
      qualificationId: '',
      message: error.message
    };
  }

  /**
   * 権限別資格一覧を取得（フィルター・ページネーション・ソート対応）
   */
  async getQualificationList(
    filters: QualificationListFilters,
    page: number,
    limit: number,
    sortBy: QualificationSortField,
    sortOrder: 'asc' | 'desc',
    isAdmin: boolean,
    requestingEmployeeId: string
  ): Promise<{ qualifications: QualificationListItem[], total: number }> {
    try {
      logger.info('Getting qualification list', {
        filters,
        page,
        limit,
        sortBy,
        sortOrder,
        isAdmin,
        requestingEmployeeId
      });

      const result = await this.qualificationRepository.findWithFilters(
        filters,
        page,
        limit,
        sortBy,
        sortOrder,
        isAdmin,
        requestingEmployeeId
      );

      logger.info('Qualification list retrieved', {
        total: result.total,
        returned: result.qualifications.length,
        isAdmin
      });

      return result;

    } catch (error) {
      logger.error('Failed to get qualification list', {
        error: error instanceof Error ? error.message : 'Unknown error',
        filters,
        isAdmin
      });
      throw error;
    }
  }

  /**
   * 管理者統計情報を取得（管理者専用）
   */
  async getStatistics(isAdmin: boolean): Promise<QualificationStatistics> {
    try {
      if (!isAdmin) {
        throw new Error('この機能にアクセスする権限がありません');
      }

      logger.info('Getting qualification statistics');

      const statistics = await this.qualificationRepository.getStatistics();

      logger.info('Statistics retrieved', statistics);

      return statistics;

    } catch (error) {
      logger.error('Failed to get statistics', {
        error: error instanceof Error ? error.message : 'Unknown error',
        isAdmin
      });
      throw error;
    }
  }

  /**
   * CSV出力データを生成（管理者専用）
   */
  async generateCSVData(
    csvRequest: CSVExportRequest,
    isAdmin: boolean
  ): Promise<{ csvContent: string; filename: string }> {
    try {
      if (!isAdmin) {
        throw new Error('CSV出力機能にアクセスする権限がありません');
      }

      logger.info('Generating CSV data', {
        filters: csvRequest.filters,
        includeExpired: csvRequest.includeExpired,
        includeStatistics: csvRequest.includeStatistics
      });

      // データ取得
      const qualifications = await this.qualificationRepository.getQualificationsForCSV(
        csvRequest.filters,
        csvRequest.includeExpired
      );

      // CSV内容生成
      let csvContent = this.generateCSVHeader();

      for (const qualification of qualifications) {
        csvContent += this.generateCSVRow(qualification);
      }

      // 統計情報を含める場合
      if (csvRequest.includeStatistics) {
        const statistics = await this.qualificationRepository.getStatistics();
        csvContent += this.generateCSVStatistics(statistics);
      }

      // ファイル名生成（日時付き）
      const timestamp = new Date().toISOString().slice(0, 19).replace(/[:-]/g, '');
      const filename = `qualifications_export_${timestamp}.csv`;

      logger.info('CSV data generated', {
        recordCount: qualifications.length,
        filename,
        includeStatistics: csvRequest.includeStatistics
      });

      return {
        csvContent,
        filename
      };

    } catch (error) {
      logger.error('Failed to generate CSV data', {
        error: error instanceof Error ? error.message : 'Unknown error',
        csvRequest,
        isAdmin
      });
      throw error;
    }
  }

  /**
   * CSVヘッダーを生成
   */
  private generateCSVHeader(): string {
    const headers = [
      '社員ID',
      '社員名',
      '会社名',
      '部署名',
      '資格名',
      '取得日',
      '有効期限',
      '証明書番号',
      'ステータス',
      '期限まで日数',
      '更新推奨日'
    ];
    return '"' + headers.join('","') + '"\n';
  }

  /**
   * CSV行データを生成
   */
  private generateCSVRow(qualification: QualificationListItem): string {
    const row = [
      qualification.employee.employeeId,
      qualification.employee.name,
      qualification.employee.company,
      qualification.employee.department,
      qualification.name,
      qualification.obtainedDate,
      qualification.expiryDate || '無期限',
      qualification.certificateNumber || '',
      this.getStatusLabel(qualification.statusInfo.status),
      qualification.statusInfo.daysUntilExpiry === -1 ? '無期限' : qualification.statusInfo.daysUntilExpiry.toString(),
      qualification.statusInfo.renewalRecommendedDate || ''
    ];

    // CSV形式でエスケープ（ダブルクォートの処理）
    const escapedRow = row.map(field => {
      const escaped = field.replace(/"/g, '""');
      return `"${escaped}"`;
    });

    return escapedRow.join(',') + '\n';
  }

  /**
   * CSV統計情報を生成
   */
  private generateCSVStatistics(statistics: QualificationStatistics): string {
    let statsContent = '\n\n統計情報\n';
    statsContent += `"総資格数","${statistics.totalQualifications}"\n`;
    statsContent += `"資格保有社員数","${statistics.totalEmployees}"\n`;
    statsContent += `"期限切迫資格数","${statistics.expiringUrgent}"\n`;
    statsContent += `"今月新規登録数","${statistics.newRegistrationsThisMonth}"\n`;
    statsContent += `"出力日時","${new Date().toISOString().slice(0, 19).replace('T', ' ')}"\n`;
    return statsContent;
  }

  /**
   * ステータスラベルを取得
   */
  private getStatusLabel(status: string): string {
    switch (status) {
      case 'valid': return '有効';
      case 'warning': return '注意';
      case 'urgent': return '緊急';
      case 'expired': return '期限切れ';
      default: return '不明';
    }
  }

  /**
   * パブリック資格登録（認証不要）
   * 資格検索・登録ページで使用される簡易版登録メソッド
   */
  async registerQualificationPublic(
    employeeId: string,
    qualificationId: string,
    acquisitionDate: string,
    certificateNumber?: string
  ): Promise<QualificationRegistrationResponse> {
    try {
      logger.info('Public qualification registration started', {
        employeeId,
        qualificationId,
        acquisitionDate
      });

      // 基本バリデーション
      if (!employeeId?.trim()) {
        throw new Error('社員番号が指定されていません');
      }
      if (!qualificationId?.trim()) {
        throw new Error('資格IDが指定されていません');
      }
      if (!acquisitionDate?.trim()) {
        throw new Error('取得日が指定されていません');
      }

      // 日付フォーマットバリデーション
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(acquisitionDate)) {
        throw new Error('取得日の形式が不正です (YYYY-MM-DD形式で入力してください)');
      }

      // ブルーランプ資格情報の取得（必要であれば）
      let blueLampQualification: BlueLampQualification | null = null;
      try {
        // 簡易版なのでブルーランプ検索はオプションとする
        // 実際の実装では必要に応じてブルーランプAPIを呼び出し
        logger.debug('BlueLamp qualification search skipped for public registration');
      } catch (blueLampError) {
        logger.warn('BlueLamp qualification search failed, proceeding without', {
          error: blueLampError instanceof Error ? blueLampError.message : 'Unknown error'
        });
      }

      // 重複チェック（簡易版）
      const existingQualifications = await this.qualificationRepository.findByEmployeeId(employeeId);

      // 同一資格名での重複チェック
      const sameNameQualifications = existingQualifications.filter(q =>
        q.name === qualificationId || q.bluelamp_id === qualificationId
      );

      if (sameNameQualifications.length > 0) {
        for (const existing of sameNameQualifications) {
          // 証明書番号での重複チェック
          if (certificateNumber && existing.certificate_number === certificateNumber) {
            throw new Error('同じ証明書番号の資格が既に登録されています');
          }

          // 同じ日付の登録チェック
          if (existing.obtained_date.toISOString().split('T')[0] === acquisitionDate) {
            throw new Error('同じ取得日の同一資格が既に登録されています');
          }
        }
      }

      // 資格データの作成
      const qualificationData: CreateQualificationData = {
        employeeId: employeeId,
        name: qualificationId, // 簡易版なので資格IDを名前として使用
        category: 'その他', // デフォルトカテゴリ
        obtainedDate: QualificationValidator.parseDate(acquisitionDate),
        expiryDate: null, // 簡易版では期限なし
        certificateNumber: certificateNumber || undefined
      };

      // デバッグログ追加
      logger.debug('Qualification data before repository call', {
        qualificationData: JSON.stringify(qualificationData, null, 2)
      });

      // 資格の登録
      const qualification = await this.qualificationRepository.create(qualificationData);

      logger.info('Public qualification registration completed', {
        employeeId,
        qualificationId: qualification.id,
        registeredName: qualification.name
      });

      return {
        success: true,
        qualificationId: qualification.id,
        message: '資格が正常に登録されました'
      };

    } catch (error) {
      logger.error('Public qualification registration failed', {
        employeeId,
        qualificationId,
        acquisitionDate,
        error: error instanceof Error ? error.message : 'Unknown error'
      });

      throw error;
    }
  }
}

export default QualificationService;