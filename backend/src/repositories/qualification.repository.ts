import { PrismaClient } from '@prisma/client';
import type {
  Qualification,
  QualificationMaster,
  BlueLampQualification,
  QualificationListItem,
  QualificationListFilters,
  QualificationStatistics,
  QualificationStatus,
  QualificationSortField
} from '../types/index.js';
import { QualificationValidator } from '../validators/qualification.validator.js';
import logger from '../lib/logger.js';

/**
 * 重複チェック結果
 */
export interface DuplicationCheckResult {
  isDuplicate: boolean;
  existingQualification?: {
    id: string;
    name: string;
    obtainedDate: string;
    certificateNumber?: string | undefined;
  };
  message?: string;
}

/**
 * 資格作成データ
 */
export interface CreateQualificationData {
  name: string;
  category: string;
  obtainedDate: Date;
  expiryDate?: Date;
  certificateNumber?: string;
  employeeId: string;
  qualificationMasterId?: string;
}

/**
 * 資格リポジトリクラス
 */
export class QualificationRepository {
  private prisma: PrismaClient;

  constructor(prisma: PrismaClient) {
    this.prisma = prisma;
  }

  /**
   * 資格情報を新規作成
   */
  async create(data: CreateQualificationData): Promise<Qualification> {
    try {
      logger.info('Creating qualification', {
        employeeId: data.employeeId,
        qualificationName: data.name,
        obtainedDate: data.obtainedDate
      });

      const qualification = await this.prisma.qualification.create({
        data: {
          name: data.name,
          category: data.category,
          obtained_date: data.obtainedDate,
          expiry_date: data.expiryDate ?? null,
          certificate_number: data.certificateNumber ?? null,
          employee_id: data.employeeId,
          qualification_master_id: data.qualificationMasterId ?? null
        },
        include: {
          employee: true,
          qualification_master: true
        }
      });

      // レスポンス型に変換
      const result: Qualification = {
        id: qualification.id,
        name: qualification.name,
        category: qualification.category,
        obtained_date: qualification.obtained_date.toISOString().split('T')[0],
        employee_id: qualification.employee_id,
        created_at: qualification.created_at.toISOString(),
        updated_at: qualification.updated_at.toISOString(),
        ...(qualification.expiry_date && { expiry_date: qualification.expiry_date.toISOString().split('T')[0] }),
        ...(qualification.certificate_number && { certificate_number: qualification.certificate_number })
      };

      logger.info('Qualification created successfully', {
        qualificationId: result.id,
        employeeId: result.employee_id
      });

      return result;
    } catch (error) {
      logger.error('Failed to create qualification', {
        error: error instanceof Error ? error.message : 'Unknown error',
        data
      });
      throw new Error('資格情報の作成に失敗しました');
    }
  }

  /**
   * 重複チェック（詳細版）
   */
  async checkDuplication(
    employeeId: string,
    qualificationName: string,
    acquisitionDate: string,
    certificateNumber?: string
  ): Promise<DuplicationCheckResult> {
    try {
      logger.debug('Checking qualification duplication', {
        employeeId,
        qualificationName,
        acquisitionDate,
        hasCertificateNumber: !!certificateNumber
      });

      const acquisitionDateObj = QualificationValidator.parseDate(acquisitionDate);

      // 1. 証明書番号による重複チェック（証明書番号がある場合）
      if (certificateNumber && certificateNumber.trim().length > 0) {
        const certDuplicate = await this.prisma.qualification.findFirst({
          where: {
            employee_id: employeeId,
            certificate_number: certificateNumber.trim()
          },
          select: {
            id: true,
            name: true,
            obtained_date: true,
            certificate_number: true
          }
        });

        if (certDuplicate) {
          return {
            isDuplicate: true,
            existingQualification: {
              id: certDuplicate.id,
              name: certDuplicate.name,
              obtainedDate: certDuplicate.obtained_date.toISOString().split('T')[0],
              certificateNumber: certDuplicate.certificate_number ?? undefined
            },
            message: '同じ証明書番号の資格が既に登録されています'
          };
        }
      }

      // 2. 資格名 + 取得日による重複チェック
      const nameDateDuplicate = await this.prisma.qualification.findFirst({
        where: {
          employee_id: employeeId,
          name: qualificationName.trim(),
          obtained_date: acquisitionDateObj
        },
        select: {
          id: true,
          name: true,
          obtained_date: true,
          certificate_number: true
        }
      });

      if (nameDateDuplicate) {
        return {
          isDuplicate: true,
          existingQualification: {
            id: nameDateDuplicate.id,
            name: nameDateDuplicate.name,
            obtainedDate: nameDateDuplicate.obtained_date.toISOString().split('T')[0],
            certificateNumber: nameDateDuplicate.certificate_number ?? undefined
          },
          message: '同じ資格名・取得日の資格が既に登録されています'
        };
      }

      // 3. 類似資格チェック（同じ資格名で取得日が近い場合）
      const oneMonthBefore = new Date(acquisitionDateObj);
      oneMonthBefore.setMonth(oneMonthBefore.getMonth() - 1);
      const oneMonthAfter = new Date(acquisitionDateObj);
      oneMonthAfter.setMonth(oneMonthAfter.getMonth() + 1);

      const similarQualification = await this.prisma.qualification.findFirst({
        where: {
          employee_id: employeeId,
          name: qualificationName.trim(),
          obtained_date: {
            gte: oneMonthBefore,
            lte: oneMonthAfter
          }
        },
        select: {
          id: true,
          name: true,
          obtained_date: true,
          certificate_number: true
        }
      });

      if (similarQualification) {
        logger.warn('Similar qualification found', {
          employeeId,
          existingDate: similarQualification.obtained_date.toISOString().split('T')[0],
          newDate: acquisitionDate
        });

        return {
          isDuplicate: false, // 厳密には重複ではないが警告として扱う
          existingQualification: {
            id: similarQualification.id,
            name: similarQualification.name,
            obtainedDate: similarQualification.obtained_date.toISOString().split('T')[0],
            certificateNumber: similarQualification.certificate_number ?? undefined
          },
          message: `類似の資格が見つかりました（取得日: ${similarQualification.obtained_date.toISOString().split('T')[0]}）`
        };
      }

      logger.debug('No duplication found', { employeeId, qualificationName });
      return { isDuplicate: false };

    } catch (error) {
      logger.error('Duplication check failed', {
        error: error instanceof Error ? error.message : 'Unknown error',
        employeeId,
        qualificationName
      });
      throw new Error('重複チェック処理中にエラーが発生しました');
    }
  }

  /**
   * 資格マスター情報の取得または作成
   */
  async findOrCreateQualificationMaster(
    blueLampQualification: BlueLampQualification
  ): Promise<QualificationMaster | null> {
    try {
      logger.debug('Finding or creating qualification master', {
        qualificationId: blueLampQualification.id,
        name: blueLampQualification.name
      });

      // 既存の資格マスター検索
      let qualificationMaster = await this.prisma.qualificationMaster.findFirst({
        where: {
          name: blueLampQualification.name.trim()
        }
      });

      // 存在しない場合は新規作成
      if (!qualificationMaster) {
        logger.info('Creating new qualification master', {
          name: blueLampQualification.name
        });

        const validityMonths = blueLampQualification.validityPeriod?.years
          ? blueLampQualification.validityPeriod.years * 12
          : null;

        qualificationMaster = await this.prisma.qualificationMaster.create({
          data: {
            name: blueLampQualification.name.trim(),
            category: blueLampQualification.category,
            validity_period_months: validityMonths,
            issuing_organization: blueLampQualification.issuer,
            description: blueLampQualification.description ?? null
          }
        });
      }

      // レスポンス型に変換
      const result: QualificationMaster = {
        id: qualificationMaster.id,
        name: qualificationMaster.name,
        category: qualificationMaster.category,
        issuing_organization: qualificationMaster.issuing_organization,
        ...(qualificationMaster.validity_period_months !== null && { validity_period_months: qualificationMaster.validity_period_months }),
        ...(qualificationMaster.description !== null && { description: qualificationMaster.description })
      };

      return result;

    } catch (error) {
      logger.error('Failed to find or create qualification master', {
        error: error instanceof Error ? error.message : 'Unknown error',
        qualificationName: blueLampQualification.name
      });
      // 資格マスターの取得/作成に失敗しても処理は継続
      return null;
    }
  }

  /**
   * 社員の資格一覧を取得
   */
  async findByEmployeeId(employeeId: string): Promise<Qualification[]> {
    try {
      const qualifications = await this.prisma.qualification.findMany({
        where: { employee_id: employeeId },
        orderBy: { obtained_date: 'desc' },
        include: {
          employee: true,
          qualification_master: true
        }
      });

      return qualifications.map(q => ({
        id: q.id,
        name: q.name,
        category: q.category,
        obtained_date: q.obtained_date.toISOString().split('T')[0],
        employee_id: q.employee_id,
        created_at: q.created_at.toISOString(),
        updated_at: q.updated_at.toISOString(),
        ...(q.expiry_date && { expiry_date: q.expiry_date.toISOString().split('T')[0] }),
        ...(q.certificate_number && { certificate_number: q.certificate_number })
      }));

    } catch (error) {
      logger.error('Failed to find qualifications by employee', {
        error: error instanceof Error ? error.message : 'Unknown error',
        employeeId
      });
      throw new Error('社員の資格情報取得に失敗しました');
    }
  }

  /**
   * 資格IDによる単一取得
   */
  async findById(qualificationId: string): Promise<Qualification | null> {
    try {
      const qualification = await this.prisma.qualification.findUnique({
        where: { id: qualificationId },
        include: {
          employee: true,
          qualification_master: true
        }
      });

      if (!qualification) {
        return null;
      }

      return {
        id: qualification.id,
        name: qualification.name,
        category: qualification.category,
        obtained_date: qualification.obtained_date.toISOString().split('T')[0],
        employee_id: qualification.employee_id,
        created_at: qualification.created_at.toISOString(),
        updated_at: qualification.updated_at.toISOString(),
        ...(qualification.expiry_date && { expiry_date: qualification.expiry_date.toISOString().split('T')[0] }),
        ...(qualification.certificate_number && { certificate_number: qualification.certificate_number })
      };

    } catch (error) {
      logger.error('Failed to find qualification by ID', {
        error: error instanceof Error ? error.message : 'Unknown error',
        qualificationId
      });
      throw new Error('資格情報の取得に失敗しました');
    }
  }

  /**
   * 権限別資格一覧を取得（フィルター・ページネーション・ソート対応）
   */
  async findWithFilters(
    filters: QualificationListFilters,
    page: number,
    limit: number,
    sortBy: QualificationSortField,
    sortOrder: 'asc' | 'desc',
    isAdmin: boolean,
    requestingEmployeeId: string
  ): Promise<{ qualifications: QualificationListItem[], total: number }> {
    try {
      // 権限別のWHERE条件設定
      const whereConditions: any = {};

      // 一般社員は自分の資格のみ、管理者は全社員の資格
      if (!isAdmin) {
        whereConditions.employee_id = requestingEmployeeId;
      }

      // フィルター条件の適用
      if (filters.qualificationName) {
        whereConditions.name = {
          contains: filters.qualificationName.trim(),
          mode: 'insensitive'
        };
      }

      if (filters.employeeId) {
        whereConditions.employee_id = filters.employeeId.trim();
      }

      // 会社・部署フィルター（Employee経由）
      const employeeConditions: any = {};
      if (filters.company) {
        employeeConditions.company = {
          contains: filters.company.trim(),
          mode: 'insensitive'
        };
      }
      if (filters.department) {
        employeeConditions.department = {
          contains: filters.department.trim(),
          mode: 'insensitive'
        };
      }

      if (Object.keys(employeeConditions).length > 0) {
        whereConditions.employee = employeeConditions;
      }

      // 期限ステータスフィルター
      if (filters.status && filters.status !== '') {
        const today = new Date();
        const thirtyDaysFromNow = new Date();
        thirtyDaysFromNow.setDate(today.getDate() + 30);
        const ninetyDaysFromNow = new Date();
        ninetyDaysFromNow.setDate(today.getDate() + 90);

        switch (filters.status) {
          case 'expired':
            whereConditions.expiry_date = {
              not: null,
              lt: today
            };
            break;
          case 'urgent':
            whereConditions.expiry_date = {
              not: null,
              gte: today,
              lt: thirtyDaysFromNow
            };
            break;
          case 'warning':
            whereConditions.expiry_date = {
              not: null,
              gte: thirtyDaysFromNow,
              lt: ninetyDaysFromNow
            };
            break;
          case 'valid':
            whereConditions.OR = [
              { expiry_date: null }, // 無期限資格
              {
                expiry_date: {
                  not: null,
                  gte: ninetyDaysFromNow
                }
              }
            ];
            break;
        }
      }

      // ソート条件の設定
      const orderBy: any = {};
      switch (sortBy) {
        case 'name':
          orderBy.name = sortOrder;
          break;
        case 'obtainedDate':
          orderBy.obtained_date = sortOrder;
          break;
        case 'expiryDate':
          orderBy.expiry_date = sortOrder;
          break;
        case 'employeeName':
          orderBy.employee = { name: sortOrder };
          break;
        case 'company':
          orderBy.employee = { company: sortOrder };
          break;
        default:
          orderBy.name = 'asc';
      }

      // 総件数取得
      const total = await this.prisma.qualification.count({
        where: whereConditions
      });

      // データ取得
      const qualifications = await this.prisma.qualification.findMany({
        where: whereConditions,
        include: {
          employee: {
            select: {
              employee_id: true,
              name: true,
              company: true,
              department: true
            }
          }
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit
      });

      // レスポンス形式に変換
      const qualificationList: QualificationListItem[] = qualifications.map(q => {
        const statusInfo = this.calculateQualificationStatus(q.expiry_date);

        return {
          id: q.id,
          name: q.name,
          obtainedDate: q.obtained_date.toISOString().split('T')[0],
          expiryDate: q.expiry_date ? q.expiry_date.toISOString().split('T')[0] : undefined,
          certificateNumber: q.certificate_number ?? undefined,
          employee: {
            employeeId: q.employee.employee_id,
            name: q.employee.name,
            company: q.employee.company,
            department: q.employee.department
          },
          statusInfo
        };
      });

      logger.info('Qualification list retrieved', {
        total,
        returned: qualificationList.length,
        filters,
        isAdmin,
        requestingEmployeeId
      });

      return {
        qualifications: qualificationList,
        total
      };

    } catch (error) {
      logger.error('Failed to retrieve qualification list', {
        error: error instanceof Error ? error.message : 'Unknown error',
        filters,
        page,
        limit
      });
      throw new Error('資格一覧の取得に失敗しました');
    }
  }

  /**
   * 管理者統計情報を取得
   */
  async getStatistics(): Promise<QualificationStatistics> {
    try {
      const today = new Date();
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(today.getDate() + 30);
      const thisMonthStart = new Date(today.getFullYear(), today.getMonth(), 1);

      // 並列実行で効率化
      const [
        totalQualifications,
        totalEmployees,
        expiringUrgent,
        newRegistrationsThisMonth
      ] = await Promise.all([
        // 総資格数
        this.prisma.qualification.count(),

        // 総社員数（資格を持つ社員の数）
        this.prisma.qualification.groupBy({
          by: ['employee_id'],
          _count: true
        }).then(result => result.length),

        // 期限切迫資格数（30日以内）
        this.prisma.qualification.count({
          where: {
            expiry_date: {
              not: null,
              gte: today,
              lt: thirtyDaysFromNow
            }
          }
        }),

        // 今月の新規登録数
        this.prisma.qualification.count({
          where: {
            created_at: {
              gte: thisMonthStart
            }
          }
        })
      ]);

      const statistics: QualificationStatistics = {
        totalQualifications,
        totalEmployees,
        expiringUrgent,
        newRegistrationsThisMonth
      };

      logger.info('Statistics calculated', statistics);
      return statistics;

    } catch (error) {
      logger.error('Failed to calculate statistics', {
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      throw new Error('統計情報の計算に失敗しました');
    }
  }

  /**
   * CSV出力用データを取得
   */
  async getQualificationsForCSV(
    filters: QualificationListFilters,
    includeExpired: boolean = true
  ): Promise<QualificationListItem[]> {
    try {
      const whereConditions: any = {};

      // フィルター条件の適用
      if (filters.qualificationName) {
        whereConditions.name = {
          contains: filters.qualificationName.trim(),
          mode: 'insensitive'
        };
      }

      if (filters.employeeId) {
        whereConditions.employee_id = filters.employeeId.trim();
      }

      // 会社・部署フィルター
      const employeeConditions: any = {};
      if (filters.company) {
        employeeConditions.company = {
          contains: filters.company.trim(),
          mode: 'insensitive'
        };
      }
      if (filters.department) {
        employeeConditions.department = {
          contains: filters.department.trim(),
          mode: 'insensitive'
        };
      }

      if (Object.keys(employeeConditions).length > 0) {
        whereConditions.employee = employeeConditions;
      }

      // 期限切れ除外
      if (!includeExpired) {
        const today = new Date();
        whereConditions.OR = [
          { expiry_date: null },
          { expiry_date: { gte: today } }
        ];
      }

      // 全データ取得（CSV用のため制限なし）
      const qualifications = await this.prisma.qualification.findMany({
        where: whereConditions,
        include: {
          employee: {
            select: {
              employee_id: true,
              name: true,
              company: true,
              department: true
            }
          }
        },
        orderBy: [
          { employee: { company: 'asc' } },
          { employee: { department: 'asc' } },
          { employee: { name: 'asc' } },
          { name: 'asc' }
        ]
      });

      // レスポンス形式に変換
      const qualificationList: QualificationListItem[] = qualifications.map(q => {
        const statusInfo = this.calculateQualificationStatus(q.expiry_date);

        return {
          id: q.id,
          name: q.name,
          obtainedDate: q.obtained_date.toISOString().split('T')[0],
          expiryDate: q.expiry_date ? q.expiry_date.toISOString().split('T')[0] : undefined,
          certificateNumber: q.certificate_number ?? undefined,
          employee: {
            employeeId: q.employee.employee_id,
            name: q.employee.name,
            company: q.employee.company,
            department: q.employee.department
          },
          statusInfo
        };
      });

      logger.info('CSV data prepared', {
        totalRecords: qualificationList.length,
        includeExpired,
        filters
      });

      return qualificationList;

    } catch (error) {
      logger.error('Failed to prepare CSV data', {
        error: error instanceof Error ? error.message : 'Unknown error',
        filters
      });
      throw new Error('CSV出力データの取得に失敗しました');
    }
  }

  /**
   * 資格の有効期限ステータスを計算
   */
  private calculateQualificationStatus(expiryDate: Date | null): {
    status: QualificationStatus;
    daysUntilExpiry: number;
    renewalRecommendedDate?: string;
  } {
    if (!expiryDate) {
      return {
        status: 'valid',
        daysUntilExpiry: -1 // 無期限を表す
      };
    }

    const today = new Date();
    const daysUntilExpiry = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    let status: QualificationStatus;
    if (daysUntilExpiry < 0) {
      status = 'expired';
    } else if (daysUntilExpiry <= 30) {
      status = 'urgent';
    } else if (daysUntilExpiry <= 90) {
      status = 'warning';
    } else {
      status = 'valid';
    }

    // 更新推奨日（有効期限の90日前）
    let renewalRecommendedDate: string | undefined;
    if (status === 'valid' || status === 'warning') {
      const recommendedDate = new Date(expiryDate);
      recommendedDate.setDate(recommendedDate.getDate() - 90);
      if (recommendedDate > today) {
        renewalRecommendedDate = recommendedDate.toISOString().split('T')[0];
      }
    }

    return {
      status,
      daysUntilExpiry,
      ...(renewalRecommendedDate && { renewalRecommendedDate })
    };
  }
}

export default QualificationRepository;