import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { AuthController } from '../controllers/auth.controller';
import { authenticateToken } from '../middleware/auth.middleware';
import { API_PATHS } from '../types';

/**
 * 認証関連ルートを登録する
 */
export async function authRoutes(
  fastify: FastifyInstance,
  _options: FastifyPluginOptions
): Promise<void> {
  // ログイン（認証不要）
  fastify.post(API_PATHS.AUTH.LOGIN, {
    schema: {
      description: '社員情報によるログイン処理',
      tags: ['認証'],
      body: {
        type: 'object',
        required: ['employee_id', 'name', 'company', 'department'],
        properties: {
          employee_id: {
            type: 'string',
            description: '社員番号',
            minLength: 3,
            maxLength: 20,
            pattern: '^[a-zA-Z0-9-]+$',
          },
          name: {
            type: 'string',
            description: '氏名',
            minLength: 1,
            maxLength: 50,
          },
          company: {
            type: 'string',
            description: '所属会社',
            minLength: 1,
            maxLength: 100,
          },
          department: {
            type: 'string',
            description: '部署',
            minLength: 1,
            maxLength: 100,
          },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                token: { type: 'string', description: 'JWTアクセストークン' },
                refreshToken: { type: 'string', description: 'リフレッシュトークン' },
                employee: {
                  type: 'object',
                  properties: {
                    employee_id: { type: 'string' },
                    name: { type: 'string' },
                    company: { type: 'string' },
                    department: { type: 'string' },
                    is_admin: { type: 'boolean' },
                  },
                },
                permissions: {
                  type: 'array',
                  items: { type: 'string' },
                },
              },
            },
            message: { type: 'string' },
          },
        },
        400: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
    handler: AuthController.login,
  });

  // ユーザー情報取得（認証必要）
  fastify.get(API_PATHS.AUTH.ME, {
    preHandler: [authenticateToken],
    schema: {
      description: '現在のユーザー情報を取得',
      tags: ['認証'],
      headers: {
        type: 'object',
        properties: {
          authorization: {
            type: 'string',
            description: 'Bearer JWTトークン',
          },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                employee: {
                  type: 'object',
                  properties: {
                    employee_id: { type: 'string' },
                    name: { type: 'string' },
                    company: { type: 'string' },
                    department: { type: 'string' },
                    is_admin: { type: 'boolean' },
                  },
                },
                permissions: {
                  type: 'array',
                  items: { type: 'string' },
                },
              },
            },
            message: { type: 'string' },
          },
        },
        401: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
    handler: AuthController.getCurrentUser,
  });

  // トークンリフレッシュ（認証不要）
  fastify.post(API_PATHS.AUTH.REFRESH, {
    schema: {
      description: 'リフレッシュトークンを使用して新しいアクセストークンを取得',
      tags: ['認証'],
      body: {
        type: 'object',
        required: ['refreshToken'],
        properties: {
          refreshToken: {
            type: 'string',
            description: 'リフレッシュトークン',
          },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                token: { type: 'string', description: '新しいJWTアクセストークン' },
                refreshToken: { type: 'string', description: '新しいリフレッシュトークン' },
              },
            },
            message: { type: 'string' },
          },
        },
        401: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
    handler: AuthController.refreshToken,
  });

  // ログアウト（認証必要）
  fastify.post('/api/auth/logout', {
    preHandler: [authenticateToken],
    schema: {
      description: 'ログアウト処理（リフレッシュトークンを無効化）',
      tags: ['認証'],
      headers: {
        type: 'object',
        properties: {
          authorization: {
            type: 'string',
            description: 'Bearer JWTトークン',
          },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
          },
        },
        401: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
    handler: AuthController.logout,
  });

  // ヘルスチェック（認証不要）
  fastify.get('/api/health', {
    schema: {
      description: 'アプリケーションとデータベースのヘルスチェック',
      tags: ['システム'],
      response: {
        200: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            timestamp: { type: 'string' },
            uptime: { type: 'number' },
            database: {
              type: 'object',
              properties: {
                status: { type: 'string' },
                message: { type: 'string' },
              },
            },
            environment: { type: 'string' },
            version: { type: 'string' },
          },
        },
        503: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            timestamp: { type: 'string' },
            message: { type: 'string' },
          },
        },
      },
    },
    handler: AuthController.healthCheck,
  });
}