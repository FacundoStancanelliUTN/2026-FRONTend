import { Alert, AlertTitle, Button, Link, Stack, Typography } from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';

export function OrganizationCreationNotice() {
  return (
    <Alert severity="info">
      <AlertTitle>Organización de GitHub para tu cursada</AlertTitle>
      <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
        <Typography variant="body2">
          Podés usar una organización de la que seas propietario o crear una nueva. Después, instalá
          la App de GitAula en esa organización y usá la misma cuenta de GitHub para crear la
          comisión.
        </Typography>
        <Button
          component="a"
          href="https://github.com/organizations/plan"
          target="_blank"
          rel="noopener noreferrer"
          variant="outlined"
          size="small"
          endIcon={<OpenInNewIcon />}
        >
          Crear organización en GitHub
        </Button>
        <Link
          href="https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/creating-a-new-organization-from-scratch"
          target="_blank"
          rel="noopener noreferrer"
          variant="body2"
        >
          Guía de GitHub para crear una organización
        </Link>
      </Stack>
    </Alert>
  );
}
