import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Button, Link, MenuItem, Stack, TextField, Typography } from '@mui/material';
import OpenInNewIcon from '@mui/icons-material/OpenInNew';
import { projectFormSchema } from './projectFormSchema';
import { fieldProps } from '../../shared/lib/form.js';
import { useUnsavedChanges } from '../../shared/ui/UnsavedChanges.jsx';
import { MutationError } from '../../shared/ui/MutationError.jsx';
import { calendarDate, shiftCalendarDate } from '../../shared/lib/domain';
const valuesOf = (value, githubOrganization) => ({
  projectName: value?.projectName ?? '',
  description: value?.description ?? '',
  templateOwner: githubOrganization ?? value?.templateOwner ?? '',
  templateRepo: value?.templateRepo ?? '',
  targetOrg: githubOrganization ?? value?.targetOrg ?? '',
  teamFormationMode: value?.teamFormationMode ?? 'MANUAL_TEACHER',
  teamFormationDeadline: value?.teamFormationDeadline ?? '',
  type: value?.type ?? 'GROUP',
});
export function ProjectForm({ value, mutation, onDirtyChange, githubOrganization }) {
  const form = useForm({
    resolver: zodResolver(projectFormSchema),
    defaultValues: valuesOf(value, githubOrganization),
  });
  const [snapshot, setSnapshot] = useState(() =>
    JSON.stringify(valuesOf(value, githubOrganization)),
  );
  const remoteChanged =
    Boolean(value) && snapshot !== JSON.stringify(valuesOf(value, githubOrganization));
  const clearDirty = useUnsavedChanges(form.formState.isDirty && !mutation.isSuccess);
  const dirty = form.formState.isDirty;
  // The containing dialog reads dirtiness from a native event callback, without resetting form data on refetch.
  function submit(values) {
    if (mutation.isPending) return;
    if (remoteChanged) return;
    if (value?.teamFormationDeadline && !values.teamFormationDeadline) {
      form.setError('teamFormationDeadline', {
        message: 'No se puede quitar una fecha ya guardada. Elegí otra fecha.',
      });
      return;
    }
    if (
      values.teamFormationDeadline &&
      value?.earliestAssignmentDueDate &&
      values.teamFormationDeadline >= value.earliestAssignmentDueDate
    ) {
      form.setError('teamFormationDeadline', {
        message: 'El límite de conformación de equipos debe ser anterior a todas las entregas.',
      });
      return;
    }
    if (
      values.type === 'INDIVIDUAL' &&
      value?.teams.some((team) => team.memberUserIds.length > 1)
    ) {
      form.setError('type', {
        message: 'Reasigná los equipos con varios integrantes antes de cambiar a individual.',
      });
      return;
    }
    const { templateOwner, targetOrg, ...project } = values;
    mutation.mutate(
      {
        ...project,
        ...(!githubOrganization ? { templateOwner, targetOrg } : {}),
        teamFormationDeadline: values.teamFormationDeadline || null,
      },
      { onSuccess: clearDirty },
    );
  }
  return (
    <Stack
      component="form"
      spacing={3}
      noValidate
      onSubmit={form.handleSubmit(submit)}
      onChange={() => onDirtyChange?.(true)}
    >
      {remoteChanged && (
        <Alert
          severity="warning"
          action={
            <Button
              onClick={() => {
                form.reset(valuesOf(value, githubOrganization));
                setSnapshot(JSON.stringify(valuesOf(value, githubOrganization)));
                onDirtyChange?.(false);
              }}
            >
              Cargar versión actual
            </Button>
          }
        >
          El TP cambió en el servidor. Conservamos tus datos. Revisá la versión actual antes de
          guardar.
        </Alert>
      )}
      <Typography variant="h2">Información</Typography>
      <TextField label="Título" {...fieldProps(form, 'projectName')} />
      <TextField label="Descripción" multiline minRows={3} {...fieldProps(form, 'description')} />
      <Typography variant="h2">Fechas y equipos</Typography>
      <Alert severity="info">
        Las fechas límite incluyen todo el día en UTC. La actividad se muestra en horario de
        Argentina.
      </Alert>
      <Alert severity="info">
        El TP se crea sin entregas. Configurá cada entrega con su fecha, consigna y rúbrica desde la
        sección Entregas del TP.
      </Alert>
      <Controller
        name="type"
        control={form.control}
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            select
            label="Tipo de TP"
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
          >
            <MenuItem value="GROUP">Grupal</MenuItem>
            <MenuItem value="INDIVIDUAL">Individual (un integrante por equipo)</MenuItem>
          </TextField>
        )}
      />
      <Controller
        name="teamFormationMode"
        control={form.control}
        render={({ field }) => (
          <TextField {...field} select label="Formación de equipos">
            <MenuItem value="MANUAL_TEACHER">Asignación docente</MenuItem>
            <MenuItem value="SELF_ORGANIZED_STUDENTS">Autoorganización de alumnos</MenuItem>
          </TextField>
        )}
      />
      <TextField
        label="Fecha límite de equipos (UTC)"
        type="date"
        {...fieldProps(form, 'teamFormationDeadline')}
        helperText={
          form.formState.errors.teamFormationDeadline?.message ||
          (value?.earliestAssignmentDueDate
            ? `Debe ser anterior al ${calendarDate(value.earliestAssignmentDueDate)} (UTC), primer vencimiento de entrega.`
            : undefined)
        }
        slotProps={{
          inputLabel: { shrink: true },
          htmlInput: { max: shiftCalendarDate(value?.earliestAssignmentDueDate, -1) },
        }}
      />
      <Typography variant="h2">GitHub</Typography>
      {githubOrganization ? (
        <Typography color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
          Organización de la comisión: {githubOrganization}. Se usará para el template y los
          repositorios de los equipos.
        </Typography>
      ) : (
        <TextField label="Owner del template" {...fieldProps(form, 'templateOwner')} />
      )}
      <TextField label="Repositorio template" {...fieldProps(form, 'templateRepo')} />
      {!value && githubOrganization && (
        <Alert severity="info">
          <Stack spacing={1.5} sx={{ alignItems: 'flex-start' }}>
            <Typography variant="body2">
              Creá el repositorio en {githubOrganization}. Después, en Settings → General, activá
              Template repository y asegurate de que la App de GitAula tenga acceso al repositorio.
              Volvé a este formulario y completá su nombre en Repositorio template.
            </Typography>
            <Button
              component="a"
              href={`https://github.com/new?owner=${encodeURIComponent(githubOrganization)}`}
              target="_blank"
              rel="noopener noreferrer"
              variant="outlined"
              endIcon={<OpenInNewIcon />}
              sx={{ overflowWrap: 'anywhere' }}
            >
              Crear repositorio en {githubOrganization}
            </Button>
            <Link
              href="https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-template-repository"
              target="_blank"
              rel="noopener noreferrer"
              variant="body2"
            >
              Guía para convertir el repositorio en template (GitHub)
            </Link>
          </Stack>
        </Alert>
      )}
      {!githubOrganization && (
        <TextField label="Organización destino" {...fieldProps(form, 'targetOrg')} />
      )}
      <MutationError mutation={mutation} />
      <Button
        type="submit"
        variant="contained"
        disabled={
          mutation.isPending || mutation.isUncertain || remoteChanged || (Boolean(value) && !dirty)
        }
      >
        {mutation.isPending ? 'Guardando…' : 'Guardar TP'}
      </Button>
    </Stack>
  );
}
