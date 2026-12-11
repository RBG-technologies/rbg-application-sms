import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Paper,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableRow,
  Tabs,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ZoomOutIcon from '@mui/icons-material/ZoomOut';
import DownloadIcon from '@mui/icons-material/Download';
import { adminMaterialApi, studentMaterialApi } from '../../api/materialApi';
import { MaterialDocumentPreview, MaterialViewSession } from '../../types/material';
import { useAuth } from '../../context/AuthContext';

interface MaterialViewerDialogProps {
  open: boolean;
  materialId: number | null;
  materialTitle?: string;
  fileName?: string;
  onClose: () => void;
}

export const MaterialViewerDialog: React.FC<MaterialViewerDialogProps> = ({
  open,
  materialId,
  materialTitle,
  fileName,
  onClose,
}) => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<MaterialViewSession | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [preview, setPreview] = useState<MaterialDocumentPreview | null>(null);
  const [activeSheet, setActiveSheet] = useState(0);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!open || !materialId) return;

    let activeUrl: string | null = null;
    let cancelled = false;

    const loadViewer = async () => {
      setLoading(true);
      setError(null);
      setSession(null);
      setBlobUrl(null);
      setPreview(null);
      setActiveSheet(0);
      setZoom(1);

      try {
        const s = await studentMaterialApi.createViewSession(materialId);
        if (cancelled) return;
        setSession(s);

        if (s.viewerMode === 'PDF' || s.viewerMode === 'IMAGE') {
          const blob = await studentMaterialApi.fetchStreamBlob(materialId, s.streamToken);
          if (cancelled) return;
          activeUrl = URL.createObjectURL(blob);
          setBlobUrl(activeUrl);
        } else if (s.viewerMode === 'OFFICE_PREVIEW') {
          const doc = await studentMaterialApi.getOfficePreview(materialId, s.streamToken);
          if (cancelled) return;
          setPreview(doc);
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(err.response?.data?.message || 'Unable to open material. Access may be restricted or expired.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadViewer();

    return () => {
      cancelled = true;
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [open, materialId]);

  const handleClose = () => {
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
      setBlobUrl(null);
    }
    onClose();
  };

  const apiBase = import.meta.env.VITE_API_BASE_URL || '/api';

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 3,
          height: { xs: '92vh', sm: '88vh' },
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        },
      }}
    >
      <DialogTitle
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1.5,
          bgcolor: 'var(--rbg-text-primary)',
          color: '#ffffff',
          py: 1.5,
          px: 2.5,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="subtitle1" fontWeight={700} noWrap>
            {session?.title || materialTitle || 'Course Material Viewer'}
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center" mt={0.25}>
            <Chip
              size="small"
              icon={<LockOutlinedIcon sx={{ fontSize: 13, color: '#38bdf8 !important' }} />}
              label={session?.allowDownload ? 'Admin Preview' : `View-Only · ${user?.username || 'Protected'}`}
              sx={{
                bgcolor: 'rgba(56, 189, 248, 0.16)',
                color: '#bae6fd',
                fontSize: '0.7rem',
                height: 22,
              }}
            />
            {session?.materialType && (
              <Chip
                size="small"
                label={session.materialType}
                sx={{ bgcolor: 'rgba(255,255,255,0.12)', color: '#e2e8f0', fontSize: '0.7rem', height: 22 }}
              />
            )}
          </Stack>
        </Box>

        <Stack direction="row" spacing={1} alignItems="center">
          {session?.viewerMode === 'IMAGE' && blobUrl && (
            <>
              <IconButton size="small" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} sx={{ color: '#e2e8f0' }}>
                <ZoomOutIcon fontSize="small" />
              </IconButton>
              <IconButton size="small" onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))} sx={{ color: '#e2e8f0' }}>
                <ZoomInIcon fontSize="small" />
              </IconButton>
            </>
          )}
          {session?.allowDownload && materialId && (
            <Button
              size="small"
              variant="outlined"
              startIcon={<DownloadIcon />}
              onClick={() => adminMaterialApi.downloadOriginal(materialId, fileName || `${session.title}.bin`)}
              sx={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)', textTransform: 'none' }}
            >
              Download
            </Button>
          )}
          <IconButton onClick={handleClose} sx={{ color: '#cbd5e1' }} aria-label="close viewer">
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>

      <DialogContent
        onContextMenu={(e) => {
          if (!session?.allowDownload) e.preventDefault();
        }}
        sx={{
          p: 0,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          bgcolor: 'var(--rbg-bg-muted)',
          overflow: 'hidden',
          userSelect: session?.allowDownload ? 'auto' : 'none',
        }}
      >
        {loading ? (
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary">
              Establishing secure view session...
            </Typography>
          </Box>
        ) : error ? (
          <Box sx={{ p: 4 }}>
            <Alert severity="error">{error}</Alert>
          </Box>
        ) : session?.viewerMode === 'PDF' && blobUrl ? (
          <Box sx={{ flex: 1, position: 'relative', width: '100%', height: '100%' }}>
            <Box
              component="iframe"
              title={session.title}
              src={`${blobUrl}#toolbar=0&navpanes=0&view=FitH`}
              sx={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
            />
          </Box>
        ) : session?.viewerMode === 'IMAGE' && blobUrl ? (
          <Box sx={{ flex: 1, overflow: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'center', p: 3, bgcolor: 'var(--rbg-text-primary)' }}>
            <Box
              component="img"
              src={blobUrl}
              alt={session.title}
              draggable={false}
              sx={{
                maxWidth: '100%',
                maxHeight: '100%',
                objectFit: 'contain',
                transform: `scale(${zoom})`,
                transition: 'transform 0.2s ease',
                borderRadius: 1,
                pointerEvents: 'none',
              }}
            />
          </Box>
        ) : session?.viewerMode === 'VIDEO' ? (
          <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', bgcolor: '#020617', p: 2 }}>
            <Box
              component="video"
              controls
              autoPlay={false}
              controlsList={session.allowDownload ? undefined : 'nodownload noplaybackrate'}
              disablePictureInPicture={!session.allowDownload}
              onContextMenu={(e: React.MouseEvent) => {
                if (!session.allowDownload) e.preventDefault();
              }}
              src={`${apiBase}${session.streamPath}`}
              sx={{ width: '100%', maxHeight: '100%', borderRadius: 2, outline: 'none' }}
            />
          </Box>
        ) : session?.viewerMode === 'OFFICE_PREVIEW' && preview ? (
          <Box sx={{ flex: 1, overflowY: 'auto', p: { xs: 2, sm: 3 } }}>
            {preview.notice && (
              <Alert severity="info" sx={{ mb: 2 }}>
                {preview.notice}
              </Alert>
            )}

            {preview.slides && preview.slides.length > 0 && (
              <Stack spacing={2.5} maxWidth={860} mx="auto">
                {preview.slides.map((slide) => (
                  <Paper key={slide.slideNumber} elevation={0} sx={{ p: 3, borderRadius: 2.5, border: '1px solid var(--rbg-border-strong)', bgcolor: 'var(--rbg-bg-surface)' }}>
                    <Typography variant="overline" color="primary" fontWeight={700}>
                      Slide {slide.slideNumber}
                    </Typography>
                    <Typography variant="h6" fontWeight={700} color="var(--rbg-text-primary)" gutterBottom>
                      {slide.title}
                    </Typography>
                    <Stack spacing={0.75} mt={1}>
                      {slide.lines.map((line, i) => (
                        <Typography key={i} variant="body2" color="var(--rbg-text-secondary)">
                          • {line}
                        </Typography>
                      ))}
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            )}

            {preview.paragraphs && preview.paragraphs.length > 0 && (
              <Paper elevation={0} sx={{ p: { xs: 2.5, sm: 4 }, maxWidth: 820, mx: 'auto', borderRadius: 2.5, border: '1px solid var(--rbg-border-strong)', bgcolor: 'var(--rbg-bg-surface)' }}>
                <Stack spacing={1.5}>
                  {preview.paragraphs.map((p, idx) => (
                    <Typography key={idx} variant="body1" color="var(--rbg-text-heading)" sx={{ lineHeight: 1.7 }}>
                      {p}
                    </Typography>
                  ))}
                </Stack>
              </Paper>
            )}

            {preview.sheets && preview.sheets.length > 0 && (
              <Paper elevation={0} sx={{ borderRadius: 2.5, border: '1px solid var(--rbg-border-strong)', overflow: 'hidden', bgcolor: 'var(--rbg-bg-surface)' }}>
                <Tabs
                  value={activeSheet}
                  onChange={(_, v) => setActiveSheet(v)}
                  variant="scrollable"
                  scrollButtons="auto"
                  sx={{ borderBottom: '1px solid var(--rbg-border)', bgcolor: 'var(--rbg-bg-subtle)' }}
                >
                  {preview.sheets.map((sh, i) => (
                    <Tab key={i} label={sh.sheetName} sx={{ textTransform: 'none', fontWeight: 600 }} />
                  ))}
                </Tabs>
                <TableContainer sx={{ maxHeight: '60vh' }}>
                  <Table size="small" stickyHeader>
                    <TableBody>
                      {preview.sheets[activeSheet]?.rows.map((row, rIdx) => (
                        <TableRow key={rIdx} hover sx={{ bgcolor: rIdx === 0 ? '#f8fafc' : 'inherit' }}>
                          {row.map((cell, cIdx) => (
                            <TableCell key={cIdx} sx={{ fontWeight: rIdx === 0 ? 700 : 400, whiteSpace: 'nowrap' }}>
                              {cell}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Paper>
            )}
          </Box>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};
