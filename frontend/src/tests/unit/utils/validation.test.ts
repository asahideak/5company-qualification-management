import { describe, it, expect } from 'vitest'
import {
  validateEmail,
  validateEmployeeId,
  validatePassword,
  validateQualificationName
} from '../../../utils/validation'

describe('Validation utilities', () => {
  describe('validateEmail', () => {
    it('should return true for valid email addresses', () => {
      const validEmails = [
        'test@example.com',
        'user@qualification.local',
        'john.doe@company.co.jp',
        'admin123@test.org'
      ]

      validEmails.forEach(email => {
        expect(validateEmail(email)).toBe(true)
      })
    })

    it('should return false for invalid email addresses', () => {
      const invalidEmails = [
        'invalid-email',
        '@example.com',
        'user@',
        'user@.com',
        '',
        'user@example',
        'user name@example.com' // space not allowed
      ]

      invalidEmails.forEach(email => {
        expect(validateEmail(email)).toBe(false)
      })
    })
  })

  describe('validateEmployeeId', () => {
    it('should return true for valid employee IDs', () => {
      const validIds = [
        'ADMIN001',
        'USER001',
        'EMP123',
        'ABC123XYZ',
        'Test01'
      ]

      validIds.forEach(id => {
        expect(validateEmployeeId(id)).toBe(true)
      })
    })

    it('should return false for invalid employee IDs', () => {
      const invalidIds = [
        '', // empty
        '  ', // whitespace only
        'AB', // too short
        'ABCDEFGHIJK', // too long
        'ABC-123', // contains hyphen
        'ABC 123', // contains space
        'ABC@123' // contains special character
      ]

      invalidIds.forEach(id => {
        expect(validateEmployeeId(id)).toBe(false)
      })
    })
  })

  describe('validatePassword', () => {
    it('should return valid for passwords meeting all requirements', () => {
      const validPasswords = [
        'QualTest2025!',
        'MyPassword123@',
        'Secure123!'
      ]

      validPasswords.forEach(password => {
        const result = validatePassword(password)
        expect(result.isValid).toBe(true)
        expect(result.errors).toHaveLength(0)
      })
    })

    it('should return invalid with appropriate error messages for weak passwords', () => {
      const testCases = [
        {
          password: 'short',
          expectedErrors: ['パスワードは8文字以上で入力してください', '大文字を含めてください', '数字を含めてください', '特殊文字(!@#$%^&*)を含めてください']
        },
        {
          password: 'nouppercase123!',
          expectedErrors: ['大文字を含めてください']
        },
        {
          password: 'NOLOWERCASE123!',
          expectedErrors: ['小文字を含めてください']
        },
        {
          password: 'NoNumbers!',
          expectedErrors: ['数字を含めてください']
        },
        {
          password: 'NoSpecialChar123',
          expectedErrors: ['特殊文字(!@#$%^&*)を含めてください']
        }
      ]

      testCases.forEach(({ password, expectedErrors }) => {
        const result = validatePassword(password)
        expect(result.isValid).toBe(false)
        expectedErrors.forEach(error => {
          expect(result.errors).toContain(error)
        })
      })
    })
  })

  describe('validateQualificationName', () => {
    it('should return true for valid qualification names', () => {
      const validNames = [
        '基本情報技術者',
        'AWS認定ソリューションアーキテクト',
        'PMP',
        'TOEIC',
        '日商簿記検定1級'
      ]

      validNames.forEach(name => {
        expect(validateQualificationName(name)).toBe(true)
      })
    })

    it('should return false for invalid qualification names', () => {
      const invalidNames = [
        '', // empty
        '   ', // whitespace only
        'a'.repeat(101) // too long (>100 characters)
      ]

      invalidNames.forEach(name => {
        expect(validateQualificationName(name)).toBe(false)
      })
    })

    it('should handle whitespace properly', () => {
      // Should trim whitespace and validate trimmed content
      expect(validateQualificationName('  基本情報技術者  ')).toBe(true)
      expect(validateQualificationName('     ')).toBe(false)
    })
  })
})