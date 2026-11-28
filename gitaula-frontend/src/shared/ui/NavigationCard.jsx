import { Link } from 'react-router-dom';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
export function NavigationCard({ title, children, to, action, icon: Icon }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, display: 'flex', minWidth: 0 }}>
      <Stack spacing={1.5} sx={{ width: '100%', alignItems: 'flex-start' }}>
        {Icon && (
          <Box sx={{ color: 'primary.main' }}>
            <Icon />
          </Box>
        )}
        <Typography variant="h3">{title}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ flex: 1 }}>
          {children}
        </Typography>
        <Button component={Link} to={to} variant="outlined" endIcon={<ArrowForwardIcon />}>
          {action}
        </Button>
      </Stack>
    </Paper>
  );
}
