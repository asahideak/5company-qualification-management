import { FastifyInstance } from 'fastify';
import { buildTestApp } from '../test-app-builder';
import { DbTestHelper } from '../../utils/db-test-helper';
import { TestAuthHelper } from '../../utils/test-auth-helper';
import { MilestoneTracker } from '../../utils/MilestoneTracker';
import { testBlueLampService } from '../../utils/test-bluelamp-service';
import { createHttpAssertionHelper } from '../../utils/http-assertion-helper';
import logger from '../../../src/lib/logger';

describe('ブルーランプ検索API 統合テスト', () => {
  let app: FastifyInstance;
  let tracker: MilestoneTracker;
  let httpAssertion: ReturnType<typeof createHttpAssertionHelper>;

  beforeEach(async () => {
    tracker = new MilestoneTracker('ブルーランプ検索テストセットアップ');
    tracker.setOperation('ブルーランプ検索テストセットアップ');

    // テスト専用サービスの通信ログをクリア
    testBlueLampService.clearCommunicationLogs();
    tracker.mark('通信ログクリア');

    // HTTPアサーションヘルパーを初期化
    httpAssertion = createHttpAssertionHelper(testBlueLampService);
    tracker.mark('HTTPアサーションヘルパー初期化');

    // アプリケーション初期化（Mock server チェック込み）
    app = await buildTestApp();
    tracker.mark('アプリケーション初期化');

    tracker.mark('認証ヘルパー初期化');
    tracker.summary();
  });

  afterEach(async () => {
    await app.close();
    await DbTestHelper.cleanupTestData();
  });

  describe('POST /api/bluelamp/search - 正常系', () => {
    it('認証済みユーザーがブルーランプ検索を実行できる（実際のHTTP通信検証）', async () => {
      const testTracker = new MilestoneTracker('認証済みユーザーがブルーランプ検索を実行できる（実際のHTTP通信検証）');
      testTracker.setOperation('ブルーランプ検索実行テスト（HTTP通信検証付き）');

      // テストユーザーの作成とトークン取得
      const testEmployee = {
        employee_id: 'BLTEST001',
        name: 'テスト太郎',
        company: 'テスト株式会社',
        department: 'システム部',
        is_admin: false
      };

      const { tokens } = await TestAuthHelper.createTestUserWithTokens(testEmployee);
      testTracker.mark('認証トークン取得');

      // 通信ログをクリア（テスト開始前）
      testBlueLampService.clearCommunicationLogs();
      testTracker.mark('通信ログクリア');

      // ブルーランプ検索実行
      const response = await app.inject({
        method: 'POST',
        url: '/api/bluelamp/search',
        headers: {
          'authorization': `Bearer ${tokens.accessToken}`,
          'content-type': 'application/json'
        },
        payload: {
          searchQuery: '基本情報技術者'
        }
      });

      testTracker.mark('ブルーランプ検索API呼び出し');

      // HTTP通信が実際に行われたことを検証
      httpAssertion.assertHttpCommunicationOccurred();
      httpAssertion.assertAllHttpCommunicationsSuccessful({
        expectedStatusCode: 200,
        maxResponseTime: 5000,
        validateJsonResponse: true,
        minimumDataSize: 10
      });
      testTracker.mark('HTTP通信検証');

      // レスポンス検証
      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data).toBeDefined();
      expect(body.data.success).toBe(true);
      expect(Array.isArray(body.data.qualifications)).toBe(true);
      expect(typeof body.data.totalCount).toBe('number');
      expect(body.testMode).toBe(true); // テストモードであることを確認
      expect(typeof body.communicationLogs).toBe('number'); // 通信ログカウントの確認

      testTracker.mark('レスポンス検証');

      // 実データ検証（モックデータではない実際のデータ応答）
      httpAssertion.assertRealDataResponse();
      testTracker.mark('実データ検証');

      // HTTP統計情報検証
      httpAssertion.assertHttpCommunicationStats({
        minimumRequests: 1,
        maximumRequests: 3, // リトライ含む
        expectedSuccessRate: 1.0, // 100%成功
        maxAverageResponseTime: 5000
      });
      testTracker.mark('HTTP統計検証');

      // 通信レポート出力
      const report = httpAssertion.generateCommunicationReport();
      logger.info('HTTP Communication Report:', { report });

      testTracker.mark('通信レポート出力');
      testTracker.summary();
    });

    it('管理者がブルーランプ検索を実行できる（HTTP通信検証付き）', async () => {
      const testTracker = new MilestoneTracker('管理者がブルーランプ検索を実行できる（HTTP通信検証付き）');
      testTracker.setOperation('管理者ブルーランプ検索テスト（HTTP通信検証付き）');

      // 管理者ユーザーの作成とトークン取得
      const adminEmployee = {
        employee_id: 'ADMIN001',
        name: '管理者太郎',
        company: 'テスト株式会社',
        department: '管理本部'
      };

      const { tokens } = await TestAuthHelper.createTestAdminWithTokens(adminEmployee);
      testTracker.mark('管理者認証トークン取得');

      // 通信ログをクリア
      testBlueLampService.clearCommunicationLogs();
      testTracker.mark('通信ログクリア');

      // ブルーランプ検索実行
      const response = await app.inject({
        method: 'POST',
        url: '/api/bluelamp/search',
        headers: {
          'authorization': `Bearer ${tokens.accessToken}`,
          'content-type': 'application/json'
        },
        payload: {
          searchQuery: 'プロジェクトマネージャー'
        }
      });

      testTracker.mark('管理者ブルーランプ検索実行');

      // HTTP通信検証
      httpAssertion.assertHttpCommunicationOccurred();
      httpAssertion.assertLastHttpCommunicationSuccessful({
        expectedStatusCode: 200,
        validateJsonResponse: true
      });
      testTracker.mark('HTTP通信検証');

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data).toBeDefined();
      expect(body.testMode).toBe(true);

      // 実データ検証
      httpAssertion.assertRealDataResponse();
      testTracker.mark('実データ検証');

      testTracker.mark('管理者レスポンス検証');
      testTracker.summary();
    });

    it('日本語検索クエリで正常に動作する', async () => {
      const testTracker = new MilestoneTracker('日本語検索クエリで正常に動作する');
      testTracker.setOperation('日本語クエリ検索テスト');

      const testEmployee = {
        employee_id: 'BLJPN001',
        name: 'テスト次郎',
        company: 'テスト株式会社',
        department: 'システム部',
        is_admin: false
      };

      const { tokens } = await TestAuthHelper.createTestUserWithTokens(testEmployee);
      testTracker.mark('日本語検索用トークン取得');


      const response = await app.inject({
        method: 'POST',
        url: '/api/bluelamp/search',
        headers: {
          'authorization': `Bearer ${tokens.accessToken}`,
          'content-type': 'application/json'
        },
        payload: {
          searchQuery: '情報処理技術者'
        }
      });

      testTracker.mark('日本語検索実行');

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);

      testTracker.mark('日本語検索結果検証');
      testTracker.summary();
    });
  });

  describe('POST /api/bluelamp/search - 異常系', () => {

    it('未認証ユーザーは検索できない', async () => {
      const testTracker = new MilestoneTracker('未認証ユーザーは検索できない');
      testTracker.setOperation('未認証検索拒否テスト');

      const response = await app.inject({
        method: 'POST',
        url: '/api/bluelamp/search',
        headers: {
          'content-type': 'application/json'
        },
        payload: {
          searchQuery: '基本情報技術者'
        }
      });

      testTracker.mark('未認証検索実行');

      expect(response.statusCode).toBe(401);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toContain('認証');

      testTracker.mark('未認証拒否検証');
      testTracker.summary();
    });

    it('空の検索クエリは拒否される', async () => {
      const testTracker = new MilestoneTracker('空の検索クエリは拒否される');
      testTracker.setOperation('空クエリ拒否テスト');

      const testEmployee = {
        employee_id: 'BLEMPTY001',
        name: 'テスト三郎',
        company: 'テスト株式会社',
        department: 'システム部',
        is_admin: false
      };

      const { tokens } = await TestAuthHelper.createTestUserWithTokens(testEmployee);
      testTracker.mark('空クエリテスト用トークン取得');

      const response = await app.inject({
        method: 'POST',
        url: '/api/bluelamp/search',
        headers: {
          'authorization': `Bearer ${tokens.accessToken}`,
          'content-type': 'application/json'
        },
        payload: {
          searchQuery: ''
        }
      });

      testTracker.mark('空クエリ検索実行');

      expect(response.statusCode).toBe(400);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.errors).toContain('検索クエリは必須です');

      testTracker.mark('空クエリ拒否検証');
      testTracker.summary();
    });

    it('不正なトークンは拒否される', async () => {
      const testTracker = new MilestoneTracker('不正なトークンは拒否される');
      testTracker.setOperation('不正トークン拒否テスト');

      const response = await app.inject({
        method: 'POST',
        url: '/api/bluelamp/search',
        headers: {
          'authorization': 'Bearer invalid-token',
          'content-type': 'application/json'
        },
        payload: {
          searchQuery: '基本情報技術者'
        }
      });

      testTracker.mark('不正トークン検索実行');

      expect(response.statusCode).toBe(401);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);

      testTracker.mark('不正トークン拒否検証');
      testTracker.summary();
    });

    it('長すぎる検索クエリは拒否される', async () => {
      const testTracker = new MilestoneTracker('長すぎる検索クエリは拒否される');
      testTracker.setOperation('長いクエリ拒否テスト');

      const testEmployee = {
        employee_id: 'BLLONG001',
        name: 'テスト四郎',
        company: 'テスト株式会社',
        department: 'システム部',
        is_admin: false
      };

      const { tokens } = await TestAuthHelper.createTestUserWithTokens(testEmployee);
      testTracker.mark('長いクエリテスト用トークン取得');

      const longQuery = 'a'.repeat(101); // 101文字（制限は100文字）

      const response = await app.inject({
        method: 'POST',
        url: '/api/bluelamp/search',
        headers: {
          'authorization': `Bearer ${tokens.accessToken}`,
          'content-type': 'application/json'
        },
        payload: {
          searchQuery: longQuery
        }
      });

      testTracker.mark('長いクエリ検索実行');

      expect(response.statusCode).toBe(400);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.errors).toContain('検索クエリは100文字以内で入力してください');

      testTracker.mark('長いクエリ拒否検証');
      testTracker.summary();
    });
  });

  describe('GET /api/bluelamp/health - ヘルスチェック', () => {

    it('ブルーランプAPIのヘルスチェックが実行される', async () => {
      const testTracker = new MilestoneTracker('ブルーランプAPIのヘルスチェックが実行される');
      testTracker.setOperation('ヘルスチェックテスト');

      const response = await app.inject({
        method: 'GET',
        url: '/api/bluelamp/health'
      });

      testTracker.mark('ヘルスチェックAPI呼び出し');

      // ヘルスチェックは認証不要なので200または503のどちらでもOK
      expect([200, 503]).toContain(response.statusCode);

      const body = JSON.parse(response.body);
      expect(body.data).toBeDefined();
      expect(body.data.status).toBeDefined();
      expect(body.data.timestamp).toBeDefined();

      testTracker.mark('ヘルスチェックレスポンス検証');
      testTracker.summary();
    });
  });

  describe('外部API連携検証（フォールバック無効）', () => {
    it('外部API失敗時にフォールバックせずエラーを返す', async () => {
      const testTracker = new MilestoneTracker('外部API失敗時にフォールバックせずエラーを返す');
      testTracker.setOperation('外部API失敗時フォールバック無効テスト');

      // 無効なエンドポイントを設定してAPI失敗を発生させる
      const originalEndpoint = process.env.BLUELAMP_API_ENDPOINT;
      process.env.BLUELAMP_API_ENDPOINT = 'http://localhost:9999/non-existent';

      const testEmployee = {
        employee_id: 'BLFAIL001',
        name: 'API失敗テスト',
        company: 'テスト株式会社',
        department: 'システム部',
        is_admin: false
      };

      const { tokens } = await TestAuthHelper.createTestUserWithTokens(testEmployee);
      testTracker.mark('認証トークン取得');

      // 通信ログをクリア
      testBlueLampService.clearCommunicationLogs();

      // ブルーランプ検索実行（失敗を期待）
      const response = await app.inject({
        method: 'POST',
        url: '/api/bluelamp/search',
        headers: {
          'authorization': `Bearer ${tokens.accessToken}`,
          'content-type': 'application/json'
        },
        payload: {
          searchQuery: '基本情報技術者'
        }
      });

      testTracker.mark('失敗予定のAPI呼び出し実行');

      // レスポンスはエラーであることを確認
      expect(response.statusCode).toBe(500);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.error).toContain('EXTERNAL API COMMUNICATION FAILED');
      expect(body.testMode).toBe(true);

      // HTTP通信が試行されたことを確認
      httpAssertion.assertHttpCommunicationOccurred();

      // 失敗した通信のログを確認
      const failedLogs = testBlueLampService.getFailedLogs();
      expect(failedLogs.length).toBeGreaterThan(0);

      testTracker.mark('失敗レスポンス検証');

      // 元のエンドポイントを復元
      process.env.BLUELAMP_API_ENDPOINT = originalEndpoint;

      testTracker.summary();
    });

    it('HTTP通信統計の詳細検証', async () => {
      const testTracker = new MilestoneTracker('HTTP通信統計の詳細検証');
      testTracker.setOperation('HTTP通信統計詳細検証');

      const testEmployee = {
        employee_id: 'BLSTATS001',
        name: '統計テスト',
        company: 'テスト株式会社',
        department: 'システム部',
        is_admin: false
      };

      const { tokens } = await TestAuthHelper.createTestUserWithTokens(testEmployee);
      testTracker.mark('認証トークン取得');

      // 通信ログをクリア
      testBlueLampService.clearCommunicationLogs();

      // 複数回検索を実行
      const searchQueries = ['基本情報技術者', 'プロジェクトマネージャー', 'Java'];

      for (const query of searchQueries) {
        await app.inject({
          method: 'POST',
          url: '/api/bluelamp/search',
          headers: {
            'authorization': `Bearer ${tokens.accessToken}`,
            'content-type': 'application/json'
          },
          payload: {
            searchQuery: query
          }
        });
      }

      testTracker.mark(`${searchQueries.length}回の検索実行`);

      // HTTP通信統計を検証
      httpAssertion.assertHttpCommunicationStats({
        minimumRequests: searchQueries.length,
        maximumRequests: searchQueries.length * 3, // リトライ含む
        expectedSuccessRate: 1.0,
        maxAverageResponseTime: 5000
      });

      // 全ての通信が成功したことを確認
      httpAssertion.assertAllHttpCommunicationsSuccessful();

      // 実データ検証
      httpAssertion.assertRealDataResponse();

      // 詳細な通信レポートを生成
      const report = httpAssertion.generateCommunicationReport();
      logger.info('詳細通信レポート:', { report });

      testTracker.mark('統計検証完了');
      testTracker.summary();
    });
  });

  describe('管理者専用機能', () => {

    it('管理者がキャッシュクリアを実行できる', async () => {
      const testTracker = new MilestoneTracker('管理者がキャッシュクリアを実行できる');
      testTracker.setOperation('管理者キャッシュクリアテスト');

      const adminEmployee = {
        employee_id: 'ADMIN002',
        name: 'キャッシュ管理者',
        company: 'テスト株式会社',
        department: '管理本部'
      };

      const { tokens } = await TestAuthHelper.createTestAdminWithTokens(adminEmployee);
      testTracker.mark('管理者トークン取得');

      const response = await app.inject({
        method: 'DELETE',
        url: '/api/bluelamp/cache',
        headers: {
          'authorization': `Bearer ${tokens.accessToken}`
        }
      });

      testTracker.mark('キャッシュクリア実行');

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.message).toContain('キャッシュをクリアしました');

      testTracker.mark('キャッシュクリア結果検証');
      testTracker.summary();
    });

    it('一般ユーザーはキャッシュクリアを実行できない', async () => {
      const testTracker = new MilestoneTracker('一般ユーザーはキャッシュクリアを実行できない');
      testTracker.setOperation('一般ユーザーキャッシュクリア拒否テスト');

      const userEmployee = {
        employee_id: 'BLUSER001',
        name: '一般ユーザー',
        company: 'テスト株式会社',
        department: 'システム部',
        is_admin: false
      };

      const { tokens } = await TestAuthHelper.createTestUserWithTokens(userEmployee);
      testTracker.mark('一般ユーザートークン取得');

      const response = await app.inject({
        method: 'DELETE',
        url: '/api/bluelamp/cache',
        headers: {
          'authorization': `Bearer ${tokens.accessToken}`
        }
      });

      testTracker.mark('一般ユーザーキャッシュクリア実行');

      expect(response.statusCode).toBe(403);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(false);
      expect(body.message).toContain('管理者権限が必要です');

      testTracker.mark('一般ユーザー拒否検証');
      testTracker.summary();
    });

    it('管理者がキャッシュ統計情報を取得できる', async () => {
      const testTracker = new MilestoneTracker('管理者がキャッシュ統計情報を取得できる');
      testTracker.setOperation('キャッシュ統計テスト');

      const adminEmployee = {
        employee_id: 'ADMIN003',
        name: '統計管理者',
        company: 'テスト株式会社',
        department: '管理本部'
      };

      const { tokens } = await TestAuthHelper.createTestAdminWithTokens(adminEmployee);
      testTracker.mark('統計管理者トークン取得');

      const response = await app.inject({
        method: 'GET',
        url: '/api/bluelamp/cache/stats',
        headers: {
          'authorization': `Bearer ${tokens.accessToken}`
        }
      });

      testTracker.mark('キャッシュ統計取得実行');

      expect(response.statusCode).toBe(200);

      const body = JSON.parse(response.body);
      expect(body.success).toBe(true);
      expect(body.data).toBeDefined();
      expect(typeof body.data.size).toBe('number');
      expect(Array.isArray(body.data.keys)).toBe(true);

      testTracker.mark('キャッシュ統計検証');
      testTracker.summary();
    });
  });
});