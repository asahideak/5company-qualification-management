import {
  API_PATHS,
  QualificationListRequest,
  QualificationListResponse,
  QualificationListItem,
  QualificationStatistics,
  QualificationStatus,
  CSVExportRequest,
  CSVExportResponse,
  UserRole,
  CompanyOption
} from '@/types';
import { logger } from '@/lib/logger';
import { authClient } from '@/lib/authClient';

/**
 * 資格一覧・統計機能サービス（実API統合版）
 * スライス3-B: 資格一覧・統計機能の実API呼び出しを担当
 */
export class QualificationListService {
  /**
   * 資格一覧取得（フィルター・ページネーション・ソート対応）
   * 実API統合: POST {API_PATHS.QUALIFICATIONS.LIST_WITH_FILTERS}
   */
  async getQualificationList(request: QualificationListRequest, userRole: UserRole): Promise<QualificationListResponse> {
    logger.debug('Fetching qualification list from API', {
      endpoint: API_PATHS.QUALIFICATIONS.LIST_WITH_FILTERS,
      filters: request.filters,
      userRole
    });

    try {
      const response = await authClient.post(API_PATHS.QUALIFICATIONS.LIST_WITH_FILTERS, request);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result: QualificationListResponse = await response.json();

      if (!result.success) {
        throw new Error(result.message || 'Failed to fetch qualification list');
      }

      logger.info('Qualification list fetched successfully from API', {
        count: result.data?.qualifications?.length || 0,
        total: result.data?.total || 0,
        userRole
      });

      return result;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to fetch qualification list from API', {
        error: error.message,
        endpoint: API_PATHS.QUALIFICATIONS.LIST_WITH_FILTERS
      });
      throw error;
    }
  }

  /**
   * 管理者統計情報取得
   * 実API統合: GET {API_PATHS.QUALIFICATIONS.STATISTICS}
   */
  async getStatistics(): Promise<QualificationStatistics> {
    logger.debug('Fetching qualification statistics from API', {
      endpoint: API_PATHS.QUALIFICATIONS.STATISTICS
    });

    try {
      const response = await authClient.get(API_PATHS.QUALIFICATIONS.STATISTICS);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (!result.success || !result.data) {
        throw new Error(result.message || 'Failed to fetch statistics');
      }

      const statistics: QualificationStatistics = result.data;

      logger.info('Statistics fetched successfully from API', {
        totalQualifications: statistics.totalQualifications,
        expiringUrgent: statistics.expiringUrgent
      });

      return statistics;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to fetch statistics from API', {
        error: error.message,
        endpoint: API_PATHS.QUALIFICATIONS.STATISTICS
      });
      throw error;
    }
  }

  /**
   * CSV出力
   * 実API統合: POST {API_PATHS.QUALIFICATIONS.EXPORT_CSV}
   */
  async exportCSV(request: CSVExportRequest): Promise<CSVExportResponse> {
    logger.debug('Exporting qualification list to CSV via API', {
      endpoint: API_PATHS.QUALIFICATIONS.EXPORT_CSV,
      filters: request.filters
    });

    try {
      const response = await authClient.post(API_PATHS.QUALIFICATIONS.EXPORT_CSV, request);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result: CSVExportResponse = await response.json();

      if (!result.success) {
        throw new Error(result.message || 'Failed to export CSV');
      }

      logger.info('CSV export completed successfully via API', {
        filename: result.data?.filename
      });

      return result;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to export CSV via API', {
        error: error.message,
        endpoint: API_PATHS.QUALIFICATIONS.EXPORT_CSV
      });
      throw error;
    }
  }

  /**
   * 会社選択肢取得
   * 実API統合: GET {API_PATHS.COMPANIES.LIST}
   */
  async getCompanyOptions(): Promise<CompanyOption[]> {
    logger.debug('Fetching company options from API', {
      endpoint: API_PATHS.COMPANIES.LIST
    });

    try {
      const response = await authClient.get(API_PATHS.COMPANIES.LIST);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();

      if (!result.success || !result.data) {
        throw new Error(result.message || 'Invalid response format');
      }

      const companyOptions: CompanyOption[] = result.data;

      logger.info('Company options fetched successfully from API', {
        count: companyOptions.length
      });

      return companyOptions;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to fetch company options from API', {
        error: error.message,
        endpoint: API_PATHS.COMPANIES.LIST
      });
      throw error;
    }
  }

  /**
   * CSVデータを実際にダウンロードする処理（ブラウザ側）
   * サーバーから返されたCSVデータまたはダウンロードURLを処理
   */
  downloadCSVFile(csvData: string, filename: string): void {
    try {
      logger.debug('Downloading CSV file', { filename });

      // UTF-8 BOM付きでExcel対応
      const BOM = '\uFEFF';
      const csvWithBOM = BOM + csvData;

      // CSV形式でBlobを作成
      const blob = new Blob([csvWithBOM], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);

      // ダウンロードリンクを作成して自動クリック
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', filename);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // メモリリークを防ぐためURLを解放
      URL.revokeObjectURL(url);

      logger.info('CSV file downloaded successfully', { filename });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to download CSV file', {
        error: error.message,
        filename
      });
      throw error;
    }
  }

  /**
   * ダウンロードURLから直接ファイルをダウンロード
   * サーバーサイドで生成されたCSVファイルのダウンロードURL用
   */
  async downloadFromURL(downloadUrl: string, filename: string): Promise<void> {
    try {
      logger.debug('Downloading CSV from URL', { downloadUrl, filename });

      const response = await authClient.get(downloadUrl);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const csvData = await response.text();
      this.downloadCSVFile(csvData, filename);

      logger.info('CSV file downloaded from URL successfully', { filename });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to download CSV from URL', {
        error: error.message,
        downloadUrl,
        filename
      });
      throw error;
    }
  }

  /**
   * CSV形式のデータを生成（クライアントサイドフォールバック用）
   * 通常はサーバーサイドでCSV生成するが、エラー時のフォールバック
   */
  generateCSVData(qualifications: QualificationListItem[]): string {
    const headers = [
      '資格名',
      '社員名',
      '会社',
      '部署',
      '取得日',
      '有効期限',
      '更新推奨日',
      '証明書番号',
      'ステータス'
    ];

    const csvRows = [
      headers.join(','),
      ...qualifications.map(qual => [
        `"${qual.name}"`,
        `"${qual.employee.name}"`,
        `"${qual.employee.company}"`,
        `"${qual.employee.department}"`,
        qual.obtainedDate,
        qual.expiryDate || '',
        qual.renewalDate || '',
        qual.certificateNumber || '',
        this.getStatusLabel(qual.statusInfo.status)
      ].join(','))
    ];

    return csvRows.join('\n');
  }

  /**
   * ステータスの日本語ラベルを取得
   */
  private getStatusLabel(status: QualificationStatus): string {
    switch (status) {
      case 'valid':
        return '有効';
      case 'warning':
        return '更新推奨';
      case 'urgent':
        return '期限切迫';
      case 'expired':
        return '期限切れ';
      default:
        return '不明';
    }
  }

  /**
   * 期限切迫資格の優先表示用ソート関数
   * フロントエンドでの表示順序調整用
   */
  sortByExpiryUrgency(qualifications: QualificationListItem[]): QualificationListItem[] {
    return qualifications.sort((a, b) => {
      // ステータス優先度: urgent > warning > valid > expired
      const statusPriority: Record<QualificationStatus, number> = {
        urgent: 1,
        warning: 2,
        valid: 3,
        expired: 4
      };

      const aPriority = statusPriority[a.statusInfo.status];
      const bPriority = statusPriority[b.statusInfo.status];

      // ステータスが異なる場合は優先度で比較
      if (aPriority !== bPriority) {
        return aPriority - bPriority;
      }

      // 同じステータスの場合は期限の近い順
      return a.statusInfo.daysUntilExpiry - b.statusInfo.daysUntilExpiry;
    });
  }
}

// シングルトンインスタンスをエクスポート
export const qualificationListService = new QualificationListService();