import React from 'react';
import { Box, Paper, Typography, Grid, Stack, Chip } from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import PeopleAltOutlinedIcon from '@mui/icons-material/PeopleAltOutlined';
import RuleIcon from '@mui/icons-material/Rule';
import EventBusyOutlinedIcon from '@mui/icons-material/EventBusyOutlined';
import QuizOutlinedIcon from '@mui/icons-material/QuizOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';
import { EligibilitySummary, EligibilityContext } from '../../types/eligibility';

interface EligibilitySummaryCardsProps {
  summary?: EligibilitySummary;
  context?: EligibilityContext;
  loading?: boolean;
}

export const EligibilitySummaryCards: React.FC<EligibilitySummaryCardsProps> = ({
  summary,
  context = 'GENERAL',
  loading = false,
}) => {
  if (!summary) return null;

  return (
    <Box sx={{ mb: 3 }}>
      {/* Top Thresholds Indicator */}
      <Box
        sx={{
          mb: 2,
          p: 1.5,
          borderRadius: 2,
          bgcolor: 'background.paper',
          border: '1px solid',
          borderColor: 'divider',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
        }}
      >
        <Stack direction="row" spacing={1} alignItems="center">
          <RuleIcon color="primary" fontSize="small" />
          <Typography variant="subtitle2" fontWeight={700} color="text.primary">
            Active System Thresholds & Business Rules:
          </Typography>
        </Stack>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          <Chip
            size="small"
            variant="outlined"
            color="primary"
            label={`Min Attendance: ≥ ${summary.requiredAttendancePercentage}%`}
            sx={{ fontWeight: 600, fontSize: '0.75rem' }}
          />
          <Chip
            size="small"
            variant="outlined"
            color="secondary"
            label={`Min Exam Score: ≥ ${summary.requiredExamPercentage}%`}
            sx={{ fontWeight: 600, fontSize: '0.75rem' }}
          />
          <Chip
            size="small"
            variant="outlined"
            color="success"
            label="Fees: ₹0 Outstanding (Paid in Full)"
            sx={{ fontWeight: 600, fontSize: '0.75rem' }}
          />
          {context === 'JOB_GUARANTEE' && (
            <Chip
              size="small"
              variant="outlined"
              color="warning"
              label="Job Guarantee: Active Enrollment Required"
              sx={{ fontWeight: 600, fontSize: '0.75rem' }}
            />
          )}
        </Stack>
      </Box>

      {/* Main KPI Cards */}
      <Grid container spacing={2}>
        {/* Total Evaluated */}
        <Grid item xs={12} sm={6} md={3}>
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'divider',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              bgcolor: 'background.paper',
            }}
          >
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                Total Evaluated
              </Typography>
              <Typography variant="h4" fontWeight={700} color="text.primary" sx={{ mt: 0.5 }}>
                {loading ? '...' : summary.totalEvaluated.toLocaleString()}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                matching filters
              </Typography>
            </Box>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2,
                bgcolor: 'primary.50',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'primary.main',
              }}
            >
              <PeopleAltOutlinedIcon fontSize="medium" />
            </Box>
          </Paper>
        </Grid>

        {/* Eligible Students */}
        <Grid item xs={12} sm={6} md={3}>
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'success.light',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              bgcolor: 'var(--rbg-bg-soft-green)',
            }}
          >
            <Box>
              <Typography variant="caption" color="success.dark" fontWeight={700} textTransform="uppercase">
                Eligible Students
              </Typography>
              <Typography variant="h4" fontWeight={700} color="success.main" sx={{ mt: 0.5 }}>
                {loading ? '...' : summary.eligibleCount.toLocaleString()}
              </Typography>
              <Typography variant="caption" color="success.dark">
                {summary.totalEvaluated > 0
                  ? `${Math.round((summary.eligibleCount / summary.totalEvaluated) * 100)}% pass rate`
                  : '0% pass rate'}
              </Typography>
            </Box>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2,
                bgcolor: 'success.100',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'success.main',
              }}
            >
              <CheckCircleOutlineIcon fontSize="medium" />
            </Box>
          </Paper>
        </Grid>

        {/* Not Eligible Students */}
        <Grid item xs={12} sm={6} md={3}>
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'error.light',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              bgcolor: 'var(--rbg-bg-soft-red)',
            }}
          >
            <Box>
              <Typography variant="caption" color="error.dark" fontWeight={700} textTransform="uppercase">
                Not Eligible
              </Typography>
              <Typography variant="h4" fontWeight={700} color="error.main" sx={{ mt: 0.5 }}>
                {loading ? '...' : summary.notEligibleCount.toLocaleString()}
              </Typography>
              <Typography variant="caption" color="error.dark">
                {summary.totalEvaluated > 0
                  ? `${Math.round((summary.notEligibleCount / summary.totalEvaluated) * 100)}% failure rate`
                  : '0% failure rate'}
              </Typography>
            </Box>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2,
                bgcolor: 'error.100',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'error.main',
              }}
            >
              <HighlightOffIcon fontSize="medium" />
            </Box>
          </Paper>
        </Grid>

        {/* Not Evaluated / Status Excluded */}
        <Grid item xs={12} sm={6} md={3}>
          <Paper
            elevation={0}
            sx={{
              p: 2,
              borderRadius: 2,
              border: '1px solid',
              borderColor: 'divider',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              bgcolor: 'background.paper',
            }}
          >
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
                Inactive / Dropped
              </Typography>
              <Typography variant="h4" fontWeight={700} color="text.secondary" sx={{ mt: 0.5 }}>
                {loading ? '...' : summary.notEvaluatedCount.toLocaleString()}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                status excluded
              </Typography>
            </Box>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: 2,
                bgcolor: 'grey.100',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'text.secondary',
              }}
            >
              <RuleIcon fontSize="medium" />
            </Box>
          </Paper>
        </Grid>
      </Grid>

      {/* Failure Breakdown Cards */}
      <Box sx={{ mt: 2 }}>
        <Paper
          elevation={0}
          sx={{
            p: 1.5,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
            <Typography variant="caption" fontWeight={700} color="text.secondary" textTransform="uppercase">
              Non-Eligibility Breakdown (Students may fail multiple rules)
            </Typography>
          </Box>
          <Grid container spacing={2}>
            <Grid item xs={6} sm={3}>
              <Stack direction="row" spacing={1} alignItems="center">
                <EventBusyOutlinedIcon color="warning" fontSize="small" />
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Attendance Failures
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={700} color="warning.dark">
                    {loading ? '...' : (summary.attendanceFailures ?? summary.attendanceFailureCount ?? 0).toLocaleString()}
                  </Typography>
                </Box>
              </Stack>
            </Grid>

            <Grid item xs={6} sm={3}>
              <Stack direction="row" spacing={1} alignItems="center">
                <QuizOutlinedIcon color="secondary" fontSize="small" />
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Exam Score Failures
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={700} color="secondary.main">
                    {loading ? '...' : (summary.examFailures ?? summary.examFailureCount ?? 0).toLocaleString()}
                  </Typography>
                </Box>
              </Stack>
            </Grid>

            <Grid item xs={6} sm={3}>
              <Stack direction="row" spacing={1} alignItems="center">
                <AccountBalanceWalletOutlinedIcon color="error" fontSize="small" />
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Fee Balance Failures
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={700} color="error.main">
                    {loading ? '...' : (summary.feeFailures ?? summary.feeFailureCount ?? 0).toLocaleString()}
                  </Typography>
                </Box>
              </Stack>
            </Grid>

            <Grid item xs={6} sm={3}>
              <Stack direction="row" spacing={1} alignItems="center">
                <WorkOutlineOutlinedIcon color="info" fontSize="small" />
                <Box>
                  <Typography variant="caption" color="text.secondary">
                    Job Guarantee Missing
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={700} color="info.main">
                    {loading ? '...' : (summary.jobGuaranteeFailures ?? summary.jobGuaranteeFailureCount ?? 0).toLocaleString()}
                  </Typography>
                </Box>
              </Stack>
            </Grid>
          </Grid>
        </Paper>
      </Box>
    </Box>
  );
};

export default EligibilitySummaryCards;
