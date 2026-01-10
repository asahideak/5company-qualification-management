import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { authRoutes } from './routes/auth.routes';
import { companyRoutes } from './routes/company.routes';
import blueLampRoutes from './routes/bluelamp.routes';
import qualificationRoutes, { qualificationRouteOptions } from './routes/qualification.routes.js';
import publicRoutes, { publicRouteOptions } from './routes/public.routes.js';
import DatabaseConnection from './lib/database';
import logger from './lib/logger';
import 'dotenv/config';

/**
 * Fastifyサーバーのセットアップと起動
 */
async function buildServer() {
  const fastify = Fastify({
    logger: false, // winston loggerを使用するためFastifyのロガーは無効化
    trustProxy: true,
    requestIdHeader: 'x-request-id',
  });

  // セキュリティヘッダー設定
  await fastify.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
    crossOriginEmbedderPolicy: false, // フロントエンド連携のため無効化
  });

  // CORS設定
  await fastify.register(cors, {
    origin: process.env.CORS_ORIGIN || 'http://localhost:3387',
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-request-id'],
    credentials: true,
  });

  // リクエストログミドルウェア
  fastify.addHook('onRequest', async (request, reply) => {
    logger.info('HTTPリクエスト開始', {
      method: request.method,
      url: request.url,
      ip: request.ip,
      userAgent: request.headers['user-agent'],
      requestId: request.id,
    });
  });

  // レスポンスログミドルウェア
  fastify.addHook('onResponse', async (request, reply) => {
    logger.info('HTTPリクエスト完了', {
      method: request.method,
      url: request.url,
      statusCode: reply.statusCode,
      responseTime: reply.getResponseTime(),
      requestId: request.id,
    });
  });

  // エラーハンドリング
  fastify.setErrorHandler(async (error, request, reply) => {
    logger.error('Fastifyエラーハンドラー', {
      error: error.message,
      stack: error.stack,
      method: request.method,
      url: request.url,
      requestId: request.id,
    });

    // 開発環境では詳細なエラー情報を返す
    const isDevelopment = process.env.NODE_ENV === 'development';

    if (error.statusCode) {
      await reply.code(error.statusCode).send({
        success: false,
        message: error.message,
        errors: [error.message],
        ...(isDevelopment && { stack: error.stack }),
      });
    } else {
      await reply.code(500).send({
        success: false,
        message: 'サーバー内部エラーが発生しました',
        errors: ['Internal server error'],
        ...(isDevelopment && {
          originalError: error.message,
          stack: error.stack
        }),
      });
    }
  });

  // Not Foundハンドラー
  fastify.setNotFoundHandler(async (request, reply) => {
    logger.warn('404 Not Found', {
      method: request.method,
      url: request.url,
      ip: request.ip,
      requestId: request.id,
    });

    await reply.code(404).send({
      success: false,
      message: 'エンドポイントが見つかりません',
      errors: [`${request.method} ${request.url} は存在しません`],
    });
  });

  // ルート登録
  await fastify.register(authRoutes, { prefix: '' });
  await fastify.register(companyRoutes, { prefix: '' });
  await fastify.register(blueLampRoutes, { prefix: '/api/bluelamp' });
  await fastify.register(qualificationRoutes, qualificationRouteOptions);
  await fastify.register(publicRoutes, publicRouteOptions);

  // ルートエンドポイント
  fastify.get('/', async (request, reply) => {
    await reply.send({
      message: '5社統合資格管理システム API',
      version: '1.0.0',
      environment: process.env.NODE_ENV || 'unknown',
      timestamp: new Date().toISOString(),
    });
  });

  // Swagger UI 設定（開発環境のみ）
  if (process.env.NODE_ENV === 'development') {
    await fastify.register(require('@fastify/swagger'), {
      swagger: {
        info: {
          title: '5社統合資格管理システム API',
          description: 'ブルーランプ検索連携による資格管理システムのAPI仕様',
          version: '1.0.0',
        },
        host: `localhost:${process.env.PORT || 8721}`,
        schemes: ['http'],
        consumes: ['application/json'],
        produces: ['application/json'],
        tags: [
          { name: '認証', description: '認証関連のエンドポイント' },
          { name: '会社管理', description: '会社マスター管理のエンドポイント' },
          { name: 'ブルーランプ', description: 'ブルーランプ検索関連のエンドポイント' },
          { name: '資格管理', description: '資格登録・管理のエンドポイント' },
          { name: '管理者', description: '管理者専用のエンドポイント' },
          { name: 'ヘルスチェック', description: 'システムヘルスチェックエンドポイント' },
          { name: 'システム', description: 'システム関連のエンドポイント' },
        ],
        securityDefinitions: {
          Bearer: {
            type: 'apiKey',
            name: 'Authorization',
            in: 'header',
            description: 'JWTトークンを Bearer スキーマで指定',
          },
        },
      },
    });

    await fastify.register(require('@fastify/swagger-ui'), {
      routePrefix: '/docs',
      uiConfig: {
        docExpansion: 'list',
        deepLinking: false,
      },
      staticCSP: true,
    });
  }

  return fastify;
}

/**
 * サーバー起動
 */
async function start(): Promise<void> {
  try {
    logger.info('サーバー起動準備開始');

    // データベース接続確認
    await DatabaseConnection.getInstance();
    logger.info('データベース接続確認完了');

    // Fastifyサーバー構築
    const fastify = await buildServer();

    // サーバー起動
    const port = parseInt(process.env.PORT || '8721', 10);
    const host = process.env.HOST || '0.0.0.0';

    await fastify.listen({ port, host });

    logger.info('サーバー起動完了', {
      port,
      host,
      environment: process.env.NODE_ENV || 'development',
      docs_url: process.env.NODE_ENV === 'development' ? `http://${host}:${port}/docs` : null,
    });

    // Swagger UI URLの表示（開発環境のみ）
    if (process.env.NODE_ENV === 'development') {
      console.log(`\n🚀 サーバー起動完了!`);
      console.log(`📊 API ドキュメント: http://localhost:${port}/docs`);
      console.log(`🔍 ヘルスチェック: http://localhost:${port}/api/health`);
      console.log(`📝 ログレベル: ${logger.level}\n`);
    }

    // プロセス終了時のクリーンアップ
    const gracefulShutdown = async (signal: string): Promise<void> => {
      logger.info(`${signal} を受信しました。サーバーを正常終了します...`);

      try {
        await fastify.close();
        logger.info('Fastifyサーバーを正常終了しました');

        await DatabaseConnection.disconnect();
        logger.info('データベース接続を正常終了しました');

        process.exit(0);
      } catch (error) {
        logger.error('正常終了処理でエラーが発生しました', {
          error: error instanceof Error ? error.message : String(error),
        });
        process.exit(1);
      }
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    logger.error('サーバー起動失敗', {
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
    });
    process.exit(1);
  }
}

// 未処理の例外とPromise rejectionをキャッチ
process.on('uncaughtException', (error) => {
  logger.error('未処理の例外が発生しました', {
    error: error.message,
    stack: error.stack,
  });
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('未処理のPromise rejectionが発生しました', {
    reason: reason instanceof Error ? reason.message : String(reason),
    stack: reason instanceof Error ? reason.stack : undefined,
  });
});

// サーバー起動
start().catch((error) => {
  logger.error('サーバー起動で予期しないエラーが発生しました', {
    error: error instanceof Error ? error.message : String(error),
    stack: error instanceof Error ? error.stack : undefined,
  });
  process.exit(1);
});