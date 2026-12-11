import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  CircularProgress,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Radio,
  Select,
  Stack,
  TextField,
  Typography,
  Alert,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import { useNavigate, useParams } from 'react-router-dom';
import { questionApi } from '../../api/questionApi';
import { courseApi } from '../../api/courseApi';
import { Course } from '../../types/course';
import { QuestionDifficulty, QuestionType } from '../../types/exam';

interface OptionItem {
  optionLabel: string;
  optionText: string;
  isCorrect: boolean;
}

export const QuestionFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form fields
  const [courseId, setCourseId] = useState<number | ''>('');
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [questionType, setQuestionType] = useState<QuestionType>('MCQ_SINGLE');
  const [questionText, setQuestionText] = useState('');
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>('MEDIUM');
  const [marks, setMarks] = useState<number>(1);
  const [explanation, setExplanation] = useState('');
  const [evaluationGuide, setEvaluationGuide] = useState('');

  // Options
  const [options, setOptions] = useState<OptionItem[]>([
    { optionLabel: 'A', optionText: '', isCorrect: false },
    { optionLabel: 'B', optionText: '', isCorrect: false },
    { optionLabel: 'C', optionText: '', isCorrect: false },
    { optionLabel: 'D', optionText: '', isCorrect: false },
  ]);

  useEffect(() => {
    loadCourses();
    if (isEdit && id) {
      loadQuestion(Number(id));
    }
  }, [id]);

  const loadCourses = async () => {
    try {
      const data = await courseApi.getActiveCourses();
      setCourses(data);
      if (!isEdit && data.length > 0) {
        setCourseId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load courses', err);
    }
  };

  const loadQuestion = async (qId: number) => {
    setLoading(true);
    try {
      const q = await questionApi.getQuestionById(qId);
      setCourseId(q.courseId);
      setSubject(q.subject);
      setTopic(q.topic);
      setQuestionType(q.questionType);
      setQuestionText(q.questionText);
      setDifficulty(q.difficulty);
      setMarks(q.marks);
      setExplanation(q.explanation || '');
      setEvaluationGuide(q.evaluationGuide || '');

      if (q.options && q.options.length > 0) {
        setOptions(
          q.options.map((opt) => ({
            optionLabel: opt.optionLabel,
            optionText: opt.optionText,
            isCorrect: opt.isCorrect,
          }))
        );
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to load question');
    } finally {
      setLoading(false);
    }
  };

  // Adjust options automatically when questionType changes
  const handleTypeChange = (newType: QuestionType) => {
    setQuestionType(newType);
    if (newType === 'TRUE_FALSE') {
      setOptions([
        { optionLabel: 'A', optionText: 'True', isCorrect: true },
        { optionLabel: 'B', optionText: 'False', isCorrect: false },
      ]);
      setMarks(1);
    } else if (newType === 'MCQ_SINGLE' || newType === 'MCQ_MULTIPLE') {
      if (options.length < 2) {
        setOptions([
          { optionLabel: 'A', optionText: '', isCorrect: false },
          { optionLabel: 'B', optionText: '', isCorrect: false },
          { optionLabel: 'C', optionText: '', isCorrect: false },
          { optionLabel: 'D', optionText: '', isCorrect: false },
        ]);
      }
      if (marks === 10) setMarks(1);
    } else if (newType === 'DESCRIPTIVE') {
      setMarks(10);
    } else if (newType === 'SHORT_ANSWER') {
      setMarks(2);
    }
  };

  const handleAddOption = () => {
    const nextLabel = String.fromCharCode(65 + options.length);
    setOptions([...options, { optionLabel: nextLabel, optionText: '', isCorrect: false }]);
  };

  const handleRemoveOption = (index: number) => {
    if (options.length <= 2) {
      alert('A multiple-choice question must have at least 2 options');
      return;
    }
    const updated = options.filter((_, i) => i !== index).map((opt, i) => ({
      ...opt,
      optionLabel: String.fromCharCode(65 + i),
    }));
    setOptions(updated);
  };

  const handleOptionTextChange = (index: number, text: string) => {
    const updated = [...options];
    updated[index].optionText = text;
    setOptions(updated);
  };

  const handleSingleCorrectSelect = (index: number) => {
    const updated = options.map((opt, i) => ({
      ...opt,
      isCorrect: i === index,
    }));
    setOptions(updated);
  };

  const handleMultipleCorrectToggle = (index: number) => {
    const updated = [...options];
    updated[index].isCorrect = !updated[index].isCorrect;
    setOptions(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!courseId) {
      setErrorMessage('Please select a course');
      return;
    }
    if (!subject.trim() || !topic.trim()) {
      setErrorMessage('Subject and topic are required');
      return;
    }
    if (!questionText.trim()) {
      setErrorMessage('Question text is required');
      return;
    }
    if (marks <= 0) {
      setErrorMessage('Marks must be greater than zero');
      return;
    }

    // Validate options for objective types
    if (questionType === 'MCQ_SINGLE' || questionType === 'TRUE_FALSE') {
      const emptyOpt = options.find((o) => !o.optionText.trim());
      if (emptyOpt) {
        setErrorMessage('All options must have non-empty text');
        return;
      }
      const correctCount = options.filter((o) => o.isCorrect).length;
      if (correctCount !== 1) {
        setErrorMessage('Single choice and True/False questions must have exactly one correct option selected');
        return;
      }
    } else if (questionType === 'MCQ_MULTIPLE') {
      const emptyOpt = options.find((o) => !o.optionText.trim());
      if (emptyOpt) {
        setErrorMessage('All options must have non-empty text');
        return;
      }
      const correctCount = options.filter((o) => o.isCorrect).length;
      if (correctCount < 1) {
        setErrorMessage('Multiple choice question must have at least one correct option selected');
        return;
      }
    }

    setSubmitting(true);
    try {
      const isObjective =
        questionType === 'MCQ_SINGLE' || questionType === 'MCQ_MULTIPLE' || questionType === 'TRUE_FALSE';

      const payload = {
        courseId: Number(courseId),
        subject: subject.trim(),
        topic: topic.trim(),
        questionType,
        questionText: questionText.trim(),
        difficulty,
        marks: Number(marks),
        explanation: explanation.trim() || undefined,
        evaluationGuide: evaluationGuide.trim() || undefined,
        options: isObjective
          ? options.map((o, idx) => ({
              optionLabel: o.optionLabel,
              optionText: o.optionText.trim(),
              isCorrect: o.isCorrect,
              sortOrder: idx,
            }))
          : [],
      };

      if (isEdit && id) {
        await questionApi.updateQuestion(Number(id), payload);
      } else {
        await questionApi.createQuestion(payload);
      }

      navigate('/question-bank');
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to save question');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  const isObjective =
    questionType === 'MCQ_SINGLE' || questionType === 'MCQ_MULTIPLE' || questionType === 'TRUE_FALSE';

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate('/question-bank')}
        sx={{ mb: 2, textTransform: 'none', color: 'text.secondary' }}
      >
        Back to Question Bank
      </Button>

      <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)" mb={0.5}>
        {isEdit ? 'Edit Question' : 'Create New Question'}
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        {isEdit
          ? 'Update question details and options'
          : 'Define question metadata, answer keys, marks, and evaluation guidance'}
      </Typography>

      {errorMessage && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setErrorMessage(null)}>
          {errorMessage}
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <Grid container spacing={3}>
          {/* Main Question Details */}
          <Grid item xs={12} lg={8}>
            <Card sx={{ borderRadius: 2, mb: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="subtitle1" fontWeight={700} mb={2}>
                  Question Content
                </Typography>

                <TextField
                  label="Question Text"
                  fullWidth
                  multiline
                  rows={4}
                  required
                  placeholder="Enter the question clearly..."
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  sx={{ mb: 3 }}
                />

                {/* Options Section for Objective Questions */}
                {isObjective && (
                  <Box>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
                      <Box>
                        <Typography variant="subtitle2" fontWeight={700}>
                          Answer Options
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {questionType === 'MCQ_MULTIPLE'
                            ? 'Select checkboxes for all correct options'
                            : 'Select the radio button for the correct option'}
                        </Typography>
                      </Box>
                      {questionType !== 'TRUE_FALSE' && (
                        <Button
                          size="small"
                          startIcon={<AddIcon />}
                          onClick={handleAddOption}
                          sx={{ textTransform: 'none' }}
                        >
                          Add Option
                        </Button>
                      )}
                    </Stack>

                    <Stack spacing={2}>
                      {options.map((opt, idx) => (
                        <Paper
                          key={opt.optionLabel}
                          variant="outlined"
                          sx={{
                            p: 2,
                            borderRadius: 2,
                            bgcolor: opt.isCorrect ? '#f0fdf4' : '#ffffff',
                            borderColor: opt.isCorrect ? '#86efac' : '#e2e8f0',
                          }}
                        >
                          <Stack direction="row" alignItems="center" spacing={2}>
                            {questionType === 'MCQ_MULTIPLE' ? (
                              <Checkbox
                                checked={opt.isCorrect}
                                onChange={() => handleMultipleCorrectToggle(idx)}
                                color="success"
                              />
                            ) : (
                              <Radio
                                checked={opt.isCorrect}
                                onChange={() => handleSingleCorrectSelect(idx)}
                                color="success"
                              />
                            )}

                            <Typography variant="subtitle2" fontWeight={700} sx={{ minWidth: 24 }}>
                              {opt.optionLabel}.
                            </Typography>

                            <TextField
                              fullWidth
                              size="small"
                              placeholder={`Option ${opt.optionLabel} text`}
                              value={opt.optionText}
                              onChange={(e) => handleOptionTextChange(idx, e.target.value)}
                              disabled={questionType === 'TRUE_FALSE'}
                            />

                            {questionType !== 'TRUE_FALSE' && options.length > 2 && (
                              <IconButton size="small" color="error" onClick={() => handleRemoveOption(idx)}>
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            )}
                          </Stack>
                        </Paper>
                      ))}
                    </Stack>
                  </Box>
                )}

                {/* Descriptive Guidance */}
                {!isObjective && (
                  <Box sx={{ mt: 2 }}>
                    <TextField
                      label="Evaluation Guide / Rubric (For Trainers)"
                      fullWidth
                      multiline
                      rows={4}
                      placeholder="Outline key expected points, keywords, and criteria for manual evaluation..."
                      value={evaluationGuide}
                      onChange={(e) => setEvaluationGuide(e.target.value)}
                      helperText="Visible only to trainers during answer grading"
                    />
                  </Box>
                )}

                <Divider sx={{ my: 3 }} />

                <TextField
                  label="Explanation (Optional)"
                  fullWidth
                  multiline
                  rows={3}
                  placeholder="Explain why the answer is correct. Shown to students only after result publication."
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                />
              </CardContent>
            </Card>
          </Grid>

          {/* Classification & Metadata Sidebar */}
          <Grid item xs={12} lg={4}>
            <Card sx={{ borderRadius: 2, mb: 3 }}>
              <CardContent sx={{ p: 3 }}>
                <Typography variant="subtitle1" fontWeight={700} mb={2}>
                  Classification
                </Typography>

                <Stack spacing={2.5}>
                  <FormControl fullWidth size="small" required>
                    <InputLabel>Course</InputLabel>
                    <Select
                      label="Course"
                      value={courseId}
                      onChange={(e) => setCourseId(Number(e.target.value))}
                    >
                      {courses.map((c) => (
                        <MenuItem key={c.id} value={c.id}>
                          {c.courseName}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>

                  <TextField
                    label="Subject"
                    fullWidth
                    size="small"
                    required
                    placeholder="e.g. Java, Selenium, SQL"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />

                  <TextField
                    label="Topic"
                    fullWidth
                    size="small"
                    required
                    placeholder="e.g. OOP, Locators, Joins"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  />

                  <FormControl fullWidth size="small" required>
                    <InputLabel>Question Type</InputLabel>
                    <Select
                      label="Question Type"
                      value={questionType}
                      onChange={(e) => handleTypeChange(e.target.value as QuestionType)}
                    >
                      <MenuItem value="MCQ_SINGLE">MCQ Single</MenuItem>
                      <MenuItem value="MCQ_MULTIPLE">MCQ Multiple</MenuItem>
                      <MenuItem value="TRUE_FALSE">True / False</MenuItem>
                      <MenuItem value="SHORT_ANSWER">Short Answer</MenuItem>
                      <MenuItem value="DESCRIPTIVE">Descriptive</MenuItem>
                    </Select>
                  </FormControl>

                  <FormControl fullWidth size="small">
                    <InputLabel>Difficulty</InputLabel>
                    <Select
                      label="Difficulty"
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as QuestionDifficulty)}
                    >
                      <MenuItem value="EASY">Easy</MenuItem>
                      <MenuItem value="MEDIUM">Medium</MenuItem>
                      <MenuItem value="HARD">Hard</MenuItem>
                    </Select>
                  </FormControl>

                  <TextField
                    label="Marks"
                    type="number"
                    fullWidth
                    size="small"
                    required
                    inputProps={{ min: 0.5, step: 0.5 }}
                    value={marks}
                    onChange={(e) => setMarks(Number(e.target.value))}
                  />

                  <Button
                    type="submit"
                    variant="contained"
                    fullWidth
                    size="large"
                    disabled={submitting}
                    startIcon={submitting ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                    sx={{ bgcolor: '#1e40af', textTransform: 'none', py: 1.2, fontWeight: 700, mt: 1 }}
                  >
                    {submitting ? 'Saving...' : isEdit ? 'Update Question' : 'Save Question'}
                  </Button>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Grid>
      </form>
    </Box>
  );
};
