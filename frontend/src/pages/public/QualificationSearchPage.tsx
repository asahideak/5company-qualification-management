import React from 'react';
import {
  Box,
  Typography,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Button,
  Paper,
  RadioGroup,
  FormControlLabel,
  Radio,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  CardActionArea,
  FormHelperText,
  // Divider, // 未使用のためコメントアウト
  Chip,
  Stack,
  SelectChangeEvent
} from '@mui/material';
import { Search as SearchIcon, PersonAdd as PersonAddIcon } from '@mui/icons-material';
import { useQualificationSearchData } from '@/hooks/useQualificationSearchData';
import { BlueLampQualification } from '@/types';
import PublicLayout from '@/layouts/PublicLayout';
import { logger } from '@/lib/logger';

export const QualificationSearchPage: React.FC = () => {
  const {
    uiState,
    error,
    updateEmployeeForm,
    updateSearchForm,
    updateRegistrationForm,
    searchQualifications,
    selectQualification,
    registerQualification,
    getCompanyOptions,
    clearError
  } = useQualificationSearchData();

  const companyOptions = getCompanyOptions();

  // 検索実行ハンドラー
  const handleSearch = async () => {
    logger.debug('Search button clicked', { query: uiState.searchForm.query });

    if (!uiState.employeeForm.isValid) {
      logger.warn('Search attempted with invalid employee form');
      return;
    }

    await searchQualifications(uiState.searchForm.query);
  };

  // 資格選択ハンドラー
  const handleQualificationSelect = (qualification: BlueLampQualification) => {
    logger.debug('Qualification selected', { qualificationId: qualification.id });
    selectQualification(qualification.id);
  };

  // 資格登録ハンドラー
  const handleRegistration = async () => {
    logger.debug('Registration button clicked');

    try {
      const response = await registerQualification();

      if (response?.success) {
        // 成功メッセージを表示して、ダッシュボードにリダイレクト
        // 実際のプロダクションでは router.push('/dashboard') を使用
        alert(`${response.message}\n資格一覧画面に移動します。`);
        logger.info('Registration completed successfully, would redirect to dashboard');
      }
    } catch (err) {
      // エラーは useQualificationSearchData 内でハンドリング済み
      logger.debug('Registration failed, error handled by hook');
    }
  };

  // 入力値変更ハンドラー
  const handleEmployeeFieldChange = (field: string, value: string) => {
    updateEmployeeForm({ [field]: value });
  };

  const handleSearchQueryChange = (value: string) => {
    updateSearchForm({ query: value });
  };

  const handleRegistrationFieldChange = (field: string, value: string) => {
    updateRegistrationForm({ [field]: value });
  };

  return (
    <PublicLayout title="資格検索・登録" maxWidth="sm">
      <Box sx={{ width: '100%' }}>
        {/* ヘッダー */}
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography
            variant="h4"
            component="h1"
            sx={{
              color: 'primary.main',
              fontWeight: 500,
              mb: 1
            }}
          >
            資格検索・登録
          </Typography>
          <Typography
            variant="body2"
            color="text.secondary"
          >
            ブルーランプ検索で安全かつ即座に資格登録
          </Typography>
        </Box>

        {/* エラーメッセージ */}
        {error && (
          <Alert
            severity="warning"
            sx={{ mb: 3 }}
            onClose={clearError}
          >
            {error}
          </Alert>
        )}

        {/* 社員情報入力セクション */}
        <Paper elevation={2} sx={{ p: 3, mb: 3 }} data-testid="employee-section">
          <Typography
            variant="h6"
            color="primary.main"
            sx={{
              borderBottom: 2,
              borderColor: 'primary.light',
              pb: 1,
              mb: 2
            }}
          >
            社員情報
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              name="employeeId"
              label="社員番号"
              placeholder="例: USER001"
              value={uiState.employeeForm.employeeId}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleEmployeeFieldChange('employeeId', e.target.value)}
              required
              fullWidth
              size="medium"
            />

            <TextField
              name="name"
              label="氏名"
              placeholder="例: 田中太郎"
              value={uiState.employeeForm.name}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleEmployeeFieldChange('name', e.target.value)}
              required
              fullWidth
              size="medium"
            />

            <FormControl fullWidth required>
              <InputLabel>所属会社</InputLabel>
              <Select
                name="company"
                value={uiState.employeeForm.company}
                onChange={(e: SelectChangeEvent<string>) => handleEmployeeFieldChange('company', e.target.value)}
                label="所属会社"
              >
                <MenuItem value="">選択してください</MenuItem>
                {companyOptions.map((company) => (
                  <MenuItem key={company} value={company}>
                    {company}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              name="department"
              label="部署"
              placeholder="例: 東京本社営業部"
              value={uiState.employeeForm.department}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleEmployeeFieldChange('department', e.target.value)}
              required
              fullWidth
              size="medium"
            />

            {/* 保存選択機能 */}
            <Box
              sx={{
                bgcolor: 'primary.light',
                borderRadius: 1,
                p: 2,
                mt: 2
              }}
            >
              <Typography
                variant="subtitle2"
                color="primary.main"
                sx={{ mb: 1.5 }}
              >
                社員情報の保存設定
              </Typography>

              <RadioGroup
                row
                value={uiState.employeeForm.saveChoice}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleEmployeeFieldChange('saveChoice', e.target.value)}
                sx={{ justifyContent: 'center', gap: 2 }}
              >
                <FormControlLabel
                  value="save"
                  control={<Radio size="small" />}
                  label="個人端末に保存"
                />
                <FormControlLabel
                  value="nosave"
                  control={<Radio size="small" />}
                  label="毎回入力"
                />
              </RadioGroup>

              <FormHelperText sx={{ textAlign: 'center', mt: 0.5 }}>
                個人端末での利用が推奨です。共用PCでは「毎回入力」を選択してください。
              </FormHelperText>
            </Box>
          </Box>
        </Paper>

        {/* 資格検索セクション */}
        <Paper elevation={2} sx={{ p: 3, mb: 3 }} data-testid="search-section">
          <Typography
            variant="h6"
            color="primary.main"
            sx={{
              borderBottom: 2,
              borderColor: 'primary.light',
              pb: 1,
              mb: 2
            }}
          >
            資格検索
          </Typography>

          <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              name="searchQuery"
              label="資格名"
              placeholder="例: ITパスポート"
              value={uiState.searchForm.query}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleSearchQueryChange(e.target.value)}
              required
              fullWidth
              size="medium"
              helperText="ブルーランプ検索により正確な資格名を検索できます"
            />

            <Button
              variant="contained"
              size="large"
              startIcon={
                uiState.searchForm.isSearching ? (
                  <CircularProgress size={20} color="inherit" />
                ) : (
                  <SearchIcon />
                )
              }
              onClick={handleSearch}
              disabled={
                !uiState.employeeForm.isValid ||
                !uiState.searchForm.query.trim() ||
                uiState.searchForm.isSearching
              }
              fullWidth
              sx={{ py: 2 }}
            >
              {uiState.searchForm.isSearching ? 'ブルーランプ検索中...' : 'ブルーランプ検索実行'}
            </Button>
          </Box>
        </Paper>

        {/* 検索結果セクション */}
        {uiState.searchResults.isVisible && (
          <Paper elevation={2} sx={{ p: 3, mb: 3 }} data-testid="search-results">
            <Typography
              variant="h6"
              color="primary.main"
              sx={{
                borderBottom: 2,
                borderColor: 'primary.light',
                pb: 1,
                mb: 2
              }}
            >
              検索結果
            </Typography>

            {uiState.searchResults.total === 0 ? (
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography color="text.secondary">
                  検索条件に一致する資格が見つかりませんでした。
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                  検索キーワードを変更してお試しください。
                </Typography>
              </Box>
            ) : (
              <Stack spacing={2}>
                {uiState.searchResults.results.map((qualification) => (
                  <Card
                    key={qualification.id}
                    variant="outlined"
                    sx={{
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      borderColor: uiState.searchResults.selectedQualificationId === qualification.id
                        ? 'primary.main'
                        : 'divider',
                      backgroundColor: uiState.searchResults.selectedQualificationId === qualification.id
                        ? 'primary.light'
                        : 'background.paper',
                      '&:hover': {
                        borderColor: 'primary.main',
                        backgroundColor: uiState.searchResults.selectedQualificationId === qualification.id
                          ? 'primary.light'
                          : 'primary.lighter'
                      }
                    }}
                  >
                    <CardActionArea onClick={() => handleQualificationSelect(qualification)}>
                      <CardContent sx={{ py: 2 }}>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                          <Box sx={{ flex: 1 }}>
                            <Typography variant="subtitle1" sx={{ fontWeight: 500, mb: 0.5 }}>
                              {qualification.name}
                            </Typography>
                            <Typography variant="body2" color="text.secondary">
                              {qualification.category}
                            </Typography>
                          </Box>
                          {qualification.validityPeriod && (
                            <Chip
                              label={`有効期限 ${qualification.validityPeriod.years}年`}
                              size="small"
                              color="warning"
                              variant="outlined"
                            />
                          )}
                        </Box>
                      </CardContent>
                    </CardActionArea>
                  </Card>
                ))}
              </Stack>
            )}
          </Paper>
        )}

        {/* 資格詳細入力セクション */}
        {uiState.registrationForm.isVisible && (
          <Paper elevation={2} sx={{ p: 3, mb: 3 }} data-testid="qualification-detail">
            <Typography
              variant="h6"
              color="primary.main"
              sx={{
                borderBottom: 2,
                borderColor: 'primary.light',
                pb: 1,
                mb: 2
              }}
            >
              資格詳細情報
            </Typography>

            <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <TextField
                label="取得日"
                type="date"
                value={uiState.registrationForm.acquisitionDate}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleRegistrationFieldChange('acquisitionDate', e.target.value)}
                required
                fullWidth
                InputLabelProps={{ shrink: true }}
                size="medium"
              />

              <TextField
                label="証明書番号"
                placeholder="例: IP-2024-123456"
                value={uiState.registrationForm.certificateNumber}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleRegistrationFieldChange('certificateNumber', e.target.value)}
                fullWidth
                size="medium"
                helperText="証明書番号は任意ですが、記録しておくと便利です"
              />
            </Box>
          </Paper>
        )}

        {/* 登録ボタン */}
        <Button
          variant="contained"
          color="success"
          size="large"
          startIcon={
            uiState.registrationForm.isSubmitting ? (
              <CircularProgress size={20} color="inherit" />
            ) : (
              <PersonAddIcon />
            )
          }
          onClick={handleRegistration}
          disabled={
            !uiState.employeeForm.isValid ||
            !uiState.registrationForm.isValid ||
            uiState.registrationForm.isSubmitting
          }
          fullWidth
          sx={{ py: 2 }}
        >
          {uiState.registrationForm.isSubmitting ? '登録中...' : '資格を登録する'}
        </Button>
      </Box>
    </PublicLayout>
  );
};

export default QualificationSearchPage;