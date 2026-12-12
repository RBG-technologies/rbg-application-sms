import React, { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
  Alert,
  Tooltip,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import PersonAddAlt1Icon from '@mui/icons-material/PersonAddAlt1';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import { courseApi } from '../../api/courseApi';
import { batchApi } from '../../api/batchApi';
import { Course } from '../../types/course';
import { Batch } from '../../types/batch';
import { CreateStudentPayload, ExperienceType, Gender, Student, DuplicateMatch } from '../../types/student';

export const AddStudentPage: React.FC = () => {
  const navigate = useNavigate();

  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [filteredBatches, setFilteredBatches] = useState<Batch[]>([]);

  const [selectedCourseId, setSelectedCourseId] = useState<string>('');
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    dateOfBirth: '',
    gender: 'MALE' as Gender,
    qualification: '',
    stream: '',
    passedOutYear: '',
    collegeName: '',
    experienceType: 'FRESHER' as ExperienceType,
    jobGuarantee: false,
    batchId: '',
    address: '',
    emergencyContact: '',
  });

  const [formErrors, setFormErrors] = useState<{ [key: string]: string }>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Success Modal State
  const [createdStudent, setCreatedStudent] = useState<Student | null>(null);
  const [successDialogOpen, setSuccessDialogOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Duplicate Check State
  const [duplicateWarning, setDuplicateWarning] = useState<{
    phone?: DuplicateMatch;
    email?: DuplicateMatch;
  }>({});

  const checkDuplicateField = async (type: 'phone' | 'email', value: string) => {
    if (!value || value.trim().length < 5) return;
    try {
      const res = await studentApi.checkDuplicate(
        type === 'phone' ? value.trim() : undefined,
        type === 'email' ? value.trim() : undefined
      );
      if (res.duplicateFound && res.matches && res.matches.length > 0) {
        setDuplicateWarning((prev) => ({ ...prev, [type]: res.matches[0] }));
      } else {
        setDuplicateWarning((prev) => {
          const next = { ...prev };
          delete next[type];
          return next;
        });
      }
    } catch {
      // Non-blocking background check
    }
  };

  // Fetch active courses and batches
  useEffect(() => {
    const initData = async () => {
      try {
        const [courseList, batchList] = await Promise.all([
          courseApi.getActiveCourses(),
          batchApi.getBatches({ status: 'ACTIVE', size: 100 }),
        ]);
        setCourses(courseList);
        if (batchList?.data?.content) {
          setBatches(batchList.data.content);
        }
      } catch {
        setErrorMsg('Failed to initialize courses and batches data');
      }
    };
    initData();
  }, []);

  // Update cascading batches when course is selected
  const handleCourseChange = (courseId: string) => {
    setSelectedCourseId(courseId);
    if (!courseId) {
      setFilteredBatches([]);
      setFormData((prev) => ({ ...prev, batchId: '' }));
      return;
    }
    const cId = parseInt(courseId, 10);
    const validBatches = batches.filter((b) => b.courseId === cId && (b.status === 'ACTIVE' || b.status === 'PLANNED'));
    setFilteredBatches(validBatches);
    // Auto-select first batch if available
    setFormData((prev) => ({
      ...prev,
      batchId: validBatches.length > 0 ? validBatches[0].id.toString() : '',
    }));
  };

  const validate = () => {
    const errors: { [key: string]: string } = {};
    if (!formData.fullName.trim()) errors.fullName = 'Full name is required';
    if (!formData.phone.trim()) {
      errors.phone = 'Phone number is required';
    } else if (!/^[0-9+\-\s()]{7,20}$/.test(formData.phone.trim())) {
      errors.phone = 'Please enter a valid phone number';
    }
    if (!formData.email.trim()) {
      errors.email = 'Email address is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address';
    }
    if (!formData.qualification.trim()) errors.qualification = 'Qualification is required (e.g. B.Tech)';
    if (!selectedCourseId) errors.courseId = 'Please select a course';
    if (!formData.batchId) errors.batchId = 'Please select an enrollable batch';

    if (formData.passedOutYear) {
      const year = parseInt(formData.passedOutYear, 10);
      if (isNaN(year) || year < 1980 || year > 2050) {
        errors.passedOutYear = 'Enter a valid graduation year (1980 - 2050)';
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      setIsSubmitting(true);
      setErrorMsg(null);

      const payload: CreateStudentPayload = {
        fullName: formData.fullName.trim(),
        phone: formData.phone.trim(),
        email: formData.email.trim(),
        dateOfBirth: formData.dateOfBirth || undefined,
        gender: formData.gender,
        qualification: formData.qualification.trim(),
        stream: formData.stream.trim() || undefined,
        passedOutYear: formData.passedOutYear ? parseInt(formData.passedOutYear, 10) : undefined,
        collegeName: formData.collegeName.trim() || undefined,
        experienceType: formData.experienceType,
        jobGuarantee: formData.jobGuarantee,
        batchId: parseInt(formData.batchId, 10),
        address: formData.address.trim() || undefined,
        emergencyContact: formData.emergencyContact.trim() || undefined,
        createPortalAccount: true,
      };

      const result = await studentApi.createStudent(payload);
      setCreatedStudent(result);
      setSuccessDialogOpen(true);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to register student. Check for duplicate phone or email.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = () => {
    if (createdStudent?.studentCode) {
      navigator.clipboard.writeText(createdStudent.studentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleCopyCredentials = () => {
    if (!createdStudent?.portalUsername) return;
    const text = `RBG Technologies Student Portal\nLogin URL: ${window.location.origin}/login\nUsername: ${createdStudent.portalUsername}\nTemporary Password: ${createdStudent.generatedPassword || '(existing password retained)'}`;
    navigator.clipboard.writeText(text);
    setCopiedCreds(true);
    setTimeout(() => setCopiedCreds(false), 2500);
  };

  const handleResetForm = () => {
    setFormData({
      fullName: '',
      phone: '',
      email: '',
      dateOfBirth: '',
      gender: 'MALE',
      qualification: '',
      stream: '',
      passedOutYear: '',
      collegeName: '',
      experienceType: 'FRESHER',
      jobGuarantee: false,
      batchId: '',
      address: '',
      emergencyContact: '',
    });
    setSelectedCourseId('');
    setFilteredBatches([]);
    setFormErrors({});
    setSuccessDialogOpen(false);
    setCreatedStudent(null);
  };

  return (
    <Box sx={{ p: { xs: 2, md: 4 }, maxWidth: 1000, mx: 'auto' }}>
      {/* Back Button & Header */}
      <Stack direction="row" alignItems="center" spacing={1.5} mb={3}>
        <IconButton onClick={() => navigate('/students')} sx={{ bgcolor: 'var(--rbg-bg-surface)' }}>
          <ArrowBackIcon />
        </IconButton>
        <Box>
          <Typography variant="h5" fontWeight={700} color="var(--rbg-text-primary)">
            Register New Student
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Enrolling a student automatically assigns a deterministic sequential RBG Student ID.
          </Typography>
        </Box>
      </Stack>

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setErrorMsg(null)}>
          {errorMsg}
        </Alert>
      )}

      <form onSubmit={handleSubmit}>
        <Stack spacing={3}>
          {/* Section 1: Course & Batch Selection (Determines ID prefix) */}
          <Card sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
            <CardHeader
              title="1. Academic Enrollment Track"
              subheader="Selecting the course populates available active batches. The batch number determines the student ID prefix (e.g. Batch 76 → RBG760001)."
              titleTypographyProps={{ variant: 'h6', fontWeight: 700 }}
            />
            <Divider />
            <CardContent sx={{ pt: 3 }}>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    label="Academic Course"
                    required
                    fullWidth
                    value={selectedCourseId}
                    onChange={(e) => handleCourseChange(e.target.value)}
                    error={Boolean(formErrors.courseId)}
                    helperText={formErrors.courseId || 'Select active training track'}
                  >
                    {courses.map((c) => (
                      <MenuItem key={c.id} value={c.id.toString()}>
                        {c.courseName} (₹{c.fee?.toLocaleString('en-IN')})
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    label="Training Batch"
                    required
                    fullWidth
                    disabled={!selectedCourseId}
                    value={formData.batchId}
                    onChange={(e) => setFormData({ ...formData, batchId: e.target.value })}
                    error={Boolean(formErrors.batchId)}
                    helperText={
                      formErrors.batchId ||
                      (selectedCourseId && filteredBatches.length === 0
                        ? 'No active batches available under this course'
                        : 'Batch determines sequential RBG student ID')
                    }
                  >
                    {filteredBatches.map((b) => (
                      <MenuItem key={b.id} value={b.id.toString()}>
                        Batch #{b.batchNumber} - {b.batchName} ({b.timing})
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Section 2: Personal Information */}
          <Card sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
            <CardHeader
              title="2. Personal Details"
              subheader="Basic identity and contact for candidate onboarding"
              titleTypographyProps={{ variant: 'h6', fontWeight: 700 }}
            />
            <Divider />
            <CardContent sx={{ pt: 3 }}>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Full Name"
                    required
                    fullWidth
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    error={Boolean(formErrors.fullName)}
                    helperText={formErrors.fullName}
                    placeholder="e.g. Rahul Kumar"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    label="Gender"
                    required
                    fullWidth
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as Gender })}
                  >
                    <MenuItem value="MALE">Male</MenuItem>
                    <MenuItem value="FEMALE">Female</MenuItem>
                    <MenuItem value="OTHER">Other</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Primary Phone Number"
                    required
                    fullWidth
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    onBlur={() => checkDuplicateField('phone', formData.phone)}
                    error={Boolean(formErrors.phone)}
                    helperText={formErrors.phone || 'Unique primary candidate phone'}
                    placeholder="e.g. 9876543210"
                  />
                  {duplicateWarning.phone && (
                    <Alert severity="warning" sx={{ mt: 1, py: 0.5 }}>
                      <Typography variant="caption" display="block">
                        Possible duplicate student found: <strong>{duplicateWarning.phone.fullName}</strong> ({duplicateWarning.phone.studentCode}).
                      </Typography>
                      <Button
                        size="small"
                        onClick={() => navigate(`/students/${duplicateWarning.phone?.id}`)}
                        sx={{ p: 0, fontSize: '0.7rem', textTransform: 'none' }}
                      >
                        View Existing Student
                      </Button>
                    </Alert>
                  )}
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Email Address"
                    required
                    fullWidth
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    onBlur={() => checkDuplicateField('email', formData.email)}
                    error={Boolean(formErrors.email)}
                    helperText={formErrors.email || 'Candidate official email'}
                    placeholder="e.g. rahul@example.com"
                  />
                  {duplicateWarning.email && (
                    <Alert severity="warning" sx={{ mt: 1, py: 0.5 }}>
                      <Typography variant="caption" display="block">
                        Possible duplicate student found: <strong>{duplicateWarning.email.fullName}</strong> ({duplicateWarning.email.studentCode}).
                      </Typography>
                      <Button
                        size="small"
                        onClick={() => navigate(`/students/${duplicateWarning.email?.id}`)}
                        sx={{ p: 0, fontSize: '0.7rem', textTransform: 'none' }}
                      >
                        View Existing Student
                      </Button>
                    </Alert>
                  )}
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Date of Birth"
                    type="date"
                    fullWidth
                    InputLabelProps={{ shrink: true }}
                    value={formData.dateOfBirth}
                    onChange={(e) => setFormData({ ...formData, dateOfBirth: e.target.value })}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Emergency Contact Phone"
                    fullWidth
                    value={formData.emergencyContact}
                    onChange={(e) => setFormData({ ...formData, emergencyContact: e.target.value })}
                    placeholder="Parent / Guardian phone number"
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    label="Residential Address"
                    fullWidth
                    multiline
                    rows={2}
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Street address, City, State, PIN"
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Section 3: Academic Background */}
          <Card sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
            <CardHeader
              title="3. Academic Qualifications"
              subheader="Degree, stream, year of passing, and graduating college"
              titleTypographyProps={{ variant: 'h6', fontWeight: 700 }}
            />
            <Divider />
            <CardContent sx={{ pt: 3 }}>
              <Grid container spacing={2.5}>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Highest Qualification"
                    required
                    fullWidth
                    value={formData.qualification}
                    onChange={(e) => setFormData({ ...formData, qualification: e.target.value })}
                    error={Boolean(formErrors.qualification)}
                    helperText={formErrors.qualification || 'e.g. B.Tech, MCA, Degree, Diploma'}
                    placeholder="B.Tech"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Branch / Stream"
                    fullWidth
                    value={formData.stream}
                    onChange={(e) => setFormData({ ...formData, stream: e.target.value })}
                    placeholder="e.g. Computer Science, ECE, Mechanical"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="Passed Out Year"
                    type="number"
                    fullWidth
                    value={formData.passedOutYear}
                    onChange={(e) => setFormData({ ...formData, passedOutYear: e.target.value })}
                    error={Boolean(formErrors.passedOutYear)}
                    helperText={formErrors.passedOutYear || 'e.g. 2024, 2025'}
                    placeholder="2025"
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    label="College / University"
                    fullWidth
                    value={formData.collegeName}
                    onChange={(e) => setFormData({ ...formData, collegeName: e.target.value })}
                    placeholder="e.g. ABC Institute of Technology"
                  />
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Section 4: Experience & Career Program */}
          <Card sx={{ borderRadius: 3, boxShadow: '0 1px 4px rgba(0,0,0,0.06)' }}>
            <CardHeader
              title="4. Career Experience & Program Track"
              subheader="Candidate profile and placement program agreement"
              titleTypographyProps={{ variant: 'h6', fontWeight: 700 }}
            />
            <Divider />
            <CardContent sx={{ pt: 3 }}>
              <Grid container spacing={2.5} alignItems="center">
                <Grid item xs={12} sm={6}>
                  <TextField
                    select
                    label="Experience Profile"
                    fullWidth
                    value={formData.experienceType}
                    onChange={(e) => setFormData({ ...formData, experienceType: e.target.value as ExperienceType })}
                  >
                    <MenuItem value="FRESHER">Fresher (Campus Graduate)</MenuItem>
                    <MenuItem value="EXPERIENCED">Experienced Professional (Career Switcher)</MenuItem>
                  </TextField>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Box sx={{ p: 1.5, border: '1px solid var(--rbg-border)', borderRadius: 2, bgcolor: 'var(--rbg-bg-subtle)' }}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={formData.jobGuarantee}
                          onChange={(e) => setFormData({ ...formData, jobGuarantee: e.target.checked })}
                          color="primary"
                        />
                      }
                      label={
                        <Box>
                          <Typography variant="body2" fontWeight={600}>
                            100% Job Guarantee Track
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Candidate is enrolled under guaranteed placement agreement
                          </Typography>
                        </Box>
                      }
                    />
                  </Box>
                </Grid>
              </Grid>
            </CardContent>
          </Card>

          {/* Submit Actions */}
          <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ pb: 6 }}>
            <Button
              variant="outlined"
              color="inherit"
              onClick={() => navigate('/students')}
              sx={{ textTransform: 'none', px: 3 }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="contained"
              disabled={isSubmitting}
              startIcon={<PersonAddAlt1Icon />}
              sx={{ textTransform: 'none', px: 4, py: 1.2, bgcolor: '#1e40af', fontWeight: 700 }}
            >
              {isSubmitting ? 'Generating ID & Registering...' : 'Complete Registration'}
            </Button>
          </Stack>
        </Stack>
      </form>

      {/* Success Dialog displaying generated Student Code & Portal Credentials */}
      <Dialog open={successDialogOpen} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ textAlign: 'center', pt: 3 }}>
          <CheckCircleIcon sx={{ fontSize: 56, color: '#16a34a', mb: 1 }} />
          <Typography variant="h5" fontWeight={700}>
            Student Registered!
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Student ID and Portal Login Credentials generated
          </Typography>
        </DialogTitle>
        <DialogContent sx={{ textAlign: 'center', pb: 2 }}>
          {createdStudent && (
            <Stack spacing={2}>
              <Box sx={{ p: 2.5, bgcolor: 'var(--rbg-bg-soft-blue)', borderRadius: 2.5, border: '2px dashed #3b82f6' }}>
                <Typography variant="caption" color="var(--rbg-text-accent)" fontWeight={600} letterSpacing={0.5}>
                  GENERATED STUDENT CODE
                </Typography>
                <Stack direction="row" alignItems="center" justifyContent="center" spacing={1} mt={0.5}>
                  <Typography variant="h4" fontWeight={800} color="var(--rbg-text-accent)">
                    {createdStudent.studentCode}
                  </Typography>
                  <Tooltip title={copied ? 'Copied!' : 'Copy Code'}>
                    <IconButton onClick={handleCopyCode} color="primary" size="small">
                      <ContentCopyIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>
                <Typography variant="body2" color="var(--rbg-text-secondary)" mt={0.5} fontWeight={600}>
                  {createdStudent.fullName}
                </Typography>
                <Chip
                  label={`${createdStudent.courseName} | Batch #${createdStudent.batchNumber}`}
                  size="small"
                  sx={{ mt: 1, bgcolor: 'var(--rbg-bg-soft-blue)', color: 'var(--rbg-text-accent)', fontWeight: 600 }}
                />
              </Box>

              {createdStudent.portalUsername && (
                <Box sx={{ p: 2, bgcolor: 'var(--rbg-bg-subtle)', borderRadius: 2, border: '1px solid var(--rbg-border-strong)', textAlign: 'left' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
                    <Typography variant="caption" fontWeight={700} color="var(--rbg-text-primary)">
                      STUDENT PORTAL LOGIN CREDENTIALS
                    </Typography>
                    <Button
                      size="small"
                      startIcon={<ContentCopyIcon fontSize="small" />}
                      onClick={handleCopyCredentials}
                      sx={{ textTransform: 'none', fontWeight: 600 }}
                    >
                      {copiedCreds ? 'Copied!' : 'Copy Credentials'}
                    </Button>
                  </Stack>
                  <Grid container spacing={1.5}>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="text.secondary">Username</Typography>
                      <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)">
                        {createdStudent.portalUsername}
                      </Typography>
                    </Grid>
                    <Grid item xs={12} sm={6}>
                      <Typography variant="caption" color="text.secondary">Temporary Password</Typography>
                      <Typography variant="subtitle1" fontWeight={700} color="#b45309">
                        {createdStudent.generatedPassword}
                      </Typography>
                    </Grid>
                  </Grid>
                  <Alert severity="info" sx={{ mt: 1.5, py: 0.5 }}>
                    Share these credentials with the student. They will be prompted to set a new password upon signing in.
                  </Alert>
                </Box>
              )}
            </Stack>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2.5, flexDirection: 'column', gap: 1 }}>
          <Button
            variant="contained"
            fullWidth
            onClick={() => navigate(`/students/${createdStudent?.id}`)}
            sx={{ bgcolor: '#1e40af', textTransform: 'none', py: 1 }}
          >
            View Student 360° Profile
          </Button>
          <Button
            variant="outlined"
            fullWidth
            onClick={handleResetForm}
            sx={{ textTransform: 'none' }}
          >
            Register Another Student
          </Button>
          <Button
            color="inherit"
            fullWidth
            onClick={() => navigate('/students')}
            sx={{ textTransform: 'none' }}
          >
            Back to Student List
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default AddStudentPage;
