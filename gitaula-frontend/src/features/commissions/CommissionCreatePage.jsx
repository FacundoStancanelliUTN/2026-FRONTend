import { useWorkView } from '../work-view/WorkViewProvider';
import { useMarkChangesSaved } from '../../shared/ui/UnsavedChanges.jsx';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  AlertTitle,
  Button,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { useCreateCommission } from './hooks.js';
import { useCurrentUser } from '../auth/useCurrentUser.js';
import { PageHeader } from '../../shared/ui/PageHeader.jsx';
import { fieldProps } from '../../shared/lib/form.js';
import { useUnsavedChanges } from '../../shared/ui/UnsavedChanges.jsx';
import { MutationError } from '../../shared/ui/MutationError.jsx';
import { OrganizationCreationNotice } from './OrganizationCreationNotice.jsx';
import { NotFoundContent } from '../../shared/ui/NotFoundContent.jsx';
const defaultInstallationUrl =
  'https://github.com/apps/gitaula-grupo-12-dev/installations/select_target';
const schema = z.object({
  subjectName: z.string().trim().min(2, 'Ingresá el nombre de la materia.'),
  subjectCode: z.string().trim().min(2, 'Ingresá el código.'),
  commissionName: z.string().trim().min(1, 'Ingresá el nombre de la comisión.'),
  year: z.coerce.number().int().min(2020, 'Ingresá un año válido.').max(2100),
  term: z.enum(['FIRST_TERM', 'SECOND_TERM', 'ANNUAL']),
  githubOrganization: z
    .string()
    .trim()
    .min(1, 'Ingresá la organización de GitHub.')
    .regex(
      /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/,
      'Ingresá sólo el nombre de la organización, sin URL.',
    ),
});
const installationErrorSchema = z.object({
  code: z.literal('GITHUB_APP_NOT_INSTALLED'),
  installationUrl: z
    .string()
    .regex(
      /^https:\/\/github\.com\/apps\/[A-Za-z0-9][A-Za-z0-9-]*\/installations\/(?:new|select_target)$/,
    ),
});
export function CommissionCreatePage() {
  const navigate = useNavigate();
  const view = useWorkView();
  const markSaved = useMarkChangesSaved();
  const user = useCurrentUser();
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      subjectName: '',
      subjectCode: '',
      commissionName: '',
      githubOrganization: '',
      year: new Date().getFullYear(),
      term: 'FIRST_TERM',
    },
  });
  const create = useCreateCommission(() => {
    markSaved();
    form.reset(form.getValues());
    navigate('/comisiones');
  });
  useUnsavedChanges(form.formState.isDirty && !create.isSuccess);
  const installationError = installationErrorSchema.safeParse(create.error?.details);
  const installationUrl =
    create.isError && installationError.success
      ? installationError.data.installationUrl
      : defaultInstallationUrl;
  // Sólo una sesión docente puede crear comisiones; el backend también lo exige.
  if (view?.role !== 'TEACHER') return <NotFoundContent />;
  return (
    <>
      <PageHeader eyebrow="NUEVA COMISIÓN" title="Creá un espacio para tu cursada">
        Quedarás inscripto como docente de esta comisión.
      </PageHeader>
      <Paper variant="outlined" sx={{ maxWidth: 760, p: 3 }}>
        <Stack
          component="form"
          spacing={3}
          onSubmit={form.handleSubmit((values) => {
            if (!create.isPending) create.mutate(values);
          })}
          noValidate
        >
          <TextField
            label="Nombre de la materia"
            {...fieldProps(form, 'subjectName')}
            autoComplete="off"
          />
          <TextField
            label="Código de materia"
            {...fieldProps(form, 'subjectCode')}
            autoComplete="off"
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField label="Comisión" {...fieldProps(form, 'commissionName')} />
            <TextField label="Año" type="number" {...fieldProps(form, 'year')} />
          </Stack>
          <TextField select label="Período" defaultValue="FIRST_TERM" {...fieldProps(form, 'term')}>
            <MenuItem value="FIRST_TERM">Primer cuatrimestre</MenuItem>
            <MenuItem value="SECOND_TERM">Segundo cuatrimestre</MenuItem>
            <MenuItem value="ANNUAL">Anual</MenuItem>
          </TextField>
          <OrganizationCreationNotice />
          <Alert severity="info">
            <AlertTitle>Instalación de GitAula obligatoria</AlertTitle>
            <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
              <Typography variant="body2">
                Debés instalar GitAula en la organización antes de crear la comisión. Si aún no lo
                hiciste, un propietario debe instalarla y aprobar los permisos solicitados. Iniciar
                sesión con GitHub no instala la app en la organización.
              </Typography>
              <Button
                component="a"
                href={installationUrl}
                target="_blank"
                rel="noopener noreferrer"
                variant="outlined"
                endIcon={<OpenInNewIcon />}
              >
                Instalar GitAula en GitHub
              </Button>
              <Typography variant="body2">
                Elegí la organización de tu cursada. Después de instalar la app, volvé a esta
                pestaña para crear la comisión. Tus datos se conservan.
              </Typography>
            </Stack>
          </Alert>
          <TextField
            label="Organización de GitHub"
            {...fieldProps(form, 'githubOrganization')}
            placeholder="mi-universidad"
            autoComplete="off"
            helperText={
              form.formState.errors.githubOrganization?.message ||
              'Ingresá el nombre, sin URL. Debés ser propietario de esa organización.'
            }
          />
          <MutationError mutation={create} />
          {create.isError && installationError.success && (
            <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
              <Typography variant="body2">
                En GitHub, elegí la organización que querés vincular. Después de instalar la app,
                volvé a esta pestaña y reintentá crear la comisión. Tus datos se conservan.
              </Typography>
            </Stack>
          )}
          <Button
            type="submit"
            variant="contained"
            disabled={create.isPending || create.isUncertain || !user?.userId}
          >
            {create.isPending ? 'Creando…' : 'Crear comisión'}
          </Button>
        </Stack>
      </Paper>
    </>
  );
}
