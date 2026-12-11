import React, { useState, useRef } from 'react';
import {
  Box,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Stack,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
  IconButton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import DownloadIcon from '@mui/icons-material/Download';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { studentApi } from '../../api/studentApi';
import { StudentImportPreview, StudentImportResult, ImportRowPreview } from '../../types/student';

interface StudentImportDialogProps {
  open: boolean;
  onClose: () => void;
  onImportSuccess?: () => void;
}

export const StudentImportDialog: React.FC<StudentImportDialogProps> = ({
  open,
  onClose,
  onImportSuccess,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<StudentImportPreview | null>(null);
  const [importResult, setImportResult] = useState<StudentImportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetState = () => {
    setSelectedFile(null);
    setPreview(null);
    setImportResult(null);
    setErrorMsg(null);
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleDownloadTemplate = async () => {
    try {
      setDownloadingTemplate(true);
      await studentApi.downloadImportTemplate();
    } catch (err: any) {
      setErrorMsg('Failed to download student import Excel template');
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreview(null);
      setImportResult(null);
      setErrorMsg(null);
    }
  };

  const handleAnalyzeFile = async () => {
    if (!selectedFile) return;
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await studentApi.previewImport(selectedFile);
      setPreview(res);
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to parse and validate import spreadsheet');
    } finally {
      setLoading(false);
    }
  };

  const handleExecuteImport = async () => {
    if (!selectedFile) return;
    try {
      setLoading(true);
      setErrorMsg(null);
      const res = await studentApi.executeImport(selectedFile);
      setImportResult(res);
      if (onImportSuccess) {
        onImportSuccess();
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to execute student bulk import');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ m: 0, p: 2.5, bgcolor: 'var(--rbg-text-primary)', color: '#fff', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h6" fontWeight={700} sx={{ color: '#fff' }}>
          Bulk Student Import (Excel .xlsx)
        </Typography>
        <IconButton onClick={handleClose} sx={{ color: '#94a3b8', '&:hover': { color: '#fff' } }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 3, bgcolor: 'var(--rbg-bg-subtle)' }}>
        <Stack spacing={3}>
          {errorMsg && (
            <Alert severity="error" onClose={() => setErrorMsg(null)}>
              {errorMsg}
            </Alert>
          )}

          {/* Import Result Success Banner */}
          {importResult && (
            <Alert severity="success" icon={<CheckCircleIcon fontSize="inherit" />}>
              <Typography variant="subtitle2" fontWeight={700}>
                Bulk Import Executed Successfully!
              </Typography>
              <Typography variant="body2" sx={{ mt: 0.5 }}>
                Successfully processed {importResult.totalAttempted} rows. {importResult.successfullyImported} student(s) imported.
              </Typography>
              <Stack direction="row" spacing={3} sx={{ mt: 1 }}>
                <Typography variant="caption" fontWeight={600}>
                  Imported Count: {importResult.successfullyImported}
                </Typography>
                <Typography variant="caption" fontWeight={600}>
                  Generated IDs: {importResult.generatedStudentCodes?.length > 0 ? `${importResult.generatedStudentCodes[0]} ... (${importResult.generatedStudentCodes.length})` : 'None'}
                </Typography>
                {importResult.skippedCount > 0 && (
                  <Typography variant="caption" color="error.main" fontWeight={600}>
                    Skipped: {importResult.skippedCount}
                  </Typography>
                )}
              </Stack>
            </Alert>
          )}

          {/* Step 1 & 2: Template download and upload */}
          {!importResult && (
            <Paper sx={{ p: 3, borderRadius: 2, border: '1px solid var(--rbg-border)', bgcolor: 'var(--rbg-bg-surface)' }}>
              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Step 1: Download Standard Template
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Use the official RBG template containing correct column headers (Full Name, Phone, Email, Batch Number, Qualification, Stream, Passed Out Year, College, Gender, Address, Emergency Contact, Job Guarantee).
              </Typography>
              <Button
                variant="outlined"
                startIcon={<DownloadIcon />}
                onClick={handleDownloadTemplate}
                disabled={downloadingTemplate}
              >
                {downloadingTemplate ? 'Downloading...' : 'Download Import Template (.xlsx)'}
              </Button>

              <Box sx={{ my: 3, borderTop: '1px solid var(--rbg-border)' }} />

              <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                Step 2: Upload Excel File for Server-Side Validation
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Upload your completed Excel spreadsheet. Student IDs will be automatically and securely assigned by the backend based on batch numbers.
              </Typography>

              <input
                type="file"
                accept=".xlsx,.xls"
                ref={fileInputRef}
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />

              <Stack direction="row" spacing={2} alignItems="center">
                <Button
                  variant="outlined"
                  startIcon={<CloudUploadIcon />}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Choose Excel File
                </Button>
                {selectedFile && (
                  <Typography variant="body2" fontWeight={600} color="#1e40af">
                    {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                  </Typography>
                )}
                {selectedFile && !preview && (
                  <Button
                    variant="contained"
                    onClick={handleAnalyzeFile}
                    disabled={loading}
                    sx={{ bgcolor: '#1e40af' }}
                  >
                    {loading ? <CircularProgress size={24} color="inherit" /> : 'Validate & Preview'}
                  </Button>
                )}
              </Stack>
            </Paper>
          )}

          {/* Validation & Preview Section */}
          {preview && !importResult && (
            <Paper sx={{ p: 3, borderRadius: 2, border: '1px solid var(--rbg-border)', bgcolor: 'var(--rbg-bg-surface)' }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                <Typography variant="subtitle1" fontWeight={700}>
                  Validation Summary
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Chip label={`Total: ${preview.totalRows}`} size="small" />
                  <Chip
                    icon={<CheckCircleIcon fontSize="small" />}
                    label={`Valid: ${preview.validRows}`}
                    size="small"
                    color="success"
                    sx={{ fontWeight: 700 }}
                  />
                  <Chip
                    icon={<ErrorOutlineIcon fontSize="small" />}
                    label={`Invalid: ${preview.invalidRows}`}
                    size="small"
                    color={preview.invalidRows > 0 ? 'error' : 'default'}
                    sx={{ fontWeight: 700 }}
                  />
                  <Chip
                    icon={<WarningAmberIcon fontSize="small" />}
                    label={`Duplicates: ${preview.duplicateRows}`}
                    size="small"
                    color={preview.duplicateRows > 0 ? 'warning' : 'default'}
                    sx={{ fontWeight: 700 }}
                  />
                </Stack>
              </Stack>

              <TableContainer sx={{ maxHeight: 280, mb: 2 }}>
                <Table size="small" stickyHeader>
                  <TableHead>
                    <TableRow>
                      <TableCell sx={{ fontWeight: 700 }}>Row</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Full Name</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Phone</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Email</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Batch #</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Validation Status</TableCell>
                      <TableCell sx={{ fontWeight: 700 }}>Issues / Errors</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {preview.rows.map((r: ImportRowPreview) => (
                      <TableRow key={r.rowNumber} hover sx={{ bgcolor: !r.isValid ? '#fef2f2' : undefined }}>
                        <TableCell sx={{ fontWeight: 700 }}>{r.rowNumber}</TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{r.fullName || '—'}</TableCell>
                        <TableCell>{r.phone || '—'}</TableCell>
                        <TableCell>{r.email || '—'}</TableCell>
                        <TableCell>{r.batchNumber != null ? `#${r.batchNumber}` : '—'}</TableCell>
                        <TableCell>
                          <Chip
                            label={r.isValid ? 'VALID' : 'INVALID'}
                            size="small"
                            color={r.isValid ? 'success' : 'error'}
                            sx={{ fontWeight: 700, fontSize: '0.7rem', height: 20 }}
                          />
                        </TableCell>
                        <TableCell>
                          {r.errors && r.errors.length > 0 ? (
                            <Typography variant="caption" color="error.main" fontWeight={600}>
                              {r.errors.join('; ')}
                            </Typography>
                          ) : (
                            <Typography variant="caption" color="success.main">
                              Passed all checks
                            </Typography>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>

              <Stack direction="row" spacing={2} justifyContent="flex-end">
                <Button
                  variant="outlined"
                  onClick={() => {
                    setPreview(null);
                    setSelectedFile(null);
                  }}
                >
                  Cancel
                </Button>
                {preview.validRows > 0 && (
                  <Button
                    variant="contained"
                    color="primary"
                    disabled={loading}
                    onClick={handleExecuteImport}
                  >
                    {loading ? <CircularProgress size={24} color="inherit" /> : `Import Valid Rows (${preview.validRows})`}
                  </Button>
                )}
              </Stack>
            </Paper>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ p: 2, bgcolor: 'var(--rbg-bg-subtle)' }}>
        <Button onClick={handleClose} variant="contained" sx={{ bgcolor: 'var(--rbg-text-primary)' }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default StudentImportDialog;
