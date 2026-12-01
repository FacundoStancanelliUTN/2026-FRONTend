import { Navigate, useLocation } from 'react-router-dom';
import { Alert, Box, Button, Paper, Stack, Typography } from '@mui/material';
import GitHubIcon from '@mui/icons-material/GitHub';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import CoPresentOutlinedIcon from '@mui/icons-material/CoPresentOutlined';
import { useAuth } from './AuthProvider';
import { internalPath } from '../../shared/lib/domain';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { startGithubLogin } from '../../app/layout/PublicLayout.jsx';
const options = [
  {
    role: 'STUDENT',
    icon: SchoolOutlinedIcon,
    title: 'Alumno',
    text: 'Tus trabajos prácticos, tu equipo y tus entregas.',
  },
  {
    role: 'TEACHER',
    icon: CoPresentOutlinedIcon,
    title: 'Docente',
    text: 'Tus comisiones, los TPs que publicás y las entregas para revisar.',
  },
];
export function LoginPage() {
  const { user, status, error, refresh, reason } = useAuth();
  const location = useLocation();
  const from = internalPath(location.state?.from);
  if (status === 'checking') return <LoadingState fullPage label="Comprobando sesión…" />;
  if (user && status !== 'connection_error') return <Navigate to={from} replace />;
  return (
    <Box component="main" sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Paper variant="outlined" sx={{ width: '100%', maxWidth: 560, p: { xs: 3, sm: 5 } }}>
        <Stack spacing={3}>
          <Typography variant="overline" color="primary">
            GitAula
          </Typography>
          <Typography variant="h1">¿Cómo querés ingresar?</Typography>
          <Typography color="text.secondary">
            Ingresás con tu cuenta de GitHub. Si es la primera vez con ese rol, vas a completar un
            registro corto. Para usar el otro rol, cerrá sesión y volvé a ingresar.
          </Typography>
          {(location.state?.reason ?? reason) === 'expired' && (
            <Alert severity="info">
              Iniciá sesión para continuar en la página que solicitaste.
            </Alert>
          )}
          {(location.state?.reason ?? reason) === 'signed_out' && (
            <Alert severity="success">La sesión se cerró correctamente.</Alert>
          )}
          {status === 'connection_error' && (
            <Alert severity="error" action={<Button onClick={refresh}>Reintentar</Button>}>
              {error?.message || 'No pudimos comprobar la sesión.'}
            </Alert>
          )}
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' } }}>
            {options.map(({ role, icon: Icon, title, text }) => (
              <Paper key={role} variant="outlined" sx={{ p: 2.5, display: 'flex' }}>
                <Stack spacing={1.5} sx={{ flex: 1 }}>
                  <Icon color="primary" aria-hidden="true" />
                  <Typography variant="h2" component="h2">
                    {title}
                  </Typography>
                  <Typography color="text.secondary" sx={{ flex: 1 }}>
                    {text}
                  </Typography>
                  <Button
                    variant="contained"
                    startIcon={<GitHubIcon />}
                    onClick={() => startGithubLogin(role, from)}
                  >
                    Ingresar como {title.toLowerCase()}
                  </Button>
                </Stack>
              </Paper>
            ))}
          </Box>
        </Stack>
      </Paper>
    </Box>
  );
}
