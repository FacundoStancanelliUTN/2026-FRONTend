import { Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
export function SectionTabs({ label, sections, value, onChange, id }) {
  return (
    <Paper variant="outlined" sx={{ overflow: 'hidden' }}>
      <Tabs
        value={value}
        onChange={(_, next) => onChange(next)}
        aria-label={label}
        variant="fullWidth"
        sx={{
          '& .MuiTabs-list': {
            display: { xs: 'grid', sm: 'flex' },
            gridTemplateColumns: `repeat(${sections.length === 4 ? 2 : sections.length}, minmax(0, 1fr))`,
          },
          '& .MuiTabs-indicator': { display: { xs: 'none', sm: 'block' } },
        }}
      >
        {sections.map(({ key, title, description }) => (
          <Tab
            key={key}
            value={key}
            aria-label={title}
            id={`${id}-tab-${key}`}
            aria-controls={`${id}-panel-${key}`}
            sx={{
              alignItems: { xs: 'center', sm: 'flex-start' },
              textAlign: { xs: 'center', sm: 'left' },
              minWidth: 0,
              px: { xs: 1, sm: 2.5 },
              py: 2,
              '&.Mui-selected': { bgcolor: 'action.selected' },
            }}
            label={
              <Stack spacing={0.5}>
                <Typography
                  component="span"
                  sx={{ fontWeight: 600, fontSize: { xs: '0.875rem', sm: '1rem' } }}
                >
                  {title}
                </Typography>
                <Typography
                  component="span"
                  variant="caption"
                  color="text.secondary"
                  sx={{ display: { xs: 'none', sm: 'block' } }}
                >
                  {description}
                </Typography>
              </Stack>
            }
          />
        ))}
      </Tabs>
    </Paper>
  );
}
