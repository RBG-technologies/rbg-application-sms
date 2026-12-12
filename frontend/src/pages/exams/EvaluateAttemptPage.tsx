import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Paper,
  Stack,
  TextField,
  Typography,
  Alert,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SaveIcon from '@mui/icons-material/Save';
import { useNavigate, useParams } from 'react-router-dom';
import { onlineExamApi } from '../../api/onlineExamApi';
import { AttemptEvaluationDetails, DescriptiveAnswerEvaluationItem } from '../../types/exam';

export const EvaluateAttemptPage: React.FC = () => {
  const { id: examId, attemptId } = useParams<{ id: string; attemptId: string }>();
  const navigate = useNavigate();

  const [details, setDetails] = useState<AttemptEvaluationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingAnswerId, setSavingAnswerId] = useState<number | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Local state for marks and feedback
  const [evaluations, setEvaluations] = useState<{
    [answerId: number]: { marksAwarded: string; feedback: string };
  }>({});

  useEffect(() => {
    if (attemptId) {
      loadEvaluationDetails(Number(attemptId));
    }
  }, [attemptId]);

  const loadEvaluationDetails = async (aId: number) => {
    setLoading(true);
    try {
      const data = await onlineExamApi.getAttemptEvaluation(aId);
      setDetails(data);

      const initialEvals: { [answerId: number]: { marksAwarded: string; feedback: string } } = {};
      data.descriptiveAnswers.forEach((item) => {
        initialEvals[item.answerId] = {
          marksAwarded: item.marksAwarded != null ? String(item.marksAwarded) : '',
          feedback: item.feedback || '',
        };
      });
      setEvaluations(initialEvals);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to load attempt evaluation');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveItem = async (item: DescriptiveAnswerEvaluationItem) => {
    const current = evaluations[item.answerId];
    if (!current || current.marksAwarded === '') {
      setErrorMessage('Please enter marks awarded');
      return;
    }

    const marksNum = Number(current.marksAwarded);
    if (isNaN(marksNum) || marksNum < 0) {
      setErrorMessage('Marks awarded must be zero or a positive number');
      return;
    }
    if (marksNum > item.maxMarks) {
      setErrorMessage(`Marks awarded cannot exceed the question maximum of ${item.maxMarks}`);
      return;
    }

    setSavingAnswerId(item.answerId);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const updated = await onlineExamApi.evaluateDescriptive({
        answerId: item.answerId,
        marksAwarded: marksNum,
        feedback: current.feedback.trim() || undefined,
      });
      setDetails(updated);
      setSuccessMessage('Evaluation saved successfully!');
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to save evaluation');
    } finally {
      setSavingAnswerId(null);
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!details) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">Attempt evaluation not found</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1000, mx: 'auto' }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate(`/exams/${examId}/results`)}
        sx={{ mb: 2, textTransform: 'none', color: 'text.secondary' }}
      >
        Back to Exam Results
      </Button>

      {/* Student Summary Card */}
      <Card sx={{ mb: 3, borderRadius: 2 }}>
        <CardContent sx={{ p: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2}>
            <Box>
              <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)">
                Descriptive Answer Evaluation
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                Student: <strong>{details.studentName}</strong> ({details.studentCode}) | Exam: {details.examName}
              </Typography>
            </Box>

            <Stack direction="row" spacing={2} alignItems="center">
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center', borderRadius: 2, minWidth: 90 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  CURRENT SCORE
                </Typography>
                <Typography variant="h6" fontWeight={800} color="var(--rbg-text-accent)">
                  {details.score != null ? `${details.score} / ${details.maxMarks}` : `-- / ${details.maxMarks}`}
                </Typography>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center', borderRadius: 2, minWidth: 90 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  STATUS
                </Typography>
                <Chip
                  label={details.status}
                  size="small"
                  color={details.status === 'EVALUATED' ? 'success' : 'warning'}
                  sx={{ mt: 0.5, fontWeight: 700 }}
                />
              </Paper>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {successMessage && (
        <Alert severity="success" sx={{ mb: 3 }} onClose={() => setSuccessMessage(null)}>
          {successMessage}
        </Alert>
      )}
      {errorMessage && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setErrorMessage(null)}>
          {errorMessage}
        </Alert>
      )}

      {/* Descriptive Answers List */}
      {details.descriptiveAnswers.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
          <Typography variant="body1" color="text.secondary">
            This exam contains no descriptive or short answer questions requiring manual evaluation.
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={3}>
          {details.descriptiveAnswers.map((item, idx) => {
            const currentEval = evaluations[item.answerId] || { marksAwarded: '', feedback: '' };
            const isSavingThis = savingAnswerId === item.answerId;

            return (
              <Card key={item.answerId} sx={{ borderRadius: 2, border: '1px solid var(--rbg-border)' }}>
                <CardContent sx={{ p: 3 }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip label={`Question ${idx + 1}`} size="small" color="primary" sx={{ fontWeight: 700 }} />
                      <Chip label={item.questionType.replace(/_/g, ' ')} size="small" variant="outlined" />
                    </Stack>
                    <Chip
                      label={`Max: ${item.maxMarks} Marks`}
                      size="small"
                      color="secondary"
                      sx={{ fontWeight: 700 }}
                    />
                  </Stack>

                  <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" paragraph>
                    {item.questionText}
                  </Typography>

                  {/* Evaluation Guide if present */}
                  {item.evaluationGuide && (
                    <Box sx={{ mb: 2.5, p: 2, bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2, borderLeft: '4px solid #1e40af' }}>
                      <Typography variant="caption" fontWeight={700} color="var(--rbg-text-accent)" display="block">
                        TRAINER EVALUATION CRITERIA
                      </Typography>
                      <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 0.5 }}>
                        {item.evaluationGuide}
                      </Typography>
                    </Box>
                  )}

                  {/* Student Answer Display */}
                  <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
                    STUDENT'S SUBMITTED ANSWER:
                  </Typography>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2.5,
                      bgcolor: '#fafafa',
                      borderRadius: 2,
                      minHeight: 100,
                      mb: 3,
                      whiteSpace: 'pre-wrap',
                      fontFamily: 'inherit',
                      color: item.studentAnswerText ? '#0f172a' : '#94a3b8',
                    }}
                  >
                    {item.studentAnswerText || 'No answer submitted by student.'}
                  </Paper>

                  <Divider sx={{ mb: 2.5 }} />

                  {/* Evaluation Input Controls */}
                  <Grid container spacing={2} alignItems="flex-start">
                    <Grid item xs={12} sm={3}>
                      <TextField
                        label="Marks Awarded"
                        type="number"
                        fullWidth
                        size="small"
                        required
                        inputProps={{ min: 0, max: item.maxMarks, step: 0.5 }}
                        value={currentEval.marksAwarded}
                        onChange={(e) =>
                          setEvaluations({
                            ...evaluations,
                            [item.answerId]: {
                              ...currentEval,
                              marksAwarded: e.target.value,
                            },
                          })
                        }
                        helperText={`Between 0 and ${item.maxMarks}`}
                      />
                    </Grid>
                    <Grid item xs={12} sm={6.5}>
                      <TextField
                        label="Trainer Feedback / Comments"
                        fullWidth
                        size="small"
                        multiline
                        rows={2}
                        placeholder="Provide feedback on code, explanation, or areas for improvement..."
                        value={currentEval.feedback}
                        onChange={(e) =>
                          setEvaluations({
                            ...evaluations,
                            [item.answerId]: {
                              ...currentEval,
                              feedback: e.target.value,
                            },
                          })
                        }
                      />
                    </Grid>
                    <Grid item xs={12} sm={2.5}>
                      <Button
                        variant="contained"
                        fullWidth
                        disabled={isSavingThis}
                        startIcon={isSavingThis ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
                        onClick={() => handleSaveItem(item)}
                        sx={{ bgcolor: '#1e40af', textTransform: 'none', height: 40, fontWeight: 600 }}
                      >
                        {isSavingThis ? 'Saving...' : 'Save Evaluation'}
                      </Button>
                      {item.isEvaluated && (
                        <Stack direction="row" spacing={0.5} alignItems="center" mt={0.5} justifyContent="center">
                          <CheckCircleIcon color="success" sx={{ fontSize: 16 }} />
                          <Typography variant="caption" color="success.main" fontWeight={600}>
                            Evaluated ({item.marksAwarded}/{item.maxMarks})
                          </Typography>
                        </Stack>
                      )}
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            );
          })}
        </Stack>
      )}
    </Box>
  );
};
