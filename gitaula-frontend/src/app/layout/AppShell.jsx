import { WorkViewProvider } from '../../features/work-view/WorkViewProvider';
import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import {
  Backdrop,
  Box,
  CircularProgress,
  Container,
  Drawer,
  IconButton,
  Stack,
  Toolbar,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { Header } from './Header.jsx';
import { Sidebar } from './Sidebar.jsx';
import { ResourceBreadcrumbs } from './ResourceBreadcrumbs.jsx';
import { useAuth } from '../../features/auth/AuthProvider';
export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { status } = useAuth();
  return (
    <WorkViewProvider>
      <Box>
        <Header onOpenNavigation={() => setMobileOpen(true)} />
        <Box sx={{ display: 'flex' }}>
          <Drawer
            variant="permanent"
            sx={{
              display: { xs: 'none', md: 'block' },
              width: 264,
              flexShrink: 0,
              '& .MuiDrawer-paper': { width: 264 },
            }}
          >
            <Toolbar />
            <Sidebar />
          </Drawer>
          <Drawer
            variant="temporary"
            open={mobileOpen}
            onClose={() => setMobileOpen(false)}
            sx={{
              zIndex: (theme) => theme.zIndex.drawer + 2,
              display: { md: 'none' },
              '& .MuiDrawer-paper': { width: 'min(300px, calc(100vw - 24px))' },
            }}
          >
            <Toolbar sx={{ justifyContent: 'space-between', gap: 2 }}>
              <Typography variant="h2">Navegación</Typography>
              <IconButton aria-label="Cerrar navegación" onClick={() => setMobileOpen(false)}>
                <CloseIcon />
              </IconButton>
            </Toolbar>
            <Sidebar onNavigate={() => setMobileOpen(false)} />
          </Drawer>
          <Box component="main" id="main-content" sx={{ flex: 1, minWidth: 0, py: 3 }}>
            <Container maxWidth="lg">
              <ResourceBreadcrumbs />
              <Outlet />
            </Container>
          </Box>
          <Backdrop
            open={status === 'closing'}
            sx={{ zIndex: (theme) => theme.zIndex.modal + 1, color: 'white' }}
          >
            <Stack role="status" spacing={2} sx={{ alignItems: 'center' }}>
              <CircularProgress color="inherit" />
              <Typography>Cerrando sesión…</Typography>
            </Stack>
          </Backdrop>
        </Box>
      </Box>
    </WorkViewProvider>
  );
}
