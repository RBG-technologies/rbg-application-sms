import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Typography,
  Alert,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import PublishIcon from '@mui/icons-material/Publish';
import EditIcon from '@mui/icons-material/Edit';
import { useNavigate, useParams } from 'react-router-dom';
import { onlineExamApi } from '../../api/onlineExamApi';
import { OnlineExam } from '../../types/exam';
import { useAuth } from '../../context/AuthContext';

export const ExamPreviewPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const examId = Number(id);
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const [exam, setExam] = useState<OnlineExam | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadExam();
  }, [examId]);

  const loadExam = async () => {
    setLoading(true);
    try {
      const data = await onlineExamApi.getExamPreview(examId);
      setExam(data);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to load exam preview');
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!window.confirm('Publish this exam? Eligible batch students will be able to take it.')) return;
    try {
      await onlineExamApi.publishExam(examId);
      navigate('/exams');
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to publish exam');
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!exam) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">Exam not found</Alert>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1000, mx: 'auto' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
        <Button
          startIcon={<ArrowBackIcon />}
          onClick={() => navigate('/exams')}
          sx={{ textTransform: 'none', color: 'text.secondary' }}
        >
          Back to Exams
        </Button>

        <Stack direction="row" spacing={1.5}>
          {exam.status === 'DRAFT' && hasPermission('EXAM_UPDATE') && (
            <Button
              variant="outlined"
              startIcon={<EditIcon />}
              onClick={() => navigate(`/exams/${examId}/questions`)}
              sx={{ textTransform: 'none' }}
            >
              Modify Questions
            </Button>
          )}
          {exam.status === 'DRAFT' && hasPermission('EXAM_PUBLISH') && (
            <Button
              variant="contained"
              color="success"
              startIcon={<PublishIcon />}
              onClick={handlePublish}
              disabled={!exam.questions || exam.questions.length === 0}
              sx={{ textTransform: 'none', fontWeight: 600 }}
            >
              Publish Exam
            </Button>
          )}
        </Stack>
      </Stack>

      {errorMessage && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setErrorMessage(null)}>
          {errorMessage}
        </Alert>
      )}

      {/* Exam Header Overview */}
      <Card sx={{ mb: 3, borderRadius: 2, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <CardContent sx={{ p: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2}>
            <Box>
              <Typography variant="h5" fontWeight={800} color="var(--rbg-text-primary)">
                {exam.examName}
              </Typography>
              <Typography variant="body2" color="text.secondary" mt={0.5}>
                Course: {exam.courseName} | Batch: #{exam.batchNumber} - {exam.batchName}
              </Typography>
              {exam.description && (
                <Typography variant="body2" color="text.secondary" mt={1}>
                  {exam.description}
                </Typography>
              )}
            </Box>

            <Stack direction="row" spacing={2}>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center', borderRadius: 2, minWidth: 90 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  DURATION
                </Typography>
                <Typography variant="h6" fontWeight={700} color="var(--rbg-text-accent)">
                  {exam.durationMinutes}m
                </Typography>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center', borderRadius: 2, minWidth: 90 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  TOTAL MARKS
                </Typography>
                <Typography variant="h6" fontWeight={700} color="#15803d">
                  {exam.maxMarks}
                </Typography>
              </Paper>
              <Paper variant="outlined" sx={{ p: 1.5, textAlign: 'center', borderRadius: 2, minWidth: 90 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  PASSING
                </Typography>
                <Typography variant="h6" fontWeight={700} color="#b45309">
                  {exam.passingMarks}
                </Typography>
              </Paper>
            </Stack>
          </Stack>
        </CardContent>
      </Card>

      {/* Questions Preview List */}
      <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)" mb={2}>
        Questions Preview ({exam.questions?.length || 0})
      </Typography>

      {!exam.questions || exam.questions.length === 0 ? (
        <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
          <Typography variant="body1" color="text.secondary">
            No questions assigned to this exam yet.
          </Typography>
        </Paper>
      ) : (
        <Stack spacing={2.5}>
          {exam.questions.map((q, idx) => (
            <Card key={q.id} sx={{ borderRadius: 2, border: '1px solid var(--rbg-border)' }}>
              <CardContent sx={{ p: 3 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1.5}>
                  <Stack direction="row" spacing={1.5} alignItems="center">
                    <Chip label={`Q${idx + 1}`} size="small" color="primary" sx={{ fontWeight: 700 }} />
                    <Chip label={q.questionType.replace(/_/g, ' ')} size="small" variant="outlined" />
                    <Chip label={q.difficulty} size="small" variant="outlined" />
                  </Stack>
                  <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-accent)">
                    {q.marks} {q.marks === 1 ? 'Mark' : 'Marks'}
                  </Typography>
                </Stack>

                <Typography variant="body1" fontWeight={600} color="var(--rbg-text-primary)" paragraph>
                  {q.questionText}
                </Typography>

                {/* Options for objective questions */}
                {q.options && q.options.length > 0 && (
                  <Stack spacing={1} my={2}>
                    {q.options.map((opt) => (
                      <Paper
                        key={opt.optionLabel}
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          display: 'flex',
                          alignItems: 'center',
                          borderRadius: 2,
                          bgcolor: opt.isCorrect ? '#f0fdf4' : '#ffffff',
                          borderColor: opt.isCorrect ? '#86efac' : '#e2e8f0',
                        }}
                      >
                        {opt.isCorrect ? (
                          <CheckCircleIcon color="success" sx={{ mr: 1.5, fontSize: 20 }} />
                        ) : (
                          <RadioButtonUncheckedIcon sx={{ mr: 1.5, fontSize: 20, color: '#94a3b8' }} />
                        )}
                        <Typography variant="body2" fontWeight={600} sx={{ mr: 1.5, minWidth: 24 }}>
                          {opt.optionLabel}.
                        </Typography>
                        <Typography variant="body2" sx={{ flexGrow: 1 }}>
                          {opt.optionText}
                        </Typography>
                        {opt.isCorrect && (
                          <Chip label="Correct Answer" size="small" color="success" sx={{ fontSize: '0.7rem' }} />
                        )}
                      </Paper>
                    ))}
                  </Stack>
                )}

                {/* Descriptive evaluation guide */}
                {q.evaluationGuide && (
                  <Box sx={{ mt: 2, p: 2, bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2, borderLeft: '4px solid #1e40af' }}>
                    <Typography variant="caption" fontWeight={700} color="var(--rbg-text-accent)" display="block">
                      TRAINER EVALUATION CRITERIA
                    </Typography>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 0.5 }}>
                      {q.evaluationGuide}
                    </Typography>
                  </Box>
                )}

                {/* Explanation */}
                {q.explanation && (
                  <Box sx={{ mt: 1.5, p: 2, bgcolor: 'var(--rbg-bg-soft-blue)', borderRadius: 2, borderLeft: '4px solid #3b82f6' }}>
                    <Typography variant="caption" fontWeight={700} color="var(--rbg-text-accent)" display="block">
                      EXPLANATION
                    </Typography>
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 0.5 }}>
                      {q.explanation}
                    </Typography>
                  </Box>
                )}
              </CardContent>
            </Card>
          ))}
        </Stack>
      )}
    </Box>
  );
};
