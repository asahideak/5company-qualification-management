import { useState, useCallback } from 'react';
import { blueLampService } from '@/services/BlueLampService';
import { publicQualificationService } from '@/services/PublicQualificationService';
import {
  QualificationSearchUIState,
  EmployeeFormState,
  SearchFormState,
  // SearchResultsState, // 未使用のためコメントアウト
  RegistrationFormState,
  BlueLampSearchRequest,
  QualificationRegistrationRequest,
  EmployeeProfile,
  // SaveChoice, // 未使用のためコメントアウト
  // DeviceType, // 未使用のためコメントアウト
  // BlueLampQualification // 未使用のためコメントアウト
} from '@/types';
import { logger } from '@/lib/logger';

// ブルーランプ検索にAPI統合済み
// その他の機能は一時的に基本実装でカバー

export const useQualificationSearchData = () => {
  // 初期状態の設定
  const [uiState, setUIState] = useState<QualificationSearchUIState>({
    employeeForm: {
      employeeId: '',
      name: '',
      company: '',
      department: '',
      saveChoice: 'nosave',
      isValid: false
    },
    searchForm: {
      query: '',
      isSearching: false,
      hasSearched: false
    },
    searchResults: {
      isVisible: false,
      results: [],
      selectedQualificationId: null,
      total: 0,
      error: null
    },
    registrationForm: {
      isVisible: false,
      acquisitionDate: '',
      certificateNumber: '',
      isValid: false,
      isSubmitting: false
    }
  });

  const [error, setError] = useState<string | null>(null);

  // バリデーション関数
  const validateEmployeeForm = useCallback((form: EmployeeFormState): boolean => {
    return !!(
      form.employeeId.trim() &&
      form.name.trim() &&
      form.company.trim() &&
      form.department.trim()
    );
  }, []);

  const validateRegistrationForm = useCallback((form: RegistrationFormState): boolean => {
    return !!(form.acquisitionDate.trim());
  }, []);

  // 社員情報の更新
  const updateEmployeeForm = useCallback((updates: Partial<EmployeeFormState>) => {
    setUIState(prev => {
      const newEmployeeForm = { ...prev.employeeForm, ...updates };
      const isValid = validateEmployeeForm(newEmployeeForm);

      logger.debug('Employee form updated', {
        updates,
        isValid,
        hookName: 'useQualificationSearchData'
      });

      return {
        ...prev,
        employeeForm: { ...newEmployeeForm, isValid }
      };
    });
  }, [validateEmployeeForm]);

  // 検索フォームの更新
  const updateSearchForm = useCallback((updates: Partial<SearchFormState>) => {
    setUIState(prev => ({
      ...prev,
      searchForm: { ...prev.searchForm, ...updates }
    }));

    logger.debug('Search form updated', { updates, hookName: 'useQualificationSearchData' });
  }, []);

  // 登録フォームの更新
  const updateRegistrationForm = useCallback((updates: Partial<RegistrationFormState>) => {
    setUIState(prev => {
      const newRegistrationForm = { ...prev.registrationForm, ...updates };
      const isValid = validateRegistrationForm(newRegistrationForm) && !!prev.searchResults.selectedQualificationId;

      logger.debug('Registration form updated', {
        updates,
        isValid,
        hookName: 'useQualificationSearchData'
      });

      return {
        ...prev,
        registrationForm: { ...newRegistrationForm, isValid }
      };
    });
  }, [validateRegistrationForm]);

  // 資格検索の実行
  const searchQualifications = useCallback(async (query: string) => {
    if (!query.trim()) {
      setError('資格名を入力してください');
      return;
    }

    logger.debug('Starting qualification search', { query, hookName: 'useQualificationSearchData' });

    updateSearchForm({ isSearching: true });
    setError(null);

    try {
      const request: BlueLampSearchRequest = {
        searchQuery: query.trim()
      };

      const response = await blueLampService.searchQualifications(request);

      // デバッグ: レスポンス内容を詳細ログ出力
      console.log('🔍 useQualificationSearchData: BlueLamp search response:', {
        response,
        success: response.success,
        qualifications: response.qualifications,
        totalCount: response.totalCount,
        fallbackUsed: response.fallbackUsed
      });

      if (response.success) {
        setUIState(prev => ({
          ...prev,
          searchResults: {
            isVisible: true,
            results: response.qualifications,
            selectedQualificationId: null,
            total: response.totalCount,
            error: null
          },
          registrationForm: {
            ...prev.registrationForm,
            isVisible: false,
            isValid: false
          }
        }));

        logger.info('Qualification search completed successfully', {
          resultCount: response.qualifications.length,
          fallbackUsed: response.fallbackUsed,
          searchTime: response.searchTime,
          hookName: 'useQualificationSearchData'
        });

        if (response.fallbackUsed) {
          setError('ブルーランプ検索がタイムアウトしました。フォールバック検索結果を表示しています。');
        }
      } else {
        throw new Error('検索に失敗しました');
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Qualification search failed', {
        error: error.message,
        query,
        hookName: 'useQualificationSearchData'
      });

      setError('検索中にエラーが発生しました。しばらく待ってから再試行してください。');

      setUIState(prev => ({
        ...prev,
        searchResults: {
          ...prev.searchResults,
          isVisible: false,
          results: [],
          error: error.message
        }
      }));
    } finally {
      updateSearchForm({ isSearching: false, hasSearched: true });
    }
  }, [uiState.employeeForm, updateSearchForm]);

  // 資格選択
  const selectQualification = useCallback((qualificationId: string) => {
    logger.debug('Qualification selected', {
      qualificationId,
      hookName: 'useQualificationSearchData'
    });

    setUIState(prev => ({
      ...prev,
      searchResults: {
        ...prev.searchResults,
        selectedQualificationId: qualificationId
      },
      registrationForm: {
        ...prev.registrationForm,
        isVisible: true,
        isValid: validateRegistrationForm(prev.registrationForm) && !!qualificationId
      }
    }));
  }, [validateRegistrationForm]);

  // 資格登録
  const registerQualification = useCallback(async () => {
    const { employeeForm, searchResults, registrationForm } = uiState;

    if (!searchResults.selectedQualificationId || !registrationForm.isValid || !employeeForm.isValid) {
      setError('必須項目を入力してください');
      return;
    }

    logger.debug('Starting qualification registration', {
      qualificationId: searchResults.selectedQualificationId,
      employeeId: employeeForm.employeeId,
      hookName: 'useQualificationSearchData'
    });

    updateRegistrationForm({ isSubmitting: true });
    setError(null);

    try {
      const request: QualificationRegistrationRequest = {
        employeeId: employeeForm.employeeId,
        qualificationId: searchResults.selectedQualificationId,
        acquisitionDate: registrationForm.acquisitionDate,
        certificateNumber: registrationForm.certificateNumber || undefined
      };

      // パブリックAPI統合: POST /api/qualifications (認証不要)
      const response = await publicQualificationService.registerQualification(request);

      if (response.success) {
        // 社員プロフィールの保存処理（一時実装）
        logger.info('Employee profile would be saved here', {
          employeeId: employeeForm.employeeId,
          saveChoice: employeeForm.saveChoice
        });

        logger.info('Qualification registration completed successfully', {
          qualificationId: response.qualificationId,
          employeeId: employeeForm.employeeId,
          hookName: 'useQualificationSearchData'
        });

        // 成功時の処理は親コンポーネントで行う
        return response;
      } else {
        throw new Error('資格の登録に失敗しました');
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Qualification registration failed', {
        error: error.message,
        qualificationId: searchResults.selectedQualificationId,
        employeeId: employeeForm.employeeId,
        hookName: 'useQualificationSearchData'
      });

      setError('登録中にエラーが発生しました。入力内容を確認の上、再試行してください。');
      throw error;
    } finally {
      updateRegistrationForm({ isSubmitting: false });
    }
  }, [uiState, updateRegistrationForm]);

  // 保存されたプロフィールの読み込み
  const loadSavedProfile = useCallback((employeeId: string) => {
    logger.debug('Loading saved employee profile', {
      employeeId,
      hookName: 'useQualificationSearchData'
    });

    try {
      // 一時実装：保存されたプロフィールの取得（スライス2-Aでは対象外）
      logger.info('Saved profile loading would be implemented here', {
        employeeId,
        hookName: 'useQualificationSearchData'
      });

      return false;
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.error('Failed to load saved employee profile', {
        error: error.message,
        employeeId,
        hookName: 'useQualificationSearchData'
      });
      return false;
    }
  }, [updateEmployeeForm]);

  // 会社選択肢の取得（一時実装：スライス2-Aでは対象外）
  const getCompanyOptions = useCallback(() => {
    return [
      'ABC株式会社',
      'DEF株式会社',
      'GHI株式会社',
      'JKL株式会社',
      'MNO株式会社'
    ];
  }, []);

  return {
    // 状態
    uiState,
    error,

    // 社員フォーム操作
    updateEmployeeForm,
    loadSavedProfile,
    getCompanyOptions,

    // 検索機能
    updateSearchForm,
    searchQualifications,

    // 検索結果操作
    selectQualification,

    // 登録機能
    updateRegistrationForm,
    registerQualification,

    // ユーティリティ
    clearError: () => setError(null)
  };
};