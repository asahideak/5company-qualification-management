import React from 'react';
import {
  Box,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Divider,
  Typography,
  Chip,
  useTheme,
} from '@mui/material';
import {
  Search,
  Dashboard,
  Assignment,
  People,
  BarChart,
  Settings,
  Help,
} from '@mui/icons-material';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

interface MenuItemType {
  id: string;
  label: string;
  icon: React.ReactElement;
  path: string;
  adminOnly?: boolean;
  badge?: string;
}

const menuItems: MenuItemType[] = [
  {
    id: 'search',
    label: '資格検索・登録',
    icon: <Search />,
    path: '/',
  },
  {
    id: 'dashboard',
    label: 'ダッシュボード',
    icon: <Dashboard />,
    path: '/dashboard',
  },
  {
    id: 'qualifications',
    label: '資格一覧',
    icon: <Assignment />,
    path: '/qualifications',
  },
  {
    id: 'employees',
    label: '社員管理',
    icon: <People />,
    path: '/employees',
    adminOnly: true,
  },
  {
    id: 'statistics',
    label: '統計・分析',
    icon: <BarChart />,
    path: '/statistics',
    adminOnly: true,
  },
  {
    id: 'settings',
    label: '設定',
    icon: <Settings />,
    path: '/settings',
    adminOnly: true,
  },
  {
    id: 'help',
    label: 'ヘルプ',
    icon: <Help />,
    path: '/help',
  },
];

interface SidebarProps {
  width?: number;
}

export default function Sidebar({ width = 240 }: SidebarProps) {
  const theme = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const handleNavigation = (path: string) => {
    navigate(path);
  };

  const isSelected = (path: string) => {
    if (path === '/') {
      return location.pathname === '/';
    }
    return location.pathname.startsWith(path);
  };

  const getFilteredMenuItems = () => {
    return menuItems.filter(item => {
      if (item.adminOnly && !isAdmin) {
        return false;
      }
      return true;
    });
  };

  return (
    <Box sx={{ width, height: '100%', bgcolor: 'background.paper' }}>
      {/* ユーザー情報表示 */}
      {user && (
        <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 600, mb: 0.5 }}>
            {user.employee.name}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            {user.employee.company}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            {user.employee.department}
          </Typography>
          <Box sx={{ mt: 1 }}>
            <Chip
              size="small"
              label={isAdmin ? '管理者' : '一般ユーザー'}
              color={isAdmin ? 'primary' : 'default'}
              variant="outlined"
              sx={{ fontSize: '0.75rem' }}
            />
          </Box>
        </Box>
      )}

      {/* メインナビゲーション */}
      <List sx={{ pt: 1 }}>
        {getFilteredMenuItems().map((item) => (
          <ListItem key={item.id} disablePadding>
            <ListItemButton
              selected={isSelected(item.path)}
              onClick={() => handleNavigation(item.path)}
              sx={{
                minHeight: 48,
                px: 2.5,
                '&.Mui-selected': {
                  bgcolor: theme.palette.primary.light + '20',
                  borderRight: `3px solid ${theme.palette.primary.main}`,
                  '& .MuiListItemIcon-root': {
                    color: theme.palette.primary.main,
                  },
                  '& .MuiListItemText-primary': {
                    color: theme.palette.primary.main,
                    fontWeight: 600,
                  },
                },
                '&:hover': {
                  bgcolor: theme.palette.action.hover,
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 40,
                  color: isSelected(item.path) ? theme.palette.primary.main : 'text.secondary',
                }}
              >
                {item.icon}
              </ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{
                  fontSize: '0.875rem',
                  fontWeight: isSelected(item.path) ? 600 : 400,
                }}
              />
              {item.badge && (
                <Chip
                  size="small"
                  label={item.badge}
                  color="error"
                  sx={{ ml: 1, fontSize: '0.6875rem', height: 20 }}
                />
              )}
            </ListItemButton>
          </ListItem>
        ))}
      </List>

      <Divider sx={{ my: 1 }} />

      {/* システム情報 */}
      <Box sx={{ p: 2, mt: 'auto' }}>
        <Typography variant="caption" color="text.secondary" display="block">
          5社統合資格管理システム
        </Typography>
        <Typography variant="caption" color="text.secondary" display="block">
          v1.0.0
        </Typography>
      </Box>
    </Box>
  );
}