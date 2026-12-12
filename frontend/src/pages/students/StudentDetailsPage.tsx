import React, { useEffect, useState, useCallback } from 'react';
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
  Divider,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  LinearProgress,
  Tooltip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import EditIcon from '@mui/icons-material/Edit';
import PublishedWithChangesIcon from '@mui/icons-material/PublishedWithChanges';
import VpnKeyIcon from '@mui/icons-material/VpnKey';
import AssessmentIcon from '@mui/icons-material/Assessment';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import PaymentsIcon from '@mui/icons-material/Payments';
import { useParams, useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import { attendanceApi } from '../../api/attendanceApi';
import { Student, StudentStatus, UpdateStudentPayload, ProfileCompleteness } from '../../types/student';
import { AttendanceRecordDto, AttendanceSummaryDto } from '../../types/attendance';
import { studentExamApi } from '../../api/studentExamApi';
import { Student360ExamPerformance } from '../../types/exam';
import { feeApi } from '../../api/feeApi';
import { StudentFeeProfile } from '../../types/fee';
import { useAuth } from '../../context/AuthContext';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import DateRangeOutlinedIcon from '@mui/icons-material/DateRangeOutlined';
import QuizOutlinedIcon from '@mui/icons-material/QuizOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';
import RefreshIcon from '@mui/icons-material/Refresh';
import { StudentEligibility, EligibilityContext } from '../../types/eligibility';
import eligibilityApi from '../../api/eligibilityApi';
import EligibilityStatusChip from '../../components/eligibility/EligibilityStatusChip';
import { StudentDocumentsTab } from '../../components/students/StudentDocumentsTab';
import { StudentFollowUpsTab } from '../../components/students/StudentFollowUpsTab';
import { StudentTimelineTab } from '../../components/students/StudentTimelineTab';
import { StudentCertificateTab } from '../../components/students/StudentCertificateTab';

export const StudentDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [tabValue, setTabValue] = useState(0);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [copied, setCopied] = useState(false);

  // Attendance states
  const [attSummary, setAttSummary] = useState<AttendanceSummaryDto | null>(null);
  const [attHistory, setAttHistory] = useState<AttendanceRecordDto[]>([]);
  const [attLoading, setAttLoading] = useState(false);
  const [attProgramFilter, setAttProgramFilter] = useState<'ALL' | 'MAIN_COURSE' | 'JOB_GUARANTEE'>('ALL');

  // Status Change Dialog
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [newStatus, setNewStatus] = useState<StudentStatus>('ACTIVE');

  // Portal Credentials Dialog
  const [portalCreds, setPortalCreds] = useState<{ username: string; password: string } | null>(null);
  const [portalCredsLoading, setPortalCredsLoading] = useState(false);
  const [copiedPortalCreds, setCopiedPortalCreds] = useState(false);

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    qualification: '',
    stream: '',
    passedOutYear: '',
    collegeName: '',
    address: '',
    emergencyContact: '',
  });

  const fetchStudent = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await studentApi.getStudentById(parseInt(id, 10));
      setStudent(data);
      setNewStatus(data.status);
      setEditFormData({
        fullName: data.fullName,
        phone: data.phone,
        email: data.email,
        qualification: data.qualification,
        stream: data.stream || '',
        passedOutYear: data.passedOutYear?.toString() || '',
        collegeName: data.collegeName || '',
        address: data.address || '',
        emergencyContact: data.emergencyContact || '',
      });

      // Fetch Attendance Data
      loadAttendance(data.id);
      loadExamPerformance(data.id);
      loadFees(data.id);
      loadEligibility(data.id, 'GENERAL');
      loadCompleteness(data.id);
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to load student profile' });
    } finally {
      setLoading(false);
    }
  }, [id]);

  const [completeness, setCompleteness] = useState<ProfileCompleteness | null>(null);

  const loadCompleteness = async (studentId: number) => {
    try {
      const comp = await studentApi.getProfileCompleteness(studentId);
      setCompleteness(comp);
    } catch (err) {
      console.error('Failed to load profile completeness', err);
    }
  };

  const [examPerformance, setExamPerformance] = useState<Student360ExamPerformance | null>(null);
  const [feeProfile, setFeeProfile] = useState<StudentFeeProfile | null>(null);
  const [feeLoading, setFeeLoading] = useState(false);

  // Eligibility State
  const [eligibility, setEligibility] = useState<StudentEligibility | null>(null);
  const [eligibilityLoading, setEligibilityLoading] = useState(false);
  const [eligibilityContext, setEligibilityContext] = useState<EligibilityContext>('GENERAL');

  const loadEligibility = async (studentId: number, ctx: EligibilityContext = 'GENERAL') => {
    try {
      setEligibilityLoading(true);
      const data = await eligibilityApi.getStudentEligibility(studentId, ctx);
      setEligibility(data);
    } catch (err) {
      console.error('Failed to load student eligibility', err);
      setEligibility(null);
    } finally {
      setEligibilityLoading(false);
    }
  };

  const loadFees = async (studentId: number) => {
    try {
      setFeeLoading(true);
      const data = await feeApi.getStudentFees(studentId);
      setFeeProfile(data);
    } catch (err) {
      console.error('Failed to load student fee profile', err);
    } finally {
      setFeeLoading(false);
    }
  };

  const loadExamPerformance = async (studentId: number) => {
    try {
      const data = await studentExamApi.getStudent360ExamPerformance(studentId);
      setExamPerformance(data);
    } catch (err) {
      console.error('Failed to load student exam performance', err);
    }
  };

  const loadAttendance = async (studentId: number) => {
    try {
      setAttLoading(true);
      const [summary, history] = await Promise.all([
        attendanceApi.getStudentAttendanceSummary(studentId),
        attendanceApi.getStudentAttendanceHistory(studentId)
      ]);
      setAttSummary(summary);
      setAttHistory(history);
    } catch (err) {
      console.error('Failed to load student attendance', err);
    } finally {
      setAttLoading(false);
    }
  };

  useEffect(() => {
    fetchStudent();
  }, [fetchStudent]);

  const handleCopyCode = () => {
    if (student?.studentCode) {
      navigator.clipboard.writeText(student.studentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleStatusChange = async () => {
    if (!student) return;
    try {
      await studentApi.updateStudentStatus(student.id, newStatus);
      setAlertMsg({ type: 'success', message: `Status updated to ${newStatus}` });
      setStatusDialogOpen(false);
      fetchStudent();
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to update status' });
    }
  };

  const handleSaveEdit = async () => {
    if (!student) return;
    try {
      const payload: UpdateStudentPayload = {
        fullName: editFormData.fullName.trim(),
        phone: editFormData.phone.trim(),
        email: editFormData.email.trim(),
        gender: student.gender,
        dateOfBirth: student.dateOfBirth,
        qualification: editFormData.qualification.trim(),
        stream: editFormData.stream.trim() || undefined,
        passedOutYear: editFormData.passedOutYear ? parseInt(editFormData.passedOutYear, 10) : undefined,
        collegeName: editFormData.collegeName.trim() || undefined,
        address: editFormData.address.trim() || undefined,
        emergencyContact: editFormData.emergencyContact.trim() || undefined,
        experienceType: student.experienceType,
        jobGuarantee: student.jobGuarantee,
        batchId: student.batchId,
        status: student.status,
      };
      await studentApi.updateStudent(student.id, payload);
      setAlertMsg({ type: 'success', message: 'Student profile updated successfully' });
      setEditModalOpen(false);
      fetchStudent();
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to update student profile' });
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', height: '60vh', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!student) {
    return (
      <Box sx={{ p: 4, textAlign: 'center' }}>
        <Alert severity="error">Student profile not found</Alert>
        <Button onClick={() => navigate('/students')} sx={{ mt: 2 }} variant="outlined">
          Back to Students
        </Button>
      </Box>
    );
  }

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1200, mx: 'auto' }}>
      {/* Back Button */}
      <Stack direction="row" alignItems="center" spacing={1} mb={2.5}>
        <IconButton onClick={() => navigate('/students')} sx={{ bgcolor: 'var(--rbg-bg-surface)' }}>
          <ArrowBackIcon />
        </IconButton>
        <Typography variant="body2" color="text.secondary">
          Back to Student List
        </Typography>
      </Stack>

      {alertMsg && (
        <Alert severity={alertMsg.type} sx={{ mb: 3 }} onClose={() => setAlertMsg(null)}>
          {alertMsg.message}
        </Alert>
      )}

      {/* Prominent 360° Header Banner */}
      <Card sx={{ p: 3, mb: 3, borderRadius: 3, boxShadow: '0 2px 8px rgba(0,0,0,0.06)' }}>
        <Stack direction={{ xs: 'column', md: 'row' }} justifyContent="space-between" alignItems={{ md: 'center' }} gap={2}>
          <Stack direction="row" spacing={2.5} alignItems="center">
            <Box
              sx={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                bgcolor: '#1e40af',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 28,
                fontWeight: 700,
              }}
            >
              {student.fullName.charAt(0).toUpperCase()}
            </Box>
            <Box>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)">
                  {student.fullName}
                </Typography>
                <Chip
                  label={student.status}
                  size="small"
                  color={
                    student.status === 'ACTIVE'
                      ? 'success'
                      : student.status === 'PLACED'
                      ? 'primary'
                      : student.status === 'COMPLETED'
                      ? 'info'
                      : student.status === 'DROPPED'
                      ? 'error'
                      : 'default'
                  }
                  sx={{ fontWeight: 700 }}
                />
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center" mt={0.5}>
                <Chip
                  label={student.studentCode}
                  color="primary"
                  sx={{ bgcolor: '#1e3a8a', fontWeight: 800, fontSize: '0.85rem' }}
                />
                <Tooltip title={copied ? 'Copied!' : 'Copy Student ID'}>
                  <IconButton onClick={handleCopyCode} size="small" color="primary">
                    <ContentCopyIcon fontSize="small" />
                  </IconButton>
                </Tooltip>
                <Typography variant="body2" color="text.secondary">
                  | {student.courseName} (Batch #{student.batchNumber})
                </Typography>
              </Stack>
              {completeness && (
                <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mt: 1 }}>
                  <Typography variant="caption" fontWeight={700} color="text.secondary">
                    PROFILE COMPLETENESS:
                  </Typography>
                  <Box sx={{ width: 120 }}>
                    <LinearProgress
                      variant="determinate"
                      value={completeness.score}
                      color={completeness.score >= 80 ? 'success' : completeness.score >= 50 ? 'warning' : 'error'}
                      sx={{ height: 8, borderRadius: 4 }}
                    />
                  </Box>
                  <Chip
                    label={`${completeness.score}%`}
                    size="small"
                    color={completeness.score >= 80 ? 'success' : completeness.score >= 50 ? 'warning' : 'error'}
                    sx={{ fontWeight: 800, height: 20, fontSize: '0.7rem' }}
                  />
                  {completeness.missingFields && completeness.missingFields.length > 0 && (
                    <Tooltip title={`Missing: ${completeness.missingFields.join(', ')}`}>
                      <Typography variant="caption" color="text.secondary" sx={{ textDecoration: 'underline', cursor: 'help' }}>
                        ({completeness.missingFields.length} field{completeness.missingFields.length > 1 ? 's' : ''} to complete)
                      </Typography>
                    </Tooltip>
                  )}
                </Stack>
              )}
            </Box>
          </Stack>

          {/* Action Buttons */}
          {hasPermission('STUDENT_UPDATE') && (
            <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
              <Button
                variant="outlined"
                color="secondary"
                startIcon={<VpnKeyIcon />}
                disabled={portalCredsLoading}
                onClick={async () => {
                  try {
                    setPortalCredsLoading(true);
                    const updated = await studentApi.resetPortalCredentials(student.id);
                    setStudent(updated);
                    if (updated.portalUsername && updated.generatedPassword) {
                      setPortalCreds({ username: updated.portalUsername, password: updated.generatedPassword });
                    }
                  } catch (err: any) {
                    setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to generate portal credentials' });
                  } finally {
                    setPortalCredsLoading(false);
                  }
                }}
                sx={{ textTransform: 'none' }}
              >
                {student.portalUsername ? 'Reset Portal Login' : 'Create Portal Login'}
              </Button>
              <Button
                variant="outlined"
                startIcon={<PublishedWithChangesIcon />}
                onClick={() => setStatusDialogOpen(true)}
                sx={{ textTransform: 'none' }}
              >
                Change Status
              </Button>
              <Button
                variant="contained"
                startIcon={<EditIcon />}
                onClick={() => setEditModalOpen(true)}
                sx={{ bgcolor: '#1e40af', textTransform: 'none' }}
              >
                Edit Profile
              </Button>
            </Stack>
          )}
        </Stack>

        {/* Instant 360° Top-Level KPI Summary */}
        <Grid container spacing={2} sx={{ mt: 2, pt: 2, borderTop: '1px solid var(--rbg-border)' }}>
          <Grid item xs={6} sm={3}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              ATTENDANCE
            </Typography>
            <Typography
              variant="h6"
              fontWeight={800}
              color={attSummary && attSummary.attendancePercentage >= 80 ? '#16a34a' : '#dc2626'}
            >
              {attSummary ? `${attSummary.attendancePercentage.toFixed(1)}%` : '—'}
            </Typography>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              EXAMS AVERAGE
            </Typography>
            <Typography
              variant="h6"
              fontWeight={800}
              color={examPerformance && examPerformance.averagePercentage >= 70 ? '#16a34a' : '#2563eb'}
            >
              {examPerformance ? `${examPerformance.averagePercentage.toFixed(1)}%` : '—'}
            </Typography>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              OUTSTANDING FEE
            </Typography>
            <Typography
              variant="h6"
              fontWeight={800}
              color={feeProfile && feeProfile.totalBalance > 0 ? '#dc2626' : '#16a34a'}
            >
              {feeProfile ? `₹${feeProfile.totalBalance.toLocaleString('en-IN')}` : '—'}
            </Typography>
          </Grid>
          <Grid item xs={6} sm={3}>
            <Typography variant="caption" color="text.secondary" fontWeight={700}>
              ELIGIBILITY
            </Typography>
            <Box sx={{ mt: 0.5 }}>
              {eligibility ? (
                <EligibilityStatusChip status={eligibility.overallStatus} />
              ) : (
                <Typography variant="body2" color="text.secondary">—</Typography>
              )}
            </Box>
          </Grid>
        </Grid>
      </Card>

      {/* Tabs Navigation */}
      <Paper sx={{ mb: 3, borderRadius: 2 }}>
        <Tabs
          value={tabValue}
          onChange={(_, val) => setTabValue(val)}
          indicatorColor="primary"
          textColor="primary"
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab label="360° Overview" />
          <Tab label="Personal Details" />
          <Tab label="Education & Career" />
          <Tab label="Batch & Course" />
          <Tab label="Attendance History" />
          <Tab label="Examinations" />
          <Tab label="Fees & Payments" />
          <Tab label="Eligibility" />
          <Tab label="Documents" />
          <Tab label="Follow-ups & Notes" />
          <Tab label="Timeline" />
          <Tab label="Certificate" />
        </Tabs>
      </Paper>

      {/* Tab 1: 360° Overview */}
      {tabValue === 0 && (
        <Stack spacing={3}>
          <Grid container spacing={2.5}>
            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ borderRadius: 2 }}>
                <CardContent sx={{ textAlign: 'center', py: 2.5 }}>
                  <Typography variant="caption" color="text.secondary">
                    STUDENT ID
                  </Typography>
                  <Typography variant="h6" fontWeight={800} color="var(--rbg-text-accent)">
                    {student.studentCode}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ borderRadius: 2 }}>
                <CardContent sx={{ textAlign: 'center', py: 2.5 }}>
                  <Typography variant="caption" color="text.secondary">
                    TRAINING BATCH
                  </Typography>
                  <Typography variant="h6" fontWeight={700}>
                    Batch #{student.batchNumber}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ borderRadius: 2 }}>
                <CardContent sx={{ textAlign: 'center', py: 2.5 }}>
                  <Typography variant="caption" color="text.secondary">
                    JOB GUARANTEE
                  </Typography>
                  <Typography
                    variant="h6"
                    fontWeight={700}
                    color={student.jobGuarantee ? '#16a34a' : 'text.secondary'}
                  >
                    {student.jobGuarantee ? 'Enrolled' : 'Standard'}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ borderRadius: 2 }}>
                <CardContent sx={{ textAlign: 'center', py: 2.5 }}>
                  <Typography variant="caption" color="text.secondary">
                    ENROLLMENT STATUS
                  </Typography>
                  <Typography variant="h6" fontWeight={700}>
                    {student.status}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Academic Lifecycle Integration Metrics */}
          <Card sx={{ borderRadius: 3 }}>
            <CardContent>
              <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" mb={2}>
                Academic Lifecycle Integration Metrics
              </Typography>
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6} md={3}>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      textAlign: 'center',
                      bgcolor: 'var(--rbg-bg-subtle)',
                      cursor: 'pointer',
                      '&:hover': { borderColor: 'primary.main', bgcolor: 'var(--rbg-bg-soft-blue)' }
                    }}
                    onClick={() => setTabValue(4)}
                  >
                    <EventAvailableIcon color="primary" sx={{ fontSize: 28, mb: 0.5 }} />
                    <Typography variant="caption" display="block" color="text.secondary">
                      Attendance
                    </Typography>
                    <Typography variant="subtitle2" fontWeight={800} color="var(--rbg-text-accent)">
                      {attSummary ? `${attSummary.attendancePercentage}%` : '100%'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {attSummary ? `${attSummary.present} days present` : 'Active'}
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      textAlign: 'center',
                      bgcolor: 'var(--rbg-bg-subtle)',
                      cursor: 'pointer',
                      '&:hover': { borderColor: 'primary.main', bgcolor: 'var(--rbg-bg-soft-blue)' },
                    }}
                    onClick={() => setTabValue(5)}
                  >
                    <AssessmentIcon color="primary" sx={{ fontSize: 28, mb: 0.5 }} />
                    <Typography variant="caption" display="block" color="text.secondary">
                      Examinations
                    </Typography>
                    <Typography variant="subtitle2" fontWeight={800} color="var(--rbg-text-accent)">
                      {examPerformance ? `${examPerformance.averagePercentage}% Avg` : 'Active'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {examPerformance ? `${examPerformance.passedExams} passed / ${examPerformance.totalExams}` : 'Click to view'}
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      textAlign: 'center',
                      bgcolor: 'var(--rbg-bg-subtle)',
                      cursor: 'pointer',
                      '&:hover': { borderColor: 'primary.main', bgcolor: 'var(--rbg-bg-soft-blue)' },
                    }}
                    onClick={() => setTabValue(6)}
                  >
                    <PaymentsIcon color="primary" sx={{ fontSize: 28, mb: 0.5 }} />
                    <Typography variant="caption" display="block" color="text.secondary">
                      Tuition & Fees
                    </Typography>
                    <Typography variant="subtitle2" fontWeight={800} color={feeProfile && feeProfile.totalBalance > 0 ? '#d97706' : '#16a34a'}>
                      {feeProfile ? `₹${feeProfile.totalPaid.toLocaleString('en-IN')}` : '₹0'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {feeProfile ? (feeProfile.totalBalance > 0 ? `₹${feeProfile.totalBalance.toLocaleString('en-IN')} pending` : 'Paid in Full') : 'No Fees'}
                    </Typography>
                  </Paper>
                </Grid>
                <Grid item xs={12} sm={6} md={3}>
                  <Paper
                    variant="outlined"
                    sx={{
                      p: 2,
                      textAlign: 'center',
                      bgcolor:
                        eligibility?.overallStatus === 'ELIGIBLE'
                          ? '#f6fdf9'
                          : eligibility?.overallStatus === 'NOT_ELIGIBLE'
                          ? '#fdf7f7'
                          : '#f8fafc',
                      cursor: 'pointer',
                      borderColor:
                        eligibility?.overallStatus === 'ELIGIBLE'
                          ? 'success.light'
                          : eligibility?.overallStatus === 'NOT_ELIGIBLE'
                          ? 'error.light'
                          : 'divider',
                      '&:hover': { borderColor: 'primary.main', bgcolor: 'var(--rbg-bg-soft-blue)' },
                    }}
                    onClick={() => setTabValue(7)}
                  >
                    <FactCheckIcon
                      color={
                        eligibility?.overallStatus === 'ELIGIBLE'
                          ? 'success'
                          : eligibility?.overallStatus === 'NOT_ELIGIBLE'
                          ? 'error'
                          : 'primary'
                      }
                      sx={{ fontSize: 28, mb: 0.5 }}
                    />
                    <Typography variant="caption" display="block" color="text.secondary">
                      Eligibility Engine
                    </Typography>
                    <Typography
                      variant="subtitle2"
                      fontWeight={800}
                      color={
                        eligibility?.overallStatus === 'ELIGIBLE'
                          ? 'success.main'
                          : eligibility?.overallStatus === 'NOT_ELIGIBLE'
                          ? 'error.main'
                          : 'text.secondary'
                      }
                    >
                      {eligibilityLoading ? 'Evaluating...' : eligibility ? eligibility.overallStatus : 'Check Rules'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {eligibility?.reasons && eligibility.reasons.length > 0
                        ? `${eligibility.reasons.length} issue(s) detected`
                        : eligibility?.overallStatus === 'ELIGIBLE'
                        ? 'All rules passed'
                        : 'Click to evaluate'}
                    </Typography>
                  </Paper>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Stack>
      )}

      {/* Tab 2: Personal Details */}
      {tabValue === 1 && (
        <Card sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2.5}>
              Personal Information
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  FULL NAME
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {student.fullName}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  GENDER
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {student.gender}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  PHONE NUMBER
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {student.phone}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  EMAIL ADDRESS
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {student.email}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  DATE OF BIRTH
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {student.dateOfBirth || 'Not specified'}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  EMERGENCY CONTACT
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {student.emergencyContact || 'None recorded'}
                </Typography>
              </Grid>
              <Grid item xs={12}>
                <Typography variant="caption" color="text.secondary">
                  ADDRESS
                </Typography>
                <Typography variant="body1">
                  {student.address || 'No address provided'}
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Tab 3: Education & Career */}
      {tabValue === 2 && (
        <Card sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2.5}>
              Academic & Career Background
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  QUALIFICATION
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {student.qualification}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  STREAM / SPECIALIZATION
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {student.stream || 'General'}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  YEAR OF PASSING
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {student.passedOutYear || 'Not recorded'}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  COLLEGE / UNIVERSITY
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {student.collegeName || 'Not specified'}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  EXPERIENCE PROFILE
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  {student.experienceType}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  JOB GUARANTEE PROGRAM
                </Typography>
                <Chip
                  label={student.jobGuarantee ? 'Enrolled in 100% Job Guarantee' : 'Standard Placement Assistance'}
                  color={student.jobGuarantee ? 'success' : 'default'}
                  sx={{ mt: 0.5, fontWeight: 600 }}
                />
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Tab 4: Batch & Course Details */}
      {tabValue === 3 && (
        <Card sx={{ borderRadius: 3 }}>
          <CardContent sx={{ p: 3 }}>
            <Typography variant="h6" fontWeight={700} mb={2.5}>
              Course & Cohort Assignment
            </Typography>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  COURSE NAME
                </Typography>
                <Typography variant="body1" fontWeight={700} color="var(--rbg-text-accent)">
                  {student.courseName}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  COURSE TUITION FEE
                </Typography>
                <Typography variant="body1" fontWeight={600}>
                  ₹{student.courseFee?.toLocaleString('en-IN') || '0'}
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  ASSIGNED BATCH
                </Typography>
                <Typography variant="body1" fontWeight={700}>
                  Batch #{student.batchNumber} ({student.batchName})
                </Typography>
              </Grid>
              <Grid item xs={12} sm={6}>
                <Typography variant="caption" color="text.secondary">
                  DETERMINISTIC ID RULES
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  ID prefix was assigned at registration using <strong>Batch #{student.batchNumber}</strong>.
                </Typography>
              </Grid>
            </Grid>
          </CardContent>
        </Card>
      )}

      {/* Tab 5: Attendance History */}
      {tabValue === 4 && (
        <Stack spacing={3}>
          {/* Summary Cards */}
          <Grid container spacing={2}>
            <Grid item xs={6} sm={2.4}>
              <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  TOTAL CLASS DAYS
                </Typography>
                <Typography variant="h5" fontWeight={800} color="var(--rbg-text-primary)" mt={0.5}>
                  {attSummary ? attSummary.classDays : 0}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={2.4}>
              <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-soft-green)', borderRadius: 2 }}>
                <Typography variant="caption" color="success.main" fontWeight={600}>
                  PRESENT
                </Typography>
                <Typography variant="h5" fontWeight={800} color="success.main" mt={0.5}>
                  {attSummary ? attSummary.present : 0}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={2.4}>
              <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-soft-red)', borderRadius: 2 }}>
                <Typography variant="caption" color="error.main" fontWeight={600}>
                  ABSENT
                </Typography>
                <Typography variant="h5" fontWeight={800} color="error.main" mt={0.5}>
                  {attSummary ? attSummary.absent : 0}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={6} sm={2.4}>
              <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-soft-amber)', borderRadius: 2 }}>
                <Typography variant="caption" color="warning.main" fontWeight={600}>
                  LEAVE
                </Typography>
                <Typography variant="h5" fontWeight={800} color="warning.main" mt={0.5}>
                  {attSummary ? attSummary.leave : 0}
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={2.4}>
              <Paper variant="outlined" sx={{ p: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-soft-blue)', borderRadius: 2 }}>
                <Typography variant="caption" color="var(--rbg-text-accent)" fontWeight={600}>
                  ATTENDANCE %
                </Typography>
                <Typography variant="h5" fontWeight={800} color="var(--rbg-text-accent)" mt={0.5}>
                  {attSummary ? `${attSummary.attendancePercentage}%` : '100%'}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {/* History Table */}
          <Card sx={{ borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
            <CardContent sx={{ p: 3 }}>
              <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems="center" mb={2.5} spacing={2}>
                <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
                  Attendance Records
                </Typography>
                <TextField
                  select
                  size="small"
                  label="Filter Program"
                  value={attProgramFilter}
                  onChange={(e) => setAttProgramFilter(e.target.value as any)}
                  sx={{ minWidth: 170 }}
                >
                  <MenuItem value="ALL">All Programs</MenuItem>
                  <MenuItem value="MAIN_COURSE">Main Course</MenuItem>
                  <MenuItem value="JOB_GUARANTEE">Job Guarantee</MenuItem>
                </TextField>
              </Stack>

              <TableContainer sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2 }}>
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                      <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Program</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Course</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Batch</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Remarks</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {attLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                          <CircularProgress size={24} />
                        </TableCell>
                      </TableRow>
                    ) : (
                      attHistory
                        .filter((r) => attProgramFilter === 'ALL' || r.programType === attProgramFilter)
                        .length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                            No attendance history records found for this student.
                          </TableCell>
                        </TableRow>
                      ) : (
                        attHistory
                          .filter((r) => attProgramFilter === 'ALL' || r.programType === attProgramFilter)
                          .map((rec, idx) => (
                            <TableRow key={idx} hover>
                              <TableCell sx={{ fontWeight: 600 }}>{rec.attendanceDate}</TableCell>
                              <TableCell>
                                <Chip
                                  label={rec.programType === 'JOB_GUARANTEE' ? 'Job Guarantee' : 'Main Course'}
                                  size="small"
                                  color={rec.programType === 'JOB_GUARANTEE' ? 'secondary' : 'default'}
                                  variant="outlined"
                                  sx={{ fontWeight: 600 }}
                                />
                              </TableCell>
                              <TableCell>{rec.courseName}</TableCell>
                              <TableCell>Batch #{rec.batchNumber}</TableCell>
                              <TableCell>
                                <Chip
                                  label={rec.status || 'UNMARKED'}
                                  size="small"
                                  color={
                                    rec.status === 'PRESENT'
                                      ? 'success'
                                      : rec.status === 'ABSENT'
                                      ? 'error'
                                      : rec.status === 'LEAVE'
                                      ? 'warning'
                                      : 'default'
                                  }
                                  sx={{ fontWeight: 700 }}
                                />
                              </TableCell>
                              <TableCell>{rec.remarks || '-'}</TableCell>
                            </TableRow>
                          ))
                      )
                    )}
                  </TableBody>
                </Table>
              </TableContainer>
            </CardContent>
          </Card>
        </Stack>
      )}

      {/* Tab 6: Examination Performance (Phase 7 Engine) */}
      {tabValue === 5 && (
        <Stack spacing={3}>
          {/* Metrics summary banner */}
          <Grid container spacing={2.5}>
            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ borderRadius: 2 }}>
                <CardContent sx={{ textAlign: 'center', py: 2.5 }}>
                  <Typography variant="caption" color="text.secondary">
                    AVERAGE SCORE
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color="var(--rbg-text-accent)">
                    {examPerformance ? `${examPerformance.averagePercentage}%` : '0%'}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ borderRadius: 2 }}>
                <CardContent sx={{ textAlign: 'center', py: 2.5 }}>
                  <Typography variant="caption" color="text.secondary">
                    EXAMS ATTEMPTED
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color="var(--rbg-text-primary)">
                    {examPerformance ? examPerformance.totalExams : 0}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ borderRadius: 2 }}>
                <CardContent sx={{ textAlign: 'center', py: 2.5 }}>
                  <Typography variant="caption" color="text.secondary">
                    PASSED EXAMS
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color="#15803d">
                    {examPerformance ? examPerformance.passedExams : 0}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} sm={6} md={3}>
              <Card sx={{ borderRadius: 2 }}>
                <CardContent sx={{ textAlign: 'center', py: 2.5 }}>
                  <Typography variant="caption" color="text.secondary">
                    FAILED EXAMS
                  </Typography>
                  <Typography variant="h5" fontWeight={800} color="#dc2626">
                    {examPerformance ? examPerformance.failedExams : 0}
                  </Typography>
                </CardContent>
              </Card>
            </Grid>
          </Grid>

          {/* Exam Attempts Performance Table */}
          <Card sx={{ borderRadius: 3 }}>
            <CardContent sx={{ p: 3 }}>
              <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)" mb={2}>
                Examination Performance Record
              </Typography>

              {!examPerformance || examPerformance.records.length === 0 ? (
                <Paper variant="outlined" sx={{ p: 4, textAlign: 'center', borderRadius: 2 }}>
                  <Typography variant="body2" color="text.secondary">
                    No online exam records found for this student yet.
                  </Typography>
                </Paper>
              ) : (
                <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
                  <Table>
                    <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                      <TableRow>
                        <TableCell sx={{ fontWeight: 700 }}>Exam</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Subject</TableCell>
                        <TableCell sx={{ fontWeight: 700 }}>Date</TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="center">
                          Marks
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="center">
                          %
                        </TableCell>
                        <TableCell sx={{ fontWeight: 700 }} align="center">
                          Result
                        </TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {examPerformance.records.map((rec, i) => (
                        <TableRow key={i} hover>
                          <TableCell sx={{ fontWeight: 600, color: 'var(--rbg-text-primary)' }}>{rec.examName}</TableCell>
                          <TableCell>{rec.subject || '-'}</TableCell>
                          <TableCell>{rec.examDate}</TableCell>
                          <TableCell align="center">
                            {rec.marksObtained != null ? `${rec.marksObtained} / ${rec.maxMarks}` : '--'}
                          </TableCell>
                          <TableCell align="center">
                            {rec.percentage != null ? `${rec.percentage}%` : '--'}
                          </TableCell>
                          <TableCell align="center">
                            {rec.isPublished ? (
                              <Chip
                                label={rec.result}
                                size="small"
                                color={rec.result === 'PASS' ? 'success' : rec.result === 'FAIL' ? 'error' : 'warning'}
                                sx={{ fontWeight: 700 }}
                              />
                            ) : (
                              <Chip label="Under Evaluation" size="small" color="warning" sx={{ fontWeight: 600 }} />
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </CardContent>
          </Card>
        </Stack>
      )}

      {/* Tab 7: Fees & Payments */}
      {tabValue === 6 && (
        <Stack spacing={3}>
          {feeLoading ? (
            <Box sx={{ textAlign: 'center', py: 6 }}>
              <CircularProgress />
            </Box>
          ) : !feeProfile ? (
            <Alert severity="info">No fee records found for this student.</Alert>
          ) : (
            <>
              {/* Financial Banner Cards */}
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ borderRadius: 2.5, borderLeft: '4px solid #2563eb' }}>
                    <CardContent sx={{ py: 2 }}>
                      <Typography variant="caption" color="text.secondary" fontWeight={700}>
                        TOTAL PAYABLE
                      </Typography>
                      <Typography variant="h5" fontWeight={800} color="var(--rbg-text-heading)" sx={{ mt: 0.5 }}>
                        ₹{feeProfile.totalFees.toLocaleString('en-IN')}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ borderRadius: 2.5, borderLeft: '4px solid #16a34a' }}>
                    <CardContent sx={{ py: 2 }}>
                      <Typography variant="caption" color="text.secondary" fontWeight={700}>
                        TOTAL PAID
                      </Typography>
                      <Typography variant="h5" fontWeight={800} color="#16a34a" sx={{ mt: 0.5 }}>
                        ₹{feeProfile.totalPaid.toLocaleString('en-IN')}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ borderRadius: 2.5, borderLeft: `4px solid ${feeProfile.totalBalance > 0 ? '#d97706' : '#16a34a'}` }}>
                    <CardContent sx={{ py: 2 }}>
                      <Typography variant="caption" color="text.secondary" fontWeight={700}>
                        OUTSTANDING BALANCE
                      </Typography>
                      <Typography variant="h5" fontWeight={800} color={feeProfile.totalBalance > 0 ? '#d97706' : '#16a34a'} sx={{ mt: 0.5 }}>
                        ₹{feeProfile.totalBalance.toLocaleString('en-IN')}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>

                <Grid item xs={12} sm={6} md={3}>
                  <Card sx={{ borderRadius: 2.5, borderLeft: '4px solid #64748b' }}>
                    <CardContent sx={{ py: 2 }}>
                      <Typography variant="caption" color="text.secondary" fontWeight={700}>
                        OVERALL STATUS
                      </Typography>
                      <Box sx={{ mt: 1 }}>
                        <Chip
                          label={feeProfile.overallStatus}
                          color={
                            feeProfile.overallStatus === 'PAID'
                              ? 'success'
                              : feeProfile.overallStatus === 'PARTIALLY_PAID'
                              ? 'info'
                              : feeProfile.overallStatus === 'OVERDUE'
                              ? 'error'
                              : 'warning'
                          }
                          sx={{ fontWeight: 800 }}
                        />
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>

              {/* Fee Accounts Table */}
              <Card sx={{ borderRadius: 3 }}>
                <CardContent>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                    <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
                      Fee Accounts ({feeProfile.fees.length})
                    </Typography>
                    {hasPermission('FEE_CREATE') && (
                      <Button
                        variant="contained"
                        size="small"
                        onClick={() => navigate('/fees/create')}
                        sx={{ bgcolor: '#1e40af', textTransform: 'none' }}
                      >
                        Add New Fee
                      </Button>
                    )}
                  </Stack>

                  <TableContainer sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2 }}>
                    <Table size="small">
                      <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                        <TableRow>
                          <TableCell sx={{ fontWeight: 700 }}>Fee Type</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Description</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>Final Fee</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>Paid</TableCell>
                          <TableCell align="right" sx={{ fontWeight: 700 }}>Balance</TableCell>
                          <TableCell sx={{ fontWeight: 700 }}>Due Date</TableCell>
                          <TableCell align="center" sx={{ fontWeight: 700 }}>Status</TableCell>
                          <TableCell align="center" sx={{ fontWeight: 700 }}>Action</TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {feeProfile.fees.map((f) => (
                          <TableRow key={f.id} hover>
                            <TableCell>
                              <Chip
                                label={
                                  f.feeType === 'COURSE_FEE'
                                    ? 'Main Course'
                                    : f.feeType === 'JOB_GUARANTEE_FEE'
                                    ? 'Job Guarantee'
                                    : 'Other'
                                }
                                size="small"
                                sx={{
                                  fontWeight: 600,
                                  bgcolor: f.feeType === 'COURSE_FEE' ? '#e0e7ff' : f.feeType === 'JOB_GUARANTEE_FEE' ? '#dcfce7' : '#f1f5f9',
                                  color: f.feeType === 'COURSE_FEE' ? '#3730a3' : f.feeType === 'JOB_GUARANTEE_FEE' ? '#166534' : '#475569',
                                }}
                              />
                            </TableCell>
                            <TableCell>{f.description || '—'}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 600 }}>₹{f.finalAmount.toLocaleString('en-IN')}</TableCell>
                            <TableCell align="right" sx={{ color: '#16a34a', fontWeight: 600 }}>₹{f.paidAmount.toLocaleString('en-IN')}</TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700, color: f.balanceAmount > 0 ? '#d97706' : '#16a34a' }}>
                              ₹{f.balanceAmount.toLocaleString('en-IN')}
                            </TableCell>
                            <TableCell>{f.dueDate || '—'}</TableCell>
                            <TableCell align="center">
                              <Chip
                                label={f.status}
                                size="small"
                                color={
                                  f.status === 'PAID'
                                    ? 'success'
                                    : f.status === 'PARTIALLY_PAID'
                                    ? 'info'
                                    : f.status === 'OVERDUE'
                                    ? 'error'
                                    : 'warning'
                                }
                                sx={{ fontWeight: 700 }}
                              />
                            </TableCell>
                            <TableCell align="center">
                              <Button
                                size="small"
                                variant="outlined"
                                onClick={() => navigate(`/fees/${f.id}`)}
                                sx={{ textTransform: 'none', py: 0.2 }}
                              >
                                Details & Pay
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </CardContent>
              </Card>
            </>
          )}
        </Stack>
      )}

      {/* Tab 8: Eligibility Engine (tabValue === 7) */}
      {tabValue === 7 && (
        <Stack spacing={3}>
          {/* Eligibility Header Card */}
          <Card sx={{ borderRadius: 3, border: '1px solid var(--rbg-border)' }}>
            <CardContent sx={{ p: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2, mb: 3 }}>
                <Box>
                  <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
                    Automated Eligibility Assessment
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    Dynamic rule evaluation determining student qualification based on live attendance, exam performance, fees, and program enrollment.
                  </Typography>
                </Box>
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <TextField
                    select
                    size="small"
                    label="Evaluation Context"
                    value={eligibilityContext}
                    onChange={(e) => {
                      const newCtx = e.target.value as EligibilityContext;
                      setEligibilityContext(newCtx);
                      if (student?.id) {
                        loadEligibility(student.id, newCtx);
                      }
                    }}
                    sx={{ minWidth: 200 }}
                  >
                    <MenuItem value="GENERAL">General Program</MenuItem>
                    <MenuItem value="JOB_GUARANTEE">Job Guarantee Context</MenuItem>
                  </TextField>
                  <Tooltip title="Re-evaluate from Live Data">
                    <IconButton
                      onClick={() => student?.id && loadEligibility(student.id, eligibilityContext)}
                      disabled={eligibilityLoading}
                      color="primary"
                    >
                      <RefreshIcon />
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Box>

              {eligibilityLoading ? (
                <Box sx={{ py: 6, textAlign: 'center' }}>
                  <CircularProgress size={36} />
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
                    Evaluating attendance, exam scores, and fee records...
                  </Typography>
                </Box>
              ) : eligibility ? (
                <>
                  {/* Overall Result Banner */}
                  <Paper
                    elevation={0}
                    sx={{
                      p: 2.5,
                      mb: 3,
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor:
                        eligibility.overallStatus === 'ELIGIBLE'
                          ? 'success.light'
                          : eligibility.overallStatus === 'NOT_ELIGIBLE'
                          ? 'error.light'
                          : 'divider',
                      bgcolor:
                        eligibility.overallStatus === 'ELIGIBLE'
                          ? '#f6fdf9'
                          : eligibility.overallStatus === 'NOT_ELIGIBLE'
                          ? '#fdf7f7'
                          : 'grey.50',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      flexWrap: 'wrap',
                      gap: 2,
                    }}
                  >
                    <Box>
                      <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase">
                        Evaluation Result ({eligibility.context === 'JOB_GUARANTEE' ? 'Job Guarantee Context' : 'General Program Context'})
                      </Typography>
                      <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5 }}>
                        {eligibility.overallStatus === 'ELIGIBLE' ? (
                          <Box component="span" sx={{ color: 'success.main', display: 'flex', alignItems: 'center', gap: 1 }}>
                            <CheckCircleOutlineIcon color="success" /> ELIGIBLE FOR ACTIVITIES
                          </Box>
                        ) : (
                          <Box component="span" sx={{ color: 'error.main', display: 'flex', alignItems: 'center', gap: 1 }}>
                            <HighlightOffIcon color="error" /> NOT ELIGIBLE
                          </Box>
                        )}
                      </Typography>
                    </Box>
                    <EligibilityStatusChip status={eligibility.overallStatus} size="medium" />
                  </Paper>

                  {/* Identified Reasons (if any) */}
                  {eligibility.reasons && eligibility.reasons.length > 0 ? (
                    <Box sx={{ mb: 3 }}>
                      <Alert severity="error" sx={{ borderRadius: 2 }}>
                        <Typography variant="subtitle2" fontWeight={700} sx={{ mb: 0.5 }}>
                          Identified Disqualifying Factors:
                        </Typography>
                        <Box component="ul" sx={{ pl: 2.5, my: 0 }}>
                          {eligibility.reasons.map((r, i) => (
                            <li key={i}>
                              <Typography variant="body2" fontWeight={600}>
                                {r}
                              </Typography>
                            </li>
                          ))}
                        </Box>
                      </Alert>
                    </Box>
                  ) : (
                    <Box sx={{ mb: 3 }}>
                      <Alert severity="success" sx={{ borderRadius: 2 }}>
                        All prerequisite criteria (Attendance, Exams, and Fees) are currently satisfied.
                      </Alert>
                    </Box>
                  )}

                  {/* Rule Cards Grid */}
                  <Grid container spacing={2.5}>
                    {/* Attendance */}
                    <Grid item xs={12} sm={6}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 2.5,
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: eligibility.attendance.eligible ? 'success.200' : 'error.200',
                          bgcolor: 'background.paper',
                          height: '100%',
                        }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <DateRangeOutlinedIcon color="primary" />
                            <Typography variant="subtitle1" fontWeight={700}>
                              Attendance Rule
                            </Typography>
                          </Stack>
                          <EligibilityStatusChip status={eligibility.attendance.status} />
                        </Box>
                        <Divider sx={{ my: 1 }} />
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', my: 1 }}>
                          <Typography variant="body2" color="text.secondary">
                            Live Attendance %:
                          </Typography>
                          <Typography variant="body2" fontWeight={700}>
                            {eligibility.attendance.actualValue}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', my: 1 }}>
                          <Typography variant="body2" color="text.secondary">
                            Minimum Required:
                          </Typography>
                          <Typography variant="body2" fontWeight={600} color="primary.main">
                            {eligibility.attendance.requiredValue}
                          </Typography>
                        </Box>
                        {eligibility.attendance.details && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                            {eligibility.attendance.details}
                          </Typography>
                        )}
                      </Paper>
                    </Grid>

                    {/* Exams */}
                    <Grid item xs={12} sm={6}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 2.5,
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: eligibility.exam.eligible ? 'success.200' : 'error.200',
                          bgcolor: 'background.paper',
                          height: '100%',
                        }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <QuizOutlinedIcon color="secondary" />
                            <Typography variant="subtitle1" fontWeight={700}>
                              Exam Score Rule
                            </Typography>
                          </Stack>
                          <EligibilityStatusChip status={eligibility.exam.status} />
                        </Box>
                        <Divider sx={{ my: 1 }} />
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', my: 1 }}>
                          <Typography variant="body2" color="text.secondary">
                            Average Evaluated Score:
                          </Typography>
                          <Typography variant="body2" fontWeight={700}>
                            {eligibility.exam.actualValue}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', my: 1 }}>
                          <Typography variant="body2" color="text.secondary">
                            Minimum Required:
                          </Typography>
                          <Typography variant="body2" fontWeight={600} color="secondary.main">
                            {eligibility.exam.requiredValue}
                          </Typography>
                        </Box>
                        {eligibility.exam.details && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                            {eligibility.exam.details}
                          </Typography>
                        )}
                      </Paper>
                    </Grid>

                    {/* Fees */}
                    <Grid item xs={12} sm={6}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 2.5,
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: eligibility.fees.eligible ? 'success.200' : 'error.200',
                          bgcolor: 'background.paper',
                          height: '100%',
                        }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <AccountBalanceWalletOutlinedIcon color="success" />
                            <Typography variant="subtitle1" fontWeight={700}>
                              Fee Account Rule
                            </Typography>
                          </Stack>
                          <EligibilityStatusChip status={eligibility.fees.status} />
                        </Box>
                        <Divider sx={{ my: 1 }} />
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', my: 1 }}>
                          <Typography variant="body2" color="text.secondary">
                            Outstanding Balance:
                          </Typography>
                          <Typography
                            variant="body2"
                            fontWeight={700}
                            color={eligibility.fees.eligible ? 'success.main' : 'error.main'}
                          >
                            {eligibility.fees.actualValue}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', my: 1 }}>
                          <Typography variant="body2" color="text.secondary">
                            Required Balance:
                          </Typography>
                          <Typography variant="body2" fontWeight={600}>
                            {eligibility.fees.requiredValue}
                          </Typography>
                        </Box>
                        {eligibility.fees.details && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                            {eligibility.fees.details}
                          </Typography>
                        )}
                      </Paper>
                    </Grid>

                    {/* Job Guarantee */}
                    <Grid item xs={12} sm={6}>
                      <Paper
                        elevation={0}
                        sx={{
                          p: 2.5,
                          borderRadius: 2,
                          border: '1px solid',
                          borderColor: eligibility.jobGuarantee?.eligible ? 'success.200' : 'divider',
                          bgcolor: 'background.paper',
                          height: '100%',
                        }}
                      >
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                          <Stack direction="row" spacing={1} alignItems="center">
                            <WorkOutlineOutlinedIcon color="info" />
                            <Typography variant="subtitle1" fontWeight={700}>
                              Job Guarantee Program
                            </Typography>
                          </Stack>
                          {eligibility.jobGuarantee ? (
                            <EligibilityStatusChip status={eligibility.jobGuarantee.status} />
                          ) : (
                            <EligibilityStatusChip status="NOT_EVALUATED" />
                          )}
                        </Box>
                        <Divider sx={{ my: 1 }} />
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', my: 1 }}>
                          <Typography variant="body2" color="text.secondary">
                            Enrollment Status:
                          </Typography>
                          <Typography variant="body2" fontWeight={700}>
                            {eligibility.jobGuarantee?.actualValue || 'Not Evaluated'}
                          </Typography>
                        </Box>
                        <Box sx={{ display: 'flex', justifyContent: 'space-between', my: 1 }}>
                          <Typography variant="body2" color="text.secondary">
                            Applicability:
                          </Typography>
                          <Typography variant="body2" fontWeight={600}>
                            {eligibility.jobGuarantee?.requiredValue || 'Required only under Job Guarantee context'}
                          </Typography>
                        </Box>
                        {eligibility.jobGuarantee?.details && (
                          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
                            {eligibility.jobGuarantee.details}
                          </Typography>
                        )}
                      </Paper>
                    </Grid>
                  </Grid>

                  <Box sx={{ mt: 3, textAlign: 'right' }}>
                    <Button
                      variant="outlined"
                      color="primary"
                      onClick={() => navigate('/eligibility')}
                      startIcon={<FactCheckIcon />}
                    >
                      Open Institute Bulk Eligibility Console
                    </Button>
                  </Box>
                </>
              ) : (
                <Alert severity="info">
                  No eligibility records could be computed for this student.
                </Alert>
              )}
            </CardContent>
          </Card>
        </Stack>
      )}

      {/* Tab 9: Documents */}
      {tabValue === 8 && student && (
        <StudentDocumentsTab studentId={student.id} />
      )}

      {/* Tab 10: Follow-ups & Notes */}
      {tabValue === 9 && student && (
        <StudentFollowUpsTab studentId={student.id} />
      )}

      {/* Tab 11: Timeline */}
      {tabValue === 10 && student && (
        <StudentTimelineTab studentId={student.id} />
      )}

      {/* Tab 12: Certificate & Completion */}
      {tabValue === 11 && student && (
        <StudentCertificateTab studentId={student.id} />
      )}

      {/* Status Dialog */}
      <Dialog open={statusDialogOpen} onClose={() => setStatusDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Update Student Status</DialogTitle>
        <DialogContent sx={{ pt: 2 }}>
          <TextField
            select
            fullWidth
            label="Enrollment Status"
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value as StudentStatus)}
          >
            <MenuItem value="ACTIVE">ACTIVE</MenuItem>
            <MenuItem value="PLACED">PLACED</MenuItem>
            <MenuItem value="COMPLETED">COMPLETED</MenuItem>
            <MenuItem value="DROPPED">DROPPED</MenuItem>
            <MenuItem value="INACTIVE">INACTIVE</MenuItem>
          </TextField>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setStatusDialogOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleStatusChange} variant="contained" color="primary">
            Update Status
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Student Profile Dialog */}
      <Dialog open={editModalOpen} onClose={() => setEditModalOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>
          Edit Profile: {student.fullName} ({student.studentCode})
        </DialogTitle>
        <Divider />
        <DialogContent sx={{ pt: 2.5 }}>
          <Stack spacing={2}>
            <TextField
              label="Full Name"
              required
              fullWidth
              value={editFormData.fullName}
              onChange={(e) => setEditFormData({ ...editFormData, fullName: e.target.value })}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Phone Number"
                required
                fullWidth
                value={editFormData.phone}
                onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
              />
              <TextField
                label="Email Address"
                required
                fullWidth
                value={editFormData.email}
                onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
              />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Qualification"
                required
                fullWidth
                value={editFormData.qualification}
                onChange={(e) => setEditFormData({ ...editFormData, qualification: e.target.value })}
              />
              <TextField
                label="Stream"
                fullWidth
                value={editFormData.stream}
                onChange={(e) => setEditFormData({ ...editFormData, stream: e.target.value })}
              />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Passed Out Year"
                type="number"
                fullWidth
                value={editFormData.passedOutYear}
                onChange={(e) => setEditFormData({ ...editFormData, passedOutYear: e.target.value })}
              />
              <TextField
                label="College Name"
                fullWidth
                value={editFormData.collegeName}
                onChange={(e) => setEditFormData({ ...editFormData, collegeName: e.target.value })}
              />
            </Stack>
            <TextField
              label="Residential Address"
              fullWidth
              multiline
              rows={2}
              value={editFormData.address}
              onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={() => setEditModalOpen(false)} color="inherit">
            Cancel
          </Button>
          <Button onClick={handleSaveEdit} variant="contained" sx={{ bgcolor: '#1e40af' }}>
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Portal Credentials Dialog */}
      <Dialog open={Boolean(portalCreds)} onClose={() => setPortalCreds(null)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Student Portal Credentials</DialogTitle>
        <DialogContent dividers>
          {portalCreds && (
            <Stack spacing={2}>
              <Alert severity="info">
                Share these temporary credentials with {student.fullName}. They will be prompted to set a new password upon signing in.
              </Alert>
              <Box sx={{ p: 2, bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2, border: '1px solid var(--rbg-border-strong)' }}>
                <Typography variant="caption" color="text.secondary">Portal Username</Typography>
                <Typography variant="h6" fontWeight={700}>{portalCreds.username}</Typography>
                <Divider sx={{ my: 1 }} />
                <Typography variant="caption" color="text.secondary">Temporary Password</Typography>
                <Typography variant="h6" fontWeight={700} color="#b45309">{portalCreds.password}</Typography>
              </Box>
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            startIcon={<ContentCopyIcon />}
            onClick={() => {
              if (!portalCreds) return;
              navigator.clipboard.writeText(
                `RBG Technologies Student Portal\nLogin URL: ${window.location.origin}/login\nUsername: ${portalCreds.username}\nTemporary Password: ${portalCreds.password}`
              );
              setCopiedPortalCreds(true);
              setTimeout(() => setCopiedPortalCreds(false), 2500);
            }}
          >
            {copiedPortalCreds ? 'Copied!' : 'Copy'}
          </Button>
          <Button variant="contained" onClick={() => setPortalCreds(null)} sx={{ bgcolor: '#1e40af' }}>
            Done
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default StudentDetailsPage;
