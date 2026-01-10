import { PrismaClient } from '@prisma/client';
import DatabaseConnection from '../../src/lib/database';

/**
 * データベーステストヘルパー
 * 統合テスト用のデータベース操作ユーティリティ
 */
export class DbTestHelper {
  private static prisma: PrismaClient | null = null;

  /**
   * Prismaクライアントインスタンスを取得
   */
  static async getPrismaClient(): Promise<PrismaClient> {
    if (!this.prisma) {
      this.prisma = await DatabaseConnection.getInstance();
    }
    return this.prisma;
  }

  /**
   * テスト用の社員データを作成
   */
  static async createTestEmployee(overrides: Partial<{
    employee_id: string;
    name: string;
    company: string;
    department: string;
    email?: string;
    is_admin: boolean;
  }> = {}): Promise<any> {
    const prisma = await this.getPrismaClient();
    const uniqueId = `TEST-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    return await prisma.employee.create({
      data: {
        employee_id: `EMP-${uniqueId}`,
        name: `テスト社員-${uniqueId}`,
        company: 'テスト株式会社',
        department: 'テスト部',
        email: `test-${uniqueId}@test.local`,
        is_admin: false,
        token_version: 1,
        ...overrides,
      },
    });
  }

  /**
   * テスト用の会社データを作成
   */
  static async createTestCompany(overrides: Partial<{
    name: string;
    code: string;
    is_active: boolean;
  }> = {}): Promise<any> {
    const prisma = await this.getPrismaClient();
    const uniqueId = `TEST-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    return await prisma.company.create({
      data: {
        name: `テスト会社-${uniqueId}`,
        code: `TEST${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
        is_active: true,
        ...overrides,
      },
    });
  }

  /**
   * テスト用の管理者データを作成
   */
  static async createTestAdmin(overrides: Partial<{
    employee_id: string;
    name: string;
    company: string;
    department: string;
    email?: string;
  }> = {}): Promise<any> {
    const uniqueId = `ADMIN-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    return await this.createTestEmployee({
      employee_id: `ADMIN${Math.floor(Math.random() * 900) + 100}`, // ADMIN001-999
      name: `テスト管理者-${uniqueId}`,
      department: '管理本部', // 管理者判定用
      is_admin: true,
      ...overrides,
    });
  }

  /**
   * すべてのテーブルをクリア（統合テスト用）
   */
  static async clearAllTables(): Promise<void> {
    const prisma = await this.getPrismaClient();

    try {
      // 外部キー制約を考慮した順序でテーブルをクリア
      await prisma.qualification.deleteMany({});
      await prisma.qualificationMaster.deleteMany({});
      await prisma.employee.deleteMany({});
      await prisma.company.deleteMany({});
    } catch (error) {
      console.warn('全テーブルクリーンアップで警告:', error);
    }
  }

  /**
   * すべてのテストデータをクリーンアップ
   */
  static async cleanupTestData(): Promise<void> {
    const prisma = await this.getPrismaClient();

    try {
      // テスト用の資格データを削除（外部キー制約があるため先に削除）
      await prisma.qualification.deleteMany({
        where: {
          OR: [
            { employee_id: { contains: 'TEST-' } },
            { employee_id: { contains: 'ADMIN' } },
            { name: { contains: 'テスト' } },
          ],
        },
      });

      // テスト用の資格マスターデータを削除
      await prisma.qualificationMaster.deleteMany({
        where: {
          OR: [
            { name: { contains: 'テスト' } },
            { issuing_organization: { contains: 'テスト' } },
          ],
        },
      });

      // テスト用の社員データを削除（employee_idに TEST- または ADMIN が含まれるもの）
      await prisma.employee.deleteMany({
        where: {
          OR: [
            { employee_id: { contains: 'TEST-' } },
            { employee_id: { contains: 'ADMIN' } },
            { name: { contains: 'テスト社員-' } },
            { name: { contains: 'テスト管理者-' } },
            { email: { contains: '@test.local' } },
          ],
        },
      });

      // テスト用の会社データを削除
      await prisma.company.deleteMany({
        where: {
          OR: [
            { name: { contains: 'テスト会社-' } },
            { name: { contains: 'TEST-' } },
            { code: { contains: 'TEST' } },
            { name: { contains: 'アクティブ会社-' } },
            { name: { contains: '非アクティブ会社-' } },
            { name: { contains: 'オプション会社' } },
            { name: { contains: '新規会社-' } },
            { name: { contains: '拒否会社-' } },
            { name: { contains: '既存会社-' } },
          ],
        },
      });
    } catch (error) {
      console.warn('テストデータクリーンアップで警告:', error);
    }
  }

  /**
   * データベース接続状態をチェック
   */
  static async checkConnection(): Promise<boolean> {
    try {
      const prisma = await this.getPrismaClient();
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch (error) {
      console.error('データベース接続チェック失敗:', error);
      return false;
    }
  }

  /**
   * 特定のテーブルのレコード数を取得
   */
  static async getRecordCount(tableName: 'employee' | 'qualification' | 'qualificationMaster' | 'company'): Promise<number> {
    const prisma = await this.getPrismaClient();

    switch (tableName) {
      case 'employee':
        return await prisma.employee.count();
      case 'qualification':
        return await prisma.qualification.count();
      case 'qualificationMaster':
        return await prisma.qualificationMaster.count();
      case 'company':
        return await prisma.company.count();
      default:
        throw new Error(`Unknown table name: ${tableName}`);
    }
  }

  /**
   * トランザクション内でテストを実行（ロールバック付き）
   */
  static async runInTransaction<T>(
    testFunction: (prisma: any) => Promise<T>
  ): Promise<T> {
    const prisma = await this.getPrismaClient();

    return await prisma.$transaction(async (transactionPrisma) => {
      await testFunction(transactionPrisma);
      // トランザクション終了時に自動的にロールバックされる
      throw new Error('Test transaction rollback'); // 意図的にロールバック
    }).catch((error) => {
      if (error.message === 'Test transaction rollback') {
        // 正常なテスト完了（ロールバック）
        return {} as T; // テスト結果は期待通り
      }
      throw error; // 実際のエラー
    });
  }

  /**
   * テスト用の資格データを作成
   */
  static async createTestQualification(data: {
    name: string;
    category: string;
    employee_id: string;
    obtained_date: Date;
    expiry_date?: Date;
    certificate_number?: string;
    qualification_master_id?: string;
  }): Promise<any> {
    const prisma = await this.getPrismaClient();

    return await prisma.qualification.create({
      data: {
        name: data.name,
        category: data.category,
        employee_id: data.employee_id,
        obtained_date: data.obtained_date,
        expiry_date: data.expiry_date || null,
        certificate_number: data.certificate_number || null,
        qualification_master_id: data.qualification_master_id || null,
      },
      include: {
        employee: true,
        qualification_master: true
      }
    });
  }

  /**
   * 特定の社員の資格一覧を取得
   */
  static async getQualificationsByEmployeeId(employeeId: string): Promise<any[]> {
    const prisma = await this.getPrismaClient();

    return await prisma.qualification.findMany({
      where: { employee_id: employeeId },
      orderBy: { obtained_date: 'desc' },
      include: {
        employee: true,
        qualification_master: true
      }
    });
  }

  /**
   * 資格テーブルをクリア
   */
  static async clearQualifications(): Promise<void> {
    const prisma = await this.getPrismaClient();

    try {
      await prisma.qualification.deleteMany({});
      await prisma.qualificationMaster.deleteMany({});
    } catch (error) {
      console.warn('資格データクリーンアップで警告:', error);
    }
  }

  /**
   * テスト用の資格マスターデータを作成
   */
  static async createTestQualificationMaster(data: {
    name: string;
    category: string;
    validity_period_months?: number;
    issuing_organization: string;
    description?: string;
    is_active?: boolean;
  }): Promise<any> {
    const prisma = await this.getPrismaClient();

    return await prisma.qualificationMaster.create({
      data: {
        name: data.name,
        category: data.category,
        validity_period_months: data.validity_period_months || null,
        issuing_organization: data.issuing_organization,
        description: data.description || null,
        is_active: data.is_active ?? true,
      }
    });
  }

  /**
   * 特定の資格名で資格マスターを検索
   */
  static async findQualificationMasterByName(name: string): Promise<any | null> {
    const prisma = await this.getPrismaClient();

    return await prisma.qualificationMaster.findFirst({
      where: { name: name }
    });
  }

  /**
   * 資格IDで特定の資格を取得
   */
  static async findQualificationById(qualificationId: string): Promise<any | null> {
    const prisma = await this.getPrismaClient();

    return await prisma.qualification.findUnique({
      where: { id: qualificationId },
      include: {
        employee: true,
        qualification_master: true
      }
    });
  }

  /**
   * 証明書番号で資格を検索
   */
  static async findQualificationByCertificateNumber(
    employeeId: string,
    certificateNumber: string
  ): Promise<any | null> {
    const prisma = await this.getPrismaClient();

    return await prisma.qualification.findFirst({
      where: {
        employee_id: employeeId,
        certificate_number: certificateNumber
      }
    });
  }

  /**
   * ユニークなテストIDを生成
   */
  static generateUniqueTestId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(7)}`;
  }

  /**
   * テスト環境の統計情報を取得
   */
  static async getTestEnvironmentStats(): Promise<{
    totalEmployees: number;
    testEmployees: number;
    adminEmployees: number;
    connectionHealth: boolean;
  }> {
    const prisma = await this.getPrismaClient();
    const connectionHealth = await this.checkConnection();

    const [totalEmployees, testEmployees, adminEmployees] = await Promise.all([
      prisma.employee.count(),
      prisma.employee.count({
        where: {
          OR: [
            { employee_id: { contains: 'TEST-' } },
            { name: { contains: 'テスト' } },
          ],
        },
      }),
      prisma.employee.count({
        where: { is_admin: true },
      }),
    ]);

    return {
      totalEmployees,
      testEmployees,
      adminEmployees,
      connectionHealth,
    };
  }
}