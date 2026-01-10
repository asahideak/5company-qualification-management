import { logger } from '../lib/logger';
import type { Employee, DeviceInfo } from '../types';

const STORAGE_KEYS = {
  EMPLOYEE_INFO: 'qualification_employee_info',
  DEVICE_INFO: 'qualification_device_info',
  SAVE_PREFERENCE: 'qualification_save_preference',
} as const;

export interface StorageData {
  employee: Employee;
  deviceInfo: DeviceInfo;
  savedAt: string;
  expiresAt?: string;
}

class StorageManager {
  private getDeviceInfo(): DeviceInfo {
    const userAgent = navigator.userAgent;
    const isMobile = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(userAgent);
    const isTablet = /iPad|Android(?=.*Tablet)/i.test(userAgent);

    return {
      isMobile: isMobile && !isTablet,
      isTablet,
      isDesktop: !isMobile,
      userAgent,
    };
  }

  private isSharedPC(): boolean {
    const deviceInfo = this.getDeviceInfo();
    // 共用PCの判定ロジック（簡易版）
    // 実際の実装では、より詳細な判定が必要
    return deviceInfo.isDesktop && !this.hasSavePreference();
  }

  private hasSavePreference(): boolean {
    return localStorage.getItem(STORAGE_KEYS.SAVE_PREFERENCE) === 'true';
  }

  saveEmployee(employee: Employee, saveToLocal: boolean = false): boolean {
    try {
      const deviceInfo = this.getDeviceInfo();
      const storageData: StorageData = {
        employee: {
          ...employee,
          // 管理者判定
          is_admin: employee.department === '管理本部' || employee.employee_id.startsWith('ADMIN'),
        },
        deviceInfo,
        savedAt: new Date().toISOString(),
      };

      if (saveToLocal) {
        localStorage.setItem(STORAGE_KEYS.EMPLOYEE_INFO, JSON.stringify(storageData));
        localStorage.setItem(STORAGE_KEYS.SAVE_PREFERENCE, 'true');
        logger.info('Employee info saved to localStorage');
      } else {
        sessionStorage.setItem(STORAGE_KEYS.EMPLOYEE_INFO, JSON.stringify(storageData));
        logger.info('Employee info saved to sessionStorage');
      }

      return true;
    } catch (error) {
      logger.error('Failed to save employee info', error);
      return false;
    }
  }

  loadEmployee(): Employee | null {
    try {
      // まずlocalStorageから確認
      let storageData = localStorage.getItem(STORAGE_KEYS.EMPLOYEE_INFO);
      if (storageData) {
        const parsed: StorageData = JSON.parse(storageData);
        logger.info('Employee info loaded from localStorage');
        return parsed.employee;
      }

      // 次にsessionStorageから確認
      storageData = sessionStorage.getItem(STORAGE_KEYS.EMPLOYEE_INFO);
      if (storageData) {
        const parsed: StorageData = JSON.parse(storageData);
        logger.info('Employee info loaded from sessionStorage');
        return parsed.employee;
      }

      return null;
    } catch (error) {
      logger.error('Failed to load employee info', error);
      return null;
    }
  }

  clearEmployee(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.EMPLOYEE_INFO);
      sessionStorage.removeItem(STORAGE_KEYS.EMPLOYEE_INFO);

      // 共用PCの場合は保存設定もクリア
      if (this.isSharedPC()) {
        localStorage.removeItem(STORAGE_KEYS.SAVE_PREFERENCE);
      }

      logger.info('Employee info cleared');
    } catch (error) {
      logger.error('Failed to clear employee info', error);
    }
  }

  shouldShowSaveOption(): boolean {
    const deviceInfo = this.getDeviceInfo();
    // モバイル端末では保存選択を表示
    return deviceInfo.isMobile || deviceInfo.isTablet;
  }

  isDataAvailable(): boolean {
    return this.loadEmployee() !== null;
  }

  // セッション終了時の自動削除（共用PC対応）
  setupSessionCleanup(): void {
    if (this.isSharedPC()) {
      window.addEventListener('beforeunload', () => {
        sessionStorage.removeItem(STORAGE_KEYS.EMPLOYEE_INFO);
      });
    }
  }
}

export const storageManager = new StorageManager();