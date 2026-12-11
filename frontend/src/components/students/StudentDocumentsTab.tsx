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
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  Tooltip,
} from '@mui/material';
import UploadFileIcon from '@mui/icons-material/UploadFile';
import DownloadIcon from '@mui/icons-material/Download';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DescriptionIcon from '@mui/icons-material/Description';
import BadgeIcon from '@mui/icons-material/Badge';
import SchoolIcon from '@mui/icons-material/School';
import PictureAsPdfIcon from '@mui/icons-material/PictureAsPdf';
import ImageIcon from '@mui/icons-material/Image';
import InsertDriveFileIcon from '@mui/icons-material/InsertDriveFile';
import { documentApi } from '../../api/documentApi';
import { DocumentType, StudentDocument } from '../../types/document';
import { useAuth } from '../../context/AuthContext';

interface Props {
  studentId: number;
}

const DOCUMENT_TYPES: { value: DocumentType; label: string }[] = [
  { value: 'AADHAAR_ID', label: 'Aadhaar / ID Proof' },
  { value: 'EDUCATION_CERTIFICATE', label: 'Education Certificate / Degree' },
  { value: 'RESUME', label: 'Resume / CV' },
  { value: 'PHOTO', label: 'Passport Photo' },
  { value: 'OFFER_LETTER', label: 'Job Offer Letter' },
  { value: 'JOINING_LETTER', label: 'Joining Letter' },
  { value: 'EXPERIENCE_CERTIFICATE', label: 'Experience Certificate' },
  { value: 'CERTIFICATE', label: 'Other Certificate' },
  { value: 'OTHER', label: 'Other Document' },
];

export const StudentDocumentsTab: React.FC<Props> = ({ studentId }) => {
  const { hasPermission } = useAuth();
  const [documents, setDocuments] = useState<StudentDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [alertMsg, setAlertMsg] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Upload Modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [docType, setDocType] = useState<DocumentType>('RESUME');
  const [docTitle, setDocTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const loadDocuments = useCallback(async () => {
    try {
      setLoading(true);
      const data = await documentApi.getStudentDocuments(studentId);
      setDocuments(data);
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Failed to load documents' });
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const handleUpload = async () => {
    if (!selectedFile) {
      setAlertMsg({ type: 'error', message: 'Please select a file to upload.' });
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      setAlertMsg({ type: 'error', message: 'File size must not exceed 5MB.' });
      return;
    }

    try {
      setUploading(true);
      await documentApi.uploadDocument(studentId, {
        file: selectedFile,
        documentType: docType,
        documentTitle: docTitle.trim() || undefined,
      });
      setAlertMsg({ type: 'success', message: 'Document uploaded successfully!' });
      setUploadOpen(false);
      setSelectedFile(null);
      setDocTitle('');
      loadDocuments();
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: err.response?.data?.message || 'Upload failed' });
    } finally {
      setUploading(false);
    }
  };

  const handleDownload = async (doc: StudentDocument) => {
    try {
      await documentApi.downloadDocument(studentId, doc.id, doc.fileName);
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: 'Failed to download document.' });
    }
  };

  const handleDelete = async (doc: StudentDocument) => {
    if (!window.confirm(`Are you sure you want to archive "${doc.documentTitle || doc.fileName}"?`)) {
      return;
    }
    try {
      await documentApi.deleteDocument(studentId, doc.id);
      setAlertMsg({ type: 'success', message: 'Document archived.' });
      loadDocuments();
    } catch (err: any) {
      setAlertMsg({ type: 'error', message: 'Failed to archive document.' });
    }
  };

  const formatFileSize = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 KB';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const getDocIcon = (type: DocumentType, mime: string) => {
    if (mime?.includes('pdf')) return <PictureAsPdfIcon sx={{ color: '#ef4444' }} />;
    if (mime?.includes('image')) return <ImageIcon sx={{ color: '#06b6d4' }} />;
    if (type === 'AADHAAR_ID') return <BadgeIcon sx={{ color: '#f59e0b' }} />;
    if (type === 'EDUCATION_CERTIFICATE') return <SchoolIcon sx={{ color: '#8b5cf6' }} />;
    return <InsertDriveFileIcon sx={{ color: '#64748b' }} />;
  };

  return (
    <Card sx={{ borderRadius: 3, boxShadow: '0 4px 20px rgba(0,0,0,0.05)' }}>
      <CardContent sx={{ p: 3 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} spacing={2} mb={3}>
          <Box>
            <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)">
              Student Document Vault
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Securely manage verified student identity, academic credentials, and official records.
            </Typography>
          </Box>
          {hasPermission('STUDENT_UPDATE') && (
            <Button
              variant="contained"
              startIcon={<UploadFileIcon />}
              onClick={() => setUploadOpen(true)}
              sx={{
                borderRadius: 2,
                textTransform: 'none',
                fontWeight: 600,
                boxShadow: '0 4px 12px rgba(37,99,235,0.25)',
              }}
            >
              Upload Document
            </Button>
          )}
        </Stack>

        {alertMsg && (
          <Alert severity={alertMsg.type} onClose={() => setAlertMsg(null)} sx={{ mb: 3, borderRadius: 2 }}>
            {alertMsg.message}
          </Alert>
        )}

        {loading ? (
          <Box display="flex" justifyContent="center" py={6}>
            <CircularProgress />
          </Box>
        ) : documents.length === 0 ? (
          <Paper
            variant="outlined"
            sx={{
              py: 6,
              px: 3,
              textAlign: 'center',
              borderRadius: 3,
              bgcolor: 'var(--rbg-bg-subtle)',
              borderColor: 'var(--rbg-border)',
            }}
          >
            <DescriptionIcon sx={{ fontSize: 48, color: '#94a3b8', mb: 1.5 }} />
            <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-heading)">
              No Documents Uploaded Yet
            </Typography>
            <Typography variant="body2" color="text.secondary" maxWidth={420} mx="auto" mt={0.5}>
              Click "Upload Document" to attach verified Aadhaar ID proofs, academic transcripts, or resumes for this student.
            </Typography>
          </Paper>
        ) : (
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table>
              <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700 }}>Document</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Version</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Size</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Uploaded Date</TableCell>
                  <TableCell sx={{ fontWeight: 700 }}>Uploaded By</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {documents.map((doc) => (
                  <TableRow key={doc.id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        {getDocIcon(doc.documentType, doc.mimeType)}
                        <Box>
                          <Typography variant="body2" fontWeight={600} color="var(--rbg-text-primary)">
                            {doc.documentTitle || doc.fileName}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {doc.fileName}
                          </Typography>
                        </Box>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={doc.documentType.replace(/_/g, ' ')}
                        size="small"
                        sx={{ fontWeight: 600, fontSize: '0.75rem' }}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip label={`v${doc.version}`} size="small" variant="outlined" color="primary" sx={{ fontWeight: 700 }} />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {formatFileSize(doc.fileSize)}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={doc.status}
                        size="small"
                        color={doc.status === 'ACTIVE' ? 'success' : 'default'}
                        sx={{ fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {doc.uploadedAt ? new Date(doc.uploadedAt).toLocaleDateString() : '—'}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2" color="text.secondary">
                        {doc.uploadedByName || 'Staff'}
                      </Typography>
                    </TableCell>
                    <TableCell align="right">
                      <Stack direction="row" spacing={1} justifyContent="flex-end">
                        <Tooltip title="Download Securely">
                          <IconButton size="small" color="primary" onClick={() => handleDownload(doc)}>
                            <DownloadIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                        {doc.status === 'ACTIVE' && (
                          <Tooltip title="Archive Document">
                            <IconButton size="small" color="error" onClick={() => handleDelete(doc)}>
                              <DeleteOutlineIcon fontSize="small" />
                            </IconButton>
                          </Tooltip>
                        )}
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}
      </CardContent>

      {/* Upload Dialog */}
      <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)} maxWidth="sm" fullWidth>
        <DialogTitle sx={{ fontWeight: 700 }}>Upload Student Document</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5} mt={1}>
            <TextField
              select
              label="Document Type *"
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentType)}
              fullWidth
            >
              {DOCUMENT_TYPES.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </TextField>

            <TextField
              label="Document Title (Optional)"
              placeholder="e.g. Aadhaar Card - Front & Back"
              value={docTitle}
              onChange={(e) => setDocTitle(e.target.value)}
              fullWidth
            />

            <Box
              sx={{
                border: '2px dashed var(--rbg-border-strong)',
                borderRadius: 2,
                p: 3,
                textAlign: 'center',
                bgcolor: 'var(--rbg-bg-subtle)',
                cursor: 'pointer',
                '&:hover': { borderColor: 'primary.main', bgcolor: 'var(--rbg-bg-soft-blue)' },
              }}
              onClick={() => document.getElementById('student-doc-file-input')?.click()}
            >
              <input
                id="student-doc-file-input"
                type="file"
                style={{ display: 'none' }}
                accept=".pdf,.jpg,.jpeg,.png,.docx,.doc"
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    setSelectedFile(e.target.files[0]);
                  }
                }}
              />
              <UploadFileIcon sx={{ fontSize: 36, color: '#3b82f6', mb: 1 }} />
              <Typography variant="body2" fontWeight={600} color="var(--rbg-text-primary)">
                {selectedFile ? selectedFile.name : 'Click to select or drag and drop document'}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Supported: PDF, JPG, PNG, DOCX (Max: 5MB)
              </Typography>
            </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2.5 }}>
          <Button onClick={() => setUploadOpen(false)} disabled={uploading}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={handleUpload}
            disabled={!selectedFile || uploading}
            startIcon={uploading && <CircularProgress size={16} />}
          >
            {uploading ? 'Uploading...' : 'Confirm Upload'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  );
};
