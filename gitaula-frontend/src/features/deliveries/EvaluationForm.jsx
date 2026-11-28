import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormLabel,
  Paper,
  Radio,
  RadioGroup,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { MutationError } from '../../shared/ui/MutationError.jsx';
import { useUnsavedChanges } from '../../shared/ui/UnsavedChanges.jsx';

const resolutions = { APPROVED: 'Aprobar entrega', CHANGES_REQUESTED: 'Solicitar cambios' };
// Compare editable content, independent of timestamps, totals and JSON property order.
const signature = (rubric, value) =>
  JSON.stringify({
    rubric: [rubric.name, rubric.criteria.map((c) => [c.name, Number(c.maxScore)])],
    feedback: value?.feedback ?? '',
    resolution: value?.resolution ?? '',
    scores: (value?.scores ?? []).map((s) => [s.criterion, Number(s.score)]).sort(),
  });
const draftFrom = (rubric, value, allowedResolutions) => ({
  rubric,
  feedback: value?.feedback ?? '',
  scores: Object.fromEntries(value?.scores?.map((s) => [s.criterion, s.score]) ?? []),
  resolution: allowedResolutions.includes(value?.resolution)
    ? value.resolution
    : allowedResolutions.length === 1
      ? allowedResolutions[0]
      : '',
  baseline: signature(rubric, value),
  ignoredRemote: null,
  dirty: false,
});
export function EvaluationForm({ rubric, value, allowedResolutions, mutation }) {
  const [draft, setDraft] = useState(() => draftFrom(rubric, value, allowedResolutions));
  const [validation, setValidation] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const remoteKey = signature(rubric, value);
  const remoteChanged = draft.baseline !== remoteKey && draft.ignoredRemote !== remoteKey;
  useUnsavedChanges(draft.dirty && !saved);

  useEffect(() => {
    if (mutation.isPending || remoteKey === draft.ignoredRemote) return;
    if (remoteKey === draft.baseline) {
      if (draft.ignoredRemote) setDraft((previous) => ({ ...previous, ignoredRemote: null }));
    } else if (!draft.dirty) {
      setDraft(draftFrom(rubric, value, allowedResolutions));
    }
  }, [remoteKey, rubric, value, allowedResolutions, mutation.isPending, draft]);

  function edit(field, nextValue) {
    setDraft((previous) => ({ ...previous, [field]: nextValue, dirty: true }));
  }
  function resolveConflict(keepDraft) {
    const next = draftFrom(rubric, value, allowedResolutions);
    setDraft(
      keepDraft
        ? {
            ...next,
            feedback: draft.feedback,
            scores: Object.fromEntries(
              rubric.criteria.map((c) => [c.name, draft.scores[c.name] ?? '']),
            ),
            resolution: allowedResolutions.includes(draft.resolution)
              ? draft.resolution
              : next.resolution,
            dirty: true,
          }
        : next,
    );
    setReviewOpen(false);
    setValidation('');
  }
  async function submit(event) {
    event.preventDefault();
    if (saved || mutation.isPending || mutation.isUncertain || remoteChanged) return;
    if (!allowedResolutions.includes(draft.resolution)) {
      setValidation('Elegí el resultado de la revisión.');
      return;
    }
    if (
      !draft.feedback.trim() ||
      draft.rubric.criteria.some(
        (c) =>
          draft.scores[c.name] === undefined ||
          String(draft.scores[c.name]).trim() === '' ||
          !Number.isFinite(Number(draft.scores[c.name])) ||
          Number(draft.scores[c.name]) < 0 ||
          Number(draft.scores[c.name]) > c.maxScore,
      )
    ) {
      setValidation(
        'Completá la devolución y todos los puntajes entre cero y el máximo de cada criterio.',
      );
      return;
    }
    try {
      const saved = await mutation.mutateAsync({
        feedback: draft.feedback.trim(),
        resolution: draft.resolution,
        scores: draft.rubric.criteria.map((c) => ({
          criterion: c.name,
          score: Number(draft.scores[c.name]),
        })),
      });
      setSaved(true);
      // Acknowledge our response even if the invalidated query has not rendered yet.
      setDraft({ ...draftFrom(saved.rubric, saved, allowedResolutions), ignoredRemote: remoteKey });
      setValidation('');
    } catch {
      /* The mutation displays its error; preserve the complete draft. */
    }
  }
  const validResolution = allowedResolutions.includes(draft.resolution);
  if (saved || allowedResolutions.length === 0)
    return <Alert severity="info">La evaluación ya está guardada y no se puede modificar.</Alert>;
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 3 } }}>
      <Stack component="form" spacing={3} onSubmit={submit}>
        <Stack spacing={1}>
          <Typography variant="h3">
            {value ? 'Evaluar nueva presentación' : 'Evaluar entrega'}
          </Typography>
          <Typography color="text.secondary">
            Cargá los puntajes, la devolución y el resultado. Se guardan juntos al confirmar.
          </Typography>
        </Stack>
        {remoteChanged && draft.dirty && !mutation.isPending && (
          <Alert
            severity="warning"
            action={<Button onClick={() => setReviewOpen(true)}>Revisar cambios</Button>}
          >
            {signature(rubric, null) !== signature(draft.rubric, null)
              ? 'Cambió la rúbrica de esta entrega.'
              : 'Se guardó otra evaluación para esta entrega.'}{' '}
            Tu borrador sigue intacto. Revisá los cambios para continuar.
          </Alert>
        )}
        {draft.rubric.criteria.map((criterion) => (
          <TextField
            key={criterion.name}
            label={`${criterion.name} (máximo ${criterion.maxScore})`}
            type="number"
            required
            disabled={mutation.isPending}
            slotProps={{ htmlInput: { min: 0, max: criterion.maxScore, step: 0.01 } }}
            value={draft.scores[criterion.name] ?? ''}
            onChange={(event) =>
              edit('scores', { ...draft.scores, [criterion.name]: event.target.value })
            }
          />
        ))}
        <TextField
          label="Devolución general"
          multiline
          minRows={3}
          required
          disabled={mutation.isPending}
          value={draft.feedback}
          onChange={(event) => edit('feedback', event.target.value)}
        />
        <FormControl disabled={mutation.isPending} required>
          <FormLabel id="evaluation-resolution">Resultado de la revisión</FormLabel>
          <RadioGroup
            aria-labelledby="evaluation-resolution"
            value={draft.resolution}
            onChange={(event) => edit('resolution', event.target.value)}
          >
            {Object.entries(resolutions).map(([resolution, text]) => (
              <FormControlLabel
                key={resolution}
                value={resolution}
                control={<Radio />}
                label={text}
                disabled={!allowedResolutions.includes(resolution)}
              />
            ))}
          </RadioGroup>
          <Typography variant="body2" color="text.secondary">
            El equipo verá los puntajes y la devolución junto con este resultado.
          </Typography>
        </FormControl>
        {validation && <Alert severity="error">{validation}</Alert>}
        <MutationError mutation={mutation} />
        <Button
          type="submit"
          variant="contained"
          disabled={mutation.isPending || mutation.isUncertain || remoteChanged || !validResolution}
        >
          {mutation.isPending
            ? 'Guardando evaluación y resultado…'
            : draft.resolution === 'APPROVED'
              ? 'Guardar evaluación y aprobar'
              : draft.resolution === 'CHANGES_REQUESTED'
                ? 'Guardar evaluación y solicitar cambios'
                : 'Elegí un resultado para guardar'}
        </Button>
      </Stack>
      <Dialog open={reviewOpen} onClose={() => setReviewOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle>Revisar cambios antes de guardar</DialogTitle>
        <DialogContent>
          <Stack spacing={2}>
            <Typography>Rúbrica actual: {rubric.name}</Typography>
            {rubric.criteria.map((c) => (
              <Typography key={c.name}>
                {c.name}: máximo {c.maxScore}
              </Typography>
            ))}
            <Typography fontWeight={600}>Evaluación guardada</Typography>
            {value ? (
              <>
                <Typography>
                  {value.resolution ? resolutions[value.resolution] : 'Sin resultado registrado'} ·
                  Puntaje: {value.total}
                </Typography>
                <Typography sx={{ whiteSpace: 'pre-wrap' }}>{value.feedback}</Typography>
                {value.scores.map((s) => (
                  <Typography key={s.criterion}>
                    {s.criterion}: {s.score}
                  </Typography>
                ))}
              </>
            ) : (
              <Typography>Todavía no hay una evaluación guardada.</Typography>
            )}
            <Alert severity="info">
              Conservar el borrador mantiene tu devolución y los puntajes de los criterios que
              siguen existiendo. Revisá los máximos y completá los criterios nuevos. Usar los datos
              guardados reemplaza tu borrador.
            </Alert>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
          <Button onClick={() => setReviewOpen(false)}>Volver</Button>
          <Button onClick={() => resolveConflict(false)}>Usar datos guardados</Button>
          <Button variant="contained" onClick={() => resolveConflict(true)}>
            Conservar mi borrador
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
