import type {
  QualificationRegistrationRequest,
  BlueLampQualification
} from '../../src/types/index.js';

/**
 * 資格テスト用ヘルパークラス
 */
export class QualificationTestHelper {
  /**
   * テスト用の資格登録リクエストデータを生成
   */
  static createTestRegistrationRequest(
    employeeId: string,
    overrides: Partial<QualificationRegistrationRequest> = {}
  ): QualificationRegistrationRequest {
    const uniqueId = Date.now().toString();

    return {
      employeeId,
      qualificationId: `test-qual-${uniqueId}`,
      acquisitionDate: '2024-01-15',
      certificateNumber: `CERT-${uniqueId}`,
      ...overrides
    };
  }

  /**
   * 無効な資格登録リクエストデータを生成（バリデーションテスト用）
   */
  static createInvalidRegistrationRequest(): Partial<QualificationRegistrationRequest> {
    return {
      employeeId: '', // 空文字（無効）
      qualificationId: '', // 空文字（無効）
      acquisitionDate: 'invalid-date', // 無効な日付形式
      certificateNumber: 'x'.repeat(101) // 101文字（長すぎる）
    };
  }

  /**
   * 未来日の資格登録リクエストを生成
   */
  static createFutureDateRequest(employeeId: string): QualificationRegistrationRequest {
    const futureDate = new Date();
    futureDate.setFullYear(futureDate.getFullYear() + 1);
    const futureDateString = futureDate.toISOString().split('T')[0];

    return this.createTestRegistrationRequest(employeeId, {
      acquisitionDate: futureDateString
    });
  }

  /**
   * 重複チェック用のリクエストデータを生成
   */
  static createDuplicationCheckRequest(
    employeeId: string,
    qualificationName: string,
    acquisitionDate: string,
    certificateNumber?: string
  ) {
    return {
      employeeId,
      qualificationName,
      acquisitionDate,
      certificateNumber
    };
  }

  /**
   * テスト用のブルーランプ資格データを生成
   */
  static createTestBlueLampQualification(overrides: Partial<BlueLampQualification> = {}): BlueLampQualification {
    const uniqueId = Date.now().toString();

    return {
      id: `bl-${uniqueId}`,
      name: `テスト資格${uniqueId}`,
      category: 'テストカテゴリ',
      issuer: 'テスト発行機関',
      validityPeriod: {
        years: 0,
        description: '無期限'
      },
      description: 'テスト用の資格説明',
      ...overrides
    };
  }

  /**
   * 有効期限付きのブルーランプ資格データを生成
   */
  static createExpiringBlueLampQualification(validityYears: number): BlueLampQualification {
    return this.createTestBlueLampQualification({
      validityPeriod: {
        years: validityYears,
        description: `${validityYears}年間有効`
      }
    });
  }

  /**
   * 複数の異なるカテゴリの資格データを生成
   */
  static createMultiCategoryQualifications(): BlueLampQualification[] {
    return [
      this.createTestBlueLampQualification({
        name: 'IT系資格A',
        category: 'IT',
        issuer: 'IT認定機関'
      }),
      this.createTestBlueLampQualification({
        name: '語学系資格B',
        category: '語学',
        issuer: '語学検定協会'
      }),
      this.createTestBlueLampQualification({
        name: '業務系資格C',
        category: '業務',
        issuer: '業務認定機構'
      })
    ];
  }

  /**
   * レスポンス検証用のアサーション
   */
  static assertSuccessfulRegistrationResponse(responseBody: any): void {
    expect(responseBody).toHaveProperty('success', true);
    expect(responseBody).toHaveProperty('qualificationId');
    expect(responseBody.qualificationId).toBeTruthy();
    expect(responseBody).toHaveProperty('message');
    expect(responseBody.message).toContain('資格が正常に登録されました');
    expect(responseBody).toHaveProperty('redirectUrl', '/dashboard');
  }

  /**
   * エラーレスポンス検証用のアサーション
   */
  static assertErrorResponse(responseBody: any, expectedMessage?: string): void {
    expect(responseBody).toHaveProperty('success', false);
    expect(responseBody).toHaveProperty('message');
    if (expectedMessage) {
      expect(responseBody.message).toContain(expectedMessage);
    }
  }

  /**
   * 重複チェックレスポンスの検証
   */
  static assertDuplicationCheckResponse(responseBody: any, expectedDuplicate: boolean): void {
    expect(responseBody).toHaveProperty('success', true);
    expect(responseBody).toHaveProperty('data');
    expect(responseBody.data).toHaveProperty('isDuplicate', expectedDuplicate);

    if (expectedDuplicate) {
      expect(responseBody.data).toHaveProperty('existingQualification');
      expect(responseBody.data).toHaveProperty('message');
    }
  }

  /**
   * 資格データベースレコードの検証
   */
  static assertQualificationRecord(record: any, expected: Partial<any>): void {
    if (expected.name) {
      expect(record.name).toBe(expected.name);
    }
    if (expected.category) {
      expect(record.category).toBe(expected.category);
    }
    if (expected.employee_id) {
      expect(record.employee_id).toBe(expected.employee_id);
    }
    if (expected.certificate_number) {
      expect(record.certificate_number).toBe(expected.certificate_number);
    }
    if (expected.obtained_date) {
      const actualDate = new Date(record.obtained_date).toISOString().split('T')[0];
      const expectedDate = new Date(expected.obtained_date).toISOString().split('T')[0];
      expect(actualDate).toBe(expectedDate);
    }
  }

  /**
   * 有効期限の計算が正しいかチェック
   */
  static assertExpiryDateCalculation(
    actualExpiry: string | null | undefined,
    acquisitionDate: string,
    validityYears: number
  ): void {
    if (validityYears <= 0) {
      expect(actualExpiry).toBeNull();
      return;
    }

    expect(actualExpiry).toBeTruthy();

    const acquiredDate = new Date(acquisitionDate);
    const expectedExpiry = new Date(acquiredDate);
    expectedExpiry.setFullYear(expectedExpiry.getFullYear() + validityYears);

    const actualExpiryDate = new Date(actualExpiry!);
    expect(actualExpiryDate).toEqual(expectedExpiry);
  }

  /**
   * パフォーマンステスト用の大量データ生成
   */
  static createBulkRegistrationRequests(
    employeeId: string,
    count: number
  ): QualificationRegistrationRequest[] {
    const requests: QualificationRegistrationRequest[] = [];

    for (let i = 0; i < count; i++) {
      requests.push(this.createTestRegistrationRequest(employeeId, {
        qualificationId: `bulk-qual-${i}`,
        certificateNumber: `BULK-CERT-${i.toString().padStart(4, '0')}`
      }));
    }

    return requests;
  }

  /**
   * 日付ユーティリティ：N日前の日付文字列を生成
   */
  static getDaysAgo(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString().split('T')[0];
  }

  /**
   * 日付ユーティリティ：N日後の日付文字列を生成
   */
  static getDaysLater(days: number): string {
    const date = new Date();
    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
  }

  /**
   * テスト用の証明書番号を生成（重複を避けるため）
   */
  static generateUniqueCertificateNumber(): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return `CERT-${timestamp}-${random}`;
  }
}

export default QualificationTestHelper;