import React, { useState } from 'react';
import { Button, CircularProgress, Snackbar, Alert } from '@mui/material';
import FileDownloadIcon from '@mui/icons-material/FileDownload';
import { ReportType, ReportFilter } from '../../types/report';
import reportApi from '../../api/reportApi';
import { useAuth } from '../../context/AuthContext';

interface ReportExportButtonProps {
  reportType: ReportType;
  filter: ReportFilter;
  disabled?: boolean;
}

export const ReportExportButton: React.FC<ReportExportButtonProps> = ({
  reportType,
  filter,
  disabled,
}) => {
  const { hasPermission } = useAuth();
  const [isExporting, setIsExporting] = useState(false);
  const [toast, setToast] = useState<{ open: boolean; message: string; severity: 'success' | 'error' }>({
    open: false,
    message: '',
    severity: 'success',
  });

  // Strict permission check
  const canExport = hasPermission('REPORT_EXPORT');
  if (!canExport) {
    return null;
  }

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);

    try {
      await reportApi.exportReportExcel(reportType, filter);
      setToast({
        open: true,
        message: 'Excel report downloaded successfully.',
        severity: 'success',
      });
    } catch (err: any) {
      console.error('Export failed:', err);
      setToast({
        open: true,
        message: err?.response?.data?.message || 'Unable to generate Excel report. Please try again.',
        severity: 'error',
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <>
      <Button
        variant="contained"
        color="success"
        size="medium"
        startIcon={isExporting ? <CircularProgress size={18} color="inherit" /> : <FileDownloadIcon />}
        onClick={handleExport}
        disabled={disabled || isExporting}
        sx={{
          fontWeight: 600,
          px: 2.5,
          py: 1,
          borderRadius: 2,
          textTransform: 'none',
          boxShadow: '0 2px 8px rgba(46, 125, 50, 0.25)',
          '&:hover': {
            boxShadow: '0 4px 12px rgba(46, 125, 50, 0.4)',
          },
        }}
      >
        {isExporting ? 'Generating...' : 'Export Excel'}
      </Button>

      <Snackbar
        open={toast.open}
        autoHideDuration={4000}
        onClose={() => setToast({ ...toast, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert
          onClose={() => setToast({ ...toast, open: false })}
          severity={toast.severity}
          variant="filled"
          sx={{ width: '100%', fontWeight: 600 }}
        >
          {toast.message}
        </Alert>
      </Snackbar>
    </>
  );
};

export default ReportExportButton;
