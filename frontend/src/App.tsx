import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ThemeProvider, CssBaseline } from '@mui/material';
import theme from './theme';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import PublicLayout from './layouts/PublicLayout';
import MainLayout from './layouts/MainLayout';

// 実装済みページコンポーネント
import LoginPageComponent from './pages/LoginPage';
import QualificationSearchPage from './pages/public/QualificationSearchPage';
import QualificationListPage from './pages/user/QualificationListPage';

// ログインページラッパー
function LoginPageWrapper() {
  return (
    <LoginPageComponent
      onLogin={async () => {
        // この実装は認証コンテキストで処理されます
        console.log('Login handled by auth context');
      }}
      isLoading={false}
    />
  );
}

const DashboardPage = () => (
  <div style={{ padding: '20px' }}>
    <h2>ダッシュボード</h2>
    <p>資格管理システムのメインダッシュボードです。</p>
  </div>
);

// QualificationListPageは実装済みコンポーネントからimport

function App() {

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* 公開ルート */}
            <Route path="/login" element={<LoginPageWrapper />} />

            {/* 資格検索・登録ページ（認証不要の公開ページ） */}
            <Route path="/" element={<QualificationSearchPage />} />
            <Route path="/qualification-search" element={<QualificationSearchPage />} />

            {/* 保護ルート */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <MainLayout>
                    <DashboardPage />
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/qualifications"
              element={
                <ProtectedRoute>
                  <QualificationListPage />
                </ProtectedRoute>
              }
            />

            {/* 管理者専用ルート */}
            <Route
              path="/employees"
              element={
                <ProtectedRoute adminOnly>
                  <MainLayout>
                    <div style={{ padding: '20px' }}>
                      <h2>社員管理（管理者専用）</h2>
                      <p>5社統合社員管理機能です。</p>
                    </div>
                  </MainLayout>
                </ProtectedRoute>
              }
            />

            <Route
              path="/statistics"
              element={
                <ProtectedRoute adminOnly>
                  <MainLayout>
                    <div style={{ padding: '20px' }}>
                      <h2>統計・分析（管理者専用）</h2>
                      <p>資格統計・分析機能です。</p>
                    </div>
                  </MainLayout>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App