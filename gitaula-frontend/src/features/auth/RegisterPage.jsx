import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Alert, Avatar, Box, Button, Paper, Stack, TextField, Typography } from '@mui/material';
import { useAuth } from './AuthProvider';
import { authApi } from './api.js';
import { asRole, roleLabel } from './roles.js';
import { internalPath } from '../../shared/lib/domain';
import { fieldProps } from '../../shared/lib/form.js';
import { LoadingState } from '../../shared/ui/LoadingState.jsx';
const schema = z.object({
  name: z.string().trim().min(1, 'Ingresá tu nombre y apellido').max(255, 'Máximo 255 caracteres'),
  email: z.union([
    z.literal(''),
    z.string().trim().email('Ingresá un email válido').max(320, 'Máximo 320 caracteres'),
  ]),
});
/** Primer ingreso con un rol: completa los datos y registra ese rol en la cuenta. */
export function RegisterPage() {
  const { user, status, establish, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const from = internalPath(location.state?.from);
  const [error, setError] = useState(null);
  const form = useForm({
    resolver: zodResolver(schema),
    values: { name: user?.name ?? '', email: user?.email ?? '' },
    resetOptions: { keepDirtyValues: true },
  });
  if (status === 'checking') return <LoadingState fullPage label="Comprobando sesión…" />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.registered) return <Navigate to={from} replace />;
  const role = roleLabel(user.role).toLowerCase();
  const submit = form.handleSubmit(async (values) => {
    setError(null);
    try {
      await establish(await authApi.register(values));
      navigate(from, { replace: true });
    } catch (failure) {
      setError(failure);
    }
  });
  async function cancel() {
    if (await logout()) navigate('/login', { replace: true });
  }
  return (
    <Box component="main" sx={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', p: 2 }}>
      <Paper variant="outlined" sx={{ width: '100%', maxWidth: 520, p: { xs: 3, sm: 5 } }}>
        <Stack component="form" spacing={3} noValidate onSubmit={submit}>
          <Typography variant="overline" color="primary">
            Registro {asRole(user.role)}
          </Typography>
          <Typography variant="h1">Completá tu registro</Typography>
          <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
            <Avatar src={user.avatarUrl ?? undefined} alt="" sx={{ width: 40, height: 40 }}>
              {user.githubLogin.slice(0, 2).toUpperCase()}
            </Avatar>
            <Typography color="text.secondary">
              Es tu primer ingreso {asRole(user.role)} con la cuenta de GitHub{' '}
              <strong>@{user.githubLogin}</strong>.
            </Typography>
          </Stack>
          <TextField
            label="Nombre y apellido"
            autoComplete="name"
            required
            {...fieldProps(form, 'name')}
          />
          <TextField
            label="Email (opcional)"
            type="email"
            autoComplete="email"
            {...fieldProps(form, 'email')}
          />
          {error && (
            <Alert severity="error">{error.message || 'No pudimos completar el registro.'}</Alert>
          )}
          <Stack direction={{ xs: 'column-reverse', sm: 'row' }} spacing={1.5}>
            <Button onClick={cancel} disabled={form.formState.isSubmitting}>
              Cancelar
            </Button>
            <Box sx={{ flex: 1 }} />
            <Button type="submit" variant="contained" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? 'Registrando…' : `Registrarme como ${role}`}
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}
