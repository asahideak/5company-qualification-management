import { describe, it, expect, beforeEach, afterEach, beforeAll, afterAll } from '@jest/globals';
import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../test-app-builder';
import { DbTestHelper } from '../../utils/db-test-helper';
import { TestAuthHelper } from '../../utils/test-auth-helper';
import { MilestoneTracker } from '../../utils/MilestoneTracker';
import { HttpAssertionHelper } from '../../utils/http-assertion-helper';
import { TestBlueLampService } from '../../utils/test-bluelamp-service';
import logger from '../../../src/lib/logger';

describe('資格登録機能 統合テスト', () => {
  let app: FastifyInstance;
  let testUser: { employee: any; tokens: any };
  let testAdmin: { employee: any; tokens: any };
  let milestoneTracker: MilestoneTracker;

  beforeAll(async () => {
    logger.info('=== 資格登録機能 統合テスト開始 ===');
    milestoneTracker = new MilestoneTracker('QualificationRegistration');

    // テストアプリケーション構築
    app = await buildTestApp();
    await app.ready();

    // データベース初期化
    await DbTestHelper.clearAllTables();

    // テストユーザー作成
    testUser = await TestAuthHelper.createTestUserWithTokens({
      employee_id: 'USER001',
      name: '田中太郎',
      company: 'ABC株式会社',
      department: '東京本社営業部',
      is_admin: false
    });

    testAdmin = await TestAuthHelper.createTestAdminWithTokens({
      employee_id: 'ADMIN001',
      name: '管理太郎',
      company: 'ABC株式会社',
      department: '管理本部',
      is_admin: true
    });

    logger.info('テスト環境セットアップ完了', {
      testUserId: testUser.employee.employee_id,
      testAdminId: testAdmin.employee.employee_id
    });
  });

  afterAll(async () => {
    await DbTestHelper.clearAllTables();
    await app.close();

    const results = milestoneTracker.getAllResults();
    logger.info('=== 資格登録機能 統合テスト完了 ===', { performanceResults: results });
  });

  beforeEach(() => {
    milestoneTracker.startMeasurement();
  });

  afterEach(() => {
    milestoneTracker.endMeasurement();
  });

  describe('POST /api/qualifications - 資格登録', () => {
    it('正常な資格登録が成功する', async () => {
      const testName = '正常な資格登録';
      milestoneTracker.recordMilestone(`${testName} - 開始`);

      // ブルーランプ検索のモックデータを準備
      const mockQualification = TestBlueLampService.createMockQualification({
        id: 'bl-basic-info',
        name: '基本情報技術者',
        category: 'IT',
        issuer: 'IPA',
        validityPeriod: { years: 0, description: '無期限' }
      });

      await TestBlueLampService.setMockSearchResponse({
        success: true,
        qualifications: [mockQualification],
        totalCount: 1
      });

      const requestData = {
        employeeId: testUser.employee.employee_id,
        qualificationId: mockQualification.id,
        acquisitionDate: '2024-01-15',
        certificateNumber: 'CERT-001'
      };

      milestoneTracker.recordMilestone(`${testName} - API呼び出し前`);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications?searchQuery=基本情報技術者',
        headers: {
          Authorization: TestAuthHelper.createAuthHeader(testUser.tokens.accessToken)
        },
        payload: requestData
      });

      milestoneTracker.recordMilestone(`${testName} - API呼び出し後`);

      // レスポンス検証
      expect(response.statusCode).toBe(201);

      const responseBody = HttpAssertionHelper.parseJsonResponse(response);
      expect(responseBody.success).toBe(true);
      expect(responseBody.qualificationId).toBeDefined();
      expect(responseBody.message).toContain('資格が正常に登録されました');
      expect(responseBody.redirectUrl).toBe('/dashboard');

      // データベース確認
      const savedQualifications = await DbTestHelper.getQualificationsByEmployeeId(testUser.employee.employee_id);
      expect(savedQualifications).toHaveLength(1);
      expect(savedQualifications[0].name).toBe('基本情報技術者');
      expect(savedQualifications[0].obtained_date).toBeDefined();
      expect(savedQualifications[0].certificate_number).toBe('CERT-001');

      milestoneTracker.recordMilestone(`${testName} - 完了`);
    });

    it('有効期限付き資格の登録で期限が正しく計算される', async () => {
      const testName = '有効期限付き資格登録';
      milestoneTracker.recordMilestone(`${testName} - 開始`);

      // 3年有効期限の資格モック
      const mockQualification = TestBlueLampService.createMockQualification({
        id: 'bl-security-plus',
        name: 'CompTIA Security+',
        category: 'IT Security',
        issuer: 'CompTIA',
        validityPeriod: { years: 3, description: '3年間有効' }
      });

      await TestBlueLampService.setMockSearchResponse({
        success: true,
        qualifications: [mockQualification],
        totalCount: 1
      });

      const requestData = {
        employeeId: testUser.employee.employee_id,
        qualificationId: mockQualification.id,
        acquisitionDate: '2024-01-15',
        certificateNumber: 'SEC-001'
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications?searchQuery=CompTIA Security',
        headers: {
          Authorization: TestAuthHelper.createAuthHeader(testUser.tokens.accessToken)
        },
        payload: requestData
      });

      expect(response.statusCode).toBe(201);

      // データベースで有効期限確認
      const savedQualifications = await DbTestHelper.getQualificationsByEmployeeId(testUser.employee.employee_id);
      const securityPlusQual = savedQualifications.find(q => q.name === 'CompTIA Security+');
      expect(securityPlusQual).toBeDefined();
      expect(securityPlusQual?.expiry_date).toBeDefined();

      // 有効期限は2027年1月15日になっているはず
      const expectedExpiry = new Date('2027-01-15');
      const actualExpiry = new Date(securityPlusQual!.expiry_date!);
      expect(actualExpiry).toEqual(expectedExpiry);

      milestoneTracker.recordMilestone(`${testName} - 完了`);
    });

    it('重複する資格登録がエラーになる', async () => {
      const testName = '重複資格エラー';
      milestoneTracker.recordMilestone(`${testName} - 開始`);

      const mockQualification = TestBlueLampService.createMockQualification({
        id: 'bl-duplicate-test',
        name: 'テスト重複資格',
        category: 'Test',
        issuer: 'Test Org'
      });

      await TestBlueLampService.setMockSearchResponse({
        success: true,
        qualifications: [mockQualification],
        totalCount: 1
      });

      const requestData = {
        employeeId: testUser.employee.employee_id,
        qualificationId: mockQualification.id,
        acquisitionDate: '2024-02-01',
        certificateNumber: 'DUPLICATE-001'
      };

      // 1回目の登録（成功）
      const firstResponse = await app.inject({
        method: 'POST',
        url: '/api/qualifications?searchQuery=テスト重複資格',
        headers: {
          Authorization: TestAuthHelper.createAuthHeader(testUser.tokens.accessToken)
        },
        payload: requestData
      });

      expect(firstResponse.statusCode).toBe(201);

      // 2回目の登録（重複エラーになるはず）
      const secondResponse = await app.inject({
        method: 'POST',
        url: '/api/qualifications?searchQuery=テスト重複資格',
        headers: {
          Authorization: TestAuthHelper.createAuthHeader(testUser.tokens.accessToken)
        },
        payload: requestData
      });

      expect(secondResponse.statusCode).toBe(400);
      const responseBody = HttpAssertionHelper.parseJsonResponse(secondResponse);
      expect(responseBody.success).toBe(false);
      expect(responseBody.message).toContain('重複');

      milestoneTracker.recordMilestone(`${testName} - 完了`);
    });

    it('他人の資格登録が権限エラーになる', async () => {
      const testName = '権限エラーテスト';
      milestoneTracker.recordMilestone(`${testName} - 開始`);

      const mockQualification = TestBlueLampService.createMockQualification({
        id: 'bl-unauthorized-test',
        name: 'テスト権限資格',
        category: 'Test'
      });

      await TestBlueLampService.setMockSearchResponse({
        success: true,
        qualifications: [mockQualification],
        totalCount: 1
      });

      // 他人の社員IDで登録を試行
      const requestData = {
        employeeId: 'OTHER001', // testUserとは異なる社員ID
        qualificationId: mockQualification.id,
        acquisitionDate: '2024-02-01'
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications?searchQuery=テスト権限資格',
        headers: {
          Authorization: TestAuthHelper.createAuthHeader(testUser.tokens.accessToken)
        },
        payload: requestData
      });

      expect(response.statusCode).toBe(403);
      const responseBody = HttpAssertionHelper.parseJsonResponse(response);
      expect(responseBody.success).toBe(false);
      expect(responseBody.message).toContain('権限がありません');

      milestoneTracker.recordMilestone(`${testName} - 完了`);
    });

    it('管理者は他人の資格を登録できる', async () => {
      const testName = '管理者権限テスト';
      milestoneTracker.recordMilestone(`${testName} - 開始`);

      const mockQualification = TestBlueLampService.createMockQualification({
        id: 'bl-admin-test',
        name: 'テスト管理者資格',
        category: 'Admin Test'
      });

      await TestBlueLampService.setMockSearchResponse({
        success: true,
        qualifications: [mockQualification],
        totalCount: 1
      });

      // 管理者が他のユーザーの資格を登録
      const requestData = {
        employeeId: testUser.employee.employee_id, // 一般ユーザーのID
        qualificationId: mockQualification.id,
        acquisitionDate: '2024-02-01'
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications?searchQuery=テスト管理者資格',
        headers: {
          Authorization: TestAuthHelper.createAuthHeader(testAdmin.tokens.accessToken) // 管理者トークン
        },
        payload: requestData
      });

      expect(response.statusCode).toBe(201);
      const responseBody = HttpAssertionHelper.parseJsonResponse(response);
      expect(responseBody.success).toBe(true);

      milestoneTracker.recordMilestone(`${testName} - 完了`);
    });

    it('認証なしでアクセスするとエラーになる', async () => {
      const testName = '認証エラーテスト';
      milestoneTracker.recordMilestone(`${testName} - 開始`);

      const requestData = {
        employeeId: testUser.employee.employee_id,
        qualificationId: 'test-id',
        acquisitionDate: '2024-02-01'
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications',
        payload: requestData
        // Authorizationヘッダーなし
      });

      expect(response.statusCode).toBe(401);
      const responseBody = HttpAssertionHelper.parseJsonResponse(response);
      expect(responseBody.success).toBe(false);
      expect(responseBody.message).toContain('認証');

      milestoneTracker.recordMilestone(`${testName} - 完了`);
    });

    it('不正なリクエストボディでバリデーションエラーになる', async () => {
      const testName = 'バリデーションエラーテスト';
      milestoneTracker.recordMilestone(`${testName} - 開始`);

      // 必須フィールドが不足しているリクエスト
      const invalidRequestData = {
        employeeId: testUser.employee.employee_id,
        // qualificationId: 不足
        acquisitionDate: 'invalid-date-format'
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications',
        headers: {
          Authorization: TestAuthHelper.createAuthHeader(testUser.tokens.accessToken)
        },
        payload: invalidRequestData
      });

      expect(response.statusCode).toBe(400);
      const responseBody = HttpAssertionHelper.parseJsonResponse(response);
      expect(responseBody.success).toBe(false);
      expect(responseBody.message).toContain('リクエストボディが不正');

      milestoneTracker.recordMilestone(`${testName} - 完了`);
    });
  });

  describe('GET /api/qualifications - 資格一覧取得', () => {
    beforeEach(async () => {
      // 各テストケース前に資格データを初期化
      await DbTestHelper.clearQualifications();
    });

    it('自分の資格一覧を取得できる', async () => {
      const testName = '資格一覧取得';
      milestoneTracker.recordMilestone(`${testName} - 開始`);

      // テスト用資格データを作成
      await DbTestHelper.createTestQualification({
        name: '基本情報技術者',
        category: 'IT',
        employee_id: testUser.employee.employee_id,
        obtained_date: new Date('2024-01-15'),
        certificate_number: 'CERT-001'
      });

      await DbTestHelper.createTestQualification({
        name: 'ITパスポート',
        category: 'IT',
        employee_id: testUser.employee.employee_id,
        obtained_date: new Date('2023-06-01')
      });

      const response = await app.inject({
        method: 'GET',
        url: '/api/qualifications',
        headers: {
          Authorization: TestAuthHelper.createAuthHeader(testUser.tokens.accessToken)
        }
      });

      expect(response.statusCode).toBe(200);
      const responseBody = HttpAssertionHelper.parseJsonResponse(response);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data).toHaveLength(2);

      // 取得日の降順でソートされているかチェック
      expect(responseBody.data[0].name).toBe('基本情報技術者');
      expect(responseBody.data[1].name).toBe('ITパスポート');

      milestoneTracker.recordMilestone(`${testName} - 完了`);
    });

    it('管理者は他人の資格一覧を取得できる', async () => {
      const testName = '管理者による他人資格取得';
      milestoneTracker.recordMilestone(`${testName} - 開始`);

      // 一般ユーザーの資格を作成
      await DbTestHelper.createTestQualification({
        name: 'テスト資格A',
        category: 'Test',
        employee_id: testUser.employee.employee_id,
        obtained_date: new Date('2024-01-01')
      });

      const response = await app.inject({
        method: 'GET',
        url: `/api/qualifications?employeeId=${testUser.employee.employee_id}`,
        headers: {
          Authorization: TestAuthHelper.createAuthHeader(testAdmin.tokens.accessToken)
        }
      });

      expect(response.statusCode).toBe(200);
      const responseBody = HttpAssertionHelper.parseJsonResponse(response);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data).toHaveLength(1);
      expect(responseBody.data[0].name).toBe('テスト資格A');

      milestoneTracker.recordMilestone(`${testName} - 完了`);
    });

    it('一般ユーザーは他人の資格一覧を取得できない', async () => {
      const testName = '権限制限テスト';
      milestoneTracker.recordMilestone(`${testName} - 開始`);

      const response = await app.inject({
        method: 'GET',
        url: '/api/qualifications?employeeId=OTHER001',
        headers: {
          Authorization: TestAuthHelper.createAuthHeader(testUser.tokens.accessToken)
        }
      });

      expect(response.statusCode).toBe(403);
      const responseBody = HttpAssertionHelper.parseJsonResponse(response);
      expect(responseBody.success).toBe(false);
      expect(responseBody.message).toContain('権限がありません');

      milestoneTracker.recordMilestone(`${testName} - 完了`);
    });
  });

  describe('POST /api/qualifications/check-duplication - 重複チェック', () => {
    it('重複チェックが正常に動作する', async () => {
      const testName = '重複チェック機能';
      milestoneTracker.recordMilestone(`${testName} - 開始`);

      // テスト用資格を登録
      await DbTestHelper.createTestQualification({
        name: '既存資格',
        category: 'Test',
        employee_id: testUser.employee.employee_id,
        obtained_date: new Date('2024-01-15'),
        certificate_number: 'EXISTING-001'
      });

      // 重複チェック（証明書番号で重複）
      const duplicateRequest = {
        employeeId: testUser.employee.employee_id,
        qualificationName: '異なる資格名',
        acquisitionDate: '2024-02-01',
        certificateNumber: 'EXISTING-001'
      };

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/check-duplication',
        headers: {
          Authorization: TestAuthHelper.createAuthHeader(testUser.tokens.accessToken)
        },
        payload: duplicateRequest
      });

      expect(response.statusCode).toBe(200);
      const responseBody = HttpAssertionHelper.parseJsonResponse(response);
      expect(responseBody.success).toBe(true);
      expect(responseBody.data.isDuplicate).toBe(true);
      expect(responseBody.data.existingQualification).toBeDefined();
      expect(responseBody.data.message).toContain('証明書番号');

      milestoneTracker.recordMilestone(`${testName} - 完了`);
    });
  });
});