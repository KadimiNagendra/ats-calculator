import { Box, CircularProgress, Typography } from '@mui/material';

interface ScoreGaugeProps {
  label: string;
  value: number;
  caption?: string;
}

export function ScoreGauge({ label, value, caption }: ScoreGaugeProps) {
  const scoreColor = value >= 80 ? '#34d399' : value >= 60 ? '#fbbf24' : '#f87171';
  const glowShadow = `0 0 15px ${scoreColor}33`;

  return (
    <div className="score-gauge-card interactive-card">
      <Box className="relative inline-flex">
        {/* Secondary background circle for depth */}
        <CircularProgress
          variant="determinate"
          value={100}
          size={100}
          thickness={4}
          sx={{ color: 'rgba(255, 255, 255, 0.03)' }}
        />
        {/* Main animated glowing progress bar */}
        <CircularProgress
          style={{ position: 'absolute', top: 0, left: 0 }}
          variant="determinate"
          value={value}
          size={100}
          thickness={4}
          sx={{
            color: scoreColor,
            filter: `drop-shadow(0 0 8px ${scoreColor}66)`,
            strokeLinecap: 'round',
            transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
          }}
        />
        <Box style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <Typography 
            variant="h4" 
            sx={{ 
              fontWeight: 950, 
              color: '#ffffff',
              textShadow: glowShadow,
              letterSpacing: '-0.02em',
              lineHeight: 1
            }}
          >
            {Math.round(value)}
          </Typography>
          <Typography variant="caption" sx={{ color: 'rgba(255, 255, 255, 0.35)', fontWeight: 800, fontSize: '0.65rem', mt: 0.25 }}>
            % MATCH
          </Typography>
        </Box>
      </Box>
      
      <Typography variant="body2" sx={{ color: '#ffffff', fontWeight: 800, letterSpacing: '-0.01em', fontSize: '0.85rem' }}>
        {label}
      </Typography>
      {caption && (
        <Typography sx={{ color: 'rgba(255, 255, 255, 0.4)', fontSize: '0.75rem', px: 0.5 }}>
          {caption}
        </Typography>
      )}
    </div>
  );
}
