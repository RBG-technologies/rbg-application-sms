import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  Alert,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PublishIcon from '@mui/icons-material/Publish';
import RateReviewIcon from '@mui/icons-material/RateReview';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import { useNavigate, useParams } from 'react-router-dom';
import { onlineExamApi } from '../../api/onlineExamApi';
import { ExamResultsSummary, StudentSubmissionResult } from '../../types/exam';
import { useAuth } from '../../context/AuthContext';

export const ExamResultsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const examId = Number(id);
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const [summary, setSummary] = useState<ExamResultsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadResults();
  }, [examId]);

  const loadResults = async () => {
    setLoading(true);
    try {
      const data = await onlineExamApi.getExamResults(examId);
      setSummary(data);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to load exam results');
    } finally {
      setLoading(false);
    }
  };

  const handlePublishResults = async () => {
    if (!window.confirm('Publish results to students? Students will now be able to see their final scores, percentage, and detailed question feedback.')) return;

    setPublishing(true);
    try {
      await onlineExamApi.publishResults(examId);
      setSuccessMessage('Results published successfully! Students can now view their scores.');
      loadResults();
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to publish results');
    } finally {
      setPublishing(false);
    }
  };

  const getResultChip = (student: StudentSubmissionResult) => {
    if (!student.status) {
      return <Chip label="Not Attempted" size="small" variant="outlined" />;
    }
    if (student.status === 'IN_PROGRESS') {
      return <Chip label="In Progress" size="small" color="info" />;
    }
    if (student.result === 'PASS') {
      return <Chip label="PASS" size="small" color="success" icon={<CheckCircleIcon />} sx={{ fontWeight: 700 }} />;
    }
    if (student.result === 'FAIL') {
      return <Chip label="FAIL" size="small" color="error" icon={<CancelIcon />} sx={{ fontWeight: 700 }} />;
    }
    return <Chip label="Pending Eval" size="small" color="warning" icon={<HourglassEmptyIcon />} />;
  };

  const getStatusChip = (status?: string) => {
    switch (status) {
      case 'SUBMITTED':
        return <Chip label="Submitted" size="small" color="primary" variant="outlined" />;
      case 'AUTO_SUBMITTED':
        return <Chip label="Auto Submitted" size="small" color="warning" variant="outlined" />;
      case 'EVALUATED':
        return <Chip label="Evaluated" size="small" color="success" variant="outlined" />;
      case 'IN_PROGRESS':
        return <Chip label="In Progress" size="small" color="info" variant="outlined" />;
      default:
        return <Chip label="Not Attempted" size="small" variant="outlined" />;
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!summary) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">Exam results could not be loaded.</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* Back button and Header */}
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} mb={3}>
        <Box>
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate('/exams')}
            sx={{ mb: 1, textTransform: 'none', color: 'text.secondary' }}
          >
            Back to Exams
          </Button>
          <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)">
            Exam Results & Submissions
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {summary.examName} | {summary.courseName} (Batch #{summary.batchNumber})
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5}>
          {summary.status !== 'RESULT_PUBLISHED' && hasPermission('EXAM_RESULT_PUBLISH') && (
            <Button
              variant="contained"
              color="success"
              startIcon={<PublishIcon />}
              onClick={handlePublishResults}
              disabled={publishing}
              sx={{ textTransform: 'none', fontWeight: 600, px: 3 }}
            >
              {publishing ? 'Publishing...' : 'Publish Results'}
            </Button>
          )}
          {summary.status === 'RESULT_PUBLISHED' && (
            <Chip
              label="Results Published to Students"
              color="success"
              sx={{ fontWeight: 700, py: 2, px: 1 }}
            />
          )}
        </Stack>
      </Stack>

      {successMessage && (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}
      {errorMessage && (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setErrorMessage(null)}>
          {errorMessage}
        </Alert>
      )}

      {/* Metrics Summary Cards */}
      <Grid container spacing={2} mb={3}>
        <Grid item xs={6} sm={4} md={2}>
          <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', borderRadius: 2 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              ASSIGNED
            </Typography>
            <Typography variant="h5" fontWeight={800} color="var(--rbg-text-primary)">
              {summary.totalStudents}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} sm={4} md={2}>
          <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', borderRadius: 2 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              ATTEMPTED
            </Typography>
            <Typography variant="h5" fontWeight={800} color="var(--rbg-text-accent)">
              {summary.attemptedCount}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} sm={4} md={2}>
          <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', borderRadius: 2 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              NOT ATTEMPTED
            </Typography>
            <Typography variant="h5" fontWeight={800} color="#64748b">
              {summary.notAttemptedCount}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} sm={4} md={2}>
          <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', borderRadius: 2 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              PASSED
            </Typography>
            <Typography variant="h5" fontWeight={800} color="#15803d">
              {summary.passedCount}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} sm={4} md={2}>
          <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', borderRadius: 2 }}>
            <Typography variant="caption" color="text.secondary" display="block">
              FAILED
            </Typography>
            <Typography variant="h5" fontWeight={800} color="#dc2626">
              {summary.failedCount}
            </Typography>
          </Paper>
        </Grid>
        <Grid item xs={6} sm={4} md={2}>
          <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', borderRadius: 2, bgcolor: 'var(--rbg-bg-soft-blue)' }}>
            <Typography variant="caption" color="text.secondary" display="block">
              AVERAGE %
            </Typography>
            <Typography variant="h5" fontWeight={800} color="var(--rbg-text-accent)">
              {summary.averagePercentage}%
            </Typography>
          </Paper>
        </Grid>
      </Grid>

      {/* Submissions Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <Table>
          <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, width: '15%' }}>Student ID</TableCell>
              <TableCell sx={{ fontWeight: 700, width: '25%' }}>Student Name</TableCell>
              <TableCell sx={{ fontWeight: 700, width: '12%' }} align="center">
                Marks
              </TableCell>
              <TableCell sx={{ fontWeight: 700, width: '10%' }} align="center">
                Percentage
              </TableCell>
              <TableCell sx={{ fontWeight: 700, width: '12%' }} align="center">
                Result
              </TableCell>
              <TableCell sx={{ fontWeight: 700, width: '12%' }} align="center">
                Status
              </TableCell>
              <TableCell sx={{ fontWeight: 700, width: '14%' }} align="right">
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {summary.studentResults.map((student) => (
              <TableRow key={student.studentId} hover>
                <TableCell>
                  <Typography variant="body2" fontWeight={700} color="var(--rbg-text-accent)">
                    {student.studentCode}
                  </Typography>
                </TableCell>
                <TableCell>
                  <Typography variant="body2" fontWeight={600} color="var(--rbg-text-primary)">
                    {student.studentName}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  <Typography variant="body2" fontWeight={700}>
                    {student.score != null ? `${student.score} / ${student.maxMarks}` : '--'}
                  </Typography>
                </TableCell>
                <TableCell align="center">
                  <Typography variant="body2" fontWeight={600}>
                    {student.percentage != null ? `${student.percentage}%` : '--'}
                  </Typography>
                </TableCell>
                <TableCell align="center">{getResultChip(student)}</TableCell>
                <TableCell align="center">{getStatusChip(student.status)}</TableCell>
                <TableCell align="right">
                  {student.attemptId && student.status !== 'IN_PROGRESS' && hasPermission('EXAM_EVALUATE') && (
                    <Button
                      size="small"
                      variant={student.needsEvaluation ? 'contained' : 'outlined'}
                      color={student.needsEvaluation ? 'warning' : 'primary'}
                      startIcon={<RateReviewIcon />}
                      onClick={() => navigate(`/exams/${examId}/evaluate/${student.attemptId}`)}
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      {student.needsEvaluation ? 'Evaluate' : 'Review'}
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};
