import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
  Alert,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import SaveIcon from '@mui/icons-material/Save';
import { useNavigate, useParams } from 'react-router-dom';
import { onlineExamApi } from '../../api/onlineExamApi';
import { courseApi } from '../../api/courseApi';
import { Course } from '../../types/course';
import { Batch } from '../../types/batch';
import { OnlineExamType } from '../../types/exam';

export const ExamFormPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form State
  const [examName, setExamName] = useState('');
  const [examType, setExamType] = useState<OnlineExamType>('TOPIC_TEST');
  const [courseId, setCourseId] = useState<number | ''>('');
  const [batchId, setBatchId] = useState<number | ''>('');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [examDate, setExamDate] = useState(new Date().toISOString().split('T')[0]);
  const [durationMinutes, setDurationMinutes] = useState<number>(60);
  const [passingMarks, setPassingMarks] = useState<number | ''>('');

  useEffect(() => {
    loadCourses();
    if (isEdit && id) {
      loadExam(Number(id));
    }
  }, [id]);

  useEffect(() => {
    if (courseId) {
      loadBatches(Number(courseId));
    } else {
      setBatches([]);
      setBatchId('');
    }
  }, [courseId]);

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

  const loadBatches = async (cId: number) => {
    try {
      const data = await courseApi.getBatchesByCourseId(cId);
      setBatches(data);
      if (!isEdit && data.length > 0) {
        setBatchId(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load batches', err);
    }
  };

  const loadExam = async (examId: number) => {
    setLoading(true);
    try {
      const exam = await onlineExamApi.getExamById(examId);
      setExamName(exam.examName);
      setExamType(exam.examType);
      setCourseId(exam.courseId);
      setBatchId(exam.batchId);
      setSubject(exam.subject || '');
      setDescription(exam.description || '');
      setExamDate(exam.examDate);
      setDurationMinutes(exam.durationMinutes);
      setPassingMarks(exam.passingMarks || '');

      // Also ensure batches for this course are loaded
      loadBatches(exam.courseId);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to load exam');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!examName.trim()) {
      setErrorMessage('Exam name is required');
      return;
    }
    if (!courseId) {
      setErrorMessage('Course is required');
      return;
    }
    if (!batchId) {
      setErrorMessage('Batch is required');
      return;
    }
    if (durationMinutes <= 0) {
      setErrorMessage('Duration must be greater than 0 minutes');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        examName: examName.trim(),
        examType,
        courseId: Number(courseId),
        batchId: Number(batchId),
        subject: subject.trim() || undefined,
        description: description.trim() || undefined,
        examDate,
        durationMinutes: Number(durationMinutes),
        passingMarks: passingMarks !== '' ? Number(passingMarks) : undefined,
      };

      if (isEdit && id) {
        await onlineExamApi.updateExam(Number(id), payload);
        navigate('/exams');
      } else {
        const created = await onlineExamApi.createExam(payload);
        // Prompt flow: Immediately direct to question selection!
        navigate(`/exams/${created.id}/questions`);
      }
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to save exam');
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

  return (
    <Box sx={{ p: { xs: 2, md: 3 } }}>
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate('/exams')}
        sx={{ mb: 2, textTransform: 'none', color: 'text.secondary' }}
      >
        Back to Exams
      </Button>

      <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)" mb={0.5}>
        {isEdit ? 'Edit Exam' : 'Create Exam'}
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        {isEdit
          ? 'Update exam schedule and metadata'
          : 'Step 1: Configure exam details and assign to course and batch'}
      </Typography>

      {errorMessage && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setErrorMessage(null)}>
          {errorMessage}
        </Alert>
      )}

      <Card sx={{ maxWidth: 800, borderRadius: 2 }}>
        <CardContent sx={{ p: 3.5 }}>
          <form onSubmit={handleSubmit}>
            <Grid container spacing={2.5}>
              <Grid item xs={12}>
                <TextField
                  label="Exam Name"
                  fullWidth
                  required
                  placeholder="e.g. Java Assessment - 1, Selenium Midterm"
                  value={examName}
                  onChange={(e) => setExamName(e.target.value)}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
                  <InputLabel>Exam Type</InputLabel>
                  <Select
                    label="Exam Type"
                    value={examType}
                    onChange={(e) => setExamType(e.target.value as OnlineExamType)}
                  >
                    <MenuItem value="TOPIC_TEST">Topic Test</MenuItem>
                    <MenuItem value="WEEKLY_TEST">Weekly Test</MenuItem>
                    <MenuItem value="MONTHLY_TEST">Monthly Test</MenuItem>
                    <MenuItem value="SUBJECT_TEST">Subject Test</MenuItem>
                    <MenuItem value="MOCK_TEST">Mock Test</MenuItem>
                    <MenuItem value="FINAL_ASSESSMENT">Final Assessment</MenuItem>
                    <MenuItem value="COURSE_COMPLETION">Course Completion</MenuItem>
                    <MenuItem value="PRACTICAL_ASSESSMENT">Practical Assessment</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={6}>
                <TextField
                  label="Subject / Module (Optional)"
                  fullWidth
                  placeholder="e.g. Core Java, OOP, TestNG"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required>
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
              </Grid>

              <Grid item xs={12} sm={6}>
                <FormControl fullWidth required disabled={!courseId}>
                  <InputLabel>Assigned Batch</InputLabel>
                  <Select
                    label="Assigned Batch"
                    value={batchId}
                    onChange={(e) => setBatchId(Number(e.target.value))}
                  >
                    {batches.map((b) => (
                      <MenuItem key={b.id} value={b.id}>
                        Batch #{b.batchNumber} - {b.batchName} ({b.trainerName || 'No trainer'})
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  label="Exam Date"
                  type="date"
                  fullWidth
                  required
                  InputLabelProps={{ shrink: true }}
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  label="Duration (Minutes)"
                  type="number"
                  fullWidth
                  required
                  inputProps={{ min: 5, step: 5 }}
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  helperText="Server enforced timer"
                />
              </Grid>

              <Grid item xs={12} sm={4}>
                <TextField
                  label="Passing Marks (Optional)"
                  type="number"
                  fullWidth
                  inputProps={{ min: 0, step: 1 }}
                  placeholder="Auto (70%)"
                  value={passingMarks}
                  onChange={(e) => setPassingMarks(e.target.value === '' ? '' : Number(e.target.value))}
                  helperText="Leave blank for institute default (70%)"
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  label="Exam Instructions / Description"
                  fullWidth
                  multiline
                  rows={3}
                  placeholder="Provide exam guidelines, instructions, or topics covered..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </Grid>

              <Grid item xs={12}>
                <Stack direction="row" spacing={2} justifyContent="flex-end" mt={2}>
                  <Button
                    variant="outlined"
                    onClick={() => navigate('/exams')}
                    sx={{ textTransform: 'none', px: 3 }}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={submitting}
                    startIcon={submitting ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                    sx={{ bgcolor: '#1e40af', textTransform: 'none', px: 4, fontWeight: 700 }}
                  >
                    {submitting ? 'Saving...' : isEdit ? 'Update Exam' : 'Next: Select Questions'}
                  </Button>
                </Stack>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>
    </Box>
  );
};
