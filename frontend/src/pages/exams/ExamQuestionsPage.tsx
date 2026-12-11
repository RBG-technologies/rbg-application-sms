import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Tooltip,
  Typography,
  Alert,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SearchIcon from '@mui/icons-material/Search';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline';
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import SaveIcon from '@mui/icons-material/Save';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PublishIcon from '@mui/icons-material/Publish';
import { useNavigate, useParams } from 'react-router-dom';
import { onlineExamApi } from '../../api/onlineExamApi';
import { questionApi } from '../../api/questionApi';
import { OnlineExam, Question, QuestionDifficulty, QuestionType } from '../../types/exam';

export const ExamQuestionsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const examId = Number(id);
  const navigate = useNavigate();

  const [exam, setExam] = useState<OnlineExam | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Selected questions in ordered list
  const [selectedQuestions, setSelectedQuestions] = useState<Question[]>([]);

  // Question bank search/filter
  const [bankQuestions, setBankQuestions] = useState<Question[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<QuestionType | ''>('');
  const [diffFilter, setDiffFilter] = useState<QuestionDifficulty | ''>('');
  const [loadingBank, setLoadingBank] = useState(false);

  useEffect(() => {
    loadExamAndQuestions();
  }, [examId]);

  const loadExamAndQuestions = async () => {
    setLoading(true);
    try {
      const examData = await onlineExamApi.getExamById(examId);
      setExam(examData);

      // Load already selected questions
      if (examData.questions && examData.questions.length > 0) {
        const existingQ: Question[] = examData.questions.map((eq) => ({
          id: eq.questionId,
          courseId: examData.courseId,
          subject: eq.subject,
          topic: eq.topic,
          questionType: eq.questionType,
          questionText: eq.questionText,
          difficulty: eq.difficulty,
          marks: eq.marks,
          explanation: eq.explanation,
          evaluationGuide: eq.evaluationGuide,
          status: 'ACTIVE',
          options: eq.options,
        }));
        setSelectedQuestions(existingQ);
      }

      // Load initial question bank for this course
      loadBankQuestions(examData.courseId);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to load exam');
    } finally {
      setLoading(false);
    }
  };

  const loadBankQuestions = async (courseId?: number) => {
    setLoadingBank(true);
    try {
      const cId = courseId || (exam ? exam.courseId : undefined);
      const data = await questionApi.getQuestions({
        courseId: cId,
        search: search.trim() || undefined,
        questionType: typeFilter || undefined,
        difficulty: diffFilter || undefined,
        status: 'ACTIVE',
        size: 50,
      });
      setBankQuestions(data.data.content || []);
    } catch (err) {
      console.error('Failed to load question bank', err);
    } finally {
      setLoadingBank(false);
    }
  };

  const handleBankFilterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loadBankQuestions();
  };

  const handleAddQuestion = (q: Question) => {
    if (selectedQuestions.some((item) => item.id === q.id)) return;
    setSelectedQuestions([...selectedQuestions, q]);
  };

  const handleRemoveQuestion = (qId: number) => {
    setSelectedQuestions(selectedQuestions.filter((item) => item.id !== qId));
  };

  const handleMoveUp = (index: number) => {
    if (index === 0) return;
    const updated = [...selectedQuestions];
    const temp = updated[index - 1];
    updated[index - 1] = updated[index];
    updated[index] = temp;
    setSelectedQuestions(updated);
  };

  const handleMoveDown = (index: number) => {
    if (index === selectedQuestions.length - 1) return;
    const updated = [...selectedQuestions];
    const temp = updated[index + 1];
    updated[index + 1] = updated[index];
    updated[index] = temp;
    setSelectedQuestions(updated);
  };

  const handleSaveQuestions = async () => {
    if (selectedQuestions.length === 0) {
      setErrorMessage('Please select at least one question for the exam');
      return;
    }

    setSaving(true);
    setErrorMessage(null);
    try {
      const questionIds = selectedQuestions.map((q) => q.id);
      const updatedExam = await onlineExamApi.selectQuestions(examId, questionIds);
      setExam(updatedExam);
      setSuccessMessage('Exam questions saved successfully!');
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to save questions');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    if (selectedQuestions.length === 0) {
      setErrorMessage('Cannot publish an exam with no questions');
      return;
    }
    if (!window.confirm('Publish this exam now for batch students?')) return;

    try {
      // First ensure questions are saved
      const questionIds = selectedQuestions.map((q) => q.id);
      await onlineExamApi.selectQuestions(examId, questionIds);
      await onlineExamApi.publishExam(examId);
      navigate('/exams');
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to publish exam');
    }
  };

  const totalMarks = selectedQuestions.reduce((sum, q) => sum + Number(q.marks), 0);

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate('/exams')}
        sx={{ mb: 2, textTransform: 'none', color: 'text.secondary' }}
      >
        Back to Exams
      </Button>

      {/* Header Banner */}
      <Paper
        sx={{
          p: 3,
          mb: 3,
          borderRadius: 2,
          bgcolor: 'var(--rbg-text-primary)',
          color: '#ffffff',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 2,
        }}
      >
        <Box>
          <Typography variant="h5" fontWeight={700}>
            {exam?.examName}
          </Typography>
          <Typography variant="body2" sx={{ color: '#94a3b8', mt: 0.5 }}>
            Course: {exam?.courseName} | Batch: #{exam?.batchNumber} ({exam?.batchName}) | Duration:{' '}
            {exam?.durationMinutes} mins
          </Typography>
        </Box>

        <Stack direction="row" spacing={3} alignItems="center">
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="caption" sx={{ color: '#94a3b8', textTransform: 'uppercase' }}>
              Selected Questions
            </Typography>
            <Typography variant="h5" fontWeight={800} sx={{ color: '#38bdf8' }}>
              {selectedQuestions.length}
            </Typography>
          </Box>
          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="caption" sx={{ color: '#94a3b8', textTransform: 'uppercase' }}>
              Total Max Marks
            </Typography>
            <Typography variant="h5" fontWeight={800} sx={{ color: '#4ade80' }}>
              {totalMarks}
            </Typography>
          </Box>
        </Stack>
      </Paper>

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

      {/* Action Buttons Bar */}
      <Stack direction="row" spacing={2} justifyContent="flex-end" mb={3}>
        <Button
          variant="outlined"
          startIcon={<VisibilityIcon />}
          onClick={() => navigate(`/exams/${examId}/preview`)}
          sx={{ textTransform: 'none' }}
        >
          Preview Exam
        </Button>
        <Button
          variant="contained"
          color="primary"
          startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
          onClick={handleSaveQuestions}
          disabled={saving}
          sx={{ bgcolor: '#1e40af', textTransform: 'none', fontWeight: 600, px: 3 }}
        >
          {saving ? 'Saving...' : 'Save Question Set'}
        </Button>
        {exam?.status === 'DRAFT' && (
          <Button
            variant="contained"
            color="success"
            startIcon={<PublishIcon />}
            onClick={handlePublish}
            disabled={selectedQuestions.length === 0}
            sx={{ textTransform: 'none', fontWeight: 600, px: 3 }}
          >
            Publish Exam
          </Button>
        )}
      </Stack>

      <Grid container spacing={3}>
        {/* Left Column: Currently Selected Questions */}
        <Grid item xs={12} lg={6}>
          <Card sx={{ borderRadius: 2, height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                <Box>
                  <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)">
                    Selected Questions ({selectedQuestions.length})
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Questions will appear to students in this exact sequence
                  </Typography>
                </Box>
                <Chip label={`Total: ${totalMarks} Marks`} color="primary" size="small" sx={{ fontWeight: 700 }} />
              </Stack>

              {selectedQuestions.length === 0 ? (
                <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    No questions selected yet. Browse the Question Bank on the right and click "+ Add" to include questions.
                  </Typography>
                </Paper>
              ) : (
                <Stack spacing={1.5} sx={{ maxHeight: 600, overflowY: 'auto', pr: 0.5 }}>
                  {selectedQuestions.map((q, idx) => (
                    <Paper
                      key={q.id}
                      variant="outlined"
                      sx={{
                        p: 1.5,
                        borderRadius: 2,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        '&:hover': { bgcolor: 'var(--rbg-bg-subtle)' },
                      }}
                    >
                      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Chip label={idx + 1} size="small" sx={{ fontWeight: 700, minWidth: 28 }} />
                        <Box sx={{ minWidth: 0 }}>
                          <Typography variant="body2" fontWeight={600} noWrap sx={{ maxWidth: 280 }}>
                            {q.questionText}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {q.subject} &gt; {q.topic} | {q.questionType}
                          </Typography>
                        </Box>
                      </Stack>

                      <Stack direction="row" alignItems="center" spacing={0.5}>
                        <Chip label={`${q.marks}M`} size="small" variant="outlined" sx={{ fontWeight: 700 }} />
                        <Tooltip title="Move Up">
                          <span>
                            <IconButton size="small" onClick={() => handleMoveUp(idx)} disabled={idx === 0}>
                              <ArrowUpwardIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Move Down">
                          <span>
                            <IconButton
                              size="small"
                              onClick={() => handleMoveDown(idx)}
                              disabled={idx === selectedQuestions.length - 1}
                            >
                              <ArrowDownwardIcon fontSize="small" />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Remove">
                          <IconButton size="small" color="error" onClick={() => handleRemoveQuestion(q.id)}>
                            <RemoveCircleOutlineIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </Paper>
                  ))}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>

        {/* Right Column: Question Bank Browser */}
        <Grid item xs={12} lg={6}>
          <Card sx={{ borderRadius: 2, height: '100%' }}>
            <CardContent sx={{ p: 2.5 }}>
              <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" mb={1}>
                Available Questions in Bank ({exam?.courseName})
              </Typography>

              {/* Filter controls */}
              <form onSubmit={handleBankFilterSubmit}>
                <Grid container spacing={1.5} mb={2}>
                  <Grid item xs={12} sm={4}>
                    <TextField
                      fullWidth
                      size="small"
                      placeholder="Search questions..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      InputProps={{
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchIcon fontSize="small" color="action" />
                          </InputAdornment>
                        ),
                      }}
                    />
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Type</InputLabel>
                      <Select
                        label="Type"
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value as QuestionType | '')}
                      >
                        <MenuItem value="">All Types</MenuItem>
                        <MenuItem value="MCQ_SINGLE">MCQ Single</MenuItem>
                        <MenuItem value="MCQ_MULTIPLE">MCQ Multiple</MenuItem>
                        <MenuItem value="TRUE_FALSE">True / False</MenuItem>
                        <MenuItem value="SHORT_ANSWER">Short Answer</MenuItem>
                        <MenuItem value="DESCRIPTIVE">Descriptive</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={6} sm={3}>
                    <FormControl fullWidth size="small">
                      <InputLabel>Difficulty</InputLabel>
                      <Select
                        label="Difficulty"
                        value={diffFilter}
                        onChange={(e) => setDiffFilter(e.target.value as QuestionDifficulty | '')}
                      >
                        <MenuItem value="">All</MenuItem>
                        <MenuItem value="EASY">Easy</MenuItem>
                        <MenuItem value="MEDIUM">Medium</MenuItem>
                        <MenuItem value="HARD">Hard</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid item xs={12} sm={2}>
                    <Button type="submit" variant="outlined" fullWidth sx={{ height: 40, textTransform: 'none' }}>
                      Filter
                    </Button>
                  </Grid>
                </Grid>
              </form>

              <Divider sx={{ mb: 2 }} />

              {loadingBank ? (
                <Box sx={{ py: 6, textAlign: 'center' }}>
                  <CircularProgress size={28} />
                </Box>
              ) : bankQuestions.length === 0 ? (
                <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    No active questions found in bank matching criteria.
                  </Typography>
                </Paper>
              ) : (
                <Stack spacing={1.5} sx={{ maxHeight: 600, overflowY: 'auto', pr: 0.5 }}>
                  {bankQuestions.map((q) => {
                    const isSelected = selectedQuestions.some((sq) => sq.id === q.id);
                    return (
                      <Paper
                        key={q.id}
                        variant="outlined"
                        sx={{
                          p: 1.5,
                          borderRadius: 2,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          bgcolor: isSelected ? '#f8fafc' : '#ffffff',
                          borderColor: isSelected ? '#cbd5e1' : '#e2e8f0',
                        }}
                      >
                        <Box sx={{ minWidth: 0, flexGrow: 1, mr: 1.5 }}>
                          <Typography
                            variant="body2"
                            fontWeight={600}
                            color={isSelected ? 'text.secondary' : '#0f172a'}
                            noWrap
                            sx={{ maxWidth: 300 }}
                          >
                            {q.questionText}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {q.subject} &gt; {q.topic} | {q.questionType} | {q.difficulty}
                          </Typography>
                        </Box>

                        <Stack direction="row" spacing={1} alignItems="center">
                          <Chip label={`${q.marks}M`} size="small" variant="outlined" />
                          {isSelected ? (
                            <Button
                              size="small"
                              variant="outlined"
                              color="error"
                              onClick={() => handleRemoveQuestion(q.id)}
                              sx={{ textTransform: 'none', minWidth: 70 }}
                            >
                              Remove
                            </Button>
                          ) : (
                            <Button
                              size="small"
                              variant="contained"
                              startIcon={<AddCircleOutlineIcon />}
                              onClick={() => handleAddQuestion(q)}
                              sx={{ bgcolor: '#1e40af', textTransform: 'none', minWidth: 70 }}
                            >
                              Add
                            </Button>
                          )}
                        </Stack>
                      </Paper>
                    );
                  })}
                </Stack>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};
