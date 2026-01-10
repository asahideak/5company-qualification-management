import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../test-app-builder';
import { DbTestHelper } from '../../utils/db-test-helper';
import { TestAuthHelper } from '../../utils/test-auth-helper';
import logger from '../../../src/lib/logger';

describe('Qualification List API Simple Tests', () => {
  let app: FastifyInstance;

  const adminEmployee = {
    employee_id: 'ADMIN_SIMPLE_001',
    name: '管理太郎',
    company: 'ABC株式会社',
    department: '管理部',
    is_admin: true
  };

  const normalEmployee = {
    employee_id: 'USER_SIMPLE_001',
    name: '田中太郎',
    company: 'ABC株式会社',
    department: '営業部',
    is_admin: false
  };

  beforeAll(async () => {
    app = await buildTestApp();

    logger.info('Starting qualification list API simple tests');

    // データベースクリアしてからテスト用データを作成
    await DbTestHelper.clearAllTables();

    // 社員データ作成
    await DbTestHelper.createTestEmployee({
      employee_id: adminEmployee.employee_id,
      name: adminEmployee.name,
      company: adminEmployee.company,
      department: adminEmployee.department,
      is_admin: adminEmployee.is_admin
    });

    await DbTestHelper.createTestEmployee({
      employee_id: normalEmployee.employee_id,
      name: normalEmployee.name,
      company: normalEmployee.company,
      department: normalEmployee.department,
      is_admin: normalEmployee.is_admin
    });

    logger.info('Test data prepared successfully');
  });

  afterAll(async () => {
    await DbTestHelper.clearAllTables();
    await app.close();
  });

  describe('POST /api/qualifications/list - 資格一覧取得', () => {
    it('管理者: 資格一覧を取得（基本テスト）', async () => {
      const adminToken = TestAuthHelper.generateTestAccessToken(adminEmployee);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/list',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {},
          page: 1,
          limit: 50,
          sortBy: 'name',
          sortOrder: 'asc'
        }
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.payload);

      expect(data.success).toBe(true);
      expect(data.data.qualifications).toBeInstanceOf(Array);
      expect(data.data.total).toBeGreaterThanOrEqual(0);
      expect(data.data.page).toBe(1);
      expect(data.data.totalPages).toBeGreaterThanOrEqual(0);
      expect(data.data.statistics).toBeDefined(); // 管理者は統計情報が含まれる

      logger.info('管理者一覧取得テスト完了', { total: data.data.total });
    });

    it('一般社員: 資格一覧を取得', async () => {
      const userToken = TestAuthHelper.generateTestAccessToken(normalEmployee);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/list',
        headers: {
          authorization: `Bearer ${userToken}`
        },
        payload: {
          filters: {},
          page: 1,
          limit: 50
        }
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.payload);

      expect(data.success).toBe(true);
      expect(data.data.qualifications).toBeInstanceOf(Array);
      expect(data.data.statistics).toBeUndefined(); // 一般社員は統計情報なし

      logger.info('一般社員一覧取得テスト完了', { total: data.data.total });
    });

    it('認証エラー: 無効なトークン', async () => {
      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/list',
        headers: {
          authorization: 'Bearer invalid-token'
        },
        payload: {
          filters: {},
          page: 1,
          limit: 50
        }
      });

      expect(response.statusCode).toBe(401);
      const data = JSON.parse(response.payload);
      expect(data.success).toBe(false);
      expect(data.message).toContain('認証が必要');

      logger.info('認証エラーテスト完了');
    });
  });

  describe('GET /api/qualifications/statistics - 管理者統計情報', () => {
    it('管理者: 統計情報を正常取得', async () => {
      const adminToken = TestAuthHelper.generateTestAccessToken(adminEmployee);

      const response = await app.inject({
        method: 'GET',
        url: '/api/qualifications/statistics',
        headers: {
          authorization: `Bearer ${adminToken}`
        }
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.payload);

      expect(data.success).toBe(true);
      expect(data.data).toBeDefined();
      expect(typeof data.data.totalQualifications).toBe('number');
      expect(typeof data.data.totalEmployees).toBe('number');
      expect(typeof data.data.expiringUrgent).toBe('number');
      expect(typeof data.data.newRegistrationsThisMonth).toBe('number');

      logger.info('管理者統計情報取得テスト完了', data.data);
    });

    it('一般社員: 統計情報アクセス拒否', async () => {
      const userToken = TestAuthHelper.generateTestAccessToken(normalEmployee);

      const response = await app.inject({
        method: 'GET',
        url: '/api/qualifications/statistics',
        headers: {
          authorization: `Bearer ${userToken}`
        }
      });

      expect(response.statusCode).toBe(403);
      const data = JSON.parse(response.payload);
      expect(data.success).toBe(false);
      expect(data.message).toContain('統計情報にアクセスする権限がありません');

      logger.info('一般社員統計情報アクセス拒否テスト完了');
    });
  });

  describe('POST /api/qualifications/export/csv - CSV出力', () => {
    it('管理者: CSV出力正常実行', async () => {
      const adminToken = TestAuthHelper.generateTestAccessToken(adminEmployee);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/export/csv',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {},
          includeExpired: true,
          includeStatistics: true
        }
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.headers['content-disposition']).toContain('attachment');

      // CSV内容の基本確認
      const csvContent = response.payload;
      expect(csvContent).toContain('社員ID');
      expect(csvContent).toContain('資格名');

      // UTF-8 BOMの確認
      expect(csvContent.startsWith('\uFEFF')).toBe(true);

      logger.info('管理者CSV出力テスト完了');
    });

    it('一般社員: CSV出力アクセス拒否', async () => {
      const userToken = TestAuthHelper.generateTestAccessToken(normalEmployee);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/export/csv',
        headers: {
          authorization: `Bearer ${userToken}`
        },
        payload: {
          filters: {},
          includeExpired: true,
          includeStatistics: true
        }
      });

      expect(response.statusCode).toBe(403);
      const data = JSON.parse(response.payload);
      expect(data.success).toBe(false);
      expect(data.message).toContain('CSV出力にアクセスする権限がありません');

      logger.info('一般社員CSV出力アクセス拒否テスト完了');
    });
  });

  describe('統合シナリオテスト', () => {
    it('管理者ワークフロー: 一覧→統計→CSV出力', async () => {
      const adminToken = TestAuthHelper.generateTestAccessToken(adminEmployee);

      // 1. 一覧取得
      const listResponse = await app.inject({
        method: 'POST',
        url: '/api/qualifications/list',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {},
          page: 1,
          limit: 50
        }
      });

      expect(listResponse.statusCode).toBe(200);
      const listData = JSON.parse(listResponse.payload);
      expect(listData.success).toBe(true);

      // 2. 統計情報取得
      const statsResponse = await app.inject({
        method: 'GET',
        url: '/api/qualifications/statistics',
        headers: {
          authorization: `Bearer ${adminToken}`
        }
      });

      expect(statsResponse.statusCode).toBe(200);
      const statsData = JSON.parse(statsResponse.payload);
      expect(statsData.success).toBe(true);

      // 3. CSV出力
      const csvResponse = await app.inject({
        method: 'POST',
        url: '/api/qualifications/export/csv',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {},
          includeStatistics: true
        }
      });

      expect(csvResponse.statusCode).toBe(200);

      logger.info('管理者ワークフロー統合テスト完了');
    });
  });
});