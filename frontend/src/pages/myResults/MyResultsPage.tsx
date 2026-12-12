import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  Grid,
  Paper,
  Stack,
  Typography,
  Alert,
} from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
import { studentExamApi } from '../../api/studentExamApi';
import { StudentAvailableExam, StudentExamDetailResult } from '../../types/exam';

export const MyResultsPage: React.FC = () => {
  const [exams, setExams] = useState<StudentAvailableExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAttemptId, setSelectedAttemptId] = useState<number | null>(null);
  const [detailResult, setDetailResult] = useState<StudentExamDetailResult | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadCompletedExams();
  }, []);

  const loadCompletedExams = async () => {
    setLoading(true);
    try {
      const data = await studentExamApi.getAvailableExams();
      // Filter exams that have been completed/submitted
      const completed = data.filter(
        (e) => e.attemptStatus && e.attemptStatus !== 'IN_PROGRESS'
      );
      setExams(completed);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to load results');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetail = async (attemptId: number) => {
    setSelectedAttemptId(attemptId);
    setLoadingDetail(true);
    try {
      const res = await studentExamApi.getResult(attemptId);
      setDetailResult(res);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to load result details');
    } finally {
      setLoadingDetail(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)" mb={0.5}>
        My Assessment Results
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Review your published examination performance, scores, and trainer feedback
      </Typography>

      {errorMessage && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setErrorMessage(null)}>
          {errorMessage}
        </Alert>
      )}

      {exams.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
          <HourglassEmptyIcon sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }} />
          <Typography variant="subtitle1" fontWeight={600} color="text.secondary">
            No completed exams yet
          </Typography>
          <Typography variant="body2" color="text.secondary">
            When you complete and submit examinations, your evaluation results will appear here.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={3}>
          {exams.map((exam) => {
            const isPublished = exam.isResultPublished;
            return (
              <Grid item xs={12} md={6} key={exam.examId}>
                <Card sx={{ borderRadius: 2, border: '1px solid var(--rbg-border)', height: '100%' }}>
                  <CardContent sx={{ p: 3 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1.5}>
                      <Box>
                        <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
                          {exam.examName}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {exam.courseName} | Batch #{exam.batchNumber} | Exam Date: {exam.examDate}
                        </Typography>
                      </Box>

                      {isPublished ? (
                        <Chip
                          label={exam.result === 'PASS' ? 'PASS' : 'FAIL'}
                          color={exam.result === 'PASS' ? 'success' : 'error'}
                          icon={exam.result === 'PASS' ? <CheckCircleIcon /> : <CancelIcon />}
                          sx={{ fontWeight: 800 }}
                        />
                      ) : (
                        <Chip label="Under Evaluation" size="small" color="warning" sx={{ fontWeight: 600 }} />
                      )}
                    </Stack>

                    <Divider sx={{ my: 2 }} />

                    {isPublished ? (
                      <Grid container spacing={2} mb={2.5}>
                        <Grid item xs={4}>
                          <Typography variant="caption" color="text.secondary" display="block">
                            SCORE
                          </Typography>
                          <Typography variant="h6" fontWeight={800} color="var(--rbg-text-accent)">
                            {exam.score} / {exam.maxMarks}
                          </Typography>
                        </Grid>
                        <Grid item xs={4}>
                          <Typography variant="caption" color="text.secondary" display="block">
                            PERCENTAGE
                          </Typography>
                          <Typography variant="h6" fontWeight={800} color="var(--rbg-text-primary)">
                            {exam.percentage}%
                          </Typography>
                        </Grid>
                        <Grid item xs={4}>
                          <Typography variant="caption" color="text.secondary" display="block">
                            PASS CRITERIA
                          </Typography>
                          <Typography variant="body2" fontWeight={600} color="text.secondary">
                            &ge; {exam.passingMarks}
                          </Typography>
                        </Grid>
                      </Grid>
                    ) : (
                      <Box sx={{ py: 2, bgcolor: 'var(--rbg-bg-soft-amber)', p: 2, borderRadius: 2, mb: 2 }}>
                        <Typography variant="body2" color="#854d0e">
                          Your submission is currently under evaluation by the faculty. Final marks and breakdown will be available once published.
                        </Typography>
                      </Box>
                    )}

                    {isPublished && exam.attemptId && (
                      <Button
                        variant="contained"
                        fullWidth
                        startIcon={<VisibilityIcon />}
                        onClick={() => handleOpenDetail(exam.attemptId!)}
                        sx={{ bgcolor: '#1e40af', textTransform: 'none', fontWeight: 600 }}
                      >
                        View Detailed Question Breakdown
                      </Button>
                    )}
                  </CardContent>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}

      {/* Detailed Result Breakdown Dialog */}
      <Dialog
        open={Boolean(selectedAttemptId)}
        onClose={() => setSelectedAttemptId(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ pb: 1, borderBottom: '1px solid var(--rbg-border)' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center">
            <Box>
              <Typography variant="h6" fontWeight={700}>
                {detailResult?.examName} — Performance Breakdown
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Candidate: {detailResult?.studentName} ({detailResult?.studentCode})
              </Typography>
            </Box>

            {detailResult && (
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  label={`${detailResult.score} / ${detailResult.maxMarks} (${detailResult.percentage}%)`}
                  color="primary"
                  sx={{ fontWeight: 800 }}
                />
                <Chip
                  label={detailResult.result}
                  color={detailResult.result === 'PASS' ? 'success' : 'error'}
                  sx={{ fontWeight: 800 }}
                />
              </Stack>
            )}
          </Stack>
        </DialogTitle>

        <DialogContent sx={{ py: 3 }}>
          {loadingDetail ? (
            <Box sx={{ p: 4, textAlign: 'center' }}>
              <CircularProgress size={32} />
            </Box>
          ) : detailResult ? (
            <Stack spacing={2.5}>
              {detailResult.questions.map((q) => (
                <Card key={q.questionId} variant="outlined" sx={{ borderRadius: 2 }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Chip label={`Q${q.questionNumber}`} size="small" color="primary" sx={{ fontWeight: 700 }} />
                        <Chip label={q.questionType.replace(/_/g, ' ')} size="small" variant="outlined" />
                      </Stack>
                      <Chip
                        label={`${q.marksAwarded} / ${q.maxMarks} Marks`}
                        size="small"
                        color={q.marksAwarded > 0 ? 'success' : 'error'}
                        variant="outlined"
                        sx={{ fontWeight: 800 }}
                      />
                    </Stack>

                    <Typography variant="body1" fontWeight={600} color="var(--rbg-text-primary)" paragraph>
                      {q.questionText}
                    </Typography>

                    {/* Student response */}
                    <Box sx={{ p: 1.5, bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 1.5, mb: 1.5 }}>
                      <Typography variant="caption" fontWeight={700} color="text.secondary" display="block">
                        YOUR ANSWER:
                      </Typography>
                      {q.studentSelectedOptions && q.studentSelectedOptions.length > 0 ? (
                        <Typography variant="body2" fontWeight={600}>
                          Selected: {q.studentSelectedOptions.join(', ')}
                        </Typography>
                      ) : q.studentAnswer ? (
                        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', mt: 0.5 }}>
                          {q.studentAnswer}
                        </Typography>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          No answer submitted.
                        </Typography>
                      )}
                    </Box>

                    {/* Trainer feedback if any */}
                    {q.feedback && (
                      <Box sx={{ p: 1.5, bgcolor: 'var(--rbg-bg-soft-green)', borderRadius: 1.5, borderLeft: '3px solid #22c55e', mb: 1 }}>
                        <Typography variant="caption" fontWeight={700} color="#15803d" display="block">
                          TRAINER FEEDBACK:
                        </Typography>
                        <Typography variant="body2" color="#166534">
                          {q.feedback}
                        </Typography>
                      </Box>
                    )}

                    {/* Explanation */}
                    {q.explanation && (
                      <Box sx={{ p: 1.5, bgcolor: 'var(--rbg-bg-soft-blue)', borderRadius: 1.5, borderLeft: '3px solid #3b82f6' }}>
                        <Typography variant="caption" fontWeight={700} color="var(--rbg-text-accent)" display="block">
                          EXPLANATION:
                        </Typography>
                        <Typography variant="body2" color="var(--rbg-text-accent)">
                          {q.explanation}
                        </Typography>
                      </Box>
                    )}
                  </CardContent>
                </Card>
              ))}
            </Stack>
          ) : null}
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid var(--rbg-border)' }}>
          <Button onClick={() => setSelectedAttemptId(null)} sx={{ textTransform: 'none' }}>
            Close
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};
