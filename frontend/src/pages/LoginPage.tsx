import React, { useState } from 'react'
import {
  Box,
  // Card, // 未使用のためコメントアウト
  // CardContent, // 未使用のためコメントアウト
  TextField,
  Button,
  Typography,
  Alert,
  Container,
  FormControlLabel,
  Checkbox,
  Paper,
} from '@mui/material'
import { useTheme } from '@mui/material/styles'
import { useAuth } from '../contexts/AuthContext'
import { Employee } from '../types'

interface LoginPageProps {
  /** ログインボタンクリック時のハンドラー */
  onLogin?: (employee_id: string, name: string, company: string, department: string, rememberMe: boolean) => Promise<void>
  /** ログイン処理中かどうか */
  isLoading?: boolean
  /** エラーメッセージ */
  error?: string
  /** 初期の記憶オプション値 */
  defaultRememberMe?: boolean
}

/**
 * ログインページコンポーネント
 * 5社統合資格管理システムのログインページ
 */
export const LoginPage: React.FC<LoginPageProps> = ({
  onLogin,
  isLoading: propIsLoading = false,
  error: propError,
  defaultRememberMe = false
}) => {
  // const theme = useTheme() // 未使用のためコメントアウト
  const { login, isLoading } = useAuth()
  const [employeeId, setEmployeeId] = useState('USER001')
  const [name, setName] = useState('田中太郎')
  const [company, setCompany] = useState('ABC株式会社')
  const [department, setDepartment] = useState('東京本社営業部')
  const [rememberMe, setRememberMe] = useState(defaultRememberMe)
  const [formErrors, setFormErrors] = useState<{ employee_id?: string; name?: string; company?: string; department?: string }>({})
  const [error, setError] = useState<string | undefined>(propError)

  const validateForm = () => {
    const errors: { employee_id?: string; name?: string; company?: string; department?: string } = {}

    if (!employeeId || employeeId.length < 3) {
      errors.employee_id = '社員IDは3文字以上で入力してください'
    }

    if (!name || name.length < 1) {
      errors.name = '氏名を入力してください'
    }

    if (!company || company.length < 1) {
      errors.company = '会社名を入力してください'
    }

    if (!department || department.length < 1) {
      errors.department = '部署名を入力してください'
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      return
    }

    setError(undefined)

    try {
      const employee: Employee = {
        employee_id: employeeId,
        name,
        company,
        department
      }

      const success = await login(employee, rememberMe)
      if (success) {
        // ダッシュボードにリダイレクト
        window.location.href = '/dashboard'
      } else {
        setError('ログインに失敗しました。入力内容を確認してください。')
      }
    } catch (err) {
      console.error('Login error:', err)
      setError('ログイン処理中にエラーが発生しました。')
    }
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: { xs: 2, sm: 4 },
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
      }}
    >
      <Container maxWidth="sm" sx={{ display: 'flex', justifyContent: 'center' }}>
        <Paper
          elevation={8}
          sx={{
            width: '100%',
            maxWidth: 480,
            p: { xs: 3, sm: 4 },
            borderRadius: 3,
            boxShadow: '0 20px 40px rgba(0,0,0,0.1)'
          }}
        >
          <Box sx={{ textAlign: 'center', mb: 4 }}>
            <Typography
              variant="h4"
              component="h1"
              gutterBottom
              color="primary"
              sx={{
                fontWeight: 'bold',
                fontSize: { xs: '1.8rem', sm: '2.125rem' },
                textAlign: 'center'
              }}
            >
              資格管理システム
            </Typography>
            <Typography
              variant="subtitle1"
              color="textSecondary"
              sx={{ textAlign: 'center', fontSize: { xs: '0.9rem', sm: '1rem' } }}
            >
              5社統合プラットフォーム
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          <form onSubmit={handleSubmit}>
            <TextField
              fullWidth
              label="社員ID"
              type="text"
              value={employeeId}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmployeeId(e.target.value)}
              error={!!formErrors.employee_id}
              helperText={formErrors.employee_id}
              margin="normal"
              required
              autoComplete="username"
              data-testid="login-email"
              placeholder="USER001"
            />

            <TextField
              fullWidth
              label="氏名"
              type="text"
              value={name}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setName(e.target.value)}
              error={!!formErrors.name}
              helperText={formErrors.name}
              margin="normal"
              required
              autoComplete="name"
              data-testid="login-password"
              placeholder="田中太郎"
            />

            <TextField
              fullWidth
              label="会社名"
              type="text"
              value={company}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setCompany(e.target.value)}
              error={!!formErrors.company}
              helperText={formErrors.company}
              margin="normal"
              required
              data-testid="login-company"
              placeholder="ABC株式会社"
            />

            <TextField
              fullWidth
              label="部署名"
              type="text"
              value={department}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDepartment(e.target.value)}
              error={!!formErrors.department}
              helperText={formErrors.department}
              margin="normal"
              required
              data-testid="login-department"
              placeholder="東京本社営業部"
            />

            <FormControlLabel
              control={
                <Checkbox
                  checked={rememberMe}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRememberMe(e.target.checked)}
                  data-testid="login-remember"
                />
              }
              label="ログイン状態を保存する"
              sx={{ mt: 1, mb: 2 }}
            />

            <Button
              type="submit"
              fullWidth
              variant="contained"
              size="large"
              disabled={isLoading || propIsLoading}
              data-testid="login-submit"
              sx={{
                mt: 2,
                mb: 2,
                py: { xs: 1.2, sm: 1.5 },
                fontSize: { xs: '1rem', sm: '1.1rem' },
                borderRadius: 2,
                minHeight: '48px',
                background: 'linear-gradient(45deg, #2196F3 30%, #21CBF3 90%)',
                boxShadow: '0 3px 15px 2px rgba(33, 203, 243, .3)',
                '&:hover': {
                  background: 'linear-gradient(45deg, #1976D2 30%, #1CB5F5 90%)',
                  boxShadow: '0 6px 20px 2px rgba(33, 203, 243, .4)'
                }
              }}
            >
              {isLoading || propIsLoading ? 'ログイン中...' : 'ログイン'}
            </Button>
          </form>

          <Box sx={{ mt: 3, textAlign: 'center' }}>
            <Typography variant="caption" color="textSecondary" display="block">
              テスト用認証情報
            </Typography>
            <Typography variant="caption" color="textSecondary" display="block">
              社員ID: USER001
            </Typography>
            <Typography variant="caption" color="textSecondary" display="block">
              氏名: 田中太郎
            </Typography>
            <Typography variant="caption" color="textSecondary" display="block">
              会社: ABC株式会社
            </Typography>
            <Typography variant="caption" color="textSecondary" display="block">
              部署: 東京本社営業部
            </Typography>
          </Box>
        </Paper>
      </Container>
    </Box>
  )
}

export default LoginPage