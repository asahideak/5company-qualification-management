import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { storageManager } from '../utils/storage';
import { logger } from '../lib/logger';
import type {
  Employee,
  AuthUser,
  LoginRequest,
  LoginResponse,
  MeResponse,
  RefreshTokenRequest,
  RefreshTokenResponse
} from '../types';
import { API_PATHS } from '../types';

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (employee: Employee, saveToLocal?: boolean) => Promise<boolean>;
  logout: () => void;
  refreshAuth: () => Promise<boolean>;
  validateAuth: () => Promise<boolean>;
  isAuthenticated: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: ReactNode;
}


export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // APIベースURL取得
  const getApiBaseUrl = (): string => {
    return import.meta.env.VITE_API_BASE_URL || 'http://localhost:8721';
  };

  // トークン取得（localStorage優先、なければsessionStorage）
  const getStoredToken = (): { token: string; refreshToken: string } | null => {
    let token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
    let refreshToken = localStorage.getItem('refreshToken') || sessionStorage.getItem('refreshToken');

    if (token && refreshToken) {
      return { token, refreshToken };
    }
    return null;
  };

  // トークン保存
  const saveTokens = (token: string, refreshToken: string, saveToLocal: boolean): void => {
    if (saveToLocal) {
      localStorage.setItem('authToken', token);
      localStorage.setItem('refreshToken', refreshToken);
      // セッションストレージからは削除
      sessionStorage.removeItem('authToken');
      sessionStorage.removeItem('refreshToken');
    } else {
      sessionStorage.setItem('authToken', token);
      sessionStorage.setItem('refreshToken', refreshToken);
      // ローカルストレージからは削除
      localStorage.removeItem('authToken');
      localStorage.removeItem('refreshToken');
    }
  };

  const createAuthUser = (employee: Employee): AuthUser => {
    const permissions: string[] = [];

    if (employee.is_admin || employee.department === '管理本部') {
      permissions.push('admin', 'read_all', 'write_all', 'delete_all');
    } else {
      permissions.push('read_own', 'write_own');
    }

    return {
      employee,
      permissions,
    };
  };

  const login = async (employee: Employee, saveToLocal: boolean = false): Promise<boolean> => {
    try {
      setIsLoading(true);

      // APIリクエストを作成
      const loginRequest: LoginRequest = {
        employee_id: employee.employee_id,
        name: employee.name,
        company: employee.company,
        department: employee.department,
      };

      // バックエンドAPIを呼び出し
      const response = await fetch(`${getApiBaseUrl()}${API_PATHS.AUTH.LOGIN}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(loginRequest),
      });

      const result: LoginResponse = await response.json();

      if (!result.success || !result.data) {
        logger.warn('Login failed', result.message);
        return false;
      }

      // サーバーから返された社員情報とトークンを使用
      const { token, refreshToken, employee: serverEmployee, permissions } = result.data;

      // AuthUserオブジェクトを作成
      const authUser: AuthUser = {
        employee: serverEmployee,
        permissions,
      };

      // トークンをストレージに保存
      saveTokens(token, refreshToken, saveToLocal);

      // 社員情報をストレージに保存
      const saved = storageManager.saveEmployee(serverEmployee, saveToLocal);
      if (!saved) {
        logger.error('Failed to save employee data');
        return false;
      }

      setUser(authUser);
      logger.info(`User logged in: ${serverEmployee.name} (${serverEmployee.employee_id})`);
      return true;
    } catch (error) {
      logger.error('Login failed', error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // トークンリフレッシュ機能
  const refreshAuth = async (): Promise<boolean> => {
    try {
      const tokens = getStoredToken();
      if (!tokens) {
        logger.warn('No refresh token available');
        return false;
      }

      const refreshRequest: RefreshTokenRequest = {
        refreshToken: tokens.refreshToken,
      };

      const response = await fetch(`${getApiBaseUrl()}${API_PATHS.AUTH.REFRESH}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(refreshRequest),
      });

      const result: RefreshTokenResponse = await response.json();

      if (!result.success || !result.data) {
        logger.warn('Token refresh failed', result.message);
        logout(); // リフレッシュに失敗したらログアウト
        return false;
      }

      const { token, refreshToken } = result.data;

      // 新しいトークンを保存（既存の保存場所と同じ場所に保存）
      const isLocalStorage = !!localStorage.getItem('authToken');
      saveTokens(token, refreshToken, isLocalStorage);

      logger.info('Token refreshed successfully');
      return true;
    } catch (error) {
      logger.error('Token refresh failed', error);
      logout(); // エラーの場合もログアウト
      return false;
    }
  };

  // 認証状態確認機能（/api/auth/me を呼び出し）
  const validateAuth = async (): Promise<boolean> => {
    try {
      const tokens = getStoredToken();
      if (!tokens) {
        return false;
      }

      const response = await fetch(`${getApiBaseUrl()}${API_PATHS.AUTH.ME}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${tokens.token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        // 401の場合はトークンリフレッシュを試行
        if (response.status === 401) {
          logger.info('Token expired, attempting refresh');
          return await refreshAuth();
        }
        return false;
      }

      const result: MeResponse = await response.json();

      if (!result.success || !result.data) {
        logger.warn('User validation failed', result.message);
        return false;
      }

      // サーバーから返されたユーザー情報でstateを更新
      setUser(result.data);
      logger.info('User validation successful');
      return true;
    } catch (error) {
      logger.error('User validation failed', error);
      return false;
    }
  };

  const logout = (): void => {
    try {
      storageManager.clearEmployee();

      // トークンを削除
      localStorage.removeItem('authToken');
      localStorage.removeItem('refreshToken');
      sessionStorage.removeItem('authToken');
      sessionStorage.removeItem('refreshToken');

      setUser(null);
      logger.info('User logged out');
    } catch (error) {
      logger.error('Logout failed', error);
    }
  };

  // 初期化時に保存された認証情報を読み込み
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        setIsLoading(true);

        // 保存されたトークンがあるかチェック
        const tokens = getStoredToken();
        if (tokens) {
          // トークンがある場合は実際のAPIで認証状態を確認
          const isValid = await validateAuth();
          if (!isValid) {
            // 認証に失敗した場合は保存データをクリア
            storageManager.clearEmployee();
            logger.info('Stored auth data invalid, cleared');
          }
        } else {
          // トークンがない場合はローカルの社員情報もクリア
          const savedEmployee = storageManager.loadEmployee();
          if (savedEmployee) {
            storageManager.clearEmployee();
            logger.info('No token but employee data found, cleared');
          }
        }
      } catch (error) {
        logger.error('Failed to restore user session', error);
        // エラーの場合は保存データをクリア
        storageManager.clearEmployee();
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
    storageManager.setupSessionCleanup();
  }, []);

  const value: AuthContextType = {
    user,
    isLoading,
    login,
    logout,
    refreshAuth,
    validateAuth,
    isAuthenticated: user !== null,
    isAdmin: user?.employee.is_admin || false,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// 簡易的な社員情報検証（実際の実装ではサーバーサイドで行う）
function validateEmployee(employee: Employee): boolean {
  // 必須項目チェック
  if (!employee.employee_id || !employee.name || !employee.company || !employee.department) {
    return false;
  }

  // 社員番号のフォーマットチェック
  const employeeIdPattern = /^[A-Z0-9]{4,10}$/;
  if (!employeeIdPattern.test(employee.employee_id)) {
    return false;
  }

  return true;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}