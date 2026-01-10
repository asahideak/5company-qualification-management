import { JWTService } from '../../src/lib/jwt';
import { DbTestHelper } from './db-test-helper';

interface TestAuthTokens {
  accessToken: string;
  refreshToken: string;
}

interface TestEmployee {
  employee_id: string;
  name: string;
  company: string;
  department: string;
  is_admin: boolean;
  token_version: number;
}

/**
 * 認証テスト用ヘルパー
 * JWTトークンの生成と認証テストのサポート
 */
export class TestAuthHelper {
  /**
   * テスト用アクセストークンを生成
   */
  static generateTestAccessToken(employee: Partial<TestEmployee>): string {
    const defaultEmployee: TestEmployee = {
      employee_id: 'TEST001',
      name: 'テスト太郎',
      company: 'テスト株式会社',
      department: 'テスト部',
      is_admin: false,
      token_version: 1,
    };

    const mergedEmployee = { ...defaultEmployee, ...employee };

    return JWTService.generateAccessToken({
      employee_id: mergedEmployee.employee_id,
      name: mergedEmployee.name,
      company: mergedEmployee.company,
      department: mergedEmployee.department,
      is_admin: mergedEmployee.is_admin,
    });
  }

  /**
   * テスト用リフレッシュトークンを生成
   */
  static generateTestRefreshToken(employee: Partial<TestEmployee>): string {
    const defaultEmployee: TestEmployee = {
      employee_id: 'TEST001',
      name: 'テスト太郎',
      company: 'テスト株式会社',
      department: 'テスト部',
      is_admin: false,
      token_version: 1,
    };

    const mergedEmployee = { ...defaultEmployee, ...employee };

    return JWTService.generateRefreshToken({
      employee_id: mergedEmployee.employee_id,
      tokenVersion: mergedEmployee.token_version,
    });
  }

  /**
   * テスト用トークンペアを生成
   */
  static generateTestTokenPair(employee: Partial<TestEmployee>): TestAuthTokens {
    return {
      accessToken: this.generateTestAccessToken(employee),
      refreshToken: this.generateTestRefreshToken(employee),
    };
  }

  /**
   * 実際のDBデータと連携したテスト用トークンを生成
   */
  static async createTestUserWithTokens(
    userData: Partial<TestEmployee> = {}
  ): Promise<{ employee: any; tokens: TestAuthTokens }> {
    // データベースにテスト社員を作成
    const employee = await DbTestHelper.createTestEmployee(userData);

    // 実際のDBデータに基づいたトークンを生成
    const tokens = this.generateTestTokenPair({
      employee_id: employee.employee_id,
      name: employee.name,
      company: employee.company,
      department: employee.department,
      is_admin: employee.is_admin,
      token_version: employee.token_version,
    });

    return { employee, tokens };
  }

  /**
   * 実際のDBデータと連携したテスト用管理者トークンを生成
   */
  static async createTestAdminWithTokens(
    userData: Partial<TestEmployee> = {}
  ): Promise<{ employee: any; tokens: TestAuthTokens }> {
    // データベースにテスト管理者を作成
    const employee = await DbTestHelper.createTestAdmin(userData);

    // 実際のDBデータに基づいたトークンを生成
    const tokens = this.generateTestTokenPair({
      employee_id: employee.employee_id,
      name: employee.name,
      company: employee.company,
      department: employee.department,
      is_admin: true,
      token_version: employee.token_version,
    });

    return { employee, tokens };
  }

  /**
   * Authorizationヘッダー用の文字列を生成
   */
  static createAuthHeader(accessToken: string): string {
    return `Bearer ${accessToken}`;
  }

  /**
   * 期限切れトークンを生成（テスト用）
   */
  static generateExpiredToken(employee: Partial<TestEmployee>): string {
    // 過去の時刻でトークンを生成（即座に期限切れ）
    const pastDate = Math.floor(Date.now() / 1000) - 3600; // 1時間前

    // JWTを手動で生成（期限切れ）
    const jwt = require('jsonwebtoken');
    const payload = {
      employee_id: employee.employee_id || 'TEST001',
      name: employee.name || 'テスト太郎',
      company: employee.company || 'テスト株式会社',
      department: employee.department || 'テスト部',
      is_admin: employee.is_admin || false,
      iat: pastDate,
      exp: pastDate + 900, // 15分後（すでに過去）
    };

    return jwt.sign(payload, process.env.JWT_SECRET_KEY, {
      issuer: 'qualification-mgmt-backend',
      audience: 'qualification-mgmt-frontend',
    });
  }

  /**
   * 不正なトークンを生成（テスト用）
   */
  static generateInvalidToken(): string {
    return 'invalid.jwt.token';
  }

  /**
   * テスト用の認証データを生成
   */
  static createTestLoginData(overrides: Partial<{
    employee_id: string;
    name: string;
    company: string;
    department: string;
  }> = {}): any {
    const uniqueId = Date.now().toString();

    return {
      employee_id: `TEST${uniqueId}`,
      name: `テスト太郎${uniqueId}`,
      company: 'テスト株式会社',
      department: 'テスト部',
      ...overrides,
    };
  }

  /**
   * テスト用の管理者認証データを生成
   */
  static createTestAdminLoginData(overrides: Partial<{
    employee_id: string;
    name: string;
    company: string;
    department: string;
  }> = {}): any {
    const uniqueId = Math.floor(Math.random() * 900) + 100; // 100-999

    return {
      employee_id: `ADMIN${uniqueId}`,
      name: `テスト管理者${uniqueId}`,
      company: 'テスト株式会社',
      department: '管理本部', // 管理者判定用
      ...overrides,
    };
  }

  /**
   * トークンからペイロードをデコード（検証なし）
   */
  static decodeToken(token: string): any {
    const jwt = require('jsonwebtoken');
    return jwt.decode(token);
  }

  /**
   * トークンの有効期限をチェック
   */
  static isTokenExpired(token: string): boolean {
    try {
      const decoded = this.decodeToken(token);
      if (!decoded || !decoded.exp) return true;

      const currentTime = Math.floor(Date.now() / 1000);
      return decoded.exp < currentTime;
    } catch {
      return true;
    }
  }

  /**
   * テスト用リフレッシュトークンリクエストデータを生成
   */
  static createTestRefreshRequest(refreshToken?: string): any {
    return {
      refreshToken: refreshToken || this.generateTestRefreshToken({}),
    };
  }

  /**
   * ログイン処理を実行してトークンを取得
   */
  static async loginTestUser(app: any, isAdmin: boolean = false): Promise<{ token: string; employee: any }> {
    const request = require('supertest');

    let loginData;
    if (isAdmin) {
      loginData = this.createTestAdminLoginData();
    } else {
      loginData = this.createTestLoginData();
    }

    const response = await request(app.server)
      .post('/api/auth/login')
      .send(loginData);

    if (response.status !== 200 || !response.body.success) {
      throw new Error(`Login failed: ${response.body.message || 'Unknown error'}`);
    }

    return {
      token: response.body.data.token,
      employee: response.body.data.employee,
    };
  }
}