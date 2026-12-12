import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Pagination,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
  CircularProgress,
  Alert,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import VisibilityIcon from '@mui/icons-material/Visibility';
import BlockIcon from '@mui/icons-material/Block';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import { useNavigate } from 'react-router-dom';
import { questionApi } from '../../api/questionApi';
import { courseApi } from '../../api/courseApi';
import { Course } from '../../types/course';
import { Question, QuestionDifficulty, QuestionStatus, QuestionType } from '../../types/exam';
import { useAuth } from '../../context/AuthContext';

export const QuestionBankPage: React.FC = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<number | ''>('');
  const [selectedType, setSelectedType] = useState<QuestionType | ''>('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<QuestionDifficulty | ''>('');
  const [selectedStatus, setSelectedStatus] = useState<QuestionStatus | ''>('ACTIVE');

  // Preview Dialog
  const [previewQuestion, setPreviewQuestion] = useState<Question | null>(null);

  // Action message
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    loadQuestions();
  }, [page, selectedCourse, selectedType, selectedDifficulty, selectedStatus]);

  const loadCourses = async () => {
    try {
      const data = await courseApi.getActiveCourses();
      setCourses(data);
    } catch (err) {
      console.error('Failed to load courses', err);
    }
  };

  const loadQuestions = async () => {
    setLoading(true);
    try {
      const data = await questionApi.getQuestions({
        search: search.trim() || undefined,
        courseId: selectedCourse || undefined,
        questionType: selectedType || undefined,
        difficulty: selectedDifficulty || undefined,
        status: selectedStatus || undefined,
        page,
        size: 15,
        sortBy: 'id',
        sortDir: 'desc',
      });
      setQuestions(data.data.content || []);
      setTotalElements(data.data.totalElements || 0);
      setTotalPages(data.data.totalPages || 1);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadQuestions();
  };

  const handleDeactivate = async (id: number) => {
    if (!window.confirm('Are you sure you want to deactivate this question?')) return;
    try {
      await questionApi.deactivateQuestion(id);
      setSuccessMessage('Question deactivated successfully');
      loadQuestions();
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to deactivate question');
    }
  };

  const getTypeChip = (type: QuestionType) => {
    switch (type) {
      case 'MCQ_SINGLE':
        return <Chip label="MCQ Single" size="small" sx={{ bgcolor: '#e0f2fe', color: 'var(--rbg-text-accent)', fontWeight: 600 }} />;
      case 'MCQ_MULTIPLE':
        return <Chip label="MCQ Multiple" size="small" sx={{ bgcolor: '#e0e7ff', color: '#4338ca', fontWeight: 600 }} />;
      case 'TRUE_FALSE':
        return <Chip label="True / False" size="small" sx={{ bgcolor: '#fef3c7', color: '#b45309', fontWeight: 600 }} />;
      case 'SHORT_ANSWER':
        return <Chip label="Short Answer" size="small" sx={{ bgcolor: '#f3e8ff', color: '#7e22ce', fontWeight: 600 }} />;
      case 'DESCRIPTIVE':
        return <Chip label="Descriptive" size="small" sx={{ bgcolor: '#fce7f3', color: '#be185d', fontWeight: 600 }} />;
      default:
        return <Chip label={type} size="small" />;
    }
  };

  const getDifficultyChip = (diff: QuestionDifficulty) => {
    switch (diff) {
      case 'EASY':
        return <Chip label="Easy" size="small" color="success" variant="outlined" />;
      case 'MEDIUM':
        return <Chip label="Medium" size="small" color="warning" variant="outlined" />;
      case 'HARD':
        return <Chip label="Hard" size="small" color="error" variant="outlined" />;
      default:
        return <Chip label={diff} size="small" />;
    }
  };

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      {/* Header */}
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} mb={3}>
        <Box>
          <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)">
            Question Bank
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Manage reusable questions, assessments, and question categories
          </Typography>
        </Box>
        {hasPermission('QUESTION_CREATE') && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => navigate('/question-bank/create')}
            sx={{ bgcolor: '#1e40af', textTransform: 'none', px: 2.5, fontWeight: 600 }}
          >
            Create Question
          </Button>
        )}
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

      {/* Filters Card */}
      <Card sx={{ mb: 3, borderRadius: 2 }}>
        <CardContent sx={{ p: 2.5 }}>
          <form onSubmit={handleSearchSubmit}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={3.5}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search questions, subjects, topics..."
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
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Course</InputLabel>
                  <Select
                    label="Course"
                    value={selectedCourse}
                    onChange={(e) => {
                      setSelectedCourse(e.target.value as number | '');
                      setPage(0);
                    }}
                  >
                    <MenuItem value="">All Courses</MenuItem>
                    {courses.map((c) => (
                      <MenuItem key={c.id} value={c.id}>
                        {c.courseName}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Question Type</InputLabel>
                  <Select
                    label="Question Type"
                    value={selectedType}
                    onChange={(e) => {
                      setSelectedType(e.target.value as QuestionType | '');
                      setPage(0);
                    }}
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
              <Grid item xs={12} sm={6} md={1.8}>
                <FormControl fullWidth size="small">
                  <InputLabel>Difficulty</InputLabel>
                  <Select
                    label="Difficulty"
                    value={selectedDifficulty}
                    onChange={(e) => {
                      setSelectedDifficulty(e.target.value as QuestionDifficulty | '');
                      setPage(0);
                    }}
                  >
                    <MenuItem value="">All Difficulties</MenuItem>
                    <MenuItem value="EASY">Easy</MenuItem>
                    <MenuItem value="MEDIUM">Medium</MenuItem>
                    <MenuItem value="HARD">Hard</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={1.7}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    label="Status"
                    value={selectedStatus}
                    onChange={(e) => {
                      setSelectedStatus(e.target.value as QuestionStatus | '');
                      setPage(0);
                    }}
                  >
                    <MenuItem value="">All</MenuItem>
                    <MenuItem value="ACTIVE">Active</MenuItem>
                    <MenuItem value="INACTIVE">Inactive</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={1}>
                <Button type="submit" variant="outlined" fullWidth sx={{ height: 40, textTransform: 'none' }}>
                  Filter
                </Button>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>

      {/* Questions Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <Table>
          <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, width: '4%' }}>#</TableCell>
              <TableCell sx={{ fontWeight: 700, width: '40%' }}>Question</TableCell>
              <TableCell sx={{ fontWeight: 700, width: '14%' }}>Course / Subject</TableCell>
              <TableCell sx={{ fontWeight: 700, width: '13%' }}>Type</TableCell>
              <TableCell sx={{ fontWeight: 700, width: '10%' }}>Difficulty</TableCell>
              <TableCell sx={{ fontWeight: 700, width: '7%' }} align="center">
                Marks
              </TableCell>
              <TableCell sx={{ fontWeight: 700, width: '6%' }} align="center">
                Status
              </TableCell>
              <TableCell sx={{ fontWeight: 700, width: '6%' }} align="right">
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                  <CircularProgress size={32} />
                  <Typography variant="body2" color="text.secondary" mt={1}>
                    Loading questions...
                  </Typography>
                </TableCell>
              </TableRow>
            ) : questions.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                  <HelpOutlineIcon sx={{ fontSize: 44, color: 'text.secondary', mb: 1 }} />
                  <Typography variant="subtitle1" fontWeight={600} color="text.secondary">
                    No questions found
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Try adjusting your filters or create a new question.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              questions.map((q, idx) => (
                <TableRow key={q.id} hover>
                  <TableCell>{page * 15 + idx + 1}</TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600} color="var(--rbg-text-primary)" noWrap sx={{ maxWidth: 450 }}>
                      {q.questionText}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Topic: {q.topic}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={500}>
                      {q.courseName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {q.subject}
                    </Typography>
                  </TableCell>
                  <TableCell>{getTypeChip(q.questionType)}</TableCell>
                  <TableCell>{getDifficultyChip(q.difficulty)}</TableCell>
                  <TableCell align="center">
                    <Chip label={`${q.marks}M`} size="small" variant="outlined" sx={{ fontWeight: 700 }} />
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      label={q.status}
                      size="small"
                      color={q.status === 'ACTIVE' ? 'success' : 'default'}
                      variant={q.status === 'ACTIVE' ? 'filled' : 'outlined'}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      <Tooltip title="Preview">
                        <IconButton size="small" color="primary" onClick={() => setPreviewQuestion(q)}>
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>
                      {hasPermission('QUESTION_UPDATE') && (
                        <Tooltip title="Edit">
                          <IconButton size="small" color="info" onClick={() => navigate(`/question-bank/${q.id}/edit`)}>
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                      {hasPermission('QUESTION_DELETE') && q.status === 'ACTIVE' && (
                        <Tooltip title="Deactivate">
                          <IconButton size="small" color="error" onClick={() => handleDeactivate(q.id)}>
                            <BlockIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}
                    </Stack>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      {totalPages > 1 && (
        <Box sx={{ mt: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="caption" color="text.secondary">
            Showing {questions.length} of {totalElements} questions
          </Typography>
          <Pagination
            count={totalPages}
            page={page + 1}
            onChange={(_, val) => setPage(val - 1)}
            color="primary"
            shape="rounded"
          />
        </Box>
      )}

      {/* Question Preview Modal */}
      <Dialog
        open={Boolean(previewQuestion)}
        onClose={() => setPreviewQuestion(null)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        {previewQuestion && (
          <>
            <DialogTitle sx={{ borderBottom: '1px solid var(--rbg-border)', pb: 2 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center">
                <Box>
                  <Typography variant="h6" fontWeight={700}>
                    Question Preview
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {previewQuestion.courseName} | {previewQuestion.subject} &gt; {previewQuestion.topic}
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1}>
                  {getTypeChip(previewQuestion.questionType)}
                  {getDifficultyChip(previewQuestion.difficulty)}
                  <Chip label={`${previewQuestion.marks} Marks`} color="primary" size="small" />
                </Stack>
              </Stack>
            </DialogTitle>
            <DialogContent sx={{ py: 3 }}>
              <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" paragraph>
                {previewQuestion.questionText}
              </Typography>

              {previewQuestion.options && previewQuestion.options.length > 0 && (
                <Stack spacing={1.5} my={2}>
                  {previewQuestion.options.map((opt) => (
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

              {previewQuestion.evaluationGuide && (
                <Box sx={{ mt: 2.5, p: 2, bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2, borderLeft: '4px solid #1e40af' }}>
                  <Typography variant="caption" fontWeight={700} color="var(--rbg-text-accent)" display="block">
                    EVALUATION GUIDE (TRAINER)
                  </Typography>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 0.5 }}>
                    {previewQuestion.evaluationGuide}
                  </Typography>
                </Box>
              )}

              {previewQuestion.explanation && (
                <Box sx={{ mt: 2, p: 2, bgcolor: 'var(--rbg-bg-soft-blue)', borderRadius: 2, borderLeft: '4px solid #3b82f6' }}>
                  <Typography variant="caption" fontWeight={700} color="var(--rbg-text-accent)" display="block">
                    EXPLANATION
                  </Typography>
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-line', mt: 0.5 }}>
                    {previewQuestion.explanation}
                  </Typography>
                </Box>
              )}
            </DialogContent>
            <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid var(--rbg-border)' }}>
              <Button onClick={() => setPreviewQuestion(null)} sx={{ textTransform: 'none' }}>
                Close
              </Button>
            </DialogActions>
          </>
        )}
      </Dialog>
    </Box>
  );
};
