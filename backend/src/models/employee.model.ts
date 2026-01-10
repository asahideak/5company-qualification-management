import { Employee as PrismaEmployee } from '@prisma/client';
import { Employee, UserRole } from '../types';
import logger from '../lib/logger';

/**
 * 認証システム用の社員モデル
 */
export class EmployeeModel {
  /**
   * 管理者判定ロジック
   * 部署名「管理本部」または社員番号パターン「ADMIN###」で判定
   */
  static isAdmin(employee: PrismaEmployee): boolean {
    const { employee_id, department } = employee;

    // 部署名での判定
    if (department === '管理本部') {
      logger.debug('管理者判定: 部署名による判定', {
        employee_id,
        department,
        result: true,
      });
      return true;
    }

    // 社員番号パターンでの判定（ADMIN + 3桁数字）
    const adminPattern = /^ADMIN\d{3}$/;
    if (adminPattern.test(employee_id)) {
      logger.debug('管理者判定: 社員番号パターンによる判定', {
        employee_id,
        department,
        result: true,
      });
      return true;
    }

    logger.debug('管理者判定: 一般社員', {
      employee_id,
      department,
      result: false,
    });
    return false;
  }

  /**
   * ユーザーロールを決定する
   */
  static getUserRole(employee: PrismaEmployee): UserRole {
    return this.isAdmin(employee) ? 'admin' : 'employee';
  }

  /**
   * 権限配列を生成する
   */
  static getPermissions(employee: PrismaEmployee): string[] {
    const isAdmin = this.isAdmin(employee);
    const basePermissions = [
      'qualification:read:own',
      'qualification:create:own',
      'qualification:update:own',
    ];

    if (isAdmin) {
      const adminPermissions = [
        'qualification:read:all',
        'qualification:create:all',
        'qualification:update:all',
        'qualification:delete:all',
        'statistics:read',
        'export:csv',
        'employee:read:all',
        'company:read:all',
      ];

      logger.debug('権限生成: 管理者権限を付与', {
        employee_id: employee.employee_id,
        permissions: [...basePermissions, ...adminPermissions],
      });

      return [...basePermissions, ...adminPermissions];
    }

    logger.debug('権限生成: 一般権限を付与', {
      employee_id: employee.employee_id,
      permissions: basePermissions,
    });

    return basePermissions;
  }

  /**
   * PrismaEmployeeをAPIレスポンス用Employeeに変換
   */
  static toApiEmployee(employee: PrismaEmployee): Employee {
    const result: Employee = {
      employee_id: employee.employee_id,
      name: employee.name,
      company: employee.company,
      department: employee.department,
      is_admin: this.isAdmin(employee),
    };

    if (employee.email) {
      result.email = employee.email;
    }

    return result;
  }

  /**
   * 社員情報の入力値検証
   */
  static validateEmployeeInput(input: {
    employee_id: string;
    name: string;
    company: string;
    department: string;
  }): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    // 社員番号検証
    if (!input.employee_id || input.employee_id.trim().length === 0) {
      errors.push('社員番号は必須です');
    } else if (!/^[a-zA-Z0-9\-]{3,20}$/.test(input.employee_id)) {
      errors.push('社員番号は英数字とハイフン3-20文字で入力してください');
    }

    // 氏名検証
    if (!input.name || input.name.trim().length === 0) {
      errors.push('氏名は必須です');
    } else if (input.name.trim().length > 50) {
      errors.push('氏名は50文字以内で入力してください');
    }

    // 所属会社検証
    if (!input.company || input.company.trim().length === 0) {
      errors.push('所属会社は必須です');
    } else if (input.company.trim().length > 100) {
      errors.push('所属会社は100文字以内で入力してください');
    }

    // 部署検証
    if (!input.department || input.department.trim().length === 0) {
      errors.push('部署は必須です');
    } else if (input.department.trim().length > 100) {
      errors.push('部署は100文字以内で入力してください');
    }

    const isValid = errors.length === 0;

    if (!isValid) {
      logger.warn('社員情報入力値検証失敗', {
        employee_id: input.employee_id,
        errors,
      });
    }

    return { isValid, errors };
  }

  /**
   * 社員情報の正規化（文字列の前後空白除去等）
   */
  static normalizeEmployeeInput(input: {
    employee_id: string;
    name: string;
    company: string;
    department: string;
  }): {
    employee_id: string;
    name: string;
    company: string;
    department: string;
  } {
    return {
      employee_id: input.employee_id.trim().toUpperCase(),
      name: input.name.trim().replace(/\s+/g, ' '),
      company: input.company.trim().replace(/\s+/g, ' '),
      department: input.department.trim().replace(/\s+/g, ' '),
    };
  }
}