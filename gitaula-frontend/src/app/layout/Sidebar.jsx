import { Link, useLocation } from 'react-router-dom';
import { Box, List, ListItemButton, ListItemIcon, ListItemText, Typography } from '@mui/material';
import HomeOutlinedIcon from '@mui/icons-material/HomeOutlined';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
const links = [
  ['/', 'Inicio', 'Tu actividad y próximos pasos', HomeOutlinedIcon],
  ['/comisiones', 'Mis comisiones', 'Materias y participantes', SchoolOutlinedIcon],
  ['/tps', 'Trabajos prácticos', 'Equipos, repositorios y rúbricas', AssignmentOutlinedIcon],
  [
    '/entregas',
    'Entregas y evaluaciones',
    'Estados, puntajes y devoluciones',
    FactCheckOutlinedIcon,
  ],
  [
    '/notificaciones',
    'Notificaciones',
    'Avisos de todas tus comisiones',
    NotificationsOutlinedIcon,
  ],
];
export function Sidebar({ onNavigate }) {
  const { pathname } = useLocation();
  const teamDeliveries = /^\/equipos\/[^/]+\/entregas(?:\/|$)/.test(pathname);
  return (
    <Box>
      <Typography
        variant="overline"
        color="text.secondary"
        sx={{ px: 2.5, pt: 2, display: 'block' }}
      >
        Tu espacio
      </Typography>
      <List component="nav" aria-label="Principal" sx={{ p: 1 }}>
        {links.map(([to, title, description, Icon]) => {
          const selected =
            pathname === to ||
            (to !== '/' && pathname.startsWith(`${to}/`)) ||
            (to === '/tps' && pathname.startsWith('/equipos/') && !teamDeliveries) ||
            (to === '/entregas' && teamDeliveries);
          return (
            <ListItemButton
              key={to}
              component={Link}
              to={to}
              aria-label={title}
              aria-current={selected ? 'page' : undefined}
              selected={selected}
              onClick={onNavigate}
              sx={{
                borderRadius: 1,
                mb: 0.75,
                py: 1.25,
                alignItems: 'flex-start',
                '&.Mui-selected': { bgcolor: 'action.selected', color: 'primary.main' },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36, color: 'inherit', mt: 0.5 }}>
                <Icon />
              </ListItemIcon>
              <ListItemText
                primary={title}
                secondary={description}
                slotProps={{
                  primary: { fontWeight: selected ? 600 : 500 },
                  secondary: { fontSize: '0.75rem', mt: 0.5 },
                }}
              />
            </ListItemButton>
          );
        })}
      </List>
    </Box>
  );
}
