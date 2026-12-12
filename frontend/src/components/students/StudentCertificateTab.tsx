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
  Paper,
  Stack,
  TextField,
  Typography,
  Alert,
  CircularProgress,
} from '@mui/material';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HighlightOffIcon from '@mui/icons-material/HighlightOff';
import PrintIcon from '@mui/icons-material/Print';
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { certificateApi } from '../../api/certificateApi';
import { CertificateEligibilityCheck } from '../../types/certificate';
import { useAuth } from '../../context/AuthContext';

interface Props {
  studentId: number;
}

export const StudentCertificateTab: React.FC<Props> = ({ studentId }) => {
  const { hasPermission } = useAuth();
  const [check, setCheck] = useState<CertificateEligibilityCheck | null>(null);
  const [loading, setLoading] = useState(true);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Override dialog state
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideReason, setOverrideReason] = useState('');
  const [generating, setGenerating] = useState(false);

  const loadEligibility = useCallback(async () => {
    try {
      setLoading(true);
      const data = await certificateApi.checkEligibility(studentId);
      setCheck(data);
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to check certificate eligibility.' });
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadEligibility();
  }, [loadEligibility]);

  const handleGenerate = async (isOverride: boolean) => {
    if (isOverride && !overrideReason.trim()) {
      setAlertMsg({ type: 'error', message: 'Override reason is required.' });
      return;
    }

    try {
      setGenerating(true);
      await certificateApi.generateCertificate(studentId, {
        isOverride,
        overrideReason: isOverride ? overrideReason.trim() : undefined,
      });
      setAlertMsg({ type: 'success', message: 'Certificate generated successfully!' });
      setOverrideOpen(false);
      setOverrideReason('');
      loadEligibility();
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to generate certificate.' });
    } finally {
      setGenerating(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={8}>
        <CircularProgress />
      </Box>
    );
  }

  const certificate = check?.existingCertificate;

  return (
    <Stack spacing={3}>
      {alertMsg && (
        <Alert severity={alertMsg.type} onClose={() => setAlertMsg(null)} sx={{ borderRadius: 2 }}>
          {alertMsg.message}
        </Alert>
      )}

      {/* 1. Eligibility Status Banner */}
      <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
        <CardContent sx={{ p: 3 }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2}>
            <Box>
              <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
                Certificate Eligibility Evaluation
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Verified against Institute Academic Completion standards (Attendance ≥ 75%, Exam Average ≥ 65%, Balance = ₹0).
              </Typography>
            </Box>

            <Chip
              icon={check?.eligible ? <CheckCircleIcon /> : <HighlightOffIcon />}
              label={check?.eligible ? 'ELIGIBLE FOR CERTIFICATE' : 'NOT ELIGIBLE'}
              color={check?.eligible ? 'success' : 'error'}
              sx={{ fontWeight: 800, fontSize: '0.85rem', px: 1.5, py: 2 }}
            />
          </Stack>

          <Grid container spacing={2} mt={2}>
            <Grid item xs={12} sm={4}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  ATTENDANCE RECORD
                </Typography>
                <Typography variant="h6" fontWeight={800} color={check && check.attendancePercentage >= 75 ? '#16a34a' : '#dc2626'}>
                  {check ? `${check.attendancePercentage.toFixed(1)}%` : '0%'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Threshold: ≥ 75.0%
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  EXAM PERFORMANCE
                </Typography>
                <Typography variant="h6" fontWeight={800} color={check && check.examAveragePercentage >= 65 ? '#16a34a' : '#dc2626'}>
                  {check ? `${check.examAveragePercentage.toFixed(1)}%` : '0%'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Threshold: ≥ 65.0%
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} sm={4}>
              <Paper variant="outlined" sx={{ p: 2, borderRadius: 2, textAlign: 'center', bgcolor: 'var(--rbg-bg-subtle)' }}>
                <Typography variant="caption" color="text.secondary" fontWeight={700}>
                  OUTSTANDING TUITION FEE
                </Typography>
                <Typography variant="h6" fontWeight={800} color={check && check.feeBalance <= 0 ? '#16a34a' : '#dc2626'}>
                  ₹{check ? check.feeBalance.toLocaleString('en-IN') : '0'}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Threshold: ₹0 Balance
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {!check?.eligible && check?.ineligibleReasons && check.ineligibleReasons.length > 0 && (
            <Box mt={2.5} p={2} bgcolor="#fff5f5" borderRadius={2} border="1px solid #fecaca">
              <Typography variant="subtitle2" fontWeight={700} color="#b91c1c" mb={0.5}>
                Eligibility Criteria Not Met:
              </Typography>
              <ul style={{ margin: 0, paddingLeft: 20, color: '#7f1d1d', fontSize: '0.85rem' }}>
                {check.ineligibleReasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>
            </Box>
          )}

          {/* Action Buttons */}
          <Box mt={3} display="flex" justifyContent="flex-end" gap={2}>
            {!check?.hasCertificate && hasPermission('CERTIFICATE_GENERATE') && (
              <>
                {check?.eligible ? (
                  <Button
                    variant="contained"
                    color="primary"
                    startIcon={<WorkspacePremiumIcon />}
                    onClick={() => handleGenerate(false)}
                    disabled={generating}
                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                  >
                    {generating ? 'Generating...' : 'Generate Certificate'}
                  </Button>
                ) : (
                  <Button
                    variant="contained"
                    color="warning"
                    startIcon={<WarningAmberIcon />}
                    onClick={() => setOverrideOpen(true)}
                    sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
                  >
                    Generate with Administrative Override
                  </Button>
                )}
              </>
            )}
          </Box>
        </CardContent>
      </Card>

      {/* 2. Certificate Preview Card (if certificate issued) */}
      {certificate && (
        <Card sx={{ borderRadius: 3, boxShadow: '0 8px 30px rgba(0,0,0,0.08)' }}>
          <CardContent sx={{ p: 4 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={3}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <VerifiedUserIcon color="primary" sx={{ fontSize: 32 }} />
                <Box>
                  <Typography variant="h6" fontWeight={800} color="var(--rbg-text-primary)">
                    Official Certificate of Completion
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Issued: {new Date(certificate.issueDate).toLocaleDateString()} | Issued by: {certificate.issuedByName}
                  </Typography>
                </Box>
              </Stack>

              <Button
                variant="outlined"
                startIcon={<PrintIcon />}
                onClick={handlePrint}
                sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 2 }}
              >
                Print / Save PDF
              </Button>
            </Stack>

            {/* Printable Certificate Frame */}
            <Paper
              id="printable-certificate"
              elevation={0}
              sx={{
                p: { xs: 3, sm: 6 },
                borderRadius: 3,
                border: '8px double var(--rbg-border-strong)',
                bgcolor: 'var(--rbg-bg-surface)',
                textAlign: 'center',
                position: 'relative',
                boxShadow: 'inset 0 0 20px rgba(0,0,0,0.02)',
              }}
            >
              {certificate.isOverride && (
                <Chip
                  label="Administrative Override Approved"
                  color="warning"
                  size="small"
                  sx={{ position: 'absolute', top: 16, right: 16, fontWeight: 700 }}
                />
              )}

              <Typography variant="overline" letterSpacing={3} fontWeight={800} color="#3b82f6" fontSize="0.9rem">
                RBG TECHNOLOGIES &middot; RBG INSTITUTE
              </Typography>

              <Typography variant="h4" fontWeight={900} color="var(--rbg-text-primary)" mt={2} mb={1} fontFamily="serif">
                Certificate of Completion
              </Typography>

              <Typography variant="body2" color="text.secondary" fontStyle="italic" mb={3}>
                This is proudly presented to
              </Typography>

              <Typography variant="h3" fontWeight={800} color="var(--rbg-text-accent)" mb={1} fontFamily="serif">
                {certificate.studentName}
              </Typography>

              <Typography variant="subtitle2" color="text.secondary" fontWeight={600} mb={3}>
                Student Registration ID: <strong>{certificate.studentCode}</strong>
              </Typography>

              <Typography variant="body1" color="var(--rbg-text-secondary)" maxWidth={620} mx="auto" lineHeight={1.8} mb={4}>
                For successfully fulfilling all prescribed academic curricula, practical project assessments, and examinations for the professional program:
              </Typography>

              <Paper
                variant="outlined"
                sx={{
                  display: 'inline-block',
                  px: 4,
                  py: 1.5,
                  bgcolor: 'var(--rbg-bg-subtle)',
                  borderColor: '#93c5fd',
                  borderRadius: 2,
                  mb: 4,
                }}
              >
                <Typography variant="h6" fontWeight={800} color="var(--rbg-text-accent)">
                  {certificate.courseName}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Batch #{certificate.batchNumber} ({certificate.batchName})
                </Typography>
              </Paper>

              <Divider sx={{ my: 3 }} />

              <Grid container spacing={2} alignItems="center">
                <Grid item xs={6} textAlign="left">
                  <Typography variant="caption" color="text.secondary" display="block">
                    CERTIFICATE NUMBER
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={800} color="var(--rbg-text-primary)" fontFamily="monospace">
                    {certificate.certificateNumber}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Issued on: {new Date(certificate.issueDate).toLocaleDateString()}
                  </Typography>
                </Grid>
                <Grid item xs={6} textAlign="right">
                  <Typography variant="caption" color="text.secondary" display="block">
                    AUTHORIZED SIGNATORY
                  </Typography>
                  <Typography variant="subtitle2" fontWeight={700} color="var(--rbg-text-primary)">
                    Academic Director
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    RBG Technologies Private Limited
                  </Typography>
                </Grid>
              </Grid>
            </Paper>
          </CardContent>
        </Card>
      )}

      {/* Override Dialog */}
      <Dialog open={overrideOpen} onClose={() => setOverrideOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Authorized Certificate Override</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} mt={1}>
            <Alert severity="warning" sx={{ borderRadius: 2 }}>
              The student has not satisfied all standard eligibility criteria. Issuing this certificate will be recorded in the audit log under your credentials.
            </Alert>
            <TextField
              multiline
              rows={3}
              label="Mandatory Override Justification *"
              placeholder="e.g. Special waiver granted by Management due to 100% capstone project completion and job placement offer."
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              fullWidth
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setOverrideOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            color="warning"
            onClick={() => handleGenerate(true)}
            disabled={!overrideReason.trim() || generating}
          >
            {generating ? 'Issuing...' : 'Authorize & Issue Certificate'}
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};
