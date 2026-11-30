import { Alert, AlertTitle, Button, Stack, Typography } from '@mui/material';

export function OrganizationMembershipNotice({ isTeacher = false, githubOrganization }) {
  const organization = githubOrganization
    ? `la organización ${githubOrganization} en GitHub`
    : 'la organización de GitHub de la comisión';

  return (
    <Alert severity="info">
      <AlertTitle>
        {isTeacher ? 'Antes de agregar participantes' : 'Aceptá la invitación a la organización'}
      </AlertTitle>
      <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
        <Typography variant="body2">
          {isTeacher
            ? githubOrganization
              ? `Los participantes deben ser miembros de ${organization}. Primero invitalos y pediles que acepten la invitación que reciben por correo de GitHub; una invitación pendiente no alcanza para incorporar alumnos a la comisión.`
              : 'Si la comisión usa una organización de GitHub, los participantes deben ser miembros y aceptar primero la invitación que reciben por correo. Una invitación pendiente no alcanza para incorporar alumnos a la comisión.'
            : `Para que un docente pueda agregarte como alumno, primero debés pertenecer a ${organization}. Revisá tu correo y aceptá la invitación de GitHub con la misma cuenta que usás en GitAula. Si todavía no la recibiste, pedile al docente que te invite.`}
        </Typography>
        <Typography variant="body2">
          {isTeacher
            ? 'Además, cada participante debe haber iniciado sesión en GitAula al menos una vez.'
            : 'Después de aceptarla, avisale al docente para que te incorpore a la comisión.'}
        </Typography>
        {isTeacher && githubOrganization && (
          <>
            <Button
              component="a"
              href={`https://github.com/orgs/${encodeURIComponent(githubOrganization)}/people`}
              target="_blank"
              rel="noopener noreferrer"
              variant="outlined"
              size="small"
            >
              Invitar participantes en GitHub
            </Button>
            <Typography variant="body2">
              En GitHub, elegí «Invite member». Si no tenés permisos para invitar, pedile a un
              propietario de la organización que lo haga.
            </Typography>
          </>
        )}
      </Stack>
    </Alert>
  );
}
