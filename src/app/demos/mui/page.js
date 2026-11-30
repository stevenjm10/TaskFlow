'use client';
// Material UI demonstration module: shows real project progress (from /api/public/stats)
// and lets you switch between the default MUI theme and a theme customized with
// the TaskFlow design tokens, to evaluate how far MUI can be customized.
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { Alert, Box, Card, CardContent, Chip, Container, CssBaseline, FormControlLabel, LinearProgress, Stack, Switch, ThemeProvider, Typography, createTheme } from '@mui/material';
import { api } from '@/lib/api-client';

const statusColor = { active: 'primary', completed: 'success', on_hold: 'warning', planned: 'default' };

function buildTheme(custom) {
  if (!custom) return createTheme();
  return createTheme({
    palette: { primary: { main: '#2753d8' }, success: { main: '#15803d' }, warning: { main: '#b45309' }, background: { default: '#f8fafc' } },
    shape: { borderRadius: 12 },
    typography: { fontFamily: 'ui-sans-serif, system-ui, "Segoe UI", Roboto, sans-serif', h4: { fontWeight: 700 } },
    components: {
      MuiCard: { defaultProps: { elevation: 0 }, styleOverrides: { root: { border: '1px solid #e2e8f0' } } },
      MuiChip: { styleOverrides: { root: { fontWeight: 600, textTransform: 'capitalize' } } },
      MuiLinearProgress: { styleOverrides: { root: { height: 8, borderRadius: 4 } } },
    },
  });
}

export default function MuiDemo() {
  const [custom, setCustom] = useState(true);
  const theme = useMemo(() => buildTheme(custom), [custom]);
  const stats = useQuery({ queryKey: ['public-stats'], queryFn: () => api('/api/public/stats') });

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Container maxWidth="md" sx={{ py: 4 }}>
        <Typography variant="body2" sx={{ mb: 2 }}><Link href="/about">← Back to TaskFlow</Link></Typography>
        <Typography variant="h4" component="h1" gutterBottom>Material UI demo</Typography>
        <FormControlLabel
          control={<Switch checked={custom} onChange={(e) => setCustom(e.target.checked)} />}
          label={custom ? 'Customized theme (TaskFlow tokens)' : 'Default Material theme'}
        />
        {stats.isPending && <LinearProgress sx={{ my: 2 }} aria-label="Loading projects" />}
        {stats.isError && <Alert severity="error" sx={{ my: 2 }}>{stats.error.message}</Alert>}
        <Stack spacing={2} sx={{ mt: 2 }}>
          {stats.data?.projects.map((p) => (
            <Card key={p.name}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                  <Typography variant="h6" component="h2">{p.name}</Typography>
                  <Chip label={p.status.replace('_', ' ')} color={statusColor[p.status]} size="small" />
                </Box>
                <LinearProgress variant="determinate" value={p.progress} sx={{ mt: 2 }} aria-label={`${p.name} progress`} />
                <Typography variant="body2" sx={{ mt: 1 }}>{p.doneTasks}/{p.totalTasks} tasks · {p.progress}%</Typography>
              </CardContent>
            </Card>
          ))}
        </Stack>
      </Container>
    </ThemeProvider>
  );
}
