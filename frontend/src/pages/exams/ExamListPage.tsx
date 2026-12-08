import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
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
  Alert,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SearchIcon from '@mui/icons-material/Search';
import EditIcon from '@mui/icons-material/Edit';
import PlaylistAddCheckIcon from '@mui/icons-material/PlaylistAddCheck';
import VisibilityIcon from '@mui/icons-material/Visibility';
import PublishIcon from '@mui/icons-material/Publish';
import AssessmentIcon from '@mui/icons-material/Assessment';
import LockIcon from '@mui/icons-material/Lock';
import CancelIcon from '@mui/icons-material/Cancel';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import { useNavigate } from 'react-router-dom';
import { onlineExamApi } from '../../api/onlineExamApi';
import { courseApi } from '../../api/courseApi';
import { Course } from '../../types/course';
import { OnlineExamStatus, OnlineExamSummary, OnlineExamType } from '../../types/exam';
import { useAuth } from '../../context/AuthContext';

export const ExamListPage: React.FC = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const [exams, setExams] = useState<OnlineExamSummary[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCourse, setSelectedCourse] = useState<number | ''>('');
  const [selectedType, setSelectedType] = useState<OnlineExamType | ''>('');
  const [selectedStatus, setSelectedStatus] = useState<OnlineExamStatus | ''>('');

  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    loadCourses();
  }, []);

  useEffect(() => {
    loadExams();
  }, [page, selectedCourse, selectedType, selectedStatus]);

  const loadCourses = async () => {
    try {
      const data = await courseApi.getActiveCourses();
      setCourses(data);
    } catch (err) {
      console.error('Failed to load courses', err);
    }
  };

  const loadExams = async () => {
    setLoading(true);
    try {
      const data = await onlineExamApi.getExams({
        search: search.trim() || undefined,
        courseId: selectedCourse || undefined,
        examType: selectedType || undefined,
        status: selectedStatus || undefined,
        page,
        size: 10,
        sortBy: 'id',
        sortDir: 'desc',
      });
      setExams(data.data.content || []);
      setTotalElements(data.data.totalElements || 0);
      setTotalPages(data.data.totalPages || 1);
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to load exams');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(0);
    loadExams();
  };

  const handlePublish = async (id: number) => {
    if (!window.confirm('Publish this exam? Students in the assigned batch will be able to take it.')) return;
    try {
      await onlineExamApi.publishExam(id);
      setSuccessMessage('Exam published successfully');
      loadExams();
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to publish exam');
    }
  };

  const handleClose = async (id: number) => {
    if (!window.confirm('Close this exam? No further submissions or attempts will be allowed.')) return;
    try {
      await onlineExamApi.closeExam(id);
      setSuccessMessage('Exam closed successfully');
      loadExams();
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to close exam');
    }
  };

  const handleCancel = async (id: number) => {
    if (!window.confirm('Cancel this exam?')) return;
    try {
      await onlineExamApi.cancelExam(id);
      setSuccessMessage('Exam cancelled');
      loadExams();
    } catch (err: any) {
      setErrorMessage(err.response?.data?.message || 'Failed to cancel exam');
    }
  };

  const getStatusChip = (status: OnlineExamStatus) => {
    switch (status) {
      case 'DRAFT':
        return <Chip label="Draft" size="small" sx={{ bgcolor: '#f1f5f9', color: '#475569', fontWeight: 600 }} />;
      case 'PUBLISHED':
      case 'ACTIVE':
        return <Chip label="Published" size="small" color="primary" sx={{ fontWeight: 600 }} />;
      case 'CLOSED':
        return <Chip label="Closed" size="small" color="warning" sx={{ fontWeight: 600 }} />;
      case 'RESULT_PUBLISHED':
        return <Chip label="Results Published" size="small" color="success" sx={{ fontWeight: 600 }} />;
      case 'CANCELLED':
        return <Chip label="Cancelled" size="small" color="error" variant="outlined" />;
      default:
        return <Chip label={status} size="small" />;
    }
  };

  return (
    <Box sx={{ pb: 4 }}>
      {/* Header */}
      <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} spacing={2} mb={3}>
        <Box>
          <Typography variant="h5" fontWeight={700} color="#344A47">
            Online Examinations
          </Typography>
          <Typography variant="body2" color="#84918F">
            Create, schedule, assign questions, monitor submissions, and evaluate assessments
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap>
          {hasPermission('QUESTION_VIEW') && (
            <Button
              variant="outlined"
              onClick={() => navigate('/question-bank')}
            >
              Question Bank
            </Button>
          )}
          {hasPermission('RESULT_VIEW') && (
            <Button
              variant="outlined"
              onClick={() => navigate('/results')}
            >
              Exam Results
            </Button>
          )}
          {hasPermission('EXAM_CREATE') && (
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => navigate('/exams/create')}
              sx={{ px: 2.5 }}
            >
              Create Exam
            </Button>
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

      {/* Filters Card */}
      <Card sx={{ mb: 3, borderRadius: 2 }}>
        <CardContent sx={{ p: 2.5 }}>
          <form onSubmit={handleSearchSubmit}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={4}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search exam name or subject..."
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
              <Grid item xs={12} sm={6} md={2.5}>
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
                  <InputLabel>Exam Type</InputLabel>
                  <Select
                    label="Exam Type"
                    value={selectedType}
                    onChange={(e) => {
                      setSelectedType(e.target.value as OnlineExamType | '');
                      setPage(0);
                    }}
                  >
                    <MenuItem value="">All Types</MenuItem>
                    <MenuItem value="TOPIC_TEST">Topic Test</MenuItem>
                    <MenuItem value="WEEKLY_TEST">Weekly Test</MenuItem>
                    <MenuItem value="MONTHLY_TEST">Monthly Test</MenuItem>
                    <MenuItem value="SUBJECT_TEST">Subject Test</MenuItem>
                    <MenuItem value="MOCK_TEST">Mock Test</MenuItem>
                    <MenuItem value="FINAL_ASSESSMENT">Final Assessment</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    label="Status"
                    value={selectedStatus}
                    onChange={(e) => {
                      setSelectedStatus(e.target.value as OnlineExamStatus | '');
                      setPage(0);
                    }}
                  >
                    <MenuItem value="">All Statuses</MenuItem>
                    <MenuItem value="DRAFT">Draft</MenuItem>
                    <MenuItem value="PUBLISHED">Published</MenuItem>
                    <MenuItem value="CLOSED">Closed</MenuItem>
                    <MenuItem value="RESULT_PUBLISHED">Results Published</MenuItem>
                    <MenuItem value="CANCELLED">Cancelled</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} md={1.5}>
                <Button type="submit" variant="outlined" fullWidth sx={{ height: 40, textTransform: 'none' }}>
                  Filter
                </Button>
              </Grid>
            </Grid>
          </form>
        </CardContent>
      </Card>

      {/* Exam Table */}
      <TableContainer component={Paper} sx={{ borderRadius: 2, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>
        <Table>
          <TableHead sx={{ bgcolor: '#f8fafc' }}>
            <TableRow>
              <TableCell sx={{ fontWeight: 700, width: '4%' }}>#</TableCell>
              <TableCell sx={{ fontWeight: 700, width: '25%' }}>Exam Name</TableCell>
              <TableCell sx={{ fontWeight: 700, width: '18%' }}>Course / Batch</TableCell>
              <TableCell sx={{ fontWeight: 700, width: '10%' }}>Exam Date</TableCell>
              <TableCell sx={{ fontWeight: 700, width: '9%' }} align="center">
                Duration
              </TableCell>
              <TableCell sx={{ fontWeight: 700, width: '9%' }} align="center">
                Questions
              </TableCell>
              <TableCell sx={{ fontWeight: 700, width: '9%' }} align="center">
                Max Marks
              </TableCell>
              <TableCell sx={{ fontWeight: 700, width: '8%' }} align="center">
                Status
              </TableCell>
              <TableCell sx={{ fontWeight: 700, width: '8%' }} align="right">
                Actions
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                  <CircularProgress size={32} />
                  <Typography variant="body2" color="text.secondary" mt={1}>
                    Loading exams...
                  </Typography>
                </TableCell>
              </TableRow>
            ) : exams.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                  <HelpOutlineIcon sx={{ fontSize: 44, color: 'text.secondary', mb: 1 }} />
                  <Typography variant="subtitle1" fontWeight={600} color="text.secondary">
                    No exams found
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Create an exam and assign questions to get started.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              exams.map((exam, idx) => (
                <TableRow key={exam.id} hover>
                  <TableCell>{page * 10 + idx + 1}</TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={700} color="#0f172a">
                      {exam.examName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Type: {exam.examType.replace(/_/g, ' ')} {exam.subject ? `| ${exam.subject}` : ''}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2" fontWeight={600}>
                      {exam.courseName}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      Batch #{exam.batchNumber} - {exam.batchName}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Typography variant="body2">{exam.examDate}</Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Typography variant="body2" fontWeight={600}>
                      {exam.durationMinutes} min
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Chip label={exam.totalQuestions} size="small" variant="outlined" sx={{ fontWeight: 700 }} />
                  </TableCell>
                  <TableCell align="center">
                    <Typography variant="body2" fontWeight={700} color="#1e40af">
                      {exam.maxMarks}
                    </Typography>
                    <Typography variant="caption" color="text.secondary" display="block">
                      Pass: {exam.passingMarks}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">{getStatusChip(exam.status)}</TableCell>
                  <TableCell align="right">
                    <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                      {/* Select Questions */}
                      {exam.status === 'DRAFT' && hasPermission('EXAM_UPDATE') && (
                        <Tooltip title="Select Questions">
                          <IconButton
                            size="small"
                            color="secondary"
                            onClick={() => navigate(`/exams/${exam.id}/questions`)}
                          >
                            <PlaylistAddCheckIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}

                      {/* Preview Exam */}
                      <Tooltip title="Preview Exam">
                        <IconButton
                          size="small"
                          color="primary"
                          onClick={() => navigate(`/exams/${exam.id}/preview`)}
                        >
                          <VisibilityIcon fontSize="small" />
                        </IconButton>
                      </Tooltip>

                      {/* Edit Exam Details */}
                      {exam.status === 'DRAFT' && hasPermission('EXAM_UPDATE') && (
                        <Tooltip title="Edit Exam">
                          <IconButton
                            size="small"
                            color="info"
                            onClick={() => navigate(`/exams/${exam.id}/edit`)}
                          >
                            <EditIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}

                      {/* Publish Exam */}
                      {exam.status === 'DRAFT' && hasPermission('EXAM_PUBLISH') && (
                        <Tooltip title="Publish Exam">
                          <IconButton
                            size="small"
                            color="success"
                            onClick={() => handlePublish(exam.id)}
                            disabled={exam.totalQuestions === 0}
                          >
                            <PublishIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}

                      {/* View Results / Evaluate */}
                      {exam.status !== 'DRAFT' && (
                        <Tooltip title="Submissions & Results">
                          <IconButton
                            size="small"
                            color="primary"
                            onClick={() => navigate(`/exams/${exam.id}/results`)}
                          >
                            <AssessmentIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}

                      {/* Close Exam */}
                      {(exam.status === 'PUBLISHED' || exam.status === 'ACTIVE') && hasPermission('EXAM_UPDATE') && (
                        <Tooltip title="Close Exam">
                          <IconButton size="small" color="warning" onClick={() => handleClose(exam.id)}>
                            <LockIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      )}

                      {/* Cancel Exam */}
                      {exam.status !== 'CANCELLED' && exam.status !== 'RESULT_PUBLISHED' && hasPermission('EXAM_UPDATE') && (
                        <Tooltip title="Cancel Exam">
                          <IconButton size="small" color="error" onClick={() => handleCancel(exam.id)}>
                            <CancelIcon fontSize="small" />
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
            Showing {exams.length} of {totalElements} exams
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
    </Box>
  );
};
