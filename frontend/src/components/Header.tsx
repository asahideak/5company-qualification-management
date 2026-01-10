import React, { useState } from 'react';
import {
  AppBar,
  Toolbar,
  Typography,
  IconButton,
  Menu,
  MenuItem,
  Box,
  Avatar,
  Divider,
  ListItemIcon,
  ListItemText,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import {
  Menu as MenuIcon,
  AccountCircle,
  Person,
  ExitToApp,
  Settings,
} from '@mui/icons-material';
import { useAuth } from '../hooks/useAuth';

interface HeaderProps {
  onMenuClick?: () => void;
  title?: string;
}

export default function Header({
  onMenuClick,
  title = '5社統合資格管理システム',
}: HeaderProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const { user, logout, isAuthenticated } = useAuth();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleUserMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleUserMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = () => {
    logout();
    handleUserMenuClose();
  };

  const getUserDisplayName = () => {
    if (!user?.employee) return 'ユーザー';
    return user.employee.name || 'ユーザー';
  };

  const getUserRole = () => {
    if (!user?.employee) return '';
    return user.employee.is_admin ? '管理者' : '一般ユーザー';
  };

  return (
    <AppBar position="fixed" elevation={2}>
      <Toolbar>
        {onMenuClick && (
          <IconButton
            color="inherit"
            aria-label="メニューを開く"
            onClick={onMenuClick}
            edge="start"
            sx={{ mr: 2 }}
          >
            <MenuIcon />
          </IconButton>
        )}

        <Typography
          variant={isMobile ? 'h6' : 'h5'}
          component="h1"
          sx={{
            flexGrow: 1,
            fontSize: isMobile ? '1.1rem' : '1.5rem',
            fontWeight: 600,
          }}
        >
          {title}
        </Typography>

        {isAuthenticated && (
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {!isMobile && (
              <Box sx={{ textAlign: 'right', mr: 1 }}>
                <Typography variant="body2" sx={{ fontSize: '0.875rem', lineHeight: 1.2 }}>
                  {getUserDisplayName()}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.75rem' }}>
                  {getUserRole()}
                </Typography>
              </Box>
            )}

            <IconButton
              size="large"
              aria-label="ユーザーメニュー"
              aria-controls="user-menu"
              aria-haspopup="true"
              onClick={handleUserMenuOpen}
              color="inherit"
            >
              {user?.employee ? (
                <Avatar
                  sx={{
                    width: 32,
                    height: 32,
                    bgcolor: theme.palette.secondary.main,
                    fontSize: '0.875rem',
                  }}
                >
                  {user.employee.name?.[0] || 'U'}
                </Avatar>
              ) : (
                <AccountCircle />
              )}
            </IconButton>

            <Menu
              id="user-menu"
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleUserMenuClose}
              anchorOrigin={{
                vertical: 'bottom',
                horizontal: 'right',
              }}
              transformOrigin={{
                vertical: 'top',
                horizontal: 'right',
              }}
              PaperProps={{
                elevation: 3,
                sx: {
                  minWidth: 200,
                  mt: 1,
                },
              }}
            >
              {isMobile && (
                <Box sx={{ px: 2, py: 1 }}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                    {getUserDisplayName()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {getUserRole()}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {user?.employee.employee_id}
                  </Typography>
                </Box>
              )}

              {isMobile && <Divider />}

              <MenuItem onClick={handleUserMenuClose}>
                <ListItemIcon>
                  <Person fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="プロフィール" />
              </MenuItem>

              <MenuItem onClick={handleUserMenuClose}>
                <ListItemIcon>
                  <Settings fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="設定" />
              </MenuItem>

              <Divider />

              <MenuItem onClick={handleLogout}>
                <ListItemIcon>
                  <ExitToApp fontSize="small" />
                </ListItemIcon>
                <ListItemText primary="ログアウト" />
              </MenuItem>
            </Menu>
          </Box>
        )}
      </Toolbar>
    </AppBar>
  );
}