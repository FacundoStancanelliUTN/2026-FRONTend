import { Box, Button, Stack, Typography } from '@mui/material';
import { Link } from 'react-router-dom';
import SearchOffIcon from '@mui/icons-material/SearchOff';
/** Shown for unknown routes and for resources that do not exist or are not accessible. */
export function NotFoundContent({ detail }) {
  return (
    <Box sx={{ display: 'grid', placeItems: 'center', py: { xs: 6, sm: 10 }, px: 2 }}>
      <Stack spacing={2} sx={{ alignItems: 'center', textAlign: 'center', maxWidth: 520 }}>
        <SearchOffIcon aria-hidden="true" sx={{ fontSize: 56, color: 'text.secondary' }} />
        <Typography
          aria-hidden="true"
          sx={{ fontSize: { xs: '3.5rem', sm: '4.5rem' }, fontWeight: 700, lineHeight: 1 }}
          color="primary"
        >
          404
        </Typography>
        <Typography variant="h1">No encontramos esta página</Typography>
        <Typography color="text.secondary">
          La dirección no existe o no tenés acceso a ella. Revisá el enlace o volvé al inicio.
        </Typography>
        {detail && (
          <Typography variant="body2" color="text.secondary">
            {detail}
          </Typography>
        )}
        <Button component={Link} to="/" variant="contained">
          Ir al inicio
        </Button>
      </Stack>
    </Box>
  );
}
