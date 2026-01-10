import React from 'react'
import {
  Box,
  Typography,
  Grid,
  Card,
  CardContent,
  Button,
  Chip,
  Avatar,
  List,
  ListItem,
  ListItemText,
  LinearProgress,
  Paper,
} from '@mui/material'
import {
  School,
  TrendingUp,
  Assignment,
  People,
  Search,
  Add,
  Notifications,
} from '@mui/icons-material'

interface DashboardProps {
  /** ユーザー情報 */
  user?: {
    name: string
    employeeId: string
    company: string
    department: string
  }
  /** ダッシュボードデータ */
  data?: {
    totalQualifications: number
    activeQualifications: number
    expiringQualifications: number
    recentActivity: Array<{
      id: string
      type: 'acquired' | 'renewed' | 'expired'
      qualificationName: string
      date: string
    }>
    upcomingExpirations: Array<{
      id: string
      qualificationName: string
      expirationDate: string
      daysRemaining: number
    }>
  }
}

/**
 * ダッシュボードページコンポーネント
 * 資格管理システムのメインダッシュボード
 */
export const DashboardPage: React.FC<DashboardProps> = ({
  user = {
    name: 'テストユーザー',
    employeeId: 'USER001',
    company: 'ABC株式会社',
    department: '東京本社営業部'
  },
  data = {
    totalQualifications: 12,
    activeQualifications: 10,
    expiringQualifications: 2,
    recentActivity: [
      {
        id: '1',
        type: 'acquired',
        qualificationName: 'AWS認定ソリューションアーキテクト',
        date: '2024-12-20'
      },
      {
        id: '2',
        type: 'renewed',
        qualificationName: '基本情報技術者',
        date: '2024-12-15'
      },
      {
        id: '3',
        type: 'expired',
        qualificationName: 'TOEIC IP',
        date: '2024-12-10'
      }
    ],
    upcomingExpirations: [
      {
        id: '1',
        qualificationName: 'TOEIC',
        expirationDate: '2025-03-15',
        daysRemaining: 75
      },
      {
        id: '2',
        qualificationName: 'PMP',
        expirationDate: '2025-02-20',
        daysRemaining: 52
      }
    ]
  }
}) => {

  const getActivityColor = (type: 'acquired' | 'renewed' | 'expired') => {
    switch (type) {
      case 'acquired': return 'success'
      case 'renewed': return 'info'
      case 'expired': return 'error'
      default: return 'default'
    }
  }

  const getActivityText = (type: 'acquired' | 'renewed' | 'expired') => {
    switch (type) {
      case 'acquired': return '取得'
      case 'renewed': return '更新'
      case 'expired': return '期限切れ'
      default: return ''
    }
  }

  return (
    <Box
      data-testid="dashboard"
      sx={{
        p: { xs: 2, sm: 3 },
        minHeight: 'calc(100vh - 64px)',
        width: '100%'
      }}
    >
      {/* ヘッダー */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Avatar sx={{ mr: 2, bgcolor: 'primary.main' }}>
            {user.name.charAt(0)}
          </Avatar>
          <Box>
            <Typography
              variant="h4"
              component="h1"
              data-testid="dashboard-title"
              sx={{
                fontSize: { xs: '1.5rem', sm: '2.125rem' },
                fontWeight: 600
              }}
            >
              {user.name}さん、お疲れ様です
            </Typography>
            <Typography
              variant="subtitle1"
              color="textSecondary"
              data-testid="user-info"
              sx={{
                fontSize: { xs: '0.875rem', sm: '1rem' },
                wordBreak: 'break-word'
              }}
            >
              {user.company} {user.department} (社員ID: {user.employeeId})
            </Typography>
          </Box>
        </Box>

        <Box
          sx={{
            display: 'flex',
            gap: { xs: 1, sm: 2 },
            flexWrap: 'wrap',
            justifyContent: { xs: 'center', sm: 'flex-start' }
          }}
        >
          <Button
            variant="contained"
            startIcon={<Add />}
            data-testid="add-qualification-button"
            sx={{
              minWidth: { xs: '140px', sm: 'auto' },
              fontSize: { xs: '0.875rem', sm: '1rem' }
            }}
          >
            資格登録
          </Button>
          <Button
            variant="outlined"
            startIcon={<Search />}
            data-testid="search-qualification-button"
            sx={{
              minWidth: { xs: '140px', sm: 'auto' },
              fontSize: { xs: '0.875rem', sm: '1rem' }
            }}
          >
            資格検索
          </Button>
          <Button
            variant="outlined"
            startIcon={<Notifications />}
            data-testid="notifications-button"
            sx={{
              minWidth: { xs: '140px', sm: 'auto' },
              fontSize: { xs: '0.875rem', sm: '1rem' }
            }}
          >
            通知設定
          </Button>
        </Box>
      </Box>

      {/* 統計カード */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        <Grid item xs={12} sm={6} md={3}>
          <Card data-testid="stat-total">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <School color="primary" sx={{ mr: 1 }} />
                <Typography variant="h6">総資格数</Typography>
              </Box>
              <Typography variant="h3" component="div">
                {data.totalQualifications}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                取得済み資格
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card data-testid="stat-active">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <TrendingUp color="success" sx={{ mr: 1 }} />
                <Typography variant="h6">有効資格</Typography>
              </Box>
              <Typography variant="h3" component="div" color="success.main">
                {data.activeQualifications}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                現在有効
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card data-testid="stat-expiring">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <Assignment color="warning" sx={{ mr: 1 }} />
                <Typography variant="h6">期限切れ近</Typography>
              </Box>
              <Typography variant="h3" component="div" color="warning.main">
                {data.expiringQualifications}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                6ヶ月以内
              </Typography>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} sm={6} md={3}>
          <Card data-testid="stat-progress">
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <People color="info" sx={{ mr: 1 }} />
                <Typography variant="h6">目標達成率</Typography>
              </Box>
              <Typography variant="h3" component="div" color="info.main">
                85%
              </Typography>
              <LinearProgress
                variant="determinate"
                value={85}
                sx={{ mt: 1 }}
                data-testid="progress-bar"
              />
              <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                年間目標
              </Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* メインコンテンツエリア */}
      <Grid container spacing={3}>
        {/* 最近のアクティビティ */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }} data-testid="recent-activity">
            <Typography variant="h6" gutterBottom>
              最近のアクティビティ
            </Typography>
            <List>
              {data.recentActivity.map((activity, index) => (
                <ListItem key={activity.id} data-testid={`activity-${index}`}>
                  <ListItemText
                    primary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <span>{activity.qualificationName}</span>
                        <Chip
                          size="small"
                          label={getActivityText(activity.type)}
                          color={getActivityColor(activity.type)}
                        />
                      </Box>
                    }
                    secondary={activity.date}
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>

        {/* 期限切れ予定 */}
        <Grid item xs={12} md={6}>
          <Paper sx={{ p: 3 }} data-testid="upcoming-expirations">
            <Typography variant="h6" gutterBottom>
              期限切れ予定
            </Typography>
            <List>
              {data.upcomingExpirations.map((expiration, index) => (
                <ListItem key={expiration.id} data-testid={`expiration-${index}`}>
                  <ListItemText
                    primary={expiration.qualificationName}
                    secondary={
                      <Box>
                        <Typography variant="body2">
                          期限: {expiration.expirationDate}
                        </Typography>
                        <Typography variant="body2" color={expiration.daysRemaining <= 30 ? 'error' : 'warning'}>
                          残り {expiration.daysRemaining} 日
                        </Typography>
                      </Box>
                    }
                  />
                </ListItem>
              ))}
            </List>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  )
}

export default DashboardPage