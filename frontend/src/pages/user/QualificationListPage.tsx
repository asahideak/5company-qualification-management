import React, { useState } from 'react';
import {
  Box,
  Paper,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  IconButton,
  CircularProgress,
  Alert,
  Snackbar,
  Pagination,
  SelectChangeEvent,
  // Divider // 未使用のためコメントアウト
} from '@mui/material';
import {
  Search as SearchIcon,
  GetApp as GetAppIcon,
  Clear as ClearIcon,
  Refresh as RefreshIcon
} from '@mui/icons-material';
import { styled, useTheme } from '@mui/material/styles';
import MainLayout from '@/layouts/MainLayout';
import { useAuth } from '@/contexts/AuthContext';
import { useQualificationList } from '@/hooks/useQualificationList';
import {
  QualificationStatus,
  QualificationSortField,
  UserInfo,
  UserRole
} from '@/types';
import { logger } from '@/lib/logger';

// スタイルドコンポーネント
const FilterSection = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(2),
  marginBottom: theme.spacing(2),
}));

const StatCard = styled(Card)(() => ({
  textAlign: 'center',
  height: '100%',
}));

const StatNumber = styled(Typography)(({ theme }) => ({
  fontSize: '2rem',
  fontWeight: 'bold',
  color: theme.palette.primary.main,
}));

const UrgentStatNumber = styled(Typography)(({ theme }) => ({
  fontSize: '2rem',
  fontWeight: 'bold',
  color: theme.palette.error.main,
}));

const StatLabel = styled(Typography)(({ theme }) => ({
  color: theme.palette.text.secondary,
  fontSize: '0.9rem',
}));

const QualificationListPage: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const [snackbarOpen, setSnackbarOpen] = useState(false);
  const [snackbarMessage, setSnackbarMessage] = useState('');

  // ユーザー情報を変換
  const userInfo: UserInfo = {
    employeeId: user?.employee.employee_id || '',
    name: user?.employee.name || '',
    company: user?.employee.company || '',
    department: user?.employee.department || '',
    role: (isAdmin ? 'admin' : 'employee') as UserRole
  };

  const {
    qualifications,
    statistics,
    companyOptions,
    isLoading,
    isSearching,
    isExporting,
    error,
    filters,
    sortField,
    sortOrder,
    currentPage,
    totalPages,
    totalCount,
    setFilters,
    setSorting,
    setPage,
    clearFilters,
    refreshData,
    exportToCSV,
    canViewAllQualifications,
    canExportData
  } = useQualificationList({ userInfo });

  // ステータス表示用のラベル・色
  const getStatusInfo = (status: QualificationStatus) => {
    switch (status) {
      case 'valid':
        return { label: '有効', color: 'success' as const };
      case 'warning':
        return { label: '更新推奨', color: 'warning' as const };
      case 'urgent':
        return { label: '期限切迫', color: 'error' as const };
      case 'expired':
        return { label: '期限切れ', color: 'default' as const };
      default:
        return { label: '不明', color: 'default' as const };
    }
  };

  // ソートハンドラー
  const handleSort = (field: QualificationSortField) => {
    setSorting(field);
  };

  // フィルター変更ハンドラー
  const handleFilterChange = (field: keyof typeof filters, value: string) => {
    setFilters({ [field]: value });
  };

  // 検索実行
  const handleSearch = () => {
    logger.debug('Search triggered', { filters });
    // フィルターが変更されると自動的にデータが再取得される
  };

  // フィルタークリア
  const handleClearFilters = () => {
    clearFilters();
    logger.debug('Filters cleared');
  };

  // CSV出力
  const handleExportCSV = async () => {
    try {
      await exportToCSV();
      setSnackbarMessage('CSV出力が完了しました');
      setSnackbarOpen(true);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setSnackbarMessage(`CSV出力に失敗しました: ${error.message}`);
      setSnackbarOpen(true);
      logger.error('CSV export failed', { error: error.message });
    }
  };

  // データ更新
  const handleRefresh = async () => {
    try {
      await refreshData();
      setSnackbarMessage('データを更新しました');
      setSnackbarOpen(true);
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setSnackbarMessage(`データ更新に失敗しました: ${error.message}`);
      setSnackbarOpen(true);
    }
  };

  if (isLoading) {
    return (
      <MainLayout title="資格一覧・期限管理">
        <Box display="flex" justifyContent="center" alignItems="center" minHeight="50vh">
          <CircularProgress size={48} />
        </Box>
      </MainLayout>
    );
  }

  if (error) {
    return (
      <MainLayout title="資格一覧・期限管理">
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
        <Button variant="contained" onClick={handleRefresh} startIcon={<RefreshIcon />}>
          再読み込み
        </Button>
      </MainLayout>
    );
  }

  return (
    <MainLayout title="資格一覧・期限管理">
      <Box sx={{ width: '100%' }}>
        {/* ユーザー情報ヘッダー */}
        <Paper sx={{ p: 2, mb: 2 }}>
          <Box display="flex" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="h6" gutterBottom>
                {userInfo.name}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {userInfo.company} {userInfo.department}
              </Typography>
            </Box>
            <Chip
              label={userInfo.role === 'admin' ? '管理者' : '一般社員'}
              color={userInfo.role === 'admin' ? 'error' : 'primary'}
              size="small"
            />
          </Box>
        </Paper>

        {/* 管理者用統計ダッシュボード */}
        {canViewAllQualifications && statistics && (
          <Grid container spacing={2} sx={{ mb: 2 }}>
            <Grid item xs={6} sm={3}>
              <StatCard>
                <CardContent>
                  <StatNumber>{statistics.totalQualifications.toLocaleString()}</StatNumber>
                  <StatLabel>総資格数</StatLabel>
                </CardContent>
              </StatCard>
            </Grid>
            <Grid item xs={6} sm={3}>
              <StatCard>
                <CardContent>
                  <StatNumber>{statistics.totalEmployees.toLocaleString()}</StatNumber>
                  <StatLabel>社員数</StatLabel>
                </CardContent>
              </StatCard>
            </Grid>
            <Grid item xs={6} sm={3}>
              <StatCard>
                <CardContent>
                  <UrgentStatNumber>{statistics.expiringUrgent.toLocaleString()}</UrgentStatNumber>
                  <StatLabel>期限切迫</StatLabel>
                </CardContent>
              </StatCard>
            </Grid>
            <Grid item xs={6} sm={3}>
              <StatCard>
                <CardContent>
                  <StatNumber>{statistics.newRegistrationsThisMonth.toLocaleString()}</StatNumber>
                  <StatLabel>今月新規登録</StatLabel>
                </CardContent>
              </StatCard>
            </Grid>
          </Grid>
        )}

        {/* フィルター・検索エリア（管理者のみ表示） */}
        {canViewAllQualifications && (
          <FilterSection>
            <Grid container spacing={2} alignItems="flex-end">
              <Grid item xs={12} sm={3}>
                <TextField
                  fullWidth
                  label="資格名"
                  value={filters.qualificationName || ''}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFilterChange('qualificationName', e.target.value)}
                  placeholder="資格名で検索"
                  size="small"
                />
              </Grid>
              <Grid item xs={12} sm={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>会社</InputLabel>
                  <Select
                    value={filters.company || ''}
                    label="会社"
                    onChange={(e: SelectChangeEvent<string>) => handleFilterChange('company', e.target.value)}
                  >
                    <MenuItem value="">全て</MenuItem>
                    {companyOptions.map((company) => (
                      <MenuItem key={company.value} value={company.value}>
                        {company.label} ({company.employeeCount}名)
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>期限状況</InputLabel>
                  <Select
                    value={filters.status || ''}
                    label="期限状況"
                    onChange={(e: SelectChangeEvent<string>) => handleFilterChange('status', e.target.value as QualificationStatus | '')}
                  >
                    <MenuItem value="">全て</MenuItem>
                    <MenuItem value="valid">有効</MenuItem>
                    <MenuItem value="warning">更新推奨</MenuItem>
                    <MenuItem value="urgent">期限切迫</MenuItem>
                    <MenuItem value="expired">期限切れ</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={3}>
                <Box display="flex" gap={1}>
                  <Button
                    variant="contained"
                    onClick={handleSearch}
                    startIcon={<SearchIcon />}
                    disabled={isSearching}
                    size="small"
                  >
                    検索
                  </Button>
                  <IconButton
                    onClick={handleClearFilters}
                    size="small"
                    title="フィルタークリア"
                  >
                    <ClearIcon />
                  </IconButton>
                </Box>
              </Grid>
            </Grid>
          </FilterSection>
        )}

        {/* 資格一覧テーブル */}
        <TableContainer component={Paper} sx={{ mb: 2 }}>
          <Table>
            <TableHead>
              <TableRow>
                <TableCell>
                  <TableSortLabel
                    active={sortField === 'name'}
                    direction={sortField === 'name' ? sortOrder : 'asc'}
                    onClick={() => handleSort('name')}
                  >
                    資格名
                  </TableSortLabel>
                </TableCell>
                <TableCell>
                  <TableSortLabel
                    active={sortField === 'obtainedDate'}
                    direction={sortField === 'obtainedDate' ? sortOrder : 'asc'}
                    onClick={() => handleSort('obtainedDate')}
                  >
                    取得日
                  </TableSortLabel>
                </TableCell>
                <TableCell>
                  <TableSortLabel
                    active={sortField === 'expiryDate'}
                    direction={sortField === 'expiryDate' ? sortOrder : 'asc'}
                    onClick={() => handleSort('expiryDate')}
                  >
                    有効期限
                  </TableSortLabel>
                </TableCell>
                <TableCell>更新時期</TableCell>
                <TableCell>状況</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {qualifications.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} align="center">
                    <Typography color="text.secondary">
                      資格が登録されていません
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                qualifications.map((qualification) => {
                  const statusInfo = getStatusInfo(qualification.statusInfo.status);
                  return (
                    <TableRow key={qualification.id} hover>
                      <TableCell>
                        <Box>
                          <Typography variant="body2" fontWeight="medium">
                            {qualification.name}
                          </Typography>
                          {canViewAllQualifications && (
                            <Typography variant="caption" color="text.secondary">
                              {qualification.employee.name} - {qualification.employee.company}
                            </Typography>
                          )}
                        </Box>
                      </TableCell>
                      <TableCell>{qualification.obtainedDate}</TableCell>
                      <TableCell>{qualification.expiryDate || '-'}</TableCell>
                      <TableCell>{qualification.renewalDate || '-'}</TableCell>
                      <TableCell>
                        <Chip
                          label={statusInfo.label}
                          color={statusInfo.color}
                          size="small"
                        />
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>

        {/* ページネーションとアクション */}
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Box display="flex" alignItems="center" gap={2}>
            {totalCount > 0 && (
              <Typography variant="body2" color="text.secondary">
                {totalCount}件中 {((currentPage - 1) * 20) + 1}-{Math.min(currentPage * 20, totalCount)}件を表示
              </Typography>
            )}
            {isSearching && <CircularProgress size={20} />}
          </Box>

          <Box display="flex" alignItems="center" gap={2}>
            {canExportData && (
              <Button
                variant="outlined"
                onClick={handleExportCSV}
                startIcon={<GetAppIcon />}
                disabled={isExporting || qualifications.length === 0}
                size="small"
              >
                {isExporting ? 'エクスポート中...' : 'CSV出力'}
              </Button>
            )}

            <IconButton onClick={handleRefresh} size="small" title="データ更新">
              <RefreshIcon />
            </IconButton>

            {totalPages > 1 && (
              <Pagination
                count={totalPages}
                page={currentPage}
                onChange={(_e: React.ChangeEvent<unknown>, page: number) => setPage(page)}
                color="primary"
                size="small"
              />
            )}
          </Box>
        </Box>

        {/* 結果表示用Snackbar */}
        <Snackbar
          open={snackbarOpen}
          autoHideDuration={6000}
          onClose={() => setSnackbarOpen(false)}
          message={snackbarMessage}
        />
      </Box>
    </MainLayout>
  );
};

export default QualificationListPage;