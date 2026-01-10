import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { qualificationController } from '../controllers/qualification.controller';

/**
 * パブリック（認証不要）ルートの定義
 * 資格検索・登録ページで使用されるエンドポイント
 */
export async function publicRoutes(
  fastify: FastifyInstance,
  _options: FastifyPluginOptions
): Promise<void> {

  /**
   * パブリック資格登録（認証不要）
   * POST /api/public/qualifications
   */
  fastify.post(
    '/qualifications',
    {
      schema: {
        description: '新しい資格情報を登録する（認証不要・パブリックアクセス）',
        tags: ['パブリック', '資格管理'],
        body: {
          type: 'object',
          required: ['employee_id', 'qualification_id', 'obtained_date'],
          properties: {
            employee_id: {
              type: 'string',
              description: '社員番号',
              minLength: 1,
              maxLength: 50,
              pattern: '^[A-Z0-9_-]+$'
            },
            qualification_id: {
              type: 'string',
              description: 'ブルーランプ資格ID',
              minLength: 1,
              maxLength: 100
            },
            obtained_date: {
              type: 'string',
              description: '取得日 (YYYY-MM-DD形式)',
              pattern: '^\\d{4}-\\d{2}-\\d{2}$'
            },
            certificate_number: {
              type: 'string',
              description: '証明書番号 (任意)',
              maxLength: 100
            }
          },
          examples: [{
            employee_id: 'TEST001',
            qualification_id: 'bl-12345',
            obtained_date: '2024-01-15',
            certificate_number: 'CERT-001'
          }]
        },
        response: {
          201: {
            type: 'object',
            properties: {
              success: { type: 'boolean', example: true },
              data: {
                type: 'object',
                properties: {
                  qualificationId: { type: 'string', example: 'qual_abc123' },
                  message: { type: 'string', example: '資格が正常に登録されました' },
                  success: { type: 'boolean', example: true }
                }
              },
              message: { type: 'string', example: '資格が正常に登録されました' }
            }
          },
          400: {
            type: 'object',
            properties: {
              success: { type: 'boolean', example: false },
              message: { type: 'string', example: 'バリデーションエラー' },
              errors: {
                type: 'array',
                items: { type: 'string' }
              }
            }
          }
        }
      }
    },
    qualificationController.registerPublicQualification.bind(qualificationController)
  );

  /**
   * ヘルスチェック（認証不要）
   * GET /api/public/health
   */
  fastify.get(
    '/health',
    {
      schema: {
        description: 'パブリックAPIのヘルスチェック',
        tags: ['パブリック', 'ヘルスチェック'],
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'healthy' },
              timestamp: { type: 'string', example: '2024-01-15T10:00:00Z' },
              service: { type: 'string', example: 'public-qualification-api' }
            }
          }
        }
      }
    },
    async (_request, reply) => {
      await reply.send({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        service: 'public-qualification-api'
      });
    }
  );
}

/**
 * ルートプレフィックス設定
 */
export const publicRouteOptions = {
  prefix: '/api/public'
};

export default publicRoutes;