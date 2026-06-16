import { Card, CardContent, LinearProgress, Stack, Typography } from '@mui/material';
import type { ScoreComponent } from '../types/analysis';

interface BreakdownCardProps {
  components: ScoreComponent[];
}

export function BreakdownCard({ components }: BreakdownCardProps) {
  return (
    <Card className="glass-card" style={{ borderRadius: 24 }}>
      <CardContent sx={{ p: 3.5 }}>
        <Typography variant="h5" sx={{ mb: 0.5, fontWeight: 950, color: '#ffffff', letterSpacing: '-0.02em' }}>
          Explainable ATS Breakdown
        </Typography>
        <Typography sx={{ mb: 3, color: 'rgba(255,255,255,0.48)', fontSize: '0.875rem' }}>
          Every score is deterministic, weighted, and transparent.
        </Typography>
        <Stack spacing={2}>
          {components.map((component) => (
            <div key={component.name} className="breakdown-row">
              <div className="breakdown-row-header">
                <Typography sx={{ color: '#ffffff', fontWeight: 800 }}>{component.name}</Typography>
                <Typography sx={{ color: '#818cf8', fontWeight: 900, textShadow: '0 0 10px rgba(129, 140, 248, 0.2)', whiteSpace: 'nowrap' }}>
                  {component.score.toFixed(1)} / 100
                </Typography>
              </div>
              <LinearProgress
                variant="determinate"
                value={component.score}
                sx={{
                  height: 9,
                  borderRadius: 999,
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                  '& .MuiLinearProgress-bar': {
                    borderRadius: 999,
                    background: 'linear-gradient(90deg, #818cf8, #f472b6)',
                  },
                }}
              />
              <Typography variant="body2" sx={{ color: 'rgba(255, 255, 255, 0.45)' }}>
                Weight {(component.weight * 100).toFixed(0)}%: {component.explanation}
              </Typography>
            </div>
          ))}
        </Stack>
      </CardContent>
    </Card>
  );
}
