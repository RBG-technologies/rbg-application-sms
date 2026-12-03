import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  Grid,
  Paper,
  Stack,
  Divider,
  Alert,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CloseIcon from '@mui/icons-material/Close';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import DateRangeOutlinedIcon from '@mui/icons-material/DateRangeOutlined';
import QuizOutlinedIcon from '@mui/icons-material/QuizOutlined';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import WorkOutlineOutlinedIcon from '@mui/icons-material/WorkOutlineOutlined';
import { useNavigate } from 'react-router-dom';
import { StudentEligibility } from '../../types/eligibility';
import { EligibilityStatusChip } from './EligibilityStatusChip';

interface EligibilityDetailsModalProps {
  open: boolean;
  onClose: () => void;
  eligibility: StudentEligibility | null;
}

export const EligibilityDetailsModal: React.FC<EligibilityDetailsModalProps> = ({
  open,
  onClose,
  eligibility,
}) => {
  const navigate = useNavigate();

  if (!eligibility) return null;

  const handleNavigateTo360 = () => {
    onClose();
    navigate(`/students/${eligibility.studentId}`);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2.5, p: 0.5 },
      }}
    >
      <DialogTitle sx={{ pb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: '50%',
              bgcolor: 'primary.50',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'primary.main',
            }}
          >
            <PersonOutlineIcon />
          </Box>
          <Box>
            <Typography variant="h6" fontWeight={700}>
              {eligibility.studentName}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Student ID: {eligibility.studentCode} • Course: {eligibility.courseName} • Batch: {eligibility.batchName}
            </Typography>
          </Box>
        </Stack>
        <Button
          onClick={onClose}
          size="small"
          sx={{ minWidth: 36, p: 0.5, color: 'text.secondary' }}
        >
          <CloseIcon fontSize="small" />
        </Button>
      </DialogTitle>

      <DialogContent dividers sx={{ py: 2.5 }}>
        {/* Overall Status Banner */}
        <Paper
          elevation={0}
          sx={{
            p: 2,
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
            gap: 1.5,
          }}
        >
          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase">
              Overall Result ({eligibility.context === 'JOB_GUARANTEE' ? 'Job Guarantee Context' : 'General Context'})
            </Typography>
            <Typography variant="h5" fontWeight={800} sx={{ mt: 0.2 }}>
              {eligibility.overallStatus === 'ELIGIBLE' ? (
                <Box component="span" sx={{ color: 'success.main', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CheckCircleIcon color="success" /> ELIGIBLE
                </Box>
              ) : eligibility.overallStatus === 'NOT_ELIGIBLE' ? (
                <Box component="span" sx={{ color: 'error.main', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <CancelIcon color="error" /> NOT ELIGIBLE
                </Box>
              ) : (
                <Box component="span" sx={{ color: 'text.secondary', display: 'flex', alignItems: 'center', gap: 1 }}>
                  <HelpOutlineIcon /> NOT EVALUATED
                </Box>
              )}
            </Typography>
          </Box>
          <EligibilityStatusChip status={eligibility.overallStatus} size="medium" />
        </Paper>

        {/* Explainable Reasons Section */}
        {eligibility.reasons && eligibility.reasons.length > 0 ? (
          <Box sx={{ mb: 3 }}>
            <Typography variant="subtitle2" fontWeight={700} color="error.main" sx={{ mb: 1 }}>
              Identified Reason(s) for Ineligibility:
            </Typography>
            <Paper
              elevation={0}
              sx={{
                p: 1.5,
                borderRadius: 2,
                border: '1px solid',
                borderColor: 'error.200',
                bgcolor: 'error.50',
              }}
            >
              <List dense disablePadding>
                {eligibility.reasons.map((reason, idx) => (
                  <ListItem key={idx} disableGutters sx={{ py: 0.5 }}>
                    <ListItemIcon sx={{ minWidth: 28, color: 'error.main' }}>
                      <CancelIcon fontSize="small" />
                    </ListItemIcon>
                    <ListItemText
                      primary={reason}
                      primaryTypographyProps={{
                        variant: 'body2',
                        fontWeight: 600,
                        color: 'error.dark',
                      }}
                    />
                  </ListItem>
                ))}
              </List>
            </Paper>
          </Box>
        ) : (
          <Box sx={{ mb: 3 }}>
            <Alert severity="success" icon={<CheckCircleIcon fontSize="inherit" />}>
              All program requirements and business thresholds are successfully satisfied.
            </Alert>
          </Box>
        )}

        {/* Detailed Rule Breakdown Cards */}
        <Typography variant="subtitle2" fontWeight={700} color="text.primary" sx={{ mb: 1.5 }}>
          Individual Evaluation Breakdown:
        </Typography>

        <Grid container spacing={2}>
          {/* Attendance Rule */}
          <Grid item xs={12} sm={6}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 2,
                border: '1px solid',
                borderColor: eligibility.attendance.eligible ? 'success.200' : 'divider',
                bgcolor: 'background.paper',
                height: '100%',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <DateRangeOutlinedIcon color="primary" fontSize="small" />
                  <Typography variant="subtitle2" fontWeight={700}>
                    Attendance
                  </Typography>
                </Stack>
                <EligibilityStatusChip status={eligibility.attendance.status} />
              </Box>
              <Divider sx={{ my: 1 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="caption" color="text.secondary">
                  Actual Attendance:
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {eligibility.attendance.actualValue}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="caption" color="text.secondary">
                  Required Minimum:
                </Typography>
                <Typography variant="body2" fontWeight={600} color="primary.main">
                  {eligibility.attendance.requiredValue}
                </Typography>
              </Box>
              {eligibility.attendance.details && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  {eligibility.attendance.details}
                </Typography>
              )}
            </Paper>
          </Grid>

          {/* Exam Rule */}
          <Grid item xs={12} sm={6}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 2,
                border: '1px solid',
                borderColor: eligibility.exam.eligible ? 'success.200' : 'divider',
                bgcolor: 'background.paper',
                height: '100%',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <QuizOutlinedIcon color="secondary" fontSize="small" />
                  <Typography variant="subtitle2" fontWeight={700}>
                    Exam Performance
                  </Typography>
                </Stack>
                <EligibilityStatusChip status={eligibility.exam.status} />
              </Box>
              <Divider sx={{ my: 1 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="caption" color="text.secondary">
                  Average Exam Score:
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {eligibility.exam.actualValue}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="caption" color="text.secondary">
                  Required Minimum:
                </Typography>
                <Typography variant="body2" fontWeight={600} color="secondary.main">
                  {eligibility.exam.requiredValue}
                </Typography>
              </Box>
              {eligibility.exam.details && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  {eligibility.exam.details}
                </Typography>
              )}
            </Paper>
          </Grid>

          {/* Fee Rule */}
          <Grid item xs={12} sm={6}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 2,
                border: '1px solid',
                borderColor: eligibility.fees.eligible ? 'success.200' : 'divider',
                bgcolor: 'background.paper',
                height: '100%',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <AccountBalanceWalletOutlinedIcon color="success" fontSize="small" />
                  <Typography variant="subtitle2" fontWeight={700}>
                    Fee & Payment Status
                  </Typography>
                </Stack>
                <EligibilityStatusChip status={eligibility.fees.status} />
              </Box>
              <Divider sx={{ my: 1 }} />
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="caption" color="text.secondary">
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
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="caption" color="text.secondary">
                  Required Balance:
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {eligibility.fees.requiredValue}
                </Typography>
              </Box>
              {eligibility.fees.details && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  {eligibility.fees.details}
                </Typography>
              )}
            </Paper>
          </Grid>

          {/* Job Guarantee Rule */}
          <Grid item xs={12} sm={6}>
            <Paper
              elevation={0}
              sx={{
                p: 2,
                borderRadius: 2,
                border: '1px solid',
                borderColor: eligibility.jobGuarantee?.eligible ? 'success.200' : 'divider',
                bgcolor: 'background.paper',
                height: '100%',
              }}
            >
              <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <WorkOutlineOutlinedIcon color="info" fontSize="small" />
                  <Typography variant="subtitle2" fontWeight={700}>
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
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="caption" color="text.secondary">
                  Program Enrollment:
                </Typography>
                <Typography variant="body2" fontWeight={700}>
                  {eligibility.jobGuarantee?.actualValue || 'Not Evaluated'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                <Typography variant="caption" color="text.secondary">
                  Requirement:
                </Typography>
                <Typography variant="body2" fontWeight={600}>
                  {eligibility.jobGuarantee?.requiredValue || 'Active enrollment for Job Guarantee context'}
                </Typography>
              </Box>
              {eligibility.jobGuarantee?.details && (
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                  {eligibility.jobGuarantee.details}
                </Typography>
              )}
            </Paper>
          </Grid>
        </Grid>
      </DialogContent>

      <DialogActions sx={{ px: 2.5, py: 1.5, justifyContent: 'space-between' }}>
        <Button
          variant="outlined"
          color="primary"
          endIcon={<ArrowForwardIcon />}
          onClick={handleNavigateTo360}
          id="view-student-360-btn"
        >
          View Full Student 360
        </Button>
        <Button variant="contained" color="inherit" onClick={onClose} id="close-eligibility-details-btn">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default EligibilityDetailsModal;
