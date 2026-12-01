import { AppBar, Box, Button, Container, Toolbar, Typography } from '@mui/material';
import GitHubIcon from '@mui/icons-material/GitHub';
import { Link } from 'react-router-dom';
import { authApi } from '../../features/auth/api.js';
import { saveReturnPath } from '../../features/auth/oauth';
/** Inicia el login de GitHub con el rol de cuenta elegido (STUDENT o TEACHER). */
export function startGithubLogin(role, returnPath = '/') {
  saveReturnPath(returnPath);
  window.location.assign(authApi.loginUrl(role));
}
export function PublicLayout({ children }) {
  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <AppBar
        position="sticky"
        color="inherit"
        elevation={0}
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Toolbar sx={{ gap: 1 }}>
          <Typography
            component={Link}
            to="/"
            variant="h2"
            sx={{ display: 'flex', alignItems: 'center', gap: 1, textDecoration: 'none' }}
          >
            <Box component="img" src="/favicon.svg" alt="" sx={{ width: 28, height: 28 }} />
            <Box component="span" sx={{ color: 'primary.main' }}>
              GitAula
            </Box>
          </Typography>
          <Box sx={{ flex: 1 }} />
          <Button variant="outlined" startIcon={<GitHubIcon />} component={Link} to="/login">
            Ingresar
          </Button>
        </Toolbar>
      </AppBar>
      <Box component="main" id="main-content" sx={{ flex: 1 }}>
        {children}
      </Box>
      <Box component="footer" sx={{ borderTop: 1, borderColor: 'divider', py: 3 }}>
        <Container maxWidth="lg">
          <Typography variant="body2" color="text.secondary">
            GitAula · Comisiones, trabajos prácticos y entregas conectados a GitHub.
          </Typography>
        </Container>
      </Box>
    </Box>
  );
}
