import request from 'supertest';
import { buildTestApp } from '../test-app-builder';
import { MilestoneTracker } from '../../utils/MilestoneTracker';
import { DbTestHelper } from '../../utils/db-test-helper';
import { TestAuthHelper } from '../../utils/test-auth-helper';
import type { FastifyInstance } from 'fastify';

describe('認証API 統合テスト', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildTestApp();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(async () => {
    // 各テスト前にテストデータをクリーンアップ
    await DbTestHelper.cleanupTestData();
  });

  afterEach(async () => {
    // 各テスト後にテストデータをクリーンアップ
    await DbTestHelper.cleanupTestData();
  });

  describe('POST /api/auth/login', () => {
    it('正常なログイン処理が成功する', async () => {
      const tracker = new MilestoneTracker('正常なログイン処理が成功する');
      tracker.mark('テスト開始');

      // ユニークなテストデータ準備
      tracker.setOperation('テストデータ準備');
      const uniqueId = Math.random().toString(36).substring(7); // 短いランダムID
      const testData = TestAuthHelper.createTestLoginData({
        employee_id: `TEST-${uniqueId}`,
        name: `テスト太郎-${uniqueId}`,
      });
      tracker.mark('データ準備完了');

      // APIリクエスト送信
      tracker.setOperation('ログインAPI呼び出し');
      const response = await request(app.server)
        .post('/api/auth/login')
        .send(testData);

      // エラーの場合は詳細をログ出力
      if (response.status !== 200) {
        console.log('Login failed - Status:', response.status);
        console.log('Login failed - Body:', JSON.stringify(response.body, null, 2));
        console.log('Login failed - Test Data:', JSON.stringify(testData, null, 2));
      }

      expect(response.status).toBe(200);
      tracker.mark('APIレスポンス受信');

      // レスポンス検証
      tracker.setOperation('レスポンス検証');
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.refreshToken).toBeDefined();
      expect(response.body.data.employee).toBeDefined();
      expect(response.body.data.employee.employee_id).toBe(testData.employee_id.toUpperCase());
      expect(response.body.data.employee.is_admin).toBe(false);
      expect(response.body.data.permissions).toBeDefined();
      expect(Array.isArray(response.body.data.permissions)).toBe(true);
      tracker.mark('検証完了');

      // データベース確認
      tracker.setOperation('DB確認');
      const dbEmployee = await DbTestHelper.getPrismaClient().then(prisma =>
        prisma.employee.findUnique({
          where: { employee_id: testData.employee_id.toUpperCase() },
        })
      );
      expect(dbEmployee).toBeTruthy();
      expect(dbEmployee?.name).toBe(testData.name);
      tracker.mark('DB確認完了');

      // JWT検証
      tracker.setOperation('JWT検証');
      const decodedToken = TestAuthHelper.decodeToken(response.body.data.token);
      expect(decodedToken.employee_id).toBe(testData.employee_id.toUpperCase());
      expect(decodedToken.is_admin).toBe(false);
      tracker.mark('JWT検証完了');

      // 結果サマリー（@9のデバッグで重要）
      tracker.summary();
    });

    it('管理者ログインが正常に動作する', async () => {
      const tracker = new MilestoneTracker('管理者ログインが正常に動作する');
      tracker.mark('管理者テスト開始');

      // 管理者テストデータ準備
      tracker.setOperation('管理者データ準備');
      const adminData = TestAuthHelper.createTestAdminLoginData();
      tracker.mark('管理者データ準備完了');

      // ログインリクエスト
      tracker.setOperation('管理者ログイン実行');
      const response = await request(app.server)
        .post('/api/auth/login')
        .send(adminData)
        .expect(200);
      tracker.mark('管理者ログインレスポンス受信');

      // 管理者権限の確認
      tracker.setOperation('管理者権限確認');
      expect(response.body.success).toBe(true);
      expect(response.body.data.employee.is_admin).toBe(true);
      expect(response.body.data.permissions).toContain('qualification:read:all');
      expect(response.body.data.permissions).toContain('statistics:read');
      tracker.mark('管理者権限確認完了');

      tracker.summary();
    });

    it('不正なリクエストでエラーが返される', async () => {
      const tracker = new MilestoneTracker('不正なリクエストでエラーが返される');
      tracker.mark('不正リクエストテスト開始');

      // 空のリクエスト
      tracker.setOperation('空リクエスト送信');
      await request(app.server)
        .post('/api/auth/login')
        .send({})
        .expect(400);
      tracker.mark('空リクエスト確認');

      // 不正な形式のリクエスト
      tracker.setOperation('不正形式リクエスト送信');
      await request(app.server)
        .post('/api/auth/login')
        .send({
          employee_id: '', // 空文字
          name: 'テスト',
          company: 'テスト会社',
          department: 'テスト部',
        })
        .expect(400);
      tracker.mark('不正形式リクエスト確認');

      tracker.summary();
    });
  });

  describe('GET /api/auth/me', () => {
    it('有効なトークンでユーザー情報が取得できる', async () => {
      const tracker = new MilestoneTracker('有効なトークンでユーザー情報が取得できる');
      tracker.mark('ユーザー情報取得テスト開始');

      // テストユーザーとトークンを作成
      tracker.setOperation('テストユーザー作成');
      const { employee, tokens } = await TestAuthHelper.createTestUserWithTokens();
      tracker.mark('テストユーザー作成完了');

      // ユーザー情報取得
      tracker.setOperation('ユーザー情報取得API呼び出し');
      const response = await request(app.server)
        .get('/api/auth/me')
        .set('Authorization', TestAuthHelper.createAuthHeader(tokens.accessToken))
        .expect(200);
      tracker.mark('ユーザー情報取得完了');

      // レスポンス検証
      tracker.setOperation('ユーザー情報検証');
      expect(response.body.success).toBe(true);
      expect(response.body.data.employee.employee_id).toBe(employee.employee_id);
      expect(response.body.data.permissions).toBeDefined();
      tracker.mark('ユーザー情報検証完了');

      tracker.summary();
    });

    it('無効なトークンで認証エラーが返される', async () => {
      const tracker = new MilestoneTracker('無効なトークンで認証エラーが返される');
      tracker.mark('無効トークンテスト開始');

      // 無効なトークンでアクセス
      tracker.setOperation('無効トークンリクエスト送信');
      await request(app.server)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token')
        .expect(401);
      tracker.mark('無効トークンエラー確認');

      // トークンなしでアクセス
      tracker.setOperation('トークンなしリクエスト送信');
      await request(app.server)
        .get('/api/auth/me')
        .expect(401);
      tracker.mark('トークンなしエラー確認');

      tracker.summary();
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('有効なリフレッシュトークンで新しいトークンが取得できる', async () => {
      const tracker = new MilestoneTracker('有効なリフレッシュトークンで新しいトークンが取得できる');
      tracker.mark('トークンリフレッシュテスト開始');

      // テストユーザーとトークンを作成
      tracker.setOperation('テストユーザー作成');
      const { employee, tokens } = await TestAuthHelper.createTestUserWithTokens();
      tracker.mark('テストユーザー作成完了');

      // リフレッシュトークン使用
      tracker.setOperation('リフレッシュトークンAPI呼び出し');
      const response = await request(app.server)
        .post('/api/auth/refresh')
        .send({ refreshToken: tokens.refreshToken });

      expect(response.status).toBe(200);
      tracker.mark('リフレッシュトークンレスポンス受信');

      // 新しいトークンペア検証
      tracker.setOperation('新トークン検証');
      expect(response.body.success).toBe(true);
      expect(response.body.data.token).toBeDefined();
      expect(response.body.data.refreshToken).toBeDefined();

      // トークンの詳細情報をログ出力（デバッグ用）
      console.log('Original token:', tokens.accessToken);
      console.log('New token:', response.body.data.token);
      console.log('Tokens are equal:', tokens.accessToken === response.body.data.token);

      expect(response.body.data.token).not.toBe(tokens.accessToken);
      tracker.mark('新トークン検証完了');

      // 新しいトークンの動作確認
      tracker.setOperation('新トークン動作確認');
      const meResponse = await request(app.server)
        .get('/api/auth/me')
        .set('Authorization', TestAuthHelper.createAuthHeader(response.body.data.token))
        .expect(200);
      expect(meResponse.body.data.employee.employee_id).toBe(employee.employee_id);
      tracker.mark('新トークン動作確認完了');

      tracker.summary();
    });

    it('無効なリフレッシュトークンでエラーが返される', async () => {
      const tracker = new MilestoneTracker('無効なリフレッシュトークンでエラーが返される');
      tracker.mark('無効リフレッシュトークンテスト開始');

      // 無効なリフレッシュトークンでリクエスト
      tracker.setOperation('無効リフレッシュトークンリクエスト送信');
      await request(app.server)
        .post('/api/auth/refresh')
        .send({ refreshToken: 'invalid-refresh-token' })
        .expect(401);
      tracker.mark('無効リフレッシュトークンエラー確認');

      tracker.summary();
    });
  });

  describe('POST /api/auth/logout', () => {
    it('ログアウト処理が正常に動作する', async () => {
      const tracker = new MilestoneTracker('ログアウト処理が正常に動作する');
      tracker.mark('ログアウトテスト開始');

      // テストユーザーとトークンを作成
      tracker.setOperation('テストユーザー作成');
      const { tokens } = await TestAuthHelper.createTestUserWithTokens();
      tracker.mark('テストユーザー作成完了');

      // ログアウト実行
      tracker.setOperation('ログアウトAPI呼び出し');
      const response = await request(app.server)
        .post('/api/auth/logout')
        .set('Authorization', TestAuthHelper.createAuthHeader(tokens.accessToken))
        .expect(200);
      tracker.mark('ログアウトレスポンス受信');

      // ログアウト成功の確認
      expect(response.body.success).toBe(true);

      // ログアウト後にリフレッシュトークンが無効になることを確認
      tracker.setOperation('ログアウト後リフレッシュトークン無効確認');
      await request(app.server)
        .post('/api/auth/refresh')
        .send({ refreshToken: tokens.refreshToken })
        .expect(401);
      tracker.mark('リフレッシュトークン無効確認完了');

      tracker.summary();
    });
  });

  describe('GET /api/health', () => {
    it('ヘルスチェックが正常に動作する', async () => {
      const tracker = new MilestoneTracker('ヘルスチェックが正常に動作する');
      tracker.mark('ヘルスチェックテスト開始');

      // ヘルスチェック実行
      tracker.setOperation('ヘルスチェックAPI呼び出し');
      const response = await request(app.server)
        .get('/api/health')
        .expect(200);
      tracker.mark('ヘルスチェックレスポンス受信');

      // ヘルスチェックレスポンス検証
      tracker.setOperation('ヘルスチェック結果検証');
      expect(response.body.status).toBe('ok');
      expect(response.body.timestamp).toBeDefined();
      expect(response.body.uptime).toBeDefined();
      expect(response.body.database).toBeDefined();
      expect(response.body.environment).toBeDefined();
      expect(response.body.version).toBeDefined();
      tracker.mark('ヘルスチェック結果検証完了');

      tracker.summary();
    });
  });

  describe('統合フローテスト', () => {
    it('完全なログイン→利用→ログアウトフローが動作する', async () => {
      const tracker = new MilestoneTracker('完全なログイン→利用→ログアウトフローが動作する');
      tracker.mark('統合フローテスト開始');

      // 1. ログイン
      tracker.setOperation('統合フロー: ログイン実行');
      const loginData = TestAuthHelper.createTestLoginData();
      const loginResponse = await request(app.server)
        .post('/api/auth/login')
        .send(loginData)
        .expect(200);

      const { token, refreshToken } = loginResponse.body.data;
      tracker.mark('ログイン完了');

      // 2. ユーザー情報取得
      tracker.setOperation('統合フロー: ユーザー情報取得');
      await request(app.server)
        .get('/api/auth/me')
        .set('Authorization', TestAuthHelper.createAuthHeader(token))
        .expect(200);
      tracker.mark('ユーザー情報取得完了');

      // 3. トークンリフレッシュ
      tracker.setOperation('統合フロー: トークンリフレッシュ');
      const refreshResponse = await request(app.server)
        .post('/api/auth/refresh')
        .send({ refreshToken })
        .expect(200);

      const newToken = refreshResponse.body.data.token;
      tracker.mark('トークンリフレッシュ完了');

      // 4. 新しいトークンでユーザー情報取得
      tracker.setOperation('統合フロー: 新トークンでユーザー情報取得');
      await request(app.server)
        .get('/api/auth/me')
        .set('Authorization', TestAuthHelper.createAuthHeader(newToken))
        .expect(200);
      tracker.mark('新トークンでの操作完了');

      // 5. ログアウト
      tracker.setOperation('統合フロー: ログアウト実行');
      await request(app.server)
        .post('/api/auth/logout')
        .set('Authorization', TestAuthHelper.createAuthHeader(newToken))
        .expect(200);
      tracker.mark('ログアウト完了');

      // 6. ログアウト後の無効性確認
      tracker.setOperation('統合フロー: ログアウト後確認');
      await request(app.server)
        .post('/api/auth/refresh')
        .send({ refreshToken: refreshResponse.body.data.refreshToken })
        .expect(401);
      tracker.mark('ログアウト後確認完了');

      // 結果サマリー（@9のデバッグで重要）
      tracker.summary();
    });
  });
});