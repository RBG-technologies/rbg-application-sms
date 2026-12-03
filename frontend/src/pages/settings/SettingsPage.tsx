import React, { useEffect, useState } from 'react';
import {
  Box,
  Typography,
  Paper,
  Tabs,
  Tab,
  TextField,
  Button,
  Grid,
  Alert,
  CircularProgress,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogContentText,
  DialogActions,
  Chip,
  Card,
  CardContent,
  Divider,
  Stack,
  InputAdornment,
  Tooltip,
} from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import BusinessIcon from '@mui/icons-material/Business';
import EventAvailableIcon from '@mui/icons-material/EventAvailable';
import AssessmentIcon from '@mui/icons-material/Assessment';
import TuneIcon from '@mui/icons-material/Tune';
import SaveIcon from '@mui/icons-material/Save';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import { settingApi } from '../../api/settingApi';

interface FormValues {
  [key: string]: string;
}

export const SettingsPage: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const [formData, setFormData] = useState<FormValues>({});
  const [initialData, setInitialData] = useState<FormValues>({});

  // Confirmation dialog state for critical threshold modifications
  const [confirmDialogOpen, setConfirmDialogOpen] = useState<boolean>(false);
  const [pendingChanges, setPendingChanges] = useState<{ [key: string]: { oldVal: string; newVal: string; label: string } }>({});

  const categories = ['Institute', 'Attendance', 'Exams', 'Application'];

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const data = await settingApi.getAllSettings();
      const values: FormValues = {};
      data.forEach((s) => {
        values[s.settingKey] = s.settingValue || '';
      });
      setFormData(values);
      setInitialData(values);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Unable to load system settings. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (key: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [key]: value,
    }));
    setSuccessMsg(null);
  };

  const handleReset = () => {
    setFormData(initialData);
    setSuccessMsg(null);
    setErrorMsg(null);
  };

  const hasUnsavedChanges = () => {
    return Object.keys(formData).some((k) => formData[k] !== initialData[k]);
  };

  const validateInputs = (): string | null => {
    // Validate attendance
    if (formData['attendance.minimum_percentage'] !== undefined) {
      const att = parseFloat(formData['attendance.minimum_percentage']);
      if (isNaN(att) || att < 0 || att > 100) {
        return 'Attendance Minimum Percentage must be a valid number between 0 and 100.';
      }
    }

    // Validate exams
    if (formData['exam.minimum_percentage'] !== undefined) {
      const ex = parseFloat(formData['exam.minimum_percentage']);
      if (isNaN(ex) || ex < 0 || ex > 100) {
        return 'Exam Minimum Percentage must be a valid number between 0 and 100.';
      }
    }

    // Validate email
    if (formData['institute.email'] !== undefined) {
      const emailRegex = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$/;
      if (!emailRegex.test(formData['institute.email'])) {
        return 'Please enter a valid email address for Institute Email.';
      }
    }

    // Validate page size
    if (formData['application.default_page_size'] !== undefined) {
      const ps = parseInt(formData['application.default_page_size'], 10);
      if (isNaN(ps) || ps <= 0 || ps > 500) {
        return 'Default Page Size must be an integer between 1 and 500.';
      }
    }

    return null;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const validationError = validateInputs();
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }

    // Detect critical changes (academic thresholds)
    const criticalKeys = ['attendance.minimum_percentage', 'exam.minimum_percentage'];
    const changes: { [key: string]: { oldVal: string; newVal: string; label: string } } = {};

    criticalKeys.forEach((key) => {
      if (formData[key] !== undefined && formData[key] !== initialData[key]) {
        changes[key] = {
          oldVal: initialData[key],
          newVal: formData[key],
          label: key === 'attendance.minimum_percentage' ? 'Minimum Attendance %' : 'Minimum Exam %',
        };
      }
    });

    if (Object.keys(changes).length > 0) {
      setPendingChanges(changes);
      setConfirmDialogOpen(true);
    } else {
      executeSave();
    }
  };

  const executeSave = async () => {
    setConfirmDialogOpen(false);
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    // Build diff map
    const diff: Record<string, string> = {};
    Object.keys(formData).forEach((k) => {
      if (formData[k] !== initialData[k]) {
        diff[k] = formData[k];
      }
    });

    if (Object.keys(diff).length === 0) {
      setSuccessMsg('No changes detected to save.');
      setSaving(false);
      return;
    }

    try {
      await settingApi.updateMultipleSettings(diff);
      setSuccessMsg('Settings updated successfully.');
      setInitialData({ ...formData });
      await loadSettings();
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Unable to update settings. Please correct the errors and try again.');
    } finally {
      setSaving(false);
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Institute':
        return <BusinessIcon sx={{ mr: 1, fontSize: 20 }} />;
      case 'Attendance':
        return <EventAvailableIcon sx={{ mr: 1, fontSize: 20 }} />;
      case 'Exams':
        return <AssessmentIcon sx={{ mr: 1, fontSize: 20 }} />;
      case 'Application':
      default:
        return <TuneIcon sx={{ mr: 1, fontSize: 20 }} />;
    }
  };

  const currentCategory = categories[currentTab];

  return (
    <Box sx={{ p: { xs: 2, md: 3 }, maxWidth: 1100, mx: 'auto' }}>
      {/* Header */}
      <Box sx={{ mb: 3 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
          <SettingsIcon color="primary" sx={{ fontSize: 32 }} />
          <Typography variant="h4" fontWeight={700} color="#0f172a">
            System Settings
          </Typography>
        </Stack>
        <Typography variant="body1" color="text.secondary">
          Centralized administrative controls, academic rule thresholds, and institute profile configurations.
        </Typography>
      </Box>

      {/* Alerts */}
      {successMsg && (
        <Alert
          severity="success"
          icon={<CheckCircleOutlineIcon fontSize="inherit" />}
          sx={{ mb: 3, borderRadius: 2 }}
          onClose={() => setSuccessMsg(null)}
        >
          {successMsg}
        </Alert>
      )}

      {errorMsg && (
        <Alert
          severity="error"
          sx={{ mb: 3, borderRadius: 2 }}
          onClose={() => setErrorMsg(null)}
        >
          {errorMsg}
        </Alert>
      )}

      {loading ? (
        <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 3 }}>
          <CircularProgress size={44} thickness={4} />
          <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
            Loading settings...
          </Typography>
        </Paper>
      ) : (
        <Paper elevation={0} sx={{ border: '1px solid #e2e8f0', borderRadius: 3, overflow: 'hidden' }}>
          {/* Category Tabs */}
          <Tabs
            value={currentTab}
            onChange={(_, val) => setCurrentTab(val)}
            variant="scrollable"
            scrollButtons="auto"
            sx={{
              borderBottom: '1px solid #e2e8f0',
              bgcolor: '#f8fafc',
              px: 2,
              '& .MuiTab-root': {
                textTransform: 'none',
                fontWeight: 600,
                fontSize: '0.95rem',
                minHeight: 56,
              },
            }}
          >
            {categories.map((cat) => (
              <Tab
                key={cat}
                label={
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    {getCategoryIcon(cat)}
                    {cat}
                  </Box>
                }
              />
            ))}
          </Tabs>

          {/* Form Body */}
          <Box component="form" onSubmit={handleSubmit} sx={{ p: { xs: 2.5, md: 4 } }}>
            {currentCategory === 'Institute' && (
              <Box>
                <Typography variant="h6" fontWeight={600} gutterBottom color="#1e293b">
                  Institute Information
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  Official credentials used on candidate fee receipts, certificates, reports, and portal branding.
                </Typography>

                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      id="setting-institute-name"
                      label="Institute Registered Name"
                      value={formData['institute.name'] || ''}
                      onChange={(e) => handleInputChange('institute.name', e.target.value)}
                      helperText="Official title appearing on student receipts and reports"
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      id="setting-institute-email"
                      label="Institute Support Email"
                      type="email"
                      value={formData['institute.email'] || ''}
                      onChange={(e) => handleInputChange('institute.email', e.target.value)}
                      helperText="Official inquiries email for student correspondence"
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      id="setting-institute-phone"
                      label="Primary Contact Phone"
                      value={formData['institute.phone'] || ''}
                      onChange={(e) => handleInputChange('institute.phone', e.target.value)}
                      helperText="Front desk and administrative contact number"
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      id="setting-institute-website"
                      label="Official Website URL"
                      value={formData['institute.website'] || ''}
                      onChange={(e) => handleInputChange('institute.website', e.target.value)}
                      helperText="Primary URL for institute portal"
                    />
                  </Grid>

                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      multiline
                      rows={2}
                      id="setting-institute-address"
                      label="Physical Campus Address"
                      value={formData['institute.address'] || ''}
                      onChange={(e) => handleInputChange('institute.address', e.target.value)}
                      helperText="Campus location printed on payment tax receipts"
                    />
                  </Grid>
                </Grid>
              </Box>
            )}

            {currentCategory === 'Attendance' && (
              <Box>
                <Typography variant="h6" fontWeight={600} gutterBottom color="#1e293b">
                  Attendance Rules & Thresholds
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  Configure the mandatory minimum percentage threshold evaluated by the Eligibility Engine and Reports.
                </Typography>

                <Card variant="outlined" sx={{ mb: 3, bgcolor: '#f0fdf4', borderColor: '#bbf7d0' }}>
                  <CardContent>
                    <Stack direction="row" spacing={1.5} alignItems="flex-start">
                      <InfoOutlinedIcon sx={{ color: '#16a34a', mt: 0.2 }} />
                      <Box>
                        <Typography variant="subtitle2" fontWeight={600} color="#166534">
                          Eligibility Engine Impact
                        </Typography>
                        <Typography variant="body2" color="#15803d">
                          Modifying this threshold changes evaluation for all students instantly without restarting the server.
                          Default: <strong>75%</strong>.
                        </Typography>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>

                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      id="setting-attendance-min"
                      label="Minimum Attendance Percentage (%)"
                      type="number"
                      inputProps={{ min: 0, max: 100, step: 0.5 }}
                      InputProps={{
                        endAdornment: <InputAdornment position="end">%</InputAdornment>,
                      }}
                      value={formData['attendance.minimum_percentage'] || '75'}
                      onChange={(e) => handleInputChange('attendance.minimum_percentage', e.target.value)}
                      helperText="Permissible values: 0 to 100"
                    />
                  </Grid>
                </Grid>
              </Box>
            )}

            {currentCategory === 'Exams' && (
              <Box>
                <Typography variant="h6" fontWeight={600} gutterBottom color="#1e293b">
                  Exam & Assessment Thresholds
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  Minimum score thresholds for placement and Job Guarantee evaluations.
                </Typography>

                <Card variant="outlined" sx={{ mb: 3, bgcolor: '#eff6ff', borderColor: '#bfdbfe' }}>
                  <CardContent>
                    <Stack direction="row" spacing={1.5} alignItems="flex-start">
                      <InfoOutlinedIcon sx={{ color: '#2563eb', mt: 0.2 }} />
                      <Box>
                        <Typography variant="subtitle2" fontWeight={600} color="#1e40af">
                          Eligibility Evaluation Standard
                        </Typography>
                        <Typography variant="body2" color="#1d4ed8">
                          The Eligibility Engine uses this percentage to calculate overall student readiness. Default: <strong>70%</strong>.
                        </Typography>
                      </Box>
                    </Stack>
                  </CardContent>
                </Card>

                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      id="setting-exam-min"
                      label="Minimum Exam Percentage (%)"
                      type="number"
                      inputProps={{ min: 0, max: 100, step: 0.5 }}
                      InputProps={{
                        endAdornment: <InputAdornment position="end">%</InputAdornment>,
                      }}
                      value={formData['exam.minimum_percentage'] || '70'}
                      onChange={(e) => handleInputChange('exam.minimum_percentage', e.target.value)}
                      helperText="Permissible values: 0 to 100"
                    />
                  </Grid>

                  {formData['coding.minimum_percentage'] !== undefined && (
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        id="setting-coding-min"
                        label="Coding Minimum Percentage (%)"
                        type="number"
                        inputProps={{ min: 0, max: 100, step: 0.5 }}
                        InputProps={{
                          endAdornment: <InputAdornment position="end">%</InputAdornment>,
                        }}
                        value={formData['coding.minimum_percentage'] || '70'}
                        onChange={(e) => handleInputChange('coding.minimum_percentage', e.target.value)}
                        helperText="Required benchmark for coding assessments"
                      />
                    </Grid>
                  )}

                  {formData['assignment.minimum_percentage'] !== undefined && (
                    <Grid item xs={12} sm={6}>
                      <TextField
                        fullWidth
                        id="setting-assignment-min"
                        label="Assignment Minimum Percentage (%)"
                        type="number"
                        inputProps={{ min: 0, max: 100, step: 0.5 }}
                        InputProps={{
                          endAdornment: <InputAdornment position="end">%</InputAdornment>,
                        }}
                        value={formData['assignment.minimum_percentage'] || '70'}
                        onChange={(e) => handleInputChange('assignment.minimum_percentage', e.target.value)}
                        helperText="Required benchmark for module assignments"
                      />
                    </Grid>
                  )}
                </Grid>
              </Box>
            )}

            {currentCategory === 'Application' && (
              <Box>
                <Typography variant="h6" fontWeight={600} gutterBottom color="#1e293b">
                  Application & System Defaults
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  Global behavior defaults and operational currency specification.
                </Typography>

                <Grid container spacing={3}>
                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      id="setting-app-name"
                      label="Application Display Title"
                      value={formData['application.name'] || 'RBG Technologies SMS'}
                      onChange={(e) => handleInputChange('application.name', e.target.value)}
                      helperText="Name displayed in portal header and documents"
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <TextField
                      fullWidth
                      id="setting-default-page-size"
                      label="Default Records Per Page"
                      type="number"
                      inputProps={{ min: 5, max: 200, step: 5 }}
                      value={formData['application.default_page_size'] || '25'}
                      onChange={(e) => handleInputChange('application.default_page_size', e.target.value)}
                      helperText="Standard pagination size for student and report tables"
                    />
                  </Grid>

                  <Grid item xs={12} sm={6}>
                    <Tooltip title="Operational currency is locked to Indian Rupee (INR ₹)">
                      <TextField
                        fullWidth
                        disabled
                        id="setting-app-currency"
                        label="Operational Currency"
                        value={formData['application.currency'] || 'INR (₹)'}
                        helperText="Configured strictly for RBG Technologies India"
                      />
                    </Tooltip>
                  </Grid>
                </Grid>
              </Box>
            )}

            <Divider sx={{ my: 4 }} />

            {/* Action Buttons */}
            <Stack direction="row" spacing={2} justifyContent="flex-end" alignItems="center">
              {hasUnsavedChanges() && (
                <Chip
                  icon={<WarningAmberIcon />}
                  label="You have unsaved changes"
                  color="warning"
                  variant="outlined"
                  size="small"
                />
              )}
              <Button
                variant="outlined"
                color="inherit"
                onClick={handleReset}
                disabled={!hasUnsavedChanges() || saving}
                startIcon={<RestartAltIcon />}
                sx={{ textTransform: 'none', px: 2.5 }}
              >
                Reset
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={!hasUnsavedChanges() || saving}
                startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
                sx={{
                  bgcolor: '#1e40af',
                  '&:hover': { bgcolor: '#1e3a8a' },
                  textTransform: 'none',
                  px: 3.5,
                  py: 1,
                  fontWeight: 600,
                }}
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </Button>
            </Stack>
          </Box>
        </Paper>
      )}

      {/* Confirmation Dialog for Important Settings */}
      <Dialog
        open={confirmDialogOpen}
        onClose={() => setConfirmDialogOpen(false)}
        maxWidth="xs"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, p: 1 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, pb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
          <WarningAmberIcon color="warning" />
          Confirm Rule Modification
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2, color: 'text.secondary' }}>
            You are about to change crucial academic rule thresholds. This modification directly affects future eligibility
            evaluations and report summaries:
          </DialogContentText>
          {Object.entries(pendingChanges).map(([key, change]) => (
            <Paper key={key} variant="outlined" sx={{ p: 2, mb: 1.5, bgcolor: '#f8fafc', borderRadius: 2 }}>
              <Typography variant="subtitle2" fontWeight={700} color="#0f172a">
                {change.label}
              </Typography>
              <Stack direction="row" spacing={2} sx={{ mt: 0.5 }}>
                <Typography variant="body2" color="text.secondary">
                  Current: <strong>{change.oldVal}%</strong>
                </Typography>
                <Typography variant="body2" color="primary.main">
                  New: <strong>{change.newVal}%</strong>
                </Typography>
              </Stack>
            </Paper>
          ))}
          <DialogContentText sx={{ fontSize: '0.85rem', color: '#64748b' }}>
            Every setting modification is immutably audited with your user ID and IP address.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setConfirmDialogOpen(false)} sx={{ textTransform: 'none' }}>
            Cancel
          </Button>
          <Button
            onClick={executeSave}
            variant="contained"
            sx={{ bgcolor: '#1e40af', '&:hover': { bgcolor: '#1e3a8a' }, textTransform: 'none', fontWeight: 600 }}
          >
            Confirm & Save
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default SettingsPage;
