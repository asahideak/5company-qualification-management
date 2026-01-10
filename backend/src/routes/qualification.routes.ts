import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import { qualificationController } from '../controllers/qualification.controller';
import { authenticateToken } from '../middleware/auth.middleware';

/**
 * 資格関連ルートの定義
 */
export async function qualificationRoutes(
  fastify: FastifyInstance,
  _options: FastifyPluginOptions
): Promise<void> {
  // 認証が必要な全エンドポイントに認証ミドルウェアを適用
  await fastify.register(async function protectedRoutes(fastify: FastifyInstance) {
    // 認証ミドルウェアを適用
    fastify.addHook('preHandler', authenticateToken);

    /**
     * 資格登録
     * POST /api/qualifications
     */
    fastify.post(
      '/',
      {
        schema: {
          description: '新しい資格情報を登録する',
          tags: ['資格管理'],
          security: [{ bearerAuth: [] }],
          body: {
            type: 'object',
            required: ['employeeId', 'qualificationId', 'acquisitionDate'],
            properties: {
              employeeId: {
                type: 'string',
                description: '社員番号',
                minLength: 1,
                maxLength: 50,
                pattern: '^[A-Z0-9_-]+$'
              },
              qualificationId: {
                type: 'string',
                description: 'ブルーランプ資格ID',
                minLength: 1,
                maxLength: 100
              },
              acquisitionDate: {
                type: 'string',
                description: '取得日 (YYYY-MM-DD形式)',
                pattern: '^\\d{4}-\\d{2}-\\d{2}$'
              },
              certificateNumber: {
                type: 'string',
                description: '証明書番号 (任意)',
                maxLength: 100
              }
            },
            examples: [{
              employeeId: 'USER001',
              qualificationId: 'bl-12345',
              acquisitionDate: '2024-01-15',
              certificateNumber: 'CERT-001'
            }]
          },
          querystring: {
            type: 'object',
            properties: {
              searchQuery: {
                type: 'string',
                description: 'ブルーランプ検索クエリ（資格データ取得用）'
              }
            }
          },
          response: {
            201: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                qualificationId: { type: 'string', example: 'qual_abc123' },
                message: { type: 'string', example: '資格が正常に登録されました' },
                redirectUrl: { type: 'string', example: '/dashboard' }
              }
            },
            400: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: false },
                qualificationId: { type: 'string', example: '' },
                message: { type: 'string', example: 'バリデーションエラー' }
              }
            },
            401: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: false },
                message: { type: 'string', example: '認証が必要です' },
                errors: {
                  type: 'array',
                  items: { type: 'string' }
                }
              }
            },
            403: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: false },
                message: { type: 'string', example: '権限がありません' },
                errors: {
                  type: 'array',
                  items: { type: 'string' }
                }
              }
            }
          }
        }
      },
      qualificationController.registerQualification.bind(qualificationController)
    );

    /**
     * 社員の資格一覧取得
     * GET /api/qualifications
     */
    fastify.get(
      '/',
      {
        schema: {
          description: '社員の資格一覧を取得する（本人または管理者のみ）',
          tags: ['資格管理'],
          security: [{ bearerAuth: [] }],
          querystring: {
            type: 'object',
            properties: {
              employeeId: {
                type: 'string',
                description: '取得対象の社員ID（指定しない場合は認証ユーザー自身）',
                minLength: 1,
                maxLength: 50
              }
            }
          },
          response: {
            200: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                data: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'string', example: 'qual_abc123' },
                      name: { type: 'string', example: '基本情報技術者' },
                      category: { type: 'string', example: 'IT' },
                      obtained_date: { type: 'string', example: '2024-01-15' },
                      expiry_date: { type: 'string', nullable: true, example: '2027-01-15' },
                      certificate_number: { type: 'string', nullable: true, example: 'CERT-001' },
                      employee_id: { type: 'string', example: 'USER001' },
                      created_at: { type: 'string', example: '2024-01-15T10:00:00Z' },
                      updated_at: { type: 'string', example: '2024-01-15T10:00:00Z' }
                    }
                  }
                },
                message: { type: 'string', example: '資格一覧を正常に取得しました' }
              }
            },
            401: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: false },
                message: { type: 'string' },
                errors: { type: 'array', items: { type: 'string' } }
              }
            },
            403: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: false },
                message: { type: 'string' },
                errors: { type: 'array', items: { type: 'string' } }
              }
            }
          }
        }
      },
      qualificationController.getEmployeeQualifications.bind(qualificationController)
    );

    /**
     * 資格重複チェック
     * POST /api/qualifications/check-duplication
     */
    fastify.post(
      '/check-duplication',
      {
        schema: {
          description: '資格の重複をチェックする',
          tags: ['資格管理'],
          security: [{ bearerAuth: [] }],
          body: {
            type: 'object',
            required: ['employeeId', 'qualificationName', 'acquisitionDate'],
            properties: {
              employeeId: {
                type: 'string',
                description: '社員番号',
                minLength: 1,
                maxLength: 50
              },
              qualificationName: {
                type: 'string',
                description: '資格名',
                minLength: 1,
                maxLength: 200
              },
              acquisitionDate: {
                type: 'string',
                description: '取得日 (YYYY-MM-DD形式)',
                pattern: '^\\d{4}-\\d{2}-\\d{2}$'
              },
              certificateNumber: {
                type: 'string',
                description: '証明書番号 (任意)',
                maxLength: 100
              }
            }
          },
          response: {
            200: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                data: {
                  type: 'object',
                  properties: {
                    isDuplicate: { type: 'boolean', example: false },
                    existingQualification: {
                      type: 'object',
                      nullable: true,
                      properties: {
                        id: { type: 'string' },
                        name: { type: 'string' },
                        obtainedDate: { type: 'string' },
                        certificateNumber: { type: 'string', nullable: true }
                      }
                    },
                    message: { type: 'string', nullable: true }
                  }
                },
                message: { type: 'string', example: '重複チェックが完了しました' }
              }
            }
          }
        }
      },
      qualificationController.checkDuplication.bind(qualificationController)
    );

    /**
     * 資格一覧取得（フィルター・ページネーション・ソート対応）
     * POST /api/qualifications/list
     */
    fastify.post(
      '/list',
      {
        schema: {
          description: '権限別資格一覧を取得する（フィルター・ページネーション・ソート対応）',
          tags: ['資格管理', '一覧・統計'],
          security: [{ bearerAuth: [] }],
          body: {
            type: 'object',
            properties: {
              filters: {
                type: 'object',
                properties: {
                  qualificationName: { type: 'string', maxLength: 200, description: '資格名での絞り込み' },
                  company: { type: 'string', maxLength: 100, description: '会社名での絞り込み' },
                  status: {
                    type: 'string',
                    enum: ['valid', 'warning', 'urgent', 'expired', ''],
                    description: '資格ステータスでの絞り込み'
                  },
                  employeeId: { type: 'string', maxLength: 20, description: '社員IDでの絞り込み' },
                  department: { type: 'string', maxLength: 100, description: '部署名での絞り込み' }
                }
              },
              page: { type: 'integer', minimum: 1, default: 1, description: 'ページ番号' },
              limit: { type: 'integer', minimum: 1, maximum: 1000, default: 50, description: '1ページあたりの件数' },
              sortBy: {
                type: 'string',
                enum: ['name', 'obtainedDate', 'expiryDate', 'employeeName', 'company'],
                default: 'name',
                description: 'ソートフィールド'
              },
              sortOrder: {
                type: 'string',
                enum: ['asc', 'desc'],
                default: 'asc',
                description: 'ソート順序'
              }
            },
            examples: [{
              filters: {
                company: 'ABC株式会社',
                status: 'warning'
              },
              page: 1,
              limit: 50,
              sortBy: 'expiryDate',
              sortOrder: 'asc'
            }]
          },
          response: {
            200: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                data: {
                  type: 'object',
                  properties: {
                    qualifications: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          id: { type: 'string' },
                          name: { type: 'string' },
                          obtainedDate: { type: 'string' },
                          expiryDate: { type: 'string', nullable: true },
                          certificateNumber: { type: 'string', nullable: true },
                          employee: {
                            type: 'object',
                            properties: {
                              employeeId: { type: 'string' },
                              name: { type: 'string' },
                              company: { type: 'string' },
                              department: { type: 'string' }
                            }
                          },
                          statusInfo: {
                            type: 'object',
                            properties: {
                              status: { type: 'string', enum: ['valid', 'warning', 'urgent', 'expired'] },
                              daysUntilExpiry: { type: 'integer' },
                              renewalRecommendedDate: { type: 'string', nullable: true }
                            }
                          }
                        }
                      }
                    },
                    total: { type: 'integer', example: 150 },
                    page: { type: 'integer', example: 1 },
                    totalPages: { type: 'integer', example: 3 },
                    statistics: {
                      type: 'object',
                      nullable: true,
                      description: '管理者のみ取得可能',
                      properties: {
                        totalQualifications: { type: 'integer' },
                        totalEmployees: { type: 'integer' },
                        expiringUrgent: { type: 'integer' },
                        newRegistrationsThisMonth: { type: 'integer' }
                      }
                    }
                  }
                },
                message: { type: 'string', example: '資格一覧を正常に取得しました' }
              }
            }
          }
        }
      },
      qualificationController.getQualificationList.bind(qualificationController)
    );

    /**
     * 管理者統計情報取得
     * GET /api/qualifications/statistics
     */
    fastify.get(
      '/statistics',
      {
        schema: {
          description: '管理者統計情報を取得する（管理者専用）',
          tags: ['資格管理', '一覧・統計'],
          security: [{ bearerAuth: [] }],
          response: {
            200: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: true },
                data: {
                  type: 'object',
                  properties: {
                    totalQualifications: { type: 'integer', example: 250, description: '総資格数' },
                    totalEmployees: { type: 'integer', example: 50, description: '資格保有社員数' },
                    expiringUrgent: { type: 'integer', example: 15, description: '期限切迫資格数（30日以内）' },
                    newRegistrationsThisMonth: { type: 'integer', example: 8, description: '今月の新規登録数' }
                  }
                },
                message: { type: 'string', example: '統計情報を正常に取得しました' }
              }
            },
            403: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: false },
                message: { type: 'string', example: '管理者権限が必要です' },
                errors: { type: 'array', items: { type: 'string' } }
              }
            }
          }
        }
      },
      qualificationController.getStatistics.bind(qualificationController)
    );

    /**
     * CSV出力
     * POST /api/qualifications/export/csv
     */
    fastify.post(
      '/export/csv',
      {
        schema: {
          description: '資格データをCSV形式で出力する（管理者専用）',
          tags: ['資格管理', 'CSV出力'],
          security: [{ bearerAuth: [] }],
          body: {
            type: 'object',
            properties: {
              filters: {
                type: 'object',
                properties: {
                  qualificationName: { type: 'string', maxLength: 200, description: '資格名での絞り込み' },
                  company: { type: 'string', maxLength: 100, description: '会社名での絞り込み' },
                  status: {
                    type: 'string',
                    enum: ['valid', 'warning', 'urgent', 'expired', ''],
                    description: '資格ステータスでの絞り込み'
                  },
                  employeeId: { type: 'string', maxLength: 20, description: '社員IDでの絞り込み' },
                  department: { type: 'string', maxLength: 100, description: '部署名での絞り込み' }
                }
              },
              includeExpired: { type: 'boolean', default: true, description: '期限切れ資格を含めるか' },
              includeStatistics: { type: 'boolean', default: true, description: '統計情報を含めるか' }
            },
            examples: [{
              filters: {
                company: 'ABC株式会社'
              },
              includeExpired: false,
              includeStatistics: true
            }]
          },
          response: {
            200: {
              type: 'string',
              description: 'CSV形式のファイル',
              headers: {
                'Content-Type': { type: 'string', example: 'text/csv; charset=utf-8' },
                'Content-Disposition': { type: 'string', example: 'attachment; filename="qualifications_export_20241230T120000.csv"' }
              }
            },
            403: {
              type: 'object',
              properties: {
                success: { type: 'boolean', example: false },
                message: { type: 'string', example: '管理者権限が必要です' },
                errors: { type: 'array', items: { type: 'string' } }
              }
            }
          }
        }
      },
      qualificationController.exportCSV.bind(qualificationController)
    );
  });

  // ヘルスチェック用エンドポイント（認証不要）
  fastify.get(
    '/health',
    {
      schema: {
        description: '資格管理システムのヘルスチェック',
        tags: ['ヘルスチェック'],
        response: {
          200: {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'healthy' },
              timestamp: { type: 'string', example: '2024-01-15T10:00:00Z' },
              service: { type: 'string', example: 'qualification-service' }
            }
          }
        }
      }
    },
    async (_request, reply) => {
      await reply.send({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        service: 'qualification-service'
      });
    }
  );
}

/**
 * ルートプレフィックス設定
 */
export const qualificationRouteOptions = {
  prefix: '/api/qualifications'
};

export default qualificationRoutes;