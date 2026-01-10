/**
 * バリデーション関数群
 */

/**
 * メールアドレスのバリデーション
 * @param email - 検証するメールアドレス
 * @returns バリデーション結果
 */
export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * 社員IDのバリデーション（プロジェクト仕様に合わせたフォーマット）
 * @param employeeId - 検証する社員ID
 * @returns バリデーション結果
 */
export const validateEmployeeId = (employeeId: string): boolean => {
  if (!employeeId || employeeId.trim().length === 0) {
    return false
  }
  // 社員IDは英数字で3-10文字
  const employeeIdRegex = /^[A-Za-z0-9]{3,10}$/
  return employeeIdRegex.test(employeeId)
}

/**
 * パスワードのバリデーション
 * @param password - 検証するパスワード
 * @returns バリデーション結果オブジェクト
 */
export const validatePassword = (password: string): { isValid: boolean; errors: string[] } => {
  const errors: string[] = []

  if (!password || password.length < 8) {
    errors.push('パスワードは8文字以上で入力してください')
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('大文字を含めてください')
  }

  if (!/[a-z]/.test(password)) {
    errors.push('小文字を含めてください')
  }

  if (!/[0-9]/.test(password)) {
    errors.push('数字を含めてください')
  }

  if (!/[!@#$%^&*]/.test(password)) {
    errors.push('特殊文字(!@#$%^&*)を含めてください')
  }

  return {
    isValid: errors.length === 0,
    errors
  }
}

/**
 * 資格名のバリデーション
 * @param qualificationName - 検証する資格名
 * @returns バリデーション結果
 */
export const validateQualificationName = (qualificationName: string): boolean => {
  if (!qualificationName || qualificationName.trim().length === 0) {
    return false
  }

  // 資格名は1-100文字
  const trimmed = qualificationName.trim()
  return trimmed.length >= 1 && trimmed.length <= 100
}