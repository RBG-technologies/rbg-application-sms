import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  InputAdornment,
  Pagination,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { Award, ArrowRight, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { onlineExamApi } from '../../api/onlineExamApi';
import { OnlineExamStatus, OnlineExamSummary } from '../../types/exam';

const statusMeta: Record<OnlineExamStatus, { label: string; bg: string; color: string }> = {
  DRAFT: { label: 'Draft', bg: '#F4F8F7', color: '#84918F' },
  PUBLISHED: { label: 'Published', bg: '#EEF6F4', color: '#36534F' },
  ACTIVE: { label: 'Active', bg: '#EAF4EF', color: '#2F7A5E' },
  CLOSED: { label: 'Closed', bg: '#FBF7EB', color: '#947119' },
  RESULT_PUBLISHED: { label: 'Results Published', bg: '#EAF4EF', color: '#2F7A5E' },
  CANCELLED: { label: 'Cancelled', bg: '#FEF2F2', color: '#C94A4A' },
};

export const ExamResultsHubPage: React.FC = () => {
  const navigate = useNavigate();
  const [exams, setExams] = useState<OnlineExamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  useEffect(() => {
    const fetchExams = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await onlineExamApi.getExams({
          page,
          size: 10,
          search: search.trim() || undefined,
          sortBy: 'examDate',
          sortDir: 'desc',
        });
        setExams(res.data?.content || []);
        setTotalPages(Math.max(1, res.data?.totalPages || 1));
      } catch (err: any) {
        setError(err.response?.data?.message || 'Unable to load examination results.');
      } finally {
        setLoading(false);
      }
    };
    fetchExams();
  }, [page, search]);

  return (
    <Box sx={{ pb: 4 }}>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ sm: 'center' }}
        spacing={2}
        mb={3}
      >
        <Box>
          <Typography variant="h5" fontWeight={700} color="#344A47">
            Examination Results
          </Typography>
          <Typography variant="body2" color="#84918F">
            Review marks, pass rates, and student-wise evaluation results across examinations.
          </Typography>
        </Box>
        <Button
          variant="outlined"
          onClick={() => navigate('/exams')}
        >
          Manage Examinations
        </Button>
      </Stack>

      {error && (
        <Alert severity="error" sx={{ mb: 2.5, borderRadius: 3 }}>
          {error}
        </Alert>
      )}

      <Card sx={{ mb: 3 }}>
        <CardContent sx={{ p: 2.5 }}>
          <TextField
            fullWidth
            size="small"
            placeholder="Search examinations by title or subject..."
            value={search}
            onChange={(e) => {
              setPage(0);
              setSearch(e.target.value);
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Search size={16} color="#84918F" />
                </InputAdornment>
              ),
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardContent sx={{ p: 0 }}>
          {loading ? (
            <Box sx={{ py: 8, display: 'flex', justifyContent: 'center' }}>
              <CircularProgress size={32} sx={{ color: '#36534F' }} />
            </Box>
          ) : exams.length === 0 ? (
            <Box sx={{ py: 8, px: 3, textAlign: 'center' }}>
              <Award size={36} color="#84918F" style={{ marginBottom: 8 }} />
              <Typography variant="subtitle1" fontWeight={600} color="#344A47">
                No examinations found
              </Typography>
              <Typography variant="body2" color="#84918F" mt={0.5}>
                Create or publish an examination to view student results here.
              </Typography>
            </Box>
          ) : (
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Examination</TableCell>
                    <TableCell>Course & Batch</TableCell>
                    <TableCell>Exam Date</TableCell>
                    <TableCell align="center">Attempts</TableCell>
                    <TableCell align="center">Status</TableCell>
                    <TableCell align="right">Results</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {exams.map((exam) => {
                    const meta = statusMeta[exam.status] || statusMeta.DRAFT;
                    return (
                      <TableRow key={exam.id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600} color="#344A47">
                            {exam.examName}
                          </Typography>
                          <Typography variant="caption" color="#84918F">
                            {exam.examType.replace(/_/g, ' ')} · Max {exam.maxMarks} marks
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="#344A47">
                            {exam.courseName}
                          </Typography>
                          <Typography variant="caption" color="#84918F">
                            Batch #{exam.batchNumber} · {exam.batchName}
                          </Typography>
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" color="#344A47">
                            {exam.examDate}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <Typography variant="body2" fontWeight={600} color="#344A47">
                            {exam.submittedCount ?? exam.totalAttempts ?? 0}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            label={meta.label}
                            size="small"
                            sx={{
                              bgcolor: meta.bg,
                              color: meta.color,
                              fontWeight: 600,
                              fontSize: '0.72rem',
                            }}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <Button
                            size="small"
                            variant="contained"
                            endIcon={<ArrowRight size={14} />}
                            onClick={() => navigate(`/exams/${exam.id}/results`)}
                          >
                            View Results
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          )}

          {totalPages > 1 && (
            <Box sx={{ py: 2, display: 'flex', justifyContent: 'center', borderTop: '1px solid #E5EBEA' }}>
              <Pagination
                count={totalPages}
                page={page + 1}
                onChange={(_, p) => setPage(p - 1)}
                size="small"
              />
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  );
};

