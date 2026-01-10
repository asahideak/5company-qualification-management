import request from 'supertest';
import { buildTestApp } from '../test-app-builder';
import { MilestoneTracker } from '../../utils/MilestoneTracker';
import { DbTestHelper } from '../../utils/db-test-helper';
import { TestAuthHelper } from '../../utils/test-auth-helper';
import type { FastifyInstance } from 'fastify';

describe('会社マスターAPI 統合テスト', () => {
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

  describe('GET /api/companies', () => {
    it('認証済みユーザーが会社一覧を取得できる', async () => {
      const tracker = new MilestoneTracker('認証済みユーザーが会社一覧を取得できる');
      tracker.mark('テスト開始');

      // 1. テストユーザー認証トークン取得
      tracker.setOperation('認証トークン取得');
      const { token } = await TestAuthHelper.loginTestUser(app, false);
      tracker.mark('認証完了');

      // 2. テスト用会社データ作成
      tracker.setOperation('会社テストデータ作成');
      const uniqueId = Math.random().toString(36).substring(7);
      await DbTestHelper.createTestCompany({
        name: `テスト会社A-${uniqueId}`,
        code: `TESTA${uniqueId.toUpperCase()}`,
        is_active: true,
      });
      await DbTestHelper.createTestCompany({
        name: `テスト会社B-${uniqueId}`,
        code: `TESTB${uniqueId.toUpperCase()}`,
        is_active: false,
      });
      tracker.mark('テストデータ作成完了');

      // 3. 会社一覧取得API呼び出し
      tracker.setOperation('会社一覧取得API呼び出し');
      const response = await request(app.server)
        .get('/api/companies')
        .set('Authorization', `Bearer ${token}`);
      tracker.mark('API呼び出し完了');

      // 4. レスポンス検証
      tracker.setOperation('レスポンス検証');
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);
      expect(response.body.data.length).toBeGreaterThanOrEqual(2);

      const companies = response.body.data;
      const testCompanyA = companies.find((c: any) => c.name.includes(`テスト会社A-${uniqueId}`));
      const testCompanyB = companies.find((c: any) => c.name.includes(`テスト会社B-${uniqueId}`));

      expect(testCompanyA).toBeDefined();
      expect(testCompanyA.is_active).toBe(true);
      expect(testCompanyB).toBeDefined();
      expect(testCompanyB.is_active).toBe(false);

      tracker.mark('検証完了');
      tracker.logResults('会社一覧取得テスト');
    });

    it('フィルター機能が正常に動作する', async () => {
      const tracker = new MilestoneTracker('フィルター機能が正常に動作する');
      tracker.mark('テスト開始');

      // 1. テストユーザー認証トークン取得
      tracker.setOperation('認証トークン取得');
      const { token } = await TestAuthHelper.loginTestUser(app, false);
      tracker.mark('認証完了');

      // 2. テスト用会社データ作成
      tracker.setOperation('会社テストデータ作成');
      const uniqueId = Math.random().toString(36).substring(7);
      await DbTestHelper.createTestCompany({
        name: `アクティブ会社-${uniqueId}`,
        code: `ACTIVE${uniqueId.toUpperCase()}`,
        is_active: true,
      });
      await DbTestHelper.createTestCompany({
        name: `非アクティブ会社-${uniqueId}`,
        code: `INACTIVE${uniqueId.toUpperCase()}`,
        is_active: false,
      });
      tracker.mark('テストデータ作成完了');

      // 3. アクティブフィルター適用してAPI呼び出し
      tracker.setOperation('アクティブフィルターAPI呼び出し');
      const activeResponse = await request(app.server)
        .get('/api/companies?is_active=true')
        .set('Authorization', `Bearer ${token}`);
      tracker.mark('アクティブフィルターAPI完了');

      // 4. 非アクティブフィルター適用してAPI呼び出し
      tracker.setOperation('非アクティブフィルターAPI呼び出し');
      const inactiveResponse = await request(app.server)
        .get('/api/companies?is_active=false')
        .set('Authorization', `Bearer ${token}`);
      tracker.mark('非アクティブフィルターAPI完了');

      // 5. レスポンス検証
      tracker.setOperation('フィルター結果検証');

      // アクティブフィルター検証
      expect(activeResponse.status).toBe(200);
      expect(activeResponse.body.success).toBe(true);
      const activeCompanies = activeResponse.body.data;
      expect(activeCompanies.every((c: any) => c.is_active === true)).toBe(true);
      expect(activeCompanies.find((c: any) => c.name.includes(`アクティブ会社-${uniqueId}`))).toBeDefined();

      // 非アクティブフィルター検証
      expect(inactiveResponse.status).toBe(200);
      expect(inactiveResponse.body.success).toBe(true);
      const inactiveCompanies = inactiveResponse.body.data;
      expect(inactiveCompanies.every((c: any) => c.is_active === false)).toBe(true);
      expect(inactiveCompanies.find((c: any) => c.name.includes(`非アクティブ会社-${uniqueId}`))).toBeDefined();

      tracker.mark('フィルター検証完了');
      tracker.logResults('会社一覧フィルターテスト');
    });

    it('未認証アクセスが拒否される', async () => {
      const tracker = new MilestoneTracker('未認証アクセスが拒否される');
      tracker.mark('テスト開始');

      // 認証トークンなしでAPI呼び出し
      tracker.setOperation('未認証API呼び出し');
      const response = await request(app.server)
        .get('/api/companies');
      tracker.mark('API呼び出し完了');

      // レスポンス検証
      tracker.setOperation('未認証レスポンス検証');
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('認証');

      tracker.mark('検証完了');
      tracker.logResults('会社一覧未認証テスト');
    });
  });

  describe('GET /api/companies/options', () => {
    it('認証済みユーザーが会社オプション一覧を取得できる', async () => {
      const tracker = new MilestoneTracker('認証済みユーザーが会社オプション一覧を取得できる');
      tracker.mark('テスト開始');

      // 1. テストユーザー認証トークン取得
      tracker.setOperation('認証トークン取得');
      const { token } = await TestAuthHelper.loginTestUser(app, false);
      tracker.mark('認証完了');

      // 2. テスト用会社データ作成（アクティブのみ）
      tracker.setOperation('会社テストデータ作成');
      const uniqueId = Math.random().toString(36).substring(7);
      await DbTestHelper.createTestCompany({
        name: `オプション会社A-${uniqueId}`,
        code: `OPTA${uniqueId.toUpperCase()}`,
        is_active: true,
      });
      await DbTestHelper.createTestCompany({
        name: `オプション会社B-${uniqueId}`,
        code: `OPTB${uniqueId.toUpperCase()}`,
        is_active: false, // 非アクティブ（オプションには含まれない）
      });
      tracker.mark('テストデータ作成完了');

      // 3. 会社オプション取得API呼び出し
      tracker.setOperation('会社オプション取得API呼び出し');
      const response = await request(app.server)
        .get('/api/companies/options')
        .set('Authorization', `Bearer ${token}`);
      tracker.mark('API呼び出し完了');

      // 4. レスポンス検証
      tracker.setOperation('オプションレスポンス検証');
      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Array.isArray(response.body.data)).toBe(true);

      const options = response.body.data;
      expect(options.length).toBeGreaterThanOrEqual(1);

      // 各オプションの構造確認
      options.forEach((option: any) => {
        expect(option).toHaveProperty('value');
        expect(option).toHaveProperty('label');
        expect(typeof option.value).toBe('string');
        expect(typeof option.label).toBe('string');
      });

      // アクティブ会社のみが含まれることを確認
      const testOptionA = options.find((o: any) => o.value.includes(`オプション会社A-${uniqueId}`));
      const testOptionB = options.find((o: any) => o.value.includes(`オプション会社B-${uniqueId}`));

      expect(testOptionA).toBeDefined();
      expect(testOptionB).toBeUndefined(); // 非アクティブなので含まれない

      tracker.mark('検証完了');
      tracker.logResults('会社オプション取得テスト');
    });
  });

  describe('管理者専用機能', () => {
    it('管理者が会社を作成できる', async () => {
      const tracker = new MilestoneTracker('管理者が会社を作成できる');
      tracker.mark('テスト開始');

      // 1. 管理者認証トークン取得
      tracker.setOperation('管理者認証トークン取得');
      const { token } = await TestAuthHelper.loginTestUser(app, true); // 管理者
      tracker.mark('管理者認証完了');

      // 2. 会社作成データ準備
      tracker.setOperation('会社作成データ準備');
      const uniqueId = Math.random().toString(36).substring(7);
      const createData = {
        name: `新規会社-${uniqueId}`,
        code: `NEW${uniqueId.toUpperCase()}`,
        is_active: true,
      };
      tracker.mark('データ準備完了');

      // 3. 会社作成API呼び出し
      tracker.setOperation('会社作成API呼び出し');
      const response = await request(app.server)
        .post('/api/companies')
        .set('Authorization', `Bearer ${token}`)
        .send(createData);
      tracker.mark('API呼び出し完了');

      // 4. レスポンス検証
      tracker.setOperation('作成レスポンス検証');
      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeDefined();
      expect(response.body.data.name).toBe(createData.name);
      expect(response.body.data.code).toBe(createData.code);
      expect(response.body.data.is_active).toBe(createData.is_active);
      expect(response.body.data.id).toBeDefined();

      tracker.mark('検証完了');
      tracker.logResults('管理者会社作成テスト');
    });

    it('一般ユーザーが会社作成を拒否される', async () => {
      const tracker = new MilestoneTracker('一般ユーザーが会社作成を拒否される');
      tracker.mark('テスト開始');

      // 1. 一般ユーザー認証トークン取得
      tracker.setOperation('一般ユーザー認証トークン取得');
      const { token } = await TestAuthHelper.loginTestUser(app, false); // 一般ユーザー
      tracker.mark('一般ユーザー認証完了');

      // 2. 会社作成データ準備
      tracker.setOperation('会社作成データ準備');
      const uniqueId = Math.random().toString(36).substring(7);
      const createData = {
        name: `拒否会社-${uniqueId}`,
        code: `DENY${uniqueId.toUpperCase()}`,
        is_active: true,
      };
      tracker.mark('データ準備完了');

      // 3. 会社作成API呼び出し（権限不足で失敗するはず）
      tracker.setOperation('権限不足API呼び出し');
      const response = await request(app.server)
        .post('/api/companies')
        .set('Authorization', `Bearer ${token}`)
        .send(createData);
      tracker.mark('API呼び出し完了');

      // 4. 拒否レスポンス検証
      tracker.setOperation('拒否レスポンス検証');
      expect(response.status).toBe(403);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('権限');
      expect(response.body.errors).toContain('管理者権限が必要です');

      tracker.mark('検証完了');
      tracker.logResults('一般ユーザー会社作成拒否テスト');
    });

    it('重複する会社名で作成が失敗する', async () => {
      const tracker = new MilestoneTracker('重複する会社名で作成が失敗する');
      tracker.mark('テスト開始');

      // 1. 管理者認証トークン取得
      tracker.setOperation('管理者認証トークン取得');
      const { token } = await TestAuthHelper.loginTestUser(app, true);
      tracker.mark('管理者認証完了');

      // 2. 既存会社作成
      tracker.setOperation('既存会社作成');
      const uniqueId = Math.random().toString(36).substring(7);
      await DbTestHelper.createTestCompany({
        name: `既存会社-${uniqueId}`,
        code: `EXIST${uniqueId.toUpperCase()}`,
        is_active: true,
      });
      tracker.mark('既存会社作成完了');

      // 3. 同じ名前で会社作成試行
      tracker.setOperation('重複名前会社作成試行');
      const duplicateData = {
        name: `既存会社-${uniqueId}`, // 同じ名前
        code: `DIFF${uniqueId.toUpperCase()}`, // 異なるコード
        is_active: true,
      };

      const response = await request(app.server)
        .post('/api/companies')
        .set('Authorization', `Bearer ${token}`)
        .send(duplicateData);
      tracker.mark('重複作成試行完了');

      // 4. 重複エラー検証
      tracker.setOperation('重複エラー検証');
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('既に登録されています');
      expect(response.body.errors).toContain('会社名が重複しています');

      tracker.mark('検証完了');
      tracker.logResults('重複会社名作成失敗テスト');
    });
  });

  describe('エラーハンドリング', () => {
    it('不正な入力データで会社作成が失敗する', async () => {
      const tracker = new MilestoneTracker('不正な入力データで会社作成が失敗する');
      tracker.mark('テスト開始');

      // 1. 管理者認証トークン取得
      tracker.setOperation('管理者認証トークン取得');
      const { token } = await TestAuthHelper.loginTestUser(app, true);
      tracker.mark('管理者認証完了');

      // 2. 不正なデータで会社作成試行
      tracker.setOperation('不正データ作成試行');
      const invalidData = {
        name: '', // 空文字（無効）
        code: 'invalid-code!', // 不正な文字を含む
        is_active: 'not_boolean', // 不正な型
      };

      const response = await request(app.server)
        .post('/api/companies')
        .set('Authorization', `Bearer ${token}`)
        .send(invalidData);
      tracker.mark('不正データ試行完了');

      // 3. バリデーションエラー検証
      tracker.setOperation('バリデーションエラー検証');
      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      // Fastifyのバリデーションエラーメッセージは英語で返される
      expect(response.body.message).toMatch(/must|characters|invalid/i);
      expect(Array.isArray(response.body.errors)).toBe(true);
      expect(response.body.errors.length).toBeGreaterThan(0);

      tracker.mark('検証完了');
      tracker.logResults('不正入力データエラーテスト');
    });

    it('存在しない会社IDで詳細取得が404エラーになる', async () => {
      const tracker = new MilestoneTracker('存在しない会社IDで詳細取得が404エラーになる');
      tracker.mark('テスト開始');

      // 1. 管理者認証トークン取得
      tracker.setOperation('管理者認証トークン取得');
      const { token } = await TestAuthHelper.loginTestUser(app, true);
      tracker.mark('管理者認証完了');

      // 2. 存在しないIDで詳細取得試行
      tracker.setOperation('存在しないID詳細取得試行');
      const nonExistentId = 'non-existent-company-id-12345';
      const response = await request(app.server)
        .get(`/api/companies/${nonExistentId}`)
        .set('Authorization', `Bearer ${token}`);
      tracker.mark('詳細取得試行完了');

      // 3. 404エラー検証
      tracker.setOperation('404エラー検証');
      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('見つかりませんでした');
      expect(response.body.errors).toContain('会社が存在しません');

      tracker.mark('検証完了');
      tracker.logResults('存在しない会社ID詳細取得404テスト');
    });
  });
});