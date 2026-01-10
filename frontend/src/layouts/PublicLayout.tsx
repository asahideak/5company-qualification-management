import React from 'react';
import {
  Box,
  Container,
  AppBar,
  Toolbar,
  Typography,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { styled } from '@mui/material/styles';

interface PublicLayoutProps {
  children: React.ReactNode;
  title?: string;
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
}

const StyledContainer = styled(Container)(({ theme }: { theme: any }) => ({
  minHeight: '100vh',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
  alignItems: 'center',
  padding: theme.spacing(2),
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(1),
  },
}));

const ContentWrapper = styled(Box)(({ theme }: { theme: any }) => ({
  width: '100%',
  backgroundColor: theme.palette.background.paper,
  borderRadius: theme.shape.borderRadius,
  boxShadow: theme.shadows[3],
  padding: theme.spacing(4),
  [theme.breakpoints.down('sm')]: {
    padding: theme.spacing(3),
    margin: theme.spacing(1),
  },
  [theme.breakpoints.down('xs')]: {
    padding: theme.spacing(2),
    margin: theme.spacing(0.5),
  },
}));

const GradientBackground = styled(Box)(({ theme }: { theme: any }) => ({
  position: 'fixed',
  top: 0,
  left: 0,
  width: '100%',
  height: '100%',
  background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
  zIndex: -1,
}));

export default function PublicLayout({
  children,
  title = '5社統合資格管理システム',
  maxWidth = 'sm',
}: PublicLayoutProps) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  return (
    <>
      <GradientBackground />
      <AppBar
        position="static"
        elevation={0}
        sx={{
          backgroundColor: 'transparent',
          backgroundImage: 'none',
        }}
      >
        <Toolbar>
          <Typography
            variant={isMobile ? 'h6' : 'h5'}
            component="h1"
            sx={{
              flexGrow: 1,
              color: theme.palette.common.white,
              fontWeight: 600,
              textAlign: 'center',
            }}
          >
            {title}
          </Typography>
        </Toolbar>
      </AppBar>

      <StyledContainer maxWidth={maxWidth}>
        <ContentWrapper>
          {children}
        </ContentWrapper>
      </StyledContainer>
    </>
  );
}