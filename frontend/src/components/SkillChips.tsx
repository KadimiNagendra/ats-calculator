import { Chip, Stack, Typography } from '@mui/material';

interface SkillChipsProps {
  title: string;
  skills: string[];
  color: 'success' | 'warning' | 'error' | 'info';
}

export function SkillChips({ title, skills, color }: SkillChipsProps) {
  return (
    <Stack spacing={1.5}>
      <Typography variant="h6" sx={{ fontWeight: 850, color: '#ffffff' }}>
        {title}
      </Typography>
      <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap' }}>
        {skills.length ? (
          skills.map((skill) => (
            <Chip
              key={skill}
              label={skill}
              color={color}
              variant="outlined"
              className="chip-pop"
              sx={{
                mb: 1,
                borderRadius: 4,
                fontWeight: 700,
                backgroundColor: 'rgba(255, 255, 255, 0.02)',
                borderColor: `rgba(${color === 'success' ? '52, 211, 153' : color === 'warning' ? '251, 191, 36' : '129, 140, 248'}, 0.25)`,
                color: color === 'success' ? '#34d399' : color === 'warning' ? '#fbbf24' : '#a5b4fc',
                '&:hover': {
                  backgroundColor: `rgba(${color === 'success' ? '52, 211, 153' : color === 'warning' ? '251, 191, 36' : '129, 140, 248'}, 0.08)`,
                }
              }}
            />
          ))
        ) : (
          <Typography sx={{ color: 'rgba(255,255,255,0.4)' }}>No items detected.</Typography>
        )}
      </Stack>
    </Stack>
  );
}
