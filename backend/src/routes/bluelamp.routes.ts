import { FastifyInstance } from 'fastify';
import { blueLampController } from '../controllers/bluelamp.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { BlueLampSearchRequest } from '../types';

/**
 * ブルーランプ検索API ルート定義
 */
async function blueLampRoutes(
  fastify: FastifyInstance
): Promise<void> {
  // 認証ミドルウェアを適用
  await fastify.register(async function (fastify) {
    fastify.addHook('preHandler', authenticateToken);

    // ブルーランプ資格検索
    fastify.post<{ Body: BlueLampSearchRequest }>('/search', blueLampController.search.bind(blueLampController));

    // キャッシュクリア（管理者専用）
    fastify.delete('/cache', blueLampController.clearCache.bind(blueLampController));

    // キャッシュ統計情報（管理者専用）
    fastify.get('/cache/stats', blueLampController.getCacheStats.bind(blueLampController));
  });

  // ヘルスチェック（認証不要）
  fastify.get('/health', blueLampController.healthCheck.bind(blueLampController));
}

export default blueLampRoutes;