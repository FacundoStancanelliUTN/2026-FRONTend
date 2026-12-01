import { Box, Button, Container, Paper, Stack, Typography } from '@mui/material';
import GitHubIcon from '@mui/icons-material/GitHub';
import SchoolOutlinedIcon from '@mui/icons-material/SchoolOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined';
import FactCheckOutlinedIcon from '@mui/icons-material/FactCheckOutlined';
import NotificationsOutlinedIcon from '@mui/icons-material/NotificationsOutlined';
import InsightsOutlinedIcon from '@mui/icons-material/InsightsOutlined';
import { PublicLayout, startGithubLogin } from '../../app/layout/PublicLayout.jsx';
const features = [
  {
    icon: SchoolOutlinedIcon,
    title: 'Comisiones',
    text: 'Cada comisión se conecta con una organización de GitHub y reúne a docentes y alumnos.',
  },
  {
    icon: AssignmentOutlinedIcon,
    title: 'Trabajos prácticos',
    text: 'Publicá consignas con fechas, rúbricas y un repositorio template para cada TP.',
  },
  {
    icon: GroupsOutlinedIcon,
    title: 'Equipos',
    text: 'Los alumnos arman sus equipos y, al confirmarse, cada uno recibe su repositorio.',
  },
  {
    icon: FactCheckOutlinedIcon,
    title: 'Entregas y evaluación',
    text: 'Seguí cada entrega desde el repositorio hasta la revisión, con devolución y puntaje.',
  },
  {
    icon: InsightsOutlinedIcon,
    title: 'Actividad del repositorio',
    text: 'Consultá la actividad y las métricas de cada equipo sin salir de la cursada.',
  },
  {
    icon: NotificationsOutlinedIcon,
    title: 'Notificaciones',
    text: 'Enterate de nuevas entregas, revisiones y cambios en tus comisiones.',
  },
];
const steps = [
  [
    'Elegí tu rol',
    'Ingresá con GitHub como alumno o como docente. La primera vez completás un registro corto.',
  ],
  ['Sumate a tu comisión', 'Los docentes crean la comisión y suman a los alumnos.'],
  ['Trabajá y entregá', 'Cada equipo trabaja en su repositorio y marca la entrega para revisión.'],
];
export function LandingPage() {
  return (
    <PublicLayout>
      <Box
        component="section"
        aria-labelledby="landing-title"
        sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'background.paper' }}
      >
        <Container maxWidth="lg" sx={{ py: { xs: 8, md: 12 } }}>
          <Stack spacing={3} sx={{ maxWidth: 680 }}>
            <Typography variant="overline" color="primary">
              GitAula
            </Typography>
            <Typography
              id="landing-title"
              variant="h1"
              sx={{ fontSize: { xs: '2.25rem', md: '3rem' }, lineHeight: 1.15 }}
            >
              Tu cursada, conectada a GitHub.
            </Typography>
            <Typography variant="h3" component="p" color="text.secondary" sx={{ fontWeight: 400 }}>
              Organizá comisiones, trabajos prácticos, equipos y entregas en un solo lugar. Cada
              equipo trabaja en su repositorio y el docente revisa desde GitAula.
            </Typography>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <Button
                variant="contained"
                size="large"
                startIcon={<GitHubIcon />}
                onClick={() => startGithubLogin('STUDENT')}
              >
                Ingresar como alumno
              </Button>
              <Button
                variant="outlined"
                size="large"
                startIcon={<GitHubIcon />}
                onClick={() => startGithubLogin('TEACHER')}
              >
                Ingresar como docente
              </Button>
              <Button variant="text" size="large" href="#como-funciona">
                Cómo funciona
              </Button>
            </Stack>
          </Stack>
        </Container>
      </Box>
      <Container maxWidth="lg" component="section" aria-labelledby="features-title" sx={{ py: 8 }}>
        <Typography id="features-title" variant="h2" sx={{ mb: 3 }}>
          Todo lo que necesita la cursada
        </Typography>
        <Box
          sx={{
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr', md: 'repeat(3, 1fr)' },
          }}
        >
          {features.map(({ icon: Icon, title, text }) => (
            <Paper key={title} variant="outlined" sx={{ p: 3 }}>
              <Stack spacing={1.5}>
                <Icon color="primary" aria-hidden="true" />
                <Typography variant="h3" component="h3">
                  {title}
                </Typography>
                <Typography color="text.secondary">{text}</Typography>
              </Stack>
            </Paper>
          ))}
        </Box>
      </Container>
      <Container
        maxWidth="lg"
        component="section"
        id="como-funciona"
        aria-labelledby="steps-title"
        sx={{ pb: 10, scrollMarginTop: 80 }}
      >
        <Typography id="steps-title" variant="h2" sx={{ mb: 3 }}>
          Cómo funciona
        </Typography>
        <Box
          component="ol"
          sx={{
            listStyle: 'none',
            p: 0,
            m: 0,
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', md: 'repeat(3, 1fr)' },
          }}
        >
          {steps.map(([title, text], index) => (
            <Stack component="li" key={title} direction="row" spacing={2}>
              <Box
                aria-hidden="true"
                sx={{
                  flexShrink: 0,
                  width: 36,
                  height: 36,
                  borderRadius: '50%',
                  display: 'grid',
                  placeItems: 'center',
                  bgcolor: 'primary.main',
                  color: 'primary.contrastText',
                  fontWeight: 700,
                }}
              >
                {index + 1}
              </Box>
              <Stack spacing={0.5}>
                <Typography variant="h3" component="h3">
                  {title}
                </Typography>
                <Typography color="text.secondary">{text}</Typography>
              </Stack>
            </Stack>
          ))}
        </Box>
      </Container>
    </PublicLayout>
  );
}
