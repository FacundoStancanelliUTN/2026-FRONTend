import { useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Alert,
  AppBar,
  Avatar,
  Badge,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import { useAuth } from '../../features/auth/AuthProvider';
import { useDiscardBeforeAction } from '../../shared/ui/UnsavedChanges.jsx';
import { useUnreadNotifications } from '../../features/notifications/hooks.js';
import { useAppearance } from '../../theme/AppThemeProvider.jsx';
import { asRole, roleLabel } from '../../features/auth/roles.js';
export function Header({ onOpenNavigation }) {
  const { user, logout, logoutError, status, error, refresh } = useAuth();
  const appearance = useAppearance();
  const unread = useUnreadNotifications();
  const unreadId = useId();
  const notificationDescription =
    unread.count === undefined
      ? unread.isError
        ? 'No se pudo comprobar si hay notificaciones sin leer.'
        : 'Consultando notificaciones sin leer.'
      : unread.count > 0
        ? `${unread.count} ${unread.count === 1 ? 'notificación' : 'notificaciones'} sin leer.`
        : 'No hay notificaciones sin leer.';
  const beforeAction = useDiscardBeforeAction();
  const [anchor, setAnchor] = useState(null);
  const navigate = useNavigate();
  async function closeSession() {
    setAnchor(null);
    if (await logout()) navigate('/login', { replace: true, state: { reason: 'signed_out' } });
  }
  return (
    <AppBar
      position="sticky"
      color="inherit"
      elevation={0}
      sx={{ borderBottom: 1, borderColor: 'divider', zIndex: (theme) => theme.zIndex.drawer + 1 }}
    >
      <Toolbar sx={{ px: { xs: 1, sm: 3 }, gap: { xs: 0, sm: 0.5 } }}>
        <IconButton
          aria-label="Abrir navegación"
          onClick={onOpenNavigation}
          sx={{ display: { md: 'none' }, mr: { xs: 0, sm: 1 } }}
        >
          <MenuIcon />
        </IconButton>
        <Typography
          component={Link}
          to="/"
          variant="h2"
          aria-label="GitAula"
          sx={{
            fontSize: { xs: '1.1rem', sm: '1.25rem' },
            textDecoration: 'none',
            color: 'primary.main',
          }}
        >
          <Box component="span" sx={{ '@media (max-width:359.95px)': { display: 'none' } }}>
            GitAula
          </Box>
          <Box
            component="span"
            aria-hidden="true"
            sx={{ display: 'none', '@media (max-width:359.95px)': { display: 'inline' } }}
          >
            GA
          </Box>
        </Typography>
        <Box sx={{ flex: 1 }} />
        <Chip
          label={roleLabel(user?.role)}
          color={user?.role === 'TEACHER' ? 'primary' : 'default'}
          variant="outlined"
          aria-label={`Sesión ${asRole(user?.role)}`}
          sx={{ mx: { xs: 0.25, sm: 1 } }}
        />
        <Tooltip title={notificationDescription}>
          <IconButton
            component={Link}
            to="/notificaciones"
            aria-label="Notificaciones"
            aria-describedby={unreadId}
          >
            {unread.count > 0 ? (
              <Badge
                color="error"
                variant="dot"
                slotProps={{ badge: { 'data-testid': 'unread-notification-dot' } }}
              >
                <NotificationsOutlinedIcon />
              </Badge>
            ) : (
              <NotificationsOutlinedIcon />
            )}
            <Box
              component="span"
              id={unreadId}
              role="status"
              sx={{
                position: 'absolute',
                width: 1,
                height: 1,
                p: 0,
                overflow: 'hidden',
                clip: 'rect(0 0 0 0)',
                whiteSpace: 'nowrap',
              }}
            >
              {notificationDescription}
            </Box>
          </IconButton>
        </Tooltip>
        <Tooltip title={`Cuenta de ${user?.githubLogin}`}>
          <IconButton
            onClick={(event) => setAnchor(event.currentTarget)}
            aria-label="Abrir menú de cuenta"
            aria-controls={anchor ? 'account-menu' : undefined}
            aria-haspopup="true"
            aria-expanded={Boolean(anchor)}
          >
            <Avatar
              src={user?.avatarUrl ?? undefined}
              alt=""
              sx={{ width: 32, height: 32, fontSize: 14 }}
            >
              {user?.githubLogin?.slice(0, 2).toUpperCase()}
            </Avatar>
          </IconButton>
        </Tooltip>
        <Menu
          id="account-menu"
          anchorEl={anchor}
          open={Boolean(anchor)}
          onClose={() => setAnchor(null)}
        >
          <Box sx={{ px: 2, py: 1, maxWidth: 280 }}>
            <Typography variant="body2">@{user?.githubLogin}</Typography>
            <Typography variant="caption" color="text.secondary">
              Ingresaste {asRole(user?.role)}. Para usar otro rol, cerrá sesión y volvé a ingresar.
            </Typography>
          </Box>
          <Divider />
          {appearance &&
            ['system', 'light', 'dark'].map((mode) => (
              <MenuItem
                key={mode}
                selected={appearance.preference === mode}
                onClick={() => appearance.setPreference(mode)}
              >
                {{ system: 'Tema del sistema', light: 'Tema claro', dark: 'Tema oscuro' }[mode]}
              </MenuItem>
            ))}
          <Divider />
          <MenuItem component={Link} to="/debug/github" onClick={() => setAnchor(null)}>
            Diagnóstico de GitHub
          </MenuItem>
          <MenuItem disabled={status === 'closing'} onClick={() => beforeAction(closeSession)}>
            Cerrar sesión
          </MenuItem>
        </Menu>
      </Toolbar>
      {status === 'connection_error' && (
        <Alert severity="warning" action={<Button onClick={refresh}>Comprobar sesión</Button>}>
          No pudimos comprobar la sesión. Conservamos la última información y tus cambios en
          edición. {error?.message}
        </Alert>
      )}
      {logoutError && (
        <Alert
          severity="error"
          action={
            <Button color="inherit" onClick={() => beforeAction(closeSession)}>
              Reintentar
            </Button>
          }
        >
          {logoutError.message}
        </Alert>
      )}
    </AppBar>
  );
}
