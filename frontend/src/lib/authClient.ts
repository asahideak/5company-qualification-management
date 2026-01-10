import type { RefreshTokenRequest, RefreshTokenResponse } from '../types';
import { API_PATHS } from '../types';
import { logger } from './logger';

// 認証付きHTTPクライアント
class AuthenticatedHttpClient {
  private baseUrl: string;

  constructor() {
    this.baseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8721';
  }

  // トークン取得（localStorage優先、なければsessionStorage）
  private getStoredToken(): { token: string; refreshToken: string } | null {
    let token = localStorage.getItem('authToken') || sessionStorage.getItem('authToken');
    let refreshToken = localStorage.getItem('refreshToken') || sessionStorage.getItem('refreshToken');

    if (token && refreshToken) {
      return { token, refreshToken };
    }
    return null;
  }

  // トークン保存
  private saveTokens(token: string, refreshToken: string, saveToLocal: boolean): void {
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
  }

  // トークンリフレッシュ
  private async refreshTokens(): Promise<boolean> {
    try {
      const tokens = this.getStoredToken();
      if (!tokens) {
        logger.warn('No refresh token available');
        return false;
      }

      const refreshRequest: RefreshTokenRequest = {
        refreshToken: tokens.refreshToken,
      };

      const response = await fetch(`${this.baseUrl}${API_PATHS.AUTH.REFRESH}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(refreshRequest),
      });

      const result: RefreshTokenResponse = await response.json();

      if (!result.success || !result.data) {
        logger.warn('Token refresh failed', result.message);
        return false;
      }

      const { token, refreshToken } = result.data;

      // 新しいトークンを保存（既存の保存場所と同じ場所に保存）
      const isLocalStorage = !!localStorage.getItem('authToken');
      this.saveTokens(token, refreshToken, isLocalStorage);

      logger.info('Token refreshed successfully');
      return true;
    } catch (error) {
      logger.error('Token refresh failed', error);
      return false;
    }
  }

  // 認証付きリクエスト
  async fetch(url: string, options: RequestInit = {}): Promise<Response> {
    const tokens = this.getStoredToken();

    // Authorizationヘッダーを追加
    const headers = new Headers(options.headers);
    if (tokens) {
      headers.set('Authorization', `Bearer ${tokens.token}`);
    }
    headers.set('Content-Type', 'application/json');

    const fullUrl = url.startsWith('http') ? url : `${this.baseUrl}${url}`;
    const requestOptions: RequestInit = {
      ...options,
      headers,
    };

    let response = await fetch(fullUrl, requestOptions);

    // 401エラーの場合はトークンリフレッシュを試行
    if (response.status === 401 && tokens) {
      logger.info('401 error, attempting token refresh');
      const refreshSuccess = await this.refreshTokens();

      if (refreshSuccess) {
        // 新しいトークンでリクエストを再実行
        const newTokens = this.getStoredToken();
        if (newTokens) {
          headers.set('Authorization', `Bearer ${newTokens.token}`);
          response = await fetch(fullUrl, { ...requestOptions, headers });
        }
      }
    }

    return response;
  }

  // GET リクエスト
  async get(url: string): Promise<Response> {
    return this.fetch(url, { method: 'GET' });
  }

  // POST リクエスト
  async post(url: string, data?: any): Promise<Response> {
    const options: RequestInit = {
      method: 'POST',
    };

    if (data) {
      options.body = JSON.stringify(data);
    }

    return this.fetch(url, options);
  }

  // PUT リクエスト
  async put(url: string, data?: any): Promise<Response> {
    const options: RequestInit = {
      method: 'PUT',
    };

    if (data) {
      options.body = JSON.stringify(data);
    }

    return this.fetch(url, options);
  }

  // DELETE リクエスト
  async delete(url: string): Promise<Response> {
    return this.fetch(url, { method: 'DELETE' });
  }
}

// シングルトンとしてエクスポート
export const authClient = new AuthenticatedHttpClient();