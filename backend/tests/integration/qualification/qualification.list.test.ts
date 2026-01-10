import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../test-app-builder';
import { DbTestHelper } from '../../utils/db-test-helper';
import { TestAuthHelper } from '../../utils/test-auth-helper';
import { MilestoneTracker } from '../../utils/MilestoneTracker';
import logger from '../../../src/lib/logger';

describe('Qualification List API Integration Tests', () => {
  let app: FastifyInstance;
  let dbHelper: DbTestHelper;
  let authHelper: TestAuthHelper;
  let tracker: MilestoneTracker;

  const adminEmployee = {
    employee_id: 'ADMIN_LIST_001',
    name: '管理太郎',
    company: 'ABC株式会社',
    department: '管理部',
    is_admin: true
  };

  const normalEmployee = {
    employee_id: 'USER_LIST_001',
    name: '田中太郎',
    company: 'ABC株式会社',
    department: '営業部',
    is_admin: false
  };

  const otherEmployee = {
    employee_id: 'USER_LIST_002',
    name: '佐藤花子',
    company: 'XYZ株式会社',
    department: '開発部',
    is_admin: false
  };

  beforeAll(async () => {
    tracker = new MilestoneTracker('QualificationListAPITests');

    app = await buildTestApp();
    authHelper = new TestAuthHelper();

    logger.info('Starting qualification list API integration tests');

    // データベースクリアしてからテスト用データを作成
    await DbTestHelper.clearAllTables();

    // 社員データ作成（テストヘルパーのメソッドを使用）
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

    await DbTestHelper.createTestEmployee({
      employee_id: otherEmployee.employee_id,
      name: otherEmployee.name,
      company: otherEmployee.company,
      department: otherEmployee.department,
      is_admin: otherEmployee.is_admin
    });

    logger.info('Test data prepared successfully');
  });

  afterAll(async () => {
    await DbTestHelper.clearAllTables();
    await app.close();
  });

  describe('POST /api/qualifications/list - 資格一覧取得', () => {
    it('管理者: フィルターなしで資格一覧を取得（基本テスト）', async () => {
      const adminToken = authHelper.generateValidJWT(adminEmployee);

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

      logger.info('管理者全件取得テスト完了');
    });

    it('一般社員: 自分の資格のみ取得', async () => {
      const userToken = authHelper.generateValidJWT(normalEmployee);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/list',
        headers: {
          authorization: `Bearer ${userToken}`
        },
        payload: {
          filters: {},
          page: 1,
          limit: 50,
          sortBy: 'obtainedDate',
          sortOrder: 'desc'
        }
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.payload);

      expect(data.success).toBe(true);
      expect(data.data.qualifications).toBeInstanceOf(Array);
      expect(data.data.statistics).toBeUndefined(); // 一般社員は統計情報なし

      logger.info('一般社員自分の資格取得テスト完了');
    });

    it('管理者: 会社フィルターで絞り込み', async () => {
      const adminToken = authHelper.generateValidJWT(adminEmployee);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/list',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {
            company: 'ABC株式会社'
          },
          page: 1,
          limit: 50,
          sortBy: 'name',
          sortOrder: 'asc'
        }
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.payload);

      expect(data.success).toBe(true);
      expect(data.data.qualifications).toHaveLength(4); // ABC株式会社の資格は4件

      // 全ての資格がABC株式会社であることを確認
      data.data.qualifications.forEach((qual: any) => {
        expect(qual.employee.company).toBe('ABC株式会社');
      });

      await tracker.markMilestone('会社フィルターテスト完了');
    });

    it('管理者: ステータスフィルター（期限切迫）で絞り込み', async () => {
      const adminToken = authHelper.generateValidJWT(adminEmployee);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/list',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {
            status: 'urgent'
          },
          page: 1,
          limit: 50,
          sortBy: 'expiryDate',
          sortOrder: 'asc'
        }
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.payload);

      expect(data.success).toBe(true);
      expect(data.data.qualifications.length).toBeGreaterThan(0);

      // 全ての資格がurgentステータスであることを確認
      data.data.qualifications.forEach((qual: any) => {
        expect(qual.statusInfo.status).toBe('urgent');
        expect(qual.statusInfo.daysUntilExpiry).toBeLessThanOrEqual(30);
        expect(qual.statusInfo.daysUntilExpiry).toBeGreaterThan(0);
      });

      await tracker.markMilestone('ステータスフィルターテスト完了');
    });

    it('管理者: 複数フィルター組み合わせ', async () => {
      const adminToken = authHelper.generateValidJWT(adminEmployee);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/list',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {
            company: 'ABC株式会社',
            qualificationName: 'TOEIC'
          },
          page: 1,
          limit: 50,
          sortBy: 'obtainedDate',
          sortOrder: 'desc'
        }
      });

      expect(response.statusCode).toBe(200);
      const data = JSON.parse(response.payload);

      expect(data.success).toBe(true);

      // フィルター条件の確認
      data.data.qualifications.forEach((qual: any) => {
        expect(qual.employee.company).toBe('ABC株式会社');
        expect(qual.name).toContain('TOEIC');
      });

      await tracker.markMilestone('複数フィルター組み合わせテスト完了');
    });

    it('ページネーション: 2ページ目を取得', async () => {
      const adminToken = authHelper.generateValidJWT(adminEmployee);

      // まず1ページ目で件数を確認
      const firstPageResponse = await app.inject({
        method: 'POST',
        url: '/api/qualifications/list',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {},
          page: 1,
          limit: 2, // 小さなページサイズでテスト
          sortBy: 'name',
          sortOrder: 'asc'
        }
      });

      expect(firstPageResponse.statusCode).toBe(200);
      const firstPageData = JSON.parse(firstPageResponse.payload);
      expect(firstPageData.data.qualifications).toHaveLength(2);
      expect(firstPageData.data.totalPages).toBeGreaterThan(1);

      // 2ページ目を取得
      const secondPageResponse = await app.inject({
        method: 'POST',
        url: '/api/qualifications/list',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {},
          page: 2,
          limit: 2,
          sortBy: 'name',
          sortOrder: 'asc'
        }
      });

      expect(secondPageResponse.statusCode).toBe(200);
      const secondPageData = JSON.parse(secondPageResponse.payload);
      expect(secondPageData.data.page).toBe(2);
      expect(secondPageData.data.qualifications.length).toBeGreaterThan(0);

      // 1ページ目と2ページ目で異なるデータが返されることを確認
      const firstPageIds = firstPageData.data.qualifications.map((q: any) => q.id);
      const secondPageIds = secondPageData.data.qualifications.map((q: any) => q.id);
      const intersection = firstPageIds.filter((id: string) => secondPageIds.includes(id));
      expect(intersection).toHaveLength(0);

      await tracker.markMilestone('ページネーションテスト完了');
    });

    it('バリデーションエラー: 不正なページ番号', async () => {
      const adminToken = authHelper.generateValidJWT(adminEmployee);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/list',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {},
          page: 0, // 不正な値
          limit: 50,
          sortBy: 'name',
          sortOrder: 'asc'
        }
      });

      expect(response.statusCode).toBe(400);
      const data = JSON.parse(response.payload);
      expect(data.success).toBe(false);
      expect(data.message).toContain('リクエストデータが不正');

      await tracker.markMilestone('バリデーションエラーテスト完了');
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

      await tracker.markMilestone('認証エラーテスト完了');
    });
  });

  describe('GET /api/qualifications/statistics - 管理者統計情報', () => {
    it('管理者: 統計情報を正常取得', async () => {
      const adminToken = authHelper.generateValidJWT(adminEmployee);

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
      expect(data.data.totalQualifications).toBe(5);
      expect(data.data.totalEmployees).toBe(3);
      expect(data.data.expiringUrgent).toBe(1);
      expect(typeof data.data.newRegistrationsThisMonth).toBe('number');

      await tracker.markMilestone('管理者統計情報取得テスト完了');
    });

    it('一般社員: 統計情報アクセス拒否', async () => {
      const userToken = authHelper.generateValidJWT(normalEmployee);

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

      await tracker.markMilestone('一般社員統計情報アクセス拒否テスト完了');
    });

    it('認証なし: 統計情報アクセス拒否', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/api/qualifications/statistics'
      });

      expect(response.statusCode).toBe(401);

      await tracker.markMilestone('認証なし統計情報アクセス拒否テスト完了');
    });
  });

  describe('POST /api/qualifications/export/csv - CSV出力', () => {
    it('管理者: CSV出力正常実行', async () => {
      const adminToken = authHelper.generateValidJWT(adminEmployee);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/export/csv',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {
            company: 'ABC株式会社'
          },
          includeExpired: true,
          includeStatistics: true
        }
      });

      expect(response.statusCode).toBe(200);
      expect(response.headers['content-type']).toContain('text/csv');
      expect(response.headers['content-disposition']).toContain('attachment');
      expect(response.headers['content-disposition']).toContain('qualifications_export_');

      // CSV内容の確認
      const csvContent = response.payload;
      expect(csvContent).toContain('社員ID'); // ヘッダー確認
      expect(csvContent).toContain('資格名');
      expect(csvContent).toContain('ABC株式会社'); // データ確認
      expect(csvContent).toContain('統計情報'); // 統計情報確認

      // UTF-8 BOMの確認
      expect(csvContent.startsWith('\uFEFF')).toBe(true);

      await tracker.markMilestone('管理者CSV出力テスト完了');
    });

    it('管理者: CSV出力（期限切れ除外）', async () => {
      const adminToken = authHelper.generateValidJWT(adminEmployee);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/export/csv',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {},
          includeExpired: false,
          includeStatistics: false
        }
      });

      expect(response.statusCode).toBe(200);

      const csvContent = response.payload;
      expect(csvContent).toContain('社員ID');
      expect(csvContent).not.toContain('統計情報'); // 統計情報なし

      await tracker.markMilestone('管理者CSV出力（期限切れ除外）テスト完了');
    });

    it('一般社員: CSV出力アクセス拒否', async () => {
      const userToken = authHelper.generateValidJWT(normalEmployee);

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

      await tracker.markMilestone('一般社員CSV出力アクセス拒否テスト完了');
    });

    it('バリデーションエラー: 不正なフィルター', async () => {
      const adminToken = authHelper.generateValidJWT(adminEmployee);

      const response = await app.inject({
        method: 'POST',
        url: '/api/qualifications/export/csv',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: {
            status: 'invalid_status' // 不正なステータス
          }
        }
      });

      expect(response.statusCode).toBe(400);
      const data = JSON.parse(response.payload);
      expect(data.success).toBe(false);
      expect(data.message).toContain('リクエストデータが不正');

      await tracker.markMilestone('CSV出力バリデーションエラーテスト完了');
    });
  });

  describe('統合シナリオテスト', () => {
    it('管理者ワークフロー: 一覧→統計→CSV出力', async () => {
      const adminToken = authHelper.generateValidJWT(adminEmployee);

      // 1. 一覧取得
      const listResponse = await app.inject({
        method: 'POST',
        url: '/api/qualifications/list',
        headers: {
          authorization: `Bearer ${adminToken}`
        },
        payload: {
          filters: { status: 'urgent' },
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
          filters: { status: 'urgent' },
          includeStatistics: true
        }
      });

      expect(csvResponse.statusCode).toBe(200);

      // 結果の整合性確認
      const urgentCount = listData.data.qualifications.length;
      expect(statsData.data.expiringUrgent).toBe(urgentCount);

      await tracker.markMilestone('管理者ワークフロー統合テスト完了');
    });

    it('一般社員ワークフロー: 自分の資格一覧のみ', async () => {
      const userToken = authHelper.generateValidJWT(normalEmployee);

      // 1. 自分の資格一覧取得
      const listResponse = await app.inject({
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

      expect(listResponse.statusCode).toBe(200);
      const listData = JSON.parse(listResponse.payload);
      expect(listData.success).toBe(true);
      expect(listData.data.statistics).toBeUndefined();

      // 2. 統計情報アクセス試行（失敗）
      const statsResponse = await app.inject({
        method: 'GET',
        url: '/api/qualifications/statistics',
        headers: {
          authorization: `Bearer ${userToken}`
        }
      });

      expect(statsResponse.statusCode).toBe(403);

      // 3. CSV出力試行（失敗）
      const csvResponse = await app.inject({
        method: 'POST',
        url: '/api/qualifications/export/csv',
        headers: {
          authorization: `Bearer ${userToken}`
        },
        payload: {
          filters: {}
        }
      });

      expect(csvResponse.statusCode).toBe(403);

      await tracker.markMilestone('一般社員ワークフロー統合テスト完了');
    });
  });
});