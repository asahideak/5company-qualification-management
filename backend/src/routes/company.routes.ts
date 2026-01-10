import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { CompanyController } from '../controllers/company.controller';
import { authenticateToken } from '../middleware/auth.middleware';

/**
 * 会社関連ルートを登録する
 */
export async function companyRoutes(
  fastify: FastifyInstance,
  _options: FastifyPluginOptions
): Promise<void> {

  // 会社一覧取得（認証必要）
  fastify.get('/api/companies', {
    preHandler: [authenticateToken],
    schema: {
      description: '会社一覧取得（フィルター用データ）',
      tags: ['会社管理'],
      headers: {
        type: 'object',
        properties: {
          authorization: {
            type: 'string',
            description: 'Bearer JWTトークン',
          },
        },
      },
      querystring: {
        type: 'object',
        properties: {
          is_active: {
            type: 'boolean',
            description: 'アクティブフラグでフィルター',
          },
          name_contains: {
            type: 'string',
            description: '会社名部分一致検索',
            maxLength: 50,
          },
        },
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  name: { type: 'string' },
                  code: { type: 'string' },
                  is_active: { type: 'boolean' },
                  created_at: { type: 'string', format: 'date-time' },
                  updated_at: { type: 'string', format: 'date-time' },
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
    handler: CompanyController.getCompanies,
  });

  // 会社オプション一覧取得（認証必要）
  fastify.get('/api/companies/options', {
    preHandler: [authenticateToken],
    schema: {
      description: '会社オプション一覧取得（フロントエンド用）',
      tags: ['会社管理'],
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
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  value: { type: 'string' },
                  label: { type: 'string' },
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
    handler: CompanyController.getCompanyOptions,
  });

  // 会社詳細取得（管理者のみ）
  fastify.get('/api/companies/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: '会社詳細取得（管理者のみ）',
      tags: ['会社管理'],
      headers: {
        type: 'object',
        properties: {
          authorization: {
            type: 'string',
            description: 'Bearer JWTトークン',
          },
        },
      },
      params: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: '会社ID',
          },
        },
        required: ['id'],
      },
      response: {
        200: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                code: { type: 'string' },
                is_active: { type: 'boolean' },
                created_at: { type: 'string', format: 'date-time' },
                updated_at: { type: 'string', format: 'date-time' },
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
        403: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
        404: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
    handler: CompanyController.getCompanyById,
  });

  // 会社作成（管理者のみ）
  fastify.post('/api/companies', {
    preHandler: [authenticateToken],
    schema: {
      description: '会社作成（管理者のみ）',
      tags: ['会社管理'],
      headers: {
        type: 'object',
        properties: {
          authorization: {
            type: 'string',
            description: 'Bearer JWTトークン',
          },
        },
      },
      body: {
        type: 'object',
        required: ['name', 'code'],
        properties: {
          name: {
            type: 'string',
            description: '会社名',
            minLength: 1,
            maxLength: 100,
          },
          code: {
            type: 'string',
            description: '会社コード',
            minLength: 2,
            maxLength: 10,
            pattern: '^[A-Z0-9]+$',
          },
          is_active: {
            type: 'boolean',
            description: 'アクティブフラグ',
            default: true,
          },
        },
      },
      response: {
        201: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            data: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                name: { type: 'string' },
                code: { type: 'string' },
                is_active: { type: 'boolean' },
                created_at: { type: 'string', format: 'date-time' },
                updated_at: { type: 'string', format: 'date-time' },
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
        401: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
        403: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
    handler: CompanyController.createCompany,
  });

  // 会社更新（管理者のみ）
  fastify.put('/api/companies/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: '会社更新（管理者のみ）',
      tags: ['会社管理'],
      headers: {
        type: 'object',
        properties: {
          authorization: {
            type: 'string',
            description: 'Bearer JWTトークン',
          },
        },
      },
      params: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: '会社ID',
          },
        },
        required: ['id'],
      },
      body: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: '会社名',
            minLength: 1,
            maxLength: 100,
          },
          code: {
            type: 'string',
            description: '会社コード',
            minLength: 2,
            maxLength: 10,
            pattern: '^[A-Z0-9]+$',
          },
          is_active: {
            type: 'boolean',
            description: 'アクティブフラグ',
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
                id: { type: 'string' },
                name: { type: 'string' },
                code: { type: 'string' },
                is_active: { type: 'boolean' },
                created_at: { type: 'string', format: 'date-time' },
                updated_at: { type: 'string', format: 'date-time' },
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
        401: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
        403: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
        404: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
    handler: CompanyController.updateCompany,
  });

  // 会社削除（管理者のみ）
  fastify.delete('/api/companies/:id', {
    preHandler: [authenticateToken],
    schema: {
      description: '会社削除（管理者のみ）',
      tags: ['会社管理'],
      headers: {
        type: 'object',
        properties: {
          authorization: {
            type: 'string',
            description: 'Bearer JWTトークン',
          },
        },
      },
      params: {
        type: 'object',
        properties: {
          id: {
            type: 'string',
            description: '会社ID',
          },
        },
        required: ['id'],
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
        403: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
        404: {
          type: 'object',
          properties: {
            success: { type: 'boolean' },
            message: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
          },
        },
      },
    },
    handler: CompanyController.deleteCompany,
  });
}