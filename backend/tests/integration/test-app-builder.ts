import Fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { authRoutes } from '../../src/routes/auth.routes';
import { companyRoutes } from '../../src/routes/company.routes';
import { qualificationRoutes } from '../../src/routes/qualification.routes';
import { testBlueLampService } from '../utils/test-bluelamp-service';
import { ensureBlueLampMockServerRunning } from '../utils/mock-server-checker';
import logger from '../../src/lib/logger';

/**
 * テスト用Fastifyアプリケーションを構築
 * 本番環境と同じ設定だがテスト用に最適化
 * フォールバック無効化の外部API連携テストを実現
 */
export async function buildTestApp(): Promise<FastifyInstance> {
  // テスト環境の前提条件チェック
  await ensureTestEnvironmentReady();

  const fastify = Fastify({
    logger: false, // テスト実行時はFastifyのロガーを無効化
    trustProxy: true,
    requestIdHeader: 'x-request-id',
  });

  // セキュリティヘッダー設定（テスト用に簡素化）
  await fastify.register(helmet, {
    contentSecurityPolicy: false, // テスト時は無効化
    crossOriginEmbedderPolicy: false,
  });

  // CORS設定（テスト用に緩和）
  await fastify.register(cors, {
    origin: true, // テスト時はすべてのオリジンを許可
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
    credentials: true,
  });

  // エラーハンドリング（テスト用に詳細化）
  fastify.setErrorHandler(async (error, _request, reply) => {
    // テスト環境では詳細なエラー情報を常に返す
    if (error.statusCode) {
      await reply.code(error.statusCode).send({
        success: false,
        message: error.message,
        errors: [error.message],
        stack: error.stack,
        testMode: true,
      });
    } else {
      await reply.code(500).send({
        success: false,
        message: 'サーバー内部エラーが発生しました',
        errors: ['Internal server error'],
        originalError: error.message,
        stack: error.stack,
        testMode: true,
      });
    }
  });

  // Not Foundハンドラー
  fastify.setNotFoundHandler(async (request, reply) => {
    await reply.code(404).send({
      success: false,
      message: 'エンドポイントが見つかりません',
      errors: [`${request.method} ${request.url} は存在しません`],
      testMode: true,
    });
  });

  // ルート登録
  await fastify.register(authRoutes, { prefix: '' });
  await fastify.register(companyRoutes, { prefix: '' });
  await fastify.register(qualificationRoutes, { prefix: '/api/qualifications' });

  // ブルーランプルートを登録（テスト専用実装）
  await registerTestBlueLampRoutes(fastify);

  // ルートエンドポイント（テスト用）
  fastify.get('/', async (_request, reply) => {
    await reply.send({
      message: '5社統合資格管理システム API（テストモード）',
      version: '1.0.0',
      environment: 'test',
      timestamp: new Date().toISOString(),
      testMode: true,
    });
  });

  // テスト専用エンドポイント
  fastify.get('/api/test/ping', async (_request, reply) => {
    await reply.send({
      message: 'pong',
      timestamp: new Date().toISOString(),
      testMode: true,
    });
  });

  // アプリケーションの準備完了を待つ
  await fastify.ready();

  return fastify;
}

/**
 * テスト環境の前提条件チェック
 */
async function ensureTestEnvironmentReady(): Promise<void> {
  logger.info('Checking test environment prerequisites');

  // 環境変数の検証
  if (!process.env.BLUELAMP_API_ENDPOINT) {
    logger.warn('BLUELAMP_API_ENDPOINT not set, using default mock endpoint');
    process.env.BLUELAMP_API_ENDPOINT = 'http://localhost:8722/mock/bluelamp';
  }

  // Mockサーバーの起動確認（必須）
  try {
    await ensureBlueLampMockServerRunning();
    logger.info('Mock server validation completed successfully');
  } catch (error) {
    logger.error('Mock server validation failed - Test cannot proceed', {
      error: error instanceof Error ? error.message : String(error)
    });
    throw error;
  }
}

/**
 * テスト専用のブルーランプルートを登録
 * フォールバック機能を無効化し、実際のHTTP通信のみを行う
 */
async function registerTestBlueLampRoutes(fastify: FastifyInstance): Promise<void> {
  // テスト専用サービスをFastifyインスタンスにデコレート
  fastify.decorate('testBlueLampService', testBlueLampService);

  // ブルーランプ検索エンドポイント（フォールバック無効）
  fastify.post('/api/bluelamp/search', async (request, reply) => {
    try {
      const { searchQuery } = request.body as { searchQuery: string };

      logger.info('BlueLamp search test request received', { searchQuery });

      // テスト専用サービスで検索実行（フォールバック無効）
      const result = await testBlueLampService.searchQualifications({ searchQuery });

      logger.info('BlueLamp search test completed successfully', {
        searchQuery,
        resultCount: result.qualifications.length
      });

      reply.code(200).send({
        success: true,
        data: result,
        testMode: true,
        communicationLogs: testBlueLampService.getCommunicationLogs().length
      });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      logger.error('BlueLamp search test failed', { error: errorMessage });

      // テストモードでは詳細なエラー情報を返す
      reply.code(500).send({
        success: false,
        message: 'ブルーランプ検索に失敗しました',
        error: errorMessage,
        testMode: true,
        communicationLogs: testBlueLampService.getCommunicationLogs().length
      });
    }
  });

  // テスト用ヘルスチェックエンドポイント
  fastify.get('/api/bluelamp/health', async (_, reply) => {
    try {
      const stats = testBlueLampService.getCommunicationStats();
      reply.code(200).send({
        success: true,
        data: {
          status: 'ok',
          timestamp: new Date().toISOString(),
          communicationStats: stats
        },
        testMode: true
      });
    } catch (error) {
      reply.code(503).send({
        success: false,
        data: {
          status: 'error',
          timestamp: new Date().toISOString(),
          error: error instanceof Error ? error.message : String(error)
        },
        testMode: true
      });
    }
  });

  // テスト用キャッシュクリアエンドポイント（管理者権限不要）
  fastify.delete('/api/bluelamp/cache', async (_, reply) => {
    try {
      testBlueLampService.clearCommunicationLogs();

      reply.code(200).send({
        success: true,
        message: 'テスト用通信ログをクリアしました',
        testMode: true
      });
    } catch (error) {
      reply.code(500).send({
        success: false,
        message: 'キャッシュクリアに失敗しました',
        error: error instanceof Error ? error.message : String(error),
        testMode: true
      });
    }
  });

  // テスト用統計情報エンドポイント（管理者権限不要）
  fastify.get('/api/bluelamp/cache/stats', async (_, reply) => {
    try {
      const stats = testBlueLampService.getCommunicationStats();
      const logs = testBlueLampService.getCommunicationLogs();

      reply.code(200).send({
        success: true,
        data: {
          size: logs.length,
          keys: logs.map(log => `${log.method} ${log.url}`),
          ...stats
        },
        testMode: true
      });
    } catch (error) {
      reply.code(500).send({
        success: false,
        message: '統計取得に失敗しました',
        error: error instanceof Error ? error.message : String(error),
        testMode: true
      });
    }
  });

  logger.info('Test BlueLamp routes registered successfully');
}