import { useState, useEffect, useMemo } from 'react';
import { qualificationListService } from '@/services/QualificationListService';
import {
  QualificationListRequest,
  QualificationListResponse,
  QualificationListItem,
  QualificationStatistics,
  QualificationListFilters,
  QualificationSortField,
  // UserRole, // 未使用のためコメントアウト
  UserInfo,
  CSVExportRequest,
  CompanyOption
} from '@/types';
import { logger } from '@/lib/logger';

const service = qualificationListService;

interface UseQualificationListProps {
  userInfo: UserInfo;
}

interface UseQualificationListReturn {
  // データ
  qualifications: QualificationListItem[];
  statistics: QualificationStatistics | null;
  companyOptions: CompanyOption[];

  // 状態
  isLoading: boolean;
  isSearching: boolean;
  isExporting: boolean;
  error: string | null;

  // フィルター・ソート
  filters: QualificationListFilters;
  sortField: QualificationSortField;
  sortOrder: 'asc' | 'desc';

  // ページネーション
  currentPage: number;
  totalPages: number;
  totalCount: number;

  // アクション
  setFilters: (filters: Partial<QualificationListFilters>) => void;
  setSorting: (field: QualificationSortField, order?: 'asc' | 'desc') => void;
  setPage: (page: number) => void;
  clearFilters: () => void;
  refreshData: () => Promise<void>;
  exportToCSV: () => Promise<void>;

  // 権限チェック
  canViewAllQualifications: boolean;
  canExportData: boolean;
}

export const useQualificationList = ({ userInfo }: UseQualificationListProps): UseQualificationListReturn => {
  // 基本データ状態
  const [qualifications, setQualifications] = useState<QualificationListItem[]>([]);
  const [statistics, setStatistics] = useState<QualificationStatistics | null>(null);
  const [companyOptions, setCompanyOptions] = useState<CompanyOption[]>([]);

  // ローディング・エラー状態
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // フィルター・ソート状態
  const [filters, setFiltersState] = useState<QualificationListFilters>({
    qualificationName: '',
    company: '',
    status: '',
    employeeId: userInfo.role === 'employee' ? userInfo.employeeId : undefined
  });

  const [sortField, setSortField] = useState<QualificationSortField>('expiryDate');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  // ページネーション状態
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // 権限チェック（メモ化）
  const canViewAllQualifications = useMemo(() => userInfo.role === 'admin', [userInfo.role]);
  const canExportData = useMemo(() => userInfo.role === 'admin', [userInfo.role]);

  // 初期データ読み込み
  useEffect(() => {
    logger.debug('Hook initialized', { hookName: 'useQualificationList', userRole: userInfo.role });
    loadInitialData();
    loadCompanyOptions();
  }, []);

  // フィルター・ソート・ページ変更時のデータ更新
  useEffect(() => {
    if (!isLoading) {
      fetchQualifications();
    }
  }, [filters, sortField, sortOrder, currentPage]);

  // 初期データ読み込み
  const loadInitialData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      logger.debug('Loading initial data', { userRole: userInfo.role });

      // 資格一覧とStatisticsを並行取得（管理者の場合）
      const promises = [
        fetchQualifications(false)
      ];

      if (userInfo.role === 'admin') {
        promises.push(loadStatistics());
      }

      await Promise.all(promises);

      logger.info('Initial data loaded successfully', {
        userRole: userInfo.role,
        hasStatistics: userInfo.role === 'admin'
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to load initial data', {
        error: error.message,
        userRole: userInfo.role
      });
      setError(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  // 会社オプション読み込み（管理者のみ）
  const loadCompanyOptions = async () => {
    if (userInfo.role !== 'admin') return;

    try {
      logger.debug('Loading company options');
      const options = await service.getCompanyOptions();
      setCompanyOptions(options);
      logger.info('Company options loaded successfully', { count: options.length });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to load company options', { error: error.message });
      // 会社オプションの読み込み失敗は致命的ではないため、エラーステートは更新しない
    }
  };

  // 統計データ読み込み（管理者のみ）
  const loadStatistics = async () => {
    if (userInfo.role !== 'admin') return;

    try {
      logger.debug('Loading qualification statistics');
      const stats = await service.getStatistics();
      setStatistics(stats);
      logger.info('Statistics loaded successfully', { totalQualifications: stats.totalQualifications });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to load statistics', { error: error.message });
      throw error; // 統計データの読み込み失敗は重要なエラー
    }
  };

  // 資格一覧データ取得
  const fetchQualifications = async (showLoading = true) => {
    try {
      if (showLoading) {
        setIsSearching(true);
      }
      setError(null);

      const request: QualificationListRequest = {
        filters,
        page: currentPage,
        limit: 20,
        sortBy: sortField,
        sortOrder
      };

      logger.debug('Fetching qualifications', { request, userRole: userInfo.role });

      const response: QualificationListResponse = await service.getQualificationList(
        request,
        userInfo.role
      );

      if (response.success && response.data) {
        setQualifications(response.data.qualifications);
        setTotalCount(response.data.total);
        setTotalPages(response.data.totalPages);

        // 管理者の場合は統計情報も更新
        if (response.data.statistics) {
          setStatistics(response.data.statistics);
        }

        logger.info('Qualifications fetched successfully', {
          count: response.data.qualifications.length,
          total: response.data.total,
          page: currentPage
        });
      } else {
        throw new Error(response.message || 'データの取得に失敗しました');
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to fetch qualifications', {
        error: error.message,
        filters,
        userRole: userInfo.role
      });
      setError(error.message);
      setQualifications([]);
    } finally {
      if (showLoading) {
        setIsSearching(false);
      }
    }
  };

  // フィルター設定
  const setFilters = (newFilters: Partial<QualificationListFilters>) => {
    logger.debug('Setting filters', { newFilters });
    setFiltersState(prev => ({ ...prev, ...newFilters }));
    setCurrentPage(1); // フィルター変更時はページを先頭に戻す
  };

  // ソート設定
  const setSorting = (field: QualificationSortField, order?: 'asc' | 'desc') => {
    const newOrder = order || (field === sortField && sortOrder === 'asc' ? 'desc' : 'asc');
    logger.debug('Setting sorting', { field, order: newOrder });
    setSortField(field);
    setSortOrder(newOrder);
    setCurrentPage(1); // ソート変更時はページを先頭に戻す
  };

  // ページ設定
  const setPage = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      logger.debug('Setting page', { page, totalPages });
      setCurrentPage(page);
    }
  };

  // フィルタークリア
  const clearFilters = () => {
    logger.debug('Clearing filters');
    const clearedFilters: QualificationListFilters = {
      qualificationName: '',
      company: '',
      status: '',
      employeeId: userInfo.role === 'employee' ? userInfo.employeeId : undefined
    };
    setFiltersState(clearedFilters);
    setCurrentPage(1);
  };

  // データ再読み込み
  const refreshData = async () => {
    logger.debug('Refreshing data');
    await loadInitialData();
  };

  // CSV出力
  const exportToCSV = async () => {
    if (!canExportData) {
      logger.warn('CSV export denied: insufficient permissions', { userRole: userInfo.role });
      throw new Error('CSV出力の権限がありません');
    }

    try {
      setIsExporting(true);
      logger.debug('Starting CSV export', { filters });

      const exportRequest: CSVExportRequest = {
        filters,
        includeExpired: true,
        includeStatistics: true
      };

      const response = await service.exportCSV(exportRequest);

      if (response.success && response.data) {
        // 実API統合: サーバーから返されたダウンロードURLまたはCSVデータを処理
        if (response.data.downloadUrl) {
          // サーバーサイドで生成されたCSVファイルのダウンロード
          await service.downloadFromURL(response.data.downloadUrl, response.data.filename);
        } else {
          // フォールバック: クライアントサイドでCSVを生成
          const csvData = service.generateCSVData(qualifications);
          service.downloadCSVFile(csvData, response.data.filename);
        }

        logger.info('CSV export completed successfully', {
          filename: response.data.filename,
          recordCount: qualifications.length
        });
      } else {
        throw new Error(response.message || 'CSV出力に失敗しました');
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to export CSV', {
        error: error.message,
        filters
      });
      throw error;
    } finally {
      setIsExporting(false);
    }
  };

  return {
    // データ
    qualifications,
    statistics,
    companyOptions,

    // 状態
    isLoading,
    isSearching,
    isExporting,
    error,

    // フィルター・ソート
    filters,
    sortField,
    sortOrder,

    // ページネーション
    currentPage,
    totalPages,
    totalCount,

    // アクション
    setFilters,
    setSorting,
    setPage,
    clearFilters,
    refreshData,
    exportToCSV,

    // 権限チェック
    canViewAllQualifications,
    canExportData
  };
};