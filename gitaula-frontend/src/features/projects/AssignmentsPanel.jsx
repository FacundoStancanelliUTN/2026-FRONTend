import { useState } from 'react';
import {
  Alert,
  Button,
  Chip,
  Divider,
  FormControlLabel,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import {
  useAssignmentPage,
  useSaveAssignment,
  usePublishAssignment,
  assignmentsApi,
} from './assignments.js';
import { invalidations } from '../../shared/api/queryKeys';
import { useDomainMutation } from '../../shared/api/useDomainMutation';
import { DeleteResourceButton } from '../../shared/ui/DeleteResourceButton.jsx';
import { RubricForm } from './RubricPanel.jsx';
import { calendarDate, shiftCalendarDate } from '../../shared/lib/domain';
import { PagePagination } from '../../shared/ui/PagePagination.jsx';
import { SearchForm } from '../../shared/ui/SearchForm.jsx';
import { usePagedSearch, useValidPage } from '../../shared/lib/usePagedSearch.js';
import { AssignmentPresentations } from './AssignmentPresentations.jsx';
import { QueryWarning } from '../../shared/ui/QueryWarning.jsx';
import { ErrorState } from '../../shared/ui/ErrorState.jsx';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
import { EmptyState } from '../../shared/ui/EmptyState.jsx';
import { FormDialog } from '../../shared/ui/FormDialog.jsx';
import { MutationError } from '../../shared/ui/MutationError.jsx';
import { useUnsavedChanges } from '../../shared/ui/UnsavedChanges.jsx';

export function AssignmentsPanel({
  projectId,
  isTeacher,
  teamFormationDeadline,
  rubricsOnly = false,
}) {
  const search = usePagedSearch(rubricsOnly ? 'rubricas' : 'entregas');
  const assignments = useAssignmentPage(projectId, search);
  useValidPage(assignments.data, search.page, search.setPage);
  const [editing, setEditing] = useState(null);
  const [dirty, setDirty] = useState(false);
  const [rubricEditing, setRubricEditing] = useState(null);
  const [rubricDirty, setRubricDirty] = useState(false);
  const saveRubric = useDomainMutation(
    (body) => assignmentsApi.saveRubric(rubricEditing.id, body),
    invalidations.rubric,
    'Rúbrica guardada.',
    () => {
      setRubricDirty(false);
      setRubricEditing(null);
    },
  );
  const save = useSaveAssignment(projectId, () => {
    markSaved();
    if (!editing?.id) search.search('');
    setDirty(false);
    setEditing(null);
  });
  const markSaved = useUnsavedChanges(Boolean(editing) && dirty && !save.isSuccess);
  const publish = usePublishAssignment();
  function edit(value) {
    save.reset();
    setDirty(false);
    setEditing(value);
  }
  if (assignments.isPending) return <LoadingState />;
  if (assignments.isError && (!assignments.data || [403, 404].includes(assignments.error?.status)))
    return <ErrorState error={assignments.error} retry={assignments.refetch} />;
  return (
    <Stack spacing={3}>
      <QueryWarning query={assignments} />
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
      >
        <Typography variant="h2">
          {rubricsOnly ? 'Rúbricas por entrega' : 'Entregas del trabajo práctico'}
        </Typography>
        {isTeacher && !rubricsOnly && (
          <Button variant="contained" onClick={() => edit({})}>
            Nueva entrega
          </Button>
        )}
      </Stack>
      <Typography color="text.secondary">
        {isTeacher
          ? 'Configurá cada entrega con su consigna, fecha y rúbrica. Guardala como borrador y publicala cuando los equipos puedan comenzar.'
          : 'Cada entrega tiene su propia consigna, fecha y rúbrica. Las correcciones se presentan en la misma entrega.'}
      </Typography>
      <SearchForm
        query={search.q}
        label={rubricsOnly ? 'Buscar rúbrica por entrega' : 'Buscar entrega del TP'}
        onSearch={search.search}
      />
      {!assignments.data.content.length && (
        <EmptyState
          title={
            search.q
              ? 'No encontramos entregas con esa búsqueda'
              : isTeacher
                ? 'Todavía no configuraste entregas'
                : 'Todavía no hay entregas publicadas'
          }
        >
          {search.q
            ? 'Probá con otro nombre o texto de la consigna.'
            : isTeacher
              ? 'Creá una nueva entrega para configurar su consigna y rúbrica.'
              : 'Las nuevas entregas aparecerán acá cuando el docente las publique.'}
        </EmptyState>
      )}
      {assignments.data.content.map((assignment) => (
        <Paper
          component="article"
          aria-label={assignment.title}
          key={assignment.id}
          variant="outlined"
          sx={{ p: { xs: 2, sm: 3 } }}
        >
          <Stack spacing={2}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' } }}
            >
              <Stack spacing={1} sx={{ alignItems: 'flex-start' }}>
                <Typography variant="h3">{assignment.title}</Typography>
                <Chip
                  size="small"
                  label={assignment.published ? 'Publicada' : 'Borrador · solo docentes'}
                  color={assignment.published ? 'success' : 'default'}
                />
              </Stack>
              {isTeacher && (
                <Stack direction="row" sx={{ gap: 1, flexWrap: 'wrap' }}>
                  {rubricsOnly ? (
                    <>
                      <Button
                        variant="outlined"
                        onClick={() => {
                          saveRubric.reset();
                          setRubricDirty(false);
                          setRubricEditing(assignment);
                        }}
                        aria-label={`${assignment.rubric ? 'Editar' : 'Crear'} rúbrica de ${assignment.title}`}
                      >
                        {assignment.rubric ? 'Editar rúbrica' : 'Crear rúbrica'}
                      </Button>
                      {assignment.rubric && !assignment.published && (
                        <DeleteResourceButton
                          label="Eliminar rúbrica"
                          title={`¿Eliminar la rúbrica de ${assignment.title}?`}
                          remove={() => assignmentsApi.removeRubric(assignment.id)}
                          invalidate={invalidations.rubric}
                        >
                          Se quitarán los criterios y puntajes del borrador. Podrás configurar una
                          nueva rúbrica antes de publicar.
                        </DeleteResourceButton>
                      )}
                    </>
                  ) : (
                    <>
                      <Button
                        variant="outlined"
                        onClick={() => edit(assignment)}
                        aria-label={`Configurar ${assignment.title}`}
                      >
                        Configurar entrega
                      </Button>
                      <DeleteResourceButton
                        label="Eliminar entrega"
                        title={`¿Eliminar ${assignment.title}?`}
                        remove={() => assignmentsApi.remove(assignment.id)}
                        invalidate={invalidations.assignment}
                      >
                        Se eliminarán la consigna, su rúbrica y las presentaciones, actividades y
                        evaluaciones de todos los equipos. Esta acción no se puede deshacer.
                      </DeleteResourceButton>
                    </>
                  )}
                  {!assignment.published && (
                    <Button
                      variant="contained"
                      disabled={
                        publish.isPending ||
                        publish.isUncertain ||
                        !assignment.rubric ||
                        !assignment.dueDate ||
                        Boolean(
                          teamFormationDeadline && assignment.dueDate <= teamFormationDeadline,
                        )
                      }
                      onClick={() => publish.mutate(assignment.id)}
                      aria-label={`Publicar ${assignment.title}`}
                    >
                      Publicar entrega
                    </Button>
                  )}
                </Stack>
              )}
            </Stack>
            <Typography color="text.secondary">
              Vencimiento: {calendarDate(assignment.dueDate)} (UTC) ·{' '}
              {assignment.allowLate
                ? 'Admite presentaciones tardías'
                : 'No admite presentaciones tardías'}
            </Typography>
            {!rubricsOnly && (
              <Typography sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
                {assignment.description}
              </Typography>
            )}
            <RubricSummary rubric={assignment.rubric} />
            {isTeacher &&
              teamFormationDeadline &&
              assignment.dueDate &&
              assignment.dueDate <= teamFormationDeadline && (
                <Alert severity="warning">
                  La fecha de entrega debe ser posterior al límite de conformación de equipos.
                  Corregí la fecha desde Configurar entrega.
                </Alert>
              )}
            {rubricsOnly && isTeacher && assignment.published && (
              <Typography variant="body2" color="text.secondary">
                Las entregas publicadas requieren una rúbrica. Podés editarla; las evaluaciones
                guardadas conservan sus criterios originales.
              </Typography>
            )}
            {!assignment.published && (!assignment.rubric || !assignment.dueDate) && (
              <Alert severity="info">
                Completá la fecha y la rúbrica para publicar esta entrega.
              </Alert>
            )}
            {!rubricsOnly && assignment.published && (
              <AssignmentPresentations assignment={assignment} isTeacher={isTeacher} />
            )}
          </Stack>
        </Paper>
      ))}
      <PagePagination
        result={assignments.data}
        page={search.page}
        size={search.size}
        onPageChange={search.setPage}
        onSizeChange={search.setSize}
        busy={assignments.isFetching}
        label={rubricsOnly ? 'Paginación de rúbricas del TP' : 'Paginación de entregas del TP'}
      />
      <MutationError mutation={publish} />
      <FormDialog
        open={Boolean(rubricEditing)}
        title={`${rubricEditing?.rubric ? 'Editar' : 'Crear'} rúbrica`}
        dirty={rubricDirty}
        busy={saveRubric.isPending}
        onClose={() => setRubricEditing(null)}
      >
        {rubricEditing && (
          <RubricForm
            value={assignments.data.content.find((a) => a.id === rubricEditing.id)?.rubric ?? null}
            save={saveRubric}
            onDirty={() => setRubricDirty(true)}
          />
        )}
      </FormDialog>
      <FormDialog
        open={Boolean(editing)}
        title={editing?.id ? 'Configurar entrega' : 'Nueva entrega'}
        dirty={dirty}
        busy={save.isPending}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <AssignmentForm
            key={editing.id ?? 'new'}
            value={editing}
            current={assignments.data.content.find((a) => a.id === editing.id)}
            save={save}
            teamFormationDeadline={teamFormationDeadline}
            onDirty={() => setDirty(true)}
          />
        )}
      </FormDialog>
    </Stack>
  );
}

export function RubricSummary({ rubric }) {
  return rubric ? (
    <Stack spacing={0.5}>
      <Typography fontWeight={600}>Rúbrica: {rubric.name}</Typography>
      {rubric.criteria.map((criterion) => (
        <Typography key={criterion.name} variant="body2">
          {criterion.name} · Máximo: {criterion.maxScore}
        </Typography>
      ))}
    </Stack>
  ) : (
    <Typography color="text.secondary">Rúbrica pendiente de configuración.</Typography>
  );
}

export function AssignmentForm({ value, current, save, onDirty, teamFormationDeadline }) {
  const [title, setTitle] = useState(value.title ?? '');
  const [description, setDescription] = useState(value.description ?? '');
  const [dueDate, setDueDate] = useState(value.dueDate ?? '');
  const [allowLate, setAllowLate] = useState(value.allowLate ?? false);
  const [name, setName] = useState(value.rubric?.name ?? '');
  const [criteria, setCriteria] = useState(value.rubric?.criteria ?? [{ name: '', maxScore: '' }]);
  const [validation, setValidation] = useState('');
  const invalidDate = Boolean(dueDate && teamFormationDeadline && dueDate <= teamFormationDeadline);
  const changedRemotely =
    value.id &&
    JSON.stringify(current && { ...current, deliveries: [] }) !==
      JSON.stringify({ ...value, deliveries: [] });
  function markDirty() {
    onDirty();
  }
  function criterion(index, field, next) {
    setCriteria((rows) => rows.map((row, i) => (i === index ? { ...row, [field]: next } : row)));
  }
  function submit(event) {
    event.preventDefault();
    if (invalidDate) return;
    const hasRubric = name.trim() || criteria.some((c) => c.name.trim() || String(c.maxScore));
    const names = criteria.map((c) => c.name.trim());
    if (!title.trim() || !description.trim()) {
      setValidation('Ingresá el nombre y la consigna.');
      return;
    }
    if (
      hasRubric &&
      (!name.trim() ||
        names.some((n) => !n) ||
        new Set(names).size !== names.length ||
        criteria.some((c) => !Number.isFinite(Number(c.maxScore)) || Number(c.maxScore) <= 0))
    ) {
      setValidation('Completá las rúbricas con nombres únicos y puntajes mayores que cero.');
      return;
    }
    if (value.published && (!hasRubric || !dueDate)) {
      setValidation('Una entrega publicada requiere fecha y rúbrica.');
      return;
    }
    if (!save.isPending && !changedRemotely)
      save.mutate({
        id: value.id,
        body: {
          title: title.trim(),
          description: description.trim(),
          dueDate: dueDate || null,
          allowLate,
          rubric: hasRubric
            ? {
                name: name.trim(),
                criteria: criteria.map((c) => ({
                  name: c.name.trim(),
                  maxScore: Number(c.maxScore),
                })),
              }
            : null,
        },
      });
  }
  return (
    <Stack component="form" onSubmit={submit} onChange={markDirty} spacing={2.5} sx={{ pt: 1 }}>
      {changedRemotely && (
        <Alert severity="warning">
          La configuración cambió en el servidor. Cerrá y volvé a abrir el formulario para cargar la
          versión actual.
        </Alert>
      )}
      <TextField
        label="Nombre de la entrega"
        required
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        slotProps={{ htmlInput: { maxLength: 255 } }}
      />
      <TextField
        label="Consigna"
        required
        multiline
        minRows={3}
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <TextField
        label="Fecha límite de entrega (UTC)"
        type="date"
        required={Boolean(value.published)}
        value={dueDate}
        error={invalidDate}
        helperText={
          invalidDate
            ? 'La fecha de entrega debe ser posterior al límite de conformación de equipos.'
            : teamFormationDeadline
              ? `Debe ser posterior al ${calendarDate(teamFormationDeadline)} (UTC).`
              : undefined
        }
        onChange={(e) => setDueDate(e.target.value)}
        slotProps={{
          inputLabel: { shrink: true },
          htmlInput: { min: shiftCalendarDate(teamFormationDeadline, 1) },
        }}
      />
      <FormControlLabel
        control={<Switch checked={allowLate} onChange={(e) => setAllowLate(e.target.checked)} />}
        label="Permitir presentaciones fuera de término"
      />
      <Divider />
      <Typography variant="h3">Rúbrica de esta entrega</Typography>
      <TextField
        label="Nombre de la rúbrica"
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      {criteria.map((c, index) => (
        <Stack key={index} spacing={1.5}>
          <TextField
            label={`Rúbrica ${index + 1}`}
            value={c.name}
            onChange={(e) => criterion(index, 'name', e.target.value)}
          />
          <TextField
            label="Puntaje máximo"
            type="number"
            value={c.maxScore}
            onChange={(e) => criterion(index, 'maxScore', e.target.value)}
            slotProps={{
              htmlInput: {
                min: 0.01,
                step: 0.01,
                'aria-label': `Puntaje máximo de la rúbrica ${index + 1}`,
              },
            }}
          />
          {criteria.length > 1 && (
            <Button
              onClick={() => {
                markDirty();
                setCriteria(criteria.filter((_, i) => i !== index));
              }}
            >
              Quitar rúbrica {index + 1}
            </Button>
          )}
        </Stack>
      ))}
      <Button
        onClick={() => {
          markDirty();
          setCriteria([...criteria, { name: '', maxScore: '' }]);
        }}
      >
        Agregar rúbrica
      </Button>
      <Typography variant="body2" color="text.secondary">
        Las evaluaciones guardadas conservan su rúbrica.{' '}
        {value.published
          ? 'Los cambios se aplicarán a las próximas evaluaciones de esta entrega.'
          : 'El borrador solo será visible para docentes hasta que lo publiques.'}
      </Typography>
      {validation && <Alert severity="error">{validation}</Alert>}
      <MutationError mutation={save} />
      <Button
        type="submit"
        variant="contained"
        disabled={save.isPending || save.isUncertain || Boolean(changedRemotely) || invalidDate}
      >
        {save.isPending ? 'Guardando…' : value.published ? 'Guardar cambios' : 'Guardar borrador'}
      </Button>
    </Stack>
  );
}
