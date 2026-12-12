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
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import ReplayIcon from '@mui/icons-material/Replay';
import VisibilityIcon from '@mui/icons-material/Visibility';
import { useNavigate } from 'react-router-dom';
import { studentExamApi } from '../../api/studentExamApi';
import { StudentAvailableExam } from '../../types/exam';

export const MyExamsPage: React.FC = () => {
  const navigate = useNavigate();

  const [exams, setExams] = useState<StudentAvailableExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [selectedExam, setSelectedExam] = useState<StudentAvailableExam | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadExams();
  }, []);

  const loadExams = async () => {
    setLoading(true);
    try {
      const data = await studentExamApi.getAvailableExams();
      setExams(data);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to load eligible exams');
    } finally {
      setLoading(false);
    }
  };

  const handleStartExam = async () => {
    if (!selectedExam) return;
    setStarting(true);
    setErrorMessage(null);

    try {
      const response = await studentExamApi.startExam(selectedExam.examId);
      navigate(`/exam/${response.attemptId}`);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to start exam');
      setSelectedExam(null);
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  const availableExams = exams.filter((e) => !e.attemptStatus);
  const inProgressExams = exams.filter((e) => e.attemptStatus === 'IN_PROGRESS');
  const completedExams = exams.filter(
    (e) => e.attemptStatus && e.attemptStatus !== 'IN_PROGRESS'
  );

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)" mb={0.5}>
        My Online Examinations
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        Take assigned batch tests, assessments, and review published results
      </Typography>

      {errorMessage && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setErrorMessage(null)}>
          {errorMessage}
        </Alert>
      )}

      {/* In-Progress Attempts (Resume Banner) */}
      {inProgressExams.length > 0 && (
        <Box mb={4}>
          <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-accent)" mb={1.5}>
            In-Progress Attempts
          </Typography>
          <Grid container spacing={2}>
            {inProgressExams.map((exam) => (
              <Grid item xs={12} md={6} key={exam.examId}>
                <Card
                  sx={{
                    borderRadius: 2,
                    border: '2px solid #38bdf8',
                    bgcolor: '#f0f9ff',
                  }}
                >
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1}>
                      <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
                        {exam.examName}
                      </Typography>
                      <Chip label="In Progress" color="info" size="small" sx={{ fontWeight: 700 }} />
                    </Stack>
                    <Typography variant="body2" color="text.secondary" paragraph>
                      {exam.courseName} | Batch #{exam.batchNumber}
                    </Typography>
                    <Button
                      variant="contained"
                      color="primary"
                      startIcon={<ReplayIcon />}
                      onClick={() => navigate(`/exam/${exam.attemptId}`)}
                      sx={{ textTransform: 'none', fontWeight: 600, bgcolor: '#0284c7' }}
                    >
                      Resume Exam
                    </Button>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Available Exams to Take */}
      <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" mb={1.5}>
        Available Exams ({availableExams.length})
      </Typography>

      {availableExams.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 2, mb: 4 }}>
          <HelpOutlineIcon sx={{ fontSize: 40, color: 'text.secondary', mb: 1 }} />
          <Typography variant="subtitle2" color="text.secondary">
            No exams currently available to take.
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Your trainers will publish exams when scheduled for your batch.
          </Typography>
        </Paper>
      ) : (
        <Grid container spacing={2.5} mb={4}>
          {availableExams.map((exam) => (
            <Grid item xs={12} sm={6} lg={4} key={exam.examId}>
              <Card
                sx={{
                  borderRadius: 2,
                  boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                  border: '1px solid var(--rbg-border)',
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                }}
              >
                <CardContent sx={{ p: 3 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1}>
                    <Chip
                      label={exam.examType.replace(/_/g, ' ')}
                      size="small"
                      sx={{ bgcolor: 'var(--rbg-bg-soft-blue)', color: 'var(--rbg-text-accent)', fontWeight: 600 }}
                    />
                    <Chip label="AVAILABLE" size="small" color="success" sx={{ fontWeight: 700 }} />
                  </Stack>

                  <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)" mt={1} mb={0.5}>
                    {exam.examName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" display="block" mb={2}>
                    {exam.courseName} | Batch #{exam.batchNumber} {exam.subject ? `| ${exam.subject}` : ''}
                  </Typography>

                  <Divider sx={{ my: 1.5 }} />

                  <Stack spacing={1} mb={2.5}>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2" color="text.secondary">
                        Questions:
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {exam.totalQuestions}
                      </Typography>
                    </Stack>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2" color="text.secondary">
                        Max Marks:
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {exam.maxMarks}
                      </Typography>
                    </Stack>
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2" color="text.secondary">
                        Duration:
                      </Typography>
                      <Typography variant="body2" fontWeight={600}>
                        {exam.durationMinutes} Minutes
                      </Typography>
                    </Stack>
                  </Stack>

                  <Button
                    variant="contained"
                    fullWidth
                    startIcon={<PlayArrowIcon />}
                    onClick={() => setSelectedExam(exam)}
                    sx={{ bgcolor: '#1e40af', textTransform: 'none', fontWeight: 700, py: 1 }}
                  >
                    Start Exam
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}

      {/* Completed Exams */}
      {completedExams.length > 0 && (
        <Box>
          <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" mb={1.5}>
            Completed Assessments ({completedExams.length})
          </Typography>
          <Grid container spacing={2}>
            {completedExams.map((exam) => (
              <Grid item xs={12} md={6} key={exam.examId}>
                <Card sx={{ borderRadius: 2, border: '1px solid var(--rbg-border)' }}>
                  <CardContent sx={{ p: 2.5 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                      <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)">
                        {exam.examName}
                      </Typography>
                      {exam.isResultPublished ? (
                        <Chip
                          label={exam.result === 'PASS' ? 'PASS' : 'FAIL'}
                          size="small"
                          color={exam.result === 'PASS' ? 'success' : 'error'}
                          sx={{ fontWeight: 700 }}
                        />
                      ) : (
                        <Chip label="Under Evaluation" size="small" color="warning" sx={{ fontWeight: 600 }} />
                      )}
                    </Stack>

                    <Typography variant="body2" color="text.secondary" mb={1.5}>
                      {exam.courseName} | Batch #{exam.batchNumber} | Exam Date: {exam.examDate}
                    </Typography>

                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="body2">
                        Score:{' '}
                        <strong>
                          {exam.isResultPublished && exam.score != null
                            ? `${exam.score} / ${exam.maxMarks} (${exam.percentage}%)`
                            : 'Result Pending Publication'}
                        </strong>
                      </Typography>

                      {exam.isResultPublished && exam.attemptId && (
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<VisibilityIcon />}
                          onClick={() => navigate('/my-results')}
                          sx={{ textTransform: 'none' }}
                        >
                          View Results
                        </Button>
                      )}
                    </Stack>
                  </CardContent>
                </Card>
              </Grid>
            ))}
          </Grid>
        </Box>
      )}

      {/* Confirmation Modal to Start Exam */}
      <Dialog
        open={Boolean(selectedExam)}
        onClose={() => setSelectedExam(null)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        {selectedExam && (
          <>
            <DialogTitle sx={{ pb: 1, fontWeight: 700 }}>
              Start Online Assessment
            </DialogTitle>
            <DialogContent>
              <Typography variant="body2" color="text.secondary" paragraph>
                You are about to start the following assessment:
              </Typography>

              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, bgcolor: 'var(--rbg-bg-subtle)', mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-accent)">
                  {selectedExam.examName}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block" mt={0.5}>
                  Course: {selectedExam.courseName}
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  Duration: <strong>{selectedExam.durationMinutes} Minutes</strong>
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  Total Questions: <strong>{selectedExam.totalQuestions}</strong>
                </Typography>
                <Typography variant="caption" color="text.secondary" display="block">
                  Maximum Marks: <strong>{selectedExam.maxMarks}</strong>
                </Typography>
              </Paper>

              <Alert severity="warning" sx={{ fontSize: '0.8rem' }}>
                <strong>Important:</strong> You have only <strong>1 attempt</strong>. Once started, the timer will countdown on the server and will auto-submit upon expiry. Ensure you have a stable connection.
              </Alert>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2.5 }}>
              <Button onClick={() => setSelectedExam(null)} sx={{ textTransform: 'none' }}>
                Cancel
              </Button>
              <Button
                variant="contained"
                onClick={handleStartExam}
                disabled={starting}
                startIcon={starting ? <CircularProgress size={18} color="inherit" /> : <PlayArrowIcon />}
                sx={{ bgcolor: '#1e40af', textTransform: 'none', fontWeight: 700, px: 3 }}
              >
                {starting ? 'Starting...' : 'Confirm & Start Exam'}
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};
