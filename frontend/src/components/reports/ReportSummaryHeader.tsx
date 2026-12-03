import React from 'react';
import { Box, Paper, Typography, Grid, Chip, Stack } from '@mui/material';
import { ReportSummary } from '../../types/report';

interface ReportSummaryHeaderProps {
  reportTitle: string;
  summary?: ReportSummary;
  appliedFilters?: Record<string, string>;
}

export const ReportSummaryHeader: React.FC<ReportSummaryHeaderProps> = ({
  reportTitle,
  summary,
  appliedFilters,
}) => {
  if (!summary) return null;

  return (
    <Box sx={{ mb: 3 }}>
      {/* Top Title & Applied Filters row */}
      <Box sx={{ mb: 2, display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between', gap: 1 }}>
        <Typography variant="h6" fontWeight={700} color="text.primary">
          {reportTitle}
        </Typography>

        {appliedFilters && Object.keys(appliedFilters).length > 0 && (
          <Stack direction="row" spacing={1} flexWrap="wrap" sx={{ gap: 0.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ alignSelf: 'center', mr: 0.5, fontWeight: 600 }}>
              Applied:
            </Typography>
            {Object.entries(appliedFilters).map(([key, val]) => (
              <Chip
                key={key}
                label={`${key}: ${val}`}
                size="small"
                variant="outlined"
                color="primary"
                sx={{ fontSize: '0.72rem', height: 22 }}
              />
            ))}
          </Stack>
        )}
      </Box>

      {/* Metric Cards */}
      <Grid container spacing={2}>
        {/* Total Records Card */}
        <Grid item xs={6} sm={4} md={2.4}>
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'divider',
              bgcolor: 'background.paper',
            }}
          >
            <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
              Total Records
            </Typography>
            <Typography variant="h5" fontWeight={700} color="primary.main" sx={{ mt: 0.5 }}>
              {summary.totalRecords.toLocaleString()}
            </Typography>
          </Paper>
        </Grid>

        {/* Primary Metric */}
        {summary.primaryMetricLabel && (
          <Grid item xs={6} sm={4} md={2.4}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
              }}
            >
              <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                {summary.primaryMetricLabel}
              </Typography>
              <Typography variant="h5" fontWeight={700} color="success.main" sx={{ mt: 0.5 }}>
                {summary.primaryMetricValue}
              </Typography>
            </Paper>
          </Grid>
        )}

        {/* Secondary Metric */}
        {summary.secondaryMetricLabel && (
          <Grid item xs={6} sm={4} md={2.4}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
              }}
            >
              <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                {summary.secondaryMetricLabel}
              </Typography>
              <Typography variant="h5" fontWeight={700} color="info.main" sx={{ mt: 0.5 }}>
                {summary.secondaryMetricValue}
              </Typography>
            </Paper>
          </Grid>
        )}

        {/* Tertiary Metric */}
        {summary.tertiaryMetricLabel && (
          <Grid item xs={6} sm={4} md={2.4}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
              }}
            >
              <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                {summary.tertiaryMetricLabel}
              </Typography>
              <Typography variant="h5" fontWeight={700} color="warning.main" sx={{ mt: 0.5 }}>
                {summary.tertiaryMetricValue}
              </Typography>
            </Paper>
          </Grid>
        )}

        {/* Quaternary Metric */}
        {summary.quaternaryMetricLabel && (
          <Grid item xs={6} sm={4} md={2.4}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'divider',
                bgcolor: 'background.paper',
              }}
            >
              <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                {summary.quaternaryMetricLabel}
              </Typography>
              <Typography variant="h5" fontWeight={700} color="text.primary" sx={{ mt: 0.5 }}>
                {summary.quaternaryMetricValue}
              </Typography>
            </Paper>
          </Grid>
        )}
      </Grid>
    </Box>
  );
};

export default ReportSummaryHeader;
