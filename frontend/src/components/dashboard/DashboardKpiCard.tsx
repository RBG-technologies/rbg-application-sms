import React from 'react';
import {
  Card,
  CardContent,
  CardActionArea,
  Typography,
  Box,
  Stack,
  Chip,
} from '@mui/material';

interface DashboardKpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  color?: string; // hex color for icon bg / accent
  badge?: string;
  onClick?: () => void;
}

export const DashboardKpiCard: React.FC<DashboardKpiCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  color = '#1e40af',
  badge,
  onClick,
}) => {
  const content = (
    <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
        <Box>
          <Typography variant="caption" fontWeight={600} color="text.secondary" textTransform="uppercase" letterSpacing={0.5}>
            {title}
          </Typography>
          <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)" sx={{ my: 0.5, lineHeight: 1.1 }}>
            {value}
          </Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
              {subtitle}
            </Typography>
          )}
        </Box>

        <Box
          sx={{
            width: 44,
            height: 44,
            borderRadius: 2.5,
            bgcolor: `${color}15`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: color,
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
      </Stack>

      {badge && (
        <Box sx={{ mt: 1.5 }}>
          <Chip
            label={badge}
            size="small"
            sx={{
              bgcolor: `${color}15`,
              color: color,
              fontWeight: 600,
              fontSize: '0.7rem',
              height: 20,
            }}
          />
        </Box>
      )}
    </CardContent>
  );

  return (
    <Card
      sx={{
        height: '100%',
        borderRadius: 3,
        border: '1px solid var(--rbg-border)',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        transition: 'all 0.2s ease-in-out',
        '&:hover': onClick
          ? {
              transform: 'translateY(-3px)',
              boxShadow: '0 8px 16px -4px rgba(0, 0, 0, 0.08)',
              borderColor: color,
            }
          : undefined,
      }}
    >
      {onClick ? (
        <CardActionArea onClick={onClick} sx={{ height: '100%' }}>
          {content}
        </CardActionArea>
      ) : (
        <Box sx={{ height: '100%' }}>{content}</Box>
      )}
    </Card>
  );
};
