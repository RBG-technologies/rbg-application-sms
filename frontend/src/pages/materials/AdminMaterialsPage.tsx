import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  IconButton,
  MenuItem,
  Paper,
  Stack,
  Switch,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import CloudUploadIcon from '@mui/icons-material/CloudUpload';
import VisibilityIcon from '@mui/icons-material/Visibility';
import EditIcon from '@mui/icons-material/Edit';
import SecurityIcon from '@mui/icons-material/Security';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import DownloadIcon from '@mui/icons-material/Download';
import CategoryIcon from '@mui/icons-material/Category';
import SearchIcon from '@mui/icons-material/Search';
import HistoryIcon from '@mui/icons-material/History';
import PublishIcon from '@mui/icons-material/Publish';
import UnpublishedIcon from '@mui/icons-material/Unpublished';
import { adminMaterialApi } from '../../api/materialApi';
import { courseApi } from '../../api/courseApi';
import { batchApi } from '../../api/batchApi';
import { studentApi } from '../../api/studentApi';
import {
  CourseMaterial,
  MaterialAccessRule,
  MaterialCategory,
  MaterialType,
  MaterialViewLog,
} from '../../types/material';
import { MaterialViewerDialog } from '../../components/materials/MaterialViewerDialog';

interface CourseItem {
  id: number;
  courseName: string;
}

interface BatchItem {
  id: number;
  batchNumber: number;
  batchName: string;
  courseId: number;
}

interface StudentItem {
  id: number;
  studentCode: string;
  fullName: string;
  batchId?: number;
}

export const AdminMaterialsPage: React.FC = () => {
  const [tab, setTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(15);

  const [categories, setCategories] = useState<MaterialCategory[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [students, setStudents] = useState<StudentItem[]>([]);

  // Filters
  const [search, setSearch] = useState('');
  const [courseFilter, setCourseFilter] = useState<number | ''>('');
  const [batchFilter, setBatchFilter] = useState<number | ''>('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<MaterialType | ''>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL');

  // Access logs tab
  const [logs, setLogs] = useState<MaterialViewLog[]>([]);
  const [logsTotal, setLogsTotal] = useState(0);
  const [logsPage, setLogsPage] = useState(0);
  const [logsMaterialId, setLogsMaterialId] = useState<number | undefined>(undefined);

  // Modals
  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    categoryId: '' as number | '',
    courseId: '' as number | '',
    batchId: '' as number | '',
    subject: '',
    topic: '',
    isPublished: true,
    isEnabled: true,
    availableFrom: '',
    availableUntil: '',
    assignBatchIds: [] as number[],
    assignStudentIds: [] as number[],
  });
  const [submitting, setSubmitting] = useState(false);

  const [editTarget, setEditTarget] = useState<CourseMaterial | null>(null);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    categoryId: '' as number | '',
    courseId: '' as number | '',
    batchId: '' as number | '',
    subject: '',
    topic: '',
    isPublished: true,
    isEnabled: true,
    availableFrom: '',
    availableUntil: '',
  });

  const [replaceTarget, setReplaceTarget] = useState<CourseMaterial | null>(null);
  const [replaceFile, setReplaceFile] = useState<File | null>(null);

  const [categoryOpen, setCategoryOpen] = useState(false);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '', colorHex: '#1e40af' });

  const [accessTarget, setAccessTarget] = useState<CourseMaterial | null>(null);
  const [accessRules, setAccessRules] = useState<MaterialAccessRule[]>([]);
  const [accessForm, setAccessForm] = useState({
    allCourse: false,
    batchIds: [] as number[],
    grantStudentIds: [] as number[],
    revokeStudentIds: [] as number[],
    replaceExisting: true,
    isActive: true,
    availableFrom: '',
    availableUntil: '',
    notes: '',
  });

  const [viewerTarget, setViewerTarget] = useState<CourseMaterial | null>(null);

  useEffect(() => {
    loadReferenceData();
  }, []);

  useEffect(() => {
    loadMaterials();
  }, [page, rowsPerPage, courseFilter, batchFilter, typeFilter, statusFilter]);

  useEffect(() => {
    if (tab === 1) {
      loadLogs();
    }
  }, [tab, logsPage, logsMaterialId]);

  const loadReferenceData = async () => {
    try {
      const [cats, crs, bts, stdPage] = await Promise.all([
        adminMaterialApi.getCategories(),
        courseApi.getActiveCourses(),
        batchApi.getBatches({ size: 200 }),
        studentApi.getStudents({ page: 0, size: 200 }),
      ]);
      setCategories(Array.isArray(cats) ? cats : []);
      setCourses(Array.isArray(crs) ? crs : []);
      const batchList = Array.isArray(bts) ? bts : (bts?.data?.content || bts?.content || []);
      setBatches(Array.isArray(batchList) ? batchList : []);
      const studentList = stdPage?.data?.content || stdPage?.content || [];
      setStudents(Array.isArray(studentList) ? studentList : []);
    } catch {
      // fail-safe
    }
  };

  const loadMaterials = async () => {
    setLoading(true);
    try {
      const res = await adminMaterialApi.listMaterials({
        search: search || undefined,
        courseId: courseFilter,
        batchId: batchFilter,
        materialType: typeFilter,
        published: statusFilter === 'ALL' ? '' : statusFilter === 'PUBLISHED',
        subject: subjectFilter || undefined,
        page,
        size: rowsPerPage,
      });
      setMaterials(res.content || []);
      setTotal(res.totalElements || 0);
    } catch (err: any) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Failed to load materials.' });
    } finally {
      setLoading(false);
    }
  };

  const loadLogs = async () => {
    try {
      const res = await adminMaterialApi.getAccessLogs(logsMaterialId, logsPage, 20);
      setLogs(res.content || []);
      setLogsTotal(res.totalElements || 0);
    } catch {
      // ignore
    }
  };

  const handleUploadSubmit = async () => {
    if (uploadFiles.length === 0 || !uploadForm.courseId) {
      setAlert({ type: 'error', msg: 'Please select a Course and at least one file.' });
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      uploadFiles.forEach((f) => fd.append('files', f));
      if (uploadForm.title) fd.append('title', uploadForm.title);
      if (uploadForm.description) fd.append('description', uploadForm.description);
      if (uploadForm.categoryId) fd.append('categoryId', String(uploadForm.categoryId));
      fd.append('courseId', String(uploadForm.courseId));
      if (uploadForm.batchId) fd.append('batchId', String(uploadForm.batchId));
      if (uploadForm.subject) fd.append('subject', uploadForm.subject);
      if (uploadForm.topic) fd.append('topic', uploadForm.topic);
      fd.append('isPublished', String(uploadForm.isPublished));
      fd.append('isEnabled', String(uploadForm.isEnabled));
      if (uploadForm.availableFrom) fd.append('availableFrom', `${uploadForm.availableFrom}T00:00:00`);
      if (uploadForm.availableUntil) fd.append('availableUntil', `${uploadForm.availableUntil}T23:59:59`);
      uploadForm.assignBatchIds.forEach((id) => fd.append('assignBatchIds', String(id)));
      uploadForm.assignStudentIds.forEach((id) => fd.append('assignStudentIds', String(id)));

      const uploaded = await adminMaterialApi.uploadMaterials(fd);
      setAlert({ type: 'success', msg: `Uploaded ${uploaded.length} material(s) cleanly.` });
      setUploadOpen(false);
      setUploadFiles([]);
      setUploadForm({
        title: '', description: '', categoryId: '', courseId: '', batchId: '',
        subject: '', topic: '', isPublished: true, isEnabled: true,
        availableFrom: '', availableUntil: '', assignBatchIds: [], assignStudentIds: [],
      });
      loadMaterials();
    } catch (err: any) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Material upload failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = (m: CourseMaterial) => {
    setEditTarget(m);
    setEditForm({
      title: m.title,
      description: m.description || '',
      categoryId: m.categoryId || '',
      courseId: m.courseId,
      batchId: m.batchId || '',
      subject: m.subject || '',
      topic: m.topic || '',
      isPublished: m.isPublished,
      isEnabled: m.isEnabled,
      availableFrom: m.availableFrom ? m.availableFrom.slice(0, 10) : '',
      availableUntil: m.availableUntil ? m.availableUntil.slice(0, 10) : '',
    });
  };

  const handleEditSave = async () => {
    if (!editTarget || !editForm.courseId) return;
    setSubmitting(true);
    try {
      await adminMaterialApi.updateMaterial(editTarget.id, {
        title: editForm.title,
        description: editForm.description,
        categoryId: editForm.categoryId || null,
        courseId: Number(editForm.courseId),
        batchId: editForm.batchId || null,
        subject: editForm.subject,
        topic: editForm.topic,
        isPublished: editForm.isPublished,
        isEnabled: editForm.isEnabled,
        availableFrom: editForm.availableFrom ? `${editForm.availableFrom}T00:00:00` : null,
        availableUntil: editForm.availableUntil ? `${editForm.availableUntil}T23:59:59` : null,
      });
      setAlert({ type: 'success', msg: 'Material updated successfully.' });
      setEditTarget(null);
      loadMaterials();
    } catch (err: any) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Update failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplaceSubmit = async () => {
    if (!replaceTarget || !replaceFile) return;
    setSubmitting(true);
    try {
      await adminMaterialApi.replaceFile(replaceTarget.id, replaceFile);
      setAlert({ type: 'success', msg: `Replaced file for '${replaceTarget.title}'.` });
      setReplaceTarget(null);
      setReplaceFile(null);
      loadMaterials();
    } catch (err: any) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'File replacement failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenAccess = async (m: CourseMaterial) => {
    setAccessTarget(m);
    try {
      const rules = await adminMaterialApi.getAccessRules(m.id);
      setAccessRules(rules);
      const activeBatchIds = rules
        .filter((r) => r.isActive && r.permissionType === 'GRANT' && r.accessScope === 'BATCH' && r.batchId)
        .map((r) => r.batchId!);
      const activeStudentGrants = rules
        .filter((r) => r.isActive && r.permissionType === 'GRANT' && r.accessScope === 'STUDENT' && r.studentId)
        .map((r) => r.studentId!);
      const activeRevokes = rules
        .filter((r) => r.isActive && r.permissionType === 'REVOKE' && r.studentId)
        .map((r) => r.studentId!);
      const hasAllCourse = rules.some((r) => r.isActive && r.permissionType === 'GRANT' && r.accessScope === 'ALL_COURSE');

      setAccessForm({
        allCourse: hasAllCourse,
        batchIds: activeBatchIds,
        grantStudentIds: activeStudentGrants,
        revokeStudentIds: activeRevokes,
        replaceExisting: true,
        isActive: true,
        availableFrom: m.availableFrom ? m.availableFrom.slice(0, 10) : '',
        availableUntil: m.availableUntil ? m.availableUntil.slice(0, 10) : '',
        notes: '',
      });
    } catch {
      setAccessRules([]);
    }
  };

  const handleSaveAccess = async () => {
    if (!accessTarget) return;
    setSubmitting(true);
    try {
      const updated = await adminMaterialApi.assignAccess(accessTarget.id, {
        allCourse: accessForm.allCourse,
        batchIds: accessForm.batchIds,
        grantStudentIds: accessForm.grantStudentIds,
        revokeStudentIds: accessForm.revokeStudentIds,
        replaceExisting: accessForm.replaceExisting,
        isActive: accessForm.isActive,
        availableFrom: accessForm.availableFrom ? `${accessForm.availableFrom}T00:00:00` : null,
        availableUntil: accessForm.availableUntil ? `${accessForm.availableUntil}T23:59:59` : null,
        notes: accessForm.notes,
      });
      setAccessRules(updated);
      setAlert({ type: 'success', msg: 'Access permissions updated cleanly.' });
      loadMaterials();
    } catch (err: any) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Failed to update access.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateCategory = async () => {
    if (!categoryForm.name.trim()) return;
    setSubmitting(true);
    try {
      await adminMaterialApi.createCategory(categoryForm);
      setCategoryOpen(false);
      setCategoryForm({ name: '', description: '', colorHex: '#1e40af' });
      const cats = await adminMaterialApi.getCategories();
      setCategories(cats);
      setAlert({ type: 'success', msg: 'Category added.' });
    } catch (err: any) {
      setAlert({ type: 'error', msg: err.response?.data?.message || 'Failed to add category.' });
    } finally {
      setSubmitting(false);
    }
  };

  const formatSize = (bytes: number) => {
    if (!bytes) return '0 KB';
    if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const publishedCount = materials.filter((m) => m.isPublished).length;
  const totalViewsCount = materials.reduce((sum, m) => sum + (m.viewCount || 0), 0);

  return (
    <Box>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={2} mb={3}>
        <Box>
          <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">
            Material Management
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Upload, organize, publish, and control granular batch or student view-only access to study materials.
          </Typography>
        </Box>
        <Stack direction="row" spacing={1.5} flexWrap="wrap" useFlexGap>
          <Button
            variant="outlined"
            startIcon={<CategoryIcon />}
            onClick={() => setCategoryOpen(true)}
            sx={{ textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
          >
            New Category
          </Button>
          <Button
            variant="contained"
            startIcon={<CloudUploadIcon />}
            onClick={() => setUploadOpen(true)}
            sx={{ bgcolor: '#1e40af', textTransform: 'none', fontWeight: 600, whiteSpace: 'nowrap' }}
          >
            Upload Material
          </Button>
        </Stack>
      </Stack>

      {alert && (
        <Alert severity={alert.type} sx={{ mb: 2.5 }} onClose={() => setAlert(null)}>
          {alert.msg}
        </Alert>
      )}

      {/* KPI Strip */}
      <Grid container spacing={2} mb={3}>
        <Grid item xs={6} md={3}>
          <Card elevation={0} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>TOTAL MATERIALS</Typography>
              <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)">{total}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} md={3}>
          <Card elevation={0} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>PUBLISHED (PAGE)</Typography>
              <Typography variant="h4" fontWeight={800} color="#16a34a">{publishedCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} md={3}>
          <Card elevation={0} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>STUDENT VIEWS</Typography>
              <Typography variant="h4" fontWeight={800} color="var(--rbg-text-accent)">{totalViewsCount}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={6} md={3}>
          <Card elevation={0} sx={{ border: '1px solid var(--rbg-border)', borderRadius: 2.5 }}>
            <CardContent sx={{ p: 2 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={700}>CATEGORIES</Typography>
              <Typography variant="h4" fontWeight={800} color="#0d9488">{categories.length}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      <Paper elevation={0} sx={{ borderRadius: 2.5, border: '1px solid var(--rbg-border)', mb: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ borderBottom: '1px solid var(--rbg-border)', px: 2 }}>
          <Tab label="Materials Library" sx={{ textTransform: 'none', fontWeight: 600 }} />
          <Tab icon={<HistoryIcon fontSize="small" />} iconPosition="start" label="Student Access & View Logs" sx={{ textTransform: 'none', fontWeight: 600 }} />
          <Tab label="Categories" sx={{ textTransform: 'none', fontWeight: 600 }} />
        </Tabs>

        {tab === 0 && (
          <Box sx={{ p: 2.5 }}>
            {/* Search & Filters */}
            <Grid container spacing={2} mb={2.5} alignItems="center">
              <Grid item xs={12} md={2.5}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search title, topic..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setPage(0);
                      loadMaterials();
                    }
                  }}
                />
              </Grid>
              <Grid item xs={6} md={2}>
                <TextField select fullWidth size="small" label="Course" value={courseFilter} onChange={(e) => { setCourseFilter(e.target.value ? Number(e.target.value) : ''); setPage(0); }}>
                  <MenuItem value="">All Courses</MenuItem>
                  {courses.map((c) => <MenuItem key={c.id} value={c.id}>{c.courseName}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={6} md={2}>
                <TextField select fullWidth size="small" label="Batch" value={batchFilter} onChange={(e) => { setBatchFilter(e.target.value ? Number(e.target.value) : ''); setPage(0); }}>
                  <MenuItem value="">All Batches</MenuItem>
                  {batches.map((b) => <MenuItem key={b.id} value={b.id}>#{b.batchNumber} - {b.batchName}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={6} md={1.5}>
                <TextField
                  fullWidth
                  size="small"
                  label="Subject"
                  value={subjectFilter}
                  onChange={(e) => { setSubjectFilter(e.target.value); setPage(0); }}
                />
              </Grid>
              <Grid item xs={6} md={1.5}>
                <TextField select fullWidth size="small" label="Type" value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value as MaterialType | ''); setPage(0); }}>
                  <MenuItem value="">All Types</MenuItem>
                  {['PDF', 'DOCUMENT', 'PRESENTATION', 'SPREADSHEET', 'IMAGE', 'VIDEO'].map((t) => (
                    <MenuItem key={t} value={t}>{t}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={6} md={1.25}>
                <TextField select fullWidth size="small" label="Status" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as any); setPage(0); }}>
                  <MenuItem value="ALL">All</MenuItem>
                  <MenuItem value="PUBLISHED">Published</MenuItem>
                  <MenuItem value="DRAFT">Draft</MenuItem>
                </TextField>
              </Grid>
              <Grid item xs={6} md={1.25}>
                <Button fullWidth variant="contained" startIcon={<SearchIcon />} onClick={() => { setPage(0); loadMaterials(); }} sx={{ bgcolor: '#1e40af', textTransform: 'none', height: 40 }}>
                  Filter
                </Button>
              </Grid>
            </Grid>

            <TableContainer>
              <Table size="small">
                <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Material Name</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Course</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Batch</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Type</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Access</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Status</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {loading ? (
                    <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><CircularProgress size={30} /></TableCell></TableRow>
                  ) : materials.length === 0 ? (
                    <TableRow><TableCell colSpan={7} align="center" sx={{ py: 4 }}><Typography color="text.secondary">No course materials uploaded yet.</Typography></TableCell></TableRow>
                  ) : (
                    materials.map((m) => (
                      <TableRow key={m.id} hover>
                        <TableCell>
                          <Typography variant="body2" fontWeight={700} color="var(--rbg-text-primary)">{m.title}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {m.subject || 'General'} {m.topic ? `· ${m.topic}` : ''} · v{m.version} ({formatSize(m.fileSize)}) · {m.viewCount || 0} views
                          </Typography>
                        </TableCell>
                        <TableCell>{m.courseName}</TableCell>
                        <TableCell>{m.batchNumber ? `#${m.batchNumber} (${m.batchName})` : 'All Batches'}</TableCell>
                        <TableCell><Chip size="small" label={m.materialType} color="primary" variant="outlined" /></TableCell>
                        <TableCell>
                          <Typography variant="caption" fontWeight={600}>{m.accessSummary || 'Configured'}</Typography>
                          {!m.isEnabled && <Chip size="small" label="Disabled" color="warning" sx={{ ml: 0.5, height: 18, fontSize: '0.65rem' }} />}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            label={m.isPublished ? 'Published' : 'Draft'}
                            color={m.isPublished ? 'success' : 'default'}
                          />
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            <Tooltip title="View Material">
                              <IconButton size="small" color="primary" onClick={() => setViewerTarget(m)}><VisibilityIcon fontSize="small" /></IconButton>
                            </Tooltip>
                            <Tooltip title="Edit Metadata">
                              <IconButton size="small" onClick={() => handleOpenEdit(m)}><EditIcon fontSize="small" /></IconButton>
                            </Tooltip>
                            <Tooltip title="Manage Batch & Student Access">
                              <IconButton size="small" color="secondary" onClick={() => handleOpenAccess(m)}><SecurityIcon fontSize="small" /></IconButton>
                            </Tooltip>
                            <Tooltip title="Replace Uploaded File">
                              <IconButton size="small" onClick={() => { setReplaceTarget(m); setReplaceFile(null); }}><SwapHorizIcon fontSize="small" /></IconButton>
                            </Tooltip>
                            <Tooltip title={m.isPublished ? 'Unpublish' : 'Publish'}>
                              <IconButton
                                size="small"
                                color={m.isPublished ? 'warning' : 'success'}
                                onClick={() => adminMaterialApi.togglePublish(m.id, !m.isPublished).then(loadMaterials)}
                              >
                                {m.isPublished ? <UnpublishedIcon fontSize="small" /> : <PublishIcon fontSize="small" />}
                              </IconButton>
                            </Tooltip>
                            <Tooltip title="Download Original (Super Admin Only)">
                              <IconButton size="small" onClick={() => adminMaterialApi.downloadOriginal(m.id, m.fileName)}><DownloadIcon fontSize="small" /></IconButton>
                            </Tooltip>
                            <Tooltip title="Delete Material">
                              <IconButton size="small" color="error" onClick={() => adminMaterialApi.deleteMaterial(m.id).then(loadMaterials)}><DeleteOutlineIcon fontSize="small" /></IconButton>
                            </Tooltip>
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination
              component="div"
              count={total}
              page={page}
              onPageChange={(_, p) => setPage(p)}
              rowsPerPage={rowsPerPage}
              onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); }}
            />
          </Box>
        )}

        {tab === 1 && (
          <Box sx={{ p: 2.5 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography variant="subtitle1" fontWeight={700}>Material Access & Student View Audit</Typography>
              <TextField
                select
                size="small"
                label="Filter by Material"
                value={logsMaterialId || ''}
                onChange={(e) => { setLogsMaterialId(e.target.value ? Number(e.target.value) : undefined); setLogsPage(0); }}
                sx={{ minWidth: 240 }}
              >
                <MenuItem value="">All Materials</MenuItem>
                {materials.map((m) => <MenuItem key={m.id} value={m.id}>{m.title}</MenuItem>)}
              </TextField>
            </Stack>
            <TableContainer>
              <Table size="small">
                <TableHead sx={{ bgcolor: 'var(--rbg-bg-subtle)' }}>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700 }}>Viewed At</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Material</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Student / User</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Code</TableCell>
                    <TableCell sx={{ fontWeight: 700 }}>Source</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {logs.length === 0 ? (
                    <TableRow><TableCell colSpan={5} align="center" sx={{ py: 4 }}>No access logs recorded yet.</TableCell></TableRow>
                  ) : logs.map((l) => (
                    <TableRow key={l.id} hover>
                      <TableCell>{new Date(l.viewedAt).toLocaleString()}</TableCell>
                      <TableCell>{l.materialTitle}</TableCell>
                      <TableCell>{l.studentName || l.username}</TableCell>
                      <TableCell>{l.studentCode || 'ADMIN'}</TableCell>
                      <TableCell><Chip size="small" label={l.accessSource} variant="outlined" /></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
            <TablePagination component="div" count={logsTotal} page={logsPage} onPageChange={(_, p) => setLogsPage(p)} rowsPerPage={20} rowsPerPageOptions={[20]} />
          </Box>
        )}

        {tab === 2 && (
          <Box sx={{ p: 2.5 }}>
            <Grid container spacing={2}>
              {categories.map((c) => (
                <Grid item xs={12} sm={6} md={4} key={c.id}>
                  <Card variant="outlined" sx={{ borderRadius: 2, borderLeft: `4px solid ${c.colorHex || '#1e40af'}` }}>
                    <CardContent>
                      <Typography variant="subtitle1" fontWeight={700}>{c.name}</Typography>
                      <Typography variant="body2" color="text.secondary">{c.description || 'Active category'}</Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}
      </Paper>

      {/* Upload / Multi-Upload Dialog */}
      <Dialog open={uploadOpen} onClose={() => setUploadOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle fontWeight={700}>Upload Course Material(s)</DialogTitle>
        <DialogContent dividers>
          <Grid container spacing={2} mt={0.25}>
            <Grid item xs={12}>
              <Button variant="outlined" component="label" fullWidth startIcon={<CloudUploadIcon />} sx={{ py: 2, borderStyle: 'dashed', textTransform: 'none' }}>
                {uploadFiles.length > 0 ? `${uploadFiles.length} file(s) selected: ${uploadFiles.map((f) => f.name).join(', ')}` : 'Choose PDF, DOC/DOCX, PPT/PPTX, XLS/XLSX, Images, or MP4/WebM Videos (Multiple allowed)'}
                <input type="file" hidden multiple accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp,.mp4,.webm" onChange={(e) => setUploadFiles(Array.from(e.target.files || []))} />
              </Button>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label={uploadFiles.length > 1 ? 'Title (uses filenames for multi-upload)' : 'Material Title'} disabled={uploadFiles.length > 1} value={uploadForm.title} onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select fullWidth size="small" label="Category" value={uploadForm.categoryId} onChange={(e) => setUploadForm({ ...uploadForm, categoryId: e.target.value ? Number(e.target.value) : '' })}>
                <MenuItem value="">None</MenuItem>
                {categories.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select fullWidth required size="small" label="Course *" value={uploadForm.courseId} onChange={(e) => setUploadForm({ ...uploadForm, courseId: Number(e.target.value) })}>
                {courses.map((c) => <MenuItem key={c.id} value={c.id}>{c.courseName}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select fullWidth size="small" label="Primary Batch (Optional)" value={uploadForm.batchId} onChange={(e) => setUploadForm({ ...uploadForm, batchId: e.target.value ? Number(e.target.value) : '' })}>
                <MenuItem value="">All Batches in Course</MenuItem>
                {batches.map((b) => <MenuItem key={b.id} value={b.id}>#{b.batchNumber} - {b.batchName}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Subject" value={uploadForm.subject} onChange={(e) => setUploadForm({ ...uploadForm, subject: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" label="Topic" value={uploadForm.topic} onChange={(e) => setUploadForm({ ...uploadForm, topic: e.target.value })} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth multiline rows={2} size="small" label="Description" value={uploadForm.description} onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" type="date" label="Available From" InputLabelProps={{ shrink: true }} value={uploadForm.availableFrom} onChange={(e) => setUploadForm({ ...uploadForm, availableFrom: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField fullWidth size="small" type="date" label="Available Until (Expiry)" InputLabelProps={{ shrink: true }} value={uploadForm.availableUntil} onChange={(e) => setUploadForm({ ...uploadForm, availableUntil: e.target.value })} />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select SelectProps={{ multiple: true }} fullWidth size="small" label="Assign Batches (Optional)" value={uploadForm.assignBatchIds} onChange={(e) => setUploadForm({ ...uploadForm, assignBatchIds: e.target.value as unknown as number[] })}>
                {batches.map((b) => <MenuItem key={b.id} value={b.id}>#{b.batchNumber} - {b.batchName}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField select SelectProps={{ multiple: true }} fullWidth size="small" label="Assign Specific Students (Optional)" value={uploadForm.assignStudentIds} onChange={(e) => setUploadForm({ ...uploadForm, assignStudentIds: e.target.value as unknown as number[] })}>
                {students.map((s) => <MenuItem key={s.id} value={s.id}>{s.studentCode} - {s.fullName}</MenuItem>)}
              </TextField>
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel control={<Switch checked={uploadForm.isPublished} onChange={(e) => setUploadForm({ ...uploadForm, isPublished: e.target.checked })} />} label="Publish immediately & notify assigned students" />
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setUploadOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={submitting} onClick={handleUploadSubmit} sx={{ bgcolor: '#1e40af' }}>
            {submitting ? 'Uploading...' : 'Upload Material(s)'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Edit Metadata Dialog */}
      <Dialog open={Boolean(editTarget)} onClose={() => setEditTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Edit Material Details</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} mt={0.5}>
            <TextField fullWidth size="small" label="Title" value={editForm.title} onChange={(e) => setEditForm({ ...editForm, title: e.target.value })} />
            <TextField fullWidth multiline rows={2} size="small" label="Description" value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} />
            <TextField select fullWidth size="small" label="Category" value={editForm.categoryId} onChange={(e) => setEditForm({ ...editForm, categoryId: e.target.value ? Number(e.target.value) : '' })}>
              <MenuItem value="">None</MenuItem>
              {categories.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
            </TextField>
            <TextField select fullWidth size="small" label="Course" value={editForm.courseId} onChange={(e) => setEditForm({ ...editForm, courseId: Number(e.target.value) })}>
              {courses.map((c) => <MenuItem key={c.id} value={c.id}>{c.courseName}</MenuItem>)}
            </TextField>
            <TextField select fullWidth size="small" label="Batch" value={editForm.batchId} onChange={(e) => setEditForm({ ...editForm, batchId: e.target.value ? Number(e.target.value) : '' })}>
              <MenuItem value="">All Batches</MenuItem>
              {batches.map((b) => <MenuItem key={b.id} value={b.id}>#{b.batchNumber} - {b.batchName}</MenuItem>)}
            </TextField>
            <Stack direction="row" spacing={2}>
              <TextField fullWidth size="small" label="Subject" value={editForm.subject} onChange={(e) => setEditForm({ ...editForm, subject: e.target.value })} />
              <TextField fullWidth size="small" label="Topic" value={editForm.topic} onChange={(e) => setEditForm({ ...editForm, topic: e.target.value })} />
            </Stack>
            <Stack direction="row" spacing={2}>
              <TextField fullWidth size="small" type="date" label="Available From" InputLabelProps={{ shrink: true }} value={editForm.availableFrom} onChange={(e) => setEditForm({ ...editForm, availableFrom: e.target.value })} />
              <TextField fullWidth size="small" type="date" label="Available Until" InputLabelProps={{ shrink: true }} value={editForm.availableUntil} onChange={(e) => setEditForm({ ...editForm, availableUntil: e.target.value })} />
            </Stack>
            <FormControlLabel control={<Switch checked={editForm.isEnabled} onChange={(e) => setEditForm({ ...editForm, isEnabled: e.target.checked })} />} label="Enable access for assigned students" />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setEditTarget(null)}>Cancel</Button>
          <Button variant="contained" disabled={submitting} onClick={handleEditSave} sx={{ bgcolor: '#1e40af' }}>Save Changes</Button>
        </DialogActions>
      </Dialog>

      {/* Replace File Dialog */}
      <Dialog open={Boolean(replaceTarget)} onClose={() => setReplaceTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle fontWeight={700}>Replace Material File ({replaceTarget?.title})</DialogTitle>
        <DialogContent dividers>
          <Button variant="outlined" component="label" fullWidth sx={{ py: 2, borderStyle: 'dashed', textTransform: 'none' }}>
            {replaceFile ? replaceFile.name : 'Select replacement file'}
            <input type="file" hidden accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.webp,.mp4,.webm" onChange={(e) => setReplaceFile(e.target.files?.[0] || null)} />
          </Button>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setReplaceTarget(null)}>Cancel</Button>
          <Button variant="contained" disabled={!replaceFile || submitting} onClick={handleReplaceSubmit} sx={{ bgcolor: '#1e40af' }}>Replace File</Button>
        </DialogActions>
      </Dialog>

      {/* Dedicated Access Management Dialog */}
      <Dialog open={Boolean(accessTarget)} onClose={() => setAccessTarget(null)} maxWidth="md" fullWidth>
        <DialogTitle fontWeight={700}>Manage Material Access — {accessTarget?.title}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <FormControlLabel
              control={<Checkbox checked={accessForm.allCourse} onChange={(e) => setAccessForm({ ...accessForm, allCourse: e.target.checked })} />}
              label="Grant access to ALL students in the course"
            />
            <TextField select SelectProps={{ multiple: true }} fullWidth size="small" label="Grant Access to Batch(es)" value={accessForm.batchIds} onChange={(e) => setAccessForm({ ...accessForm, batchIds: e.target.value as unknown as number[] })}>
              {batches.map((b) => <MenuItem key={b.id} value={b.id}>#{b.batchNumber} - {b.batchName}</MenuItem>)}
            </TextField>
            <TextField select SelectProps={{ multiple: true }} fullWidth size="small" label="Grant Access to Specific Students" value={accessForm.grantStudentIds} onChange={(e) => setAccessForm({ ...accessForm, grantStudentIds: e.target.value as unknown as number[] })}>
              {students.map((s) => <MenuItem key={s.id} value={s.id}>{s.studentCode} - {s.fullName}</MenuItem>)}
            </TextField>
            <TextField select SelectProps={{ multiple: true }} fullWidth size="small" label="Restrict / Revoke Access for Selected Students" value={accessForm.revokeStudentIds} onChange={(e) => setAccessForm({ ...accessForm, revokeStudentIds: e.target.value as unknown as number[] })}>
              {students.map((s) => <MenuItem key={s.id} value={s.id}>{s.studentCode} - {s.fullName}</MenuItem>)}
            </TextField>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField fullWidth size="small" type="date" label="Access Start Date" InputLabelProps={{ shrink: true }} value={accessForm.availableFrom} onChange={(e) => setAccessForm({ ...accessForm, availableFrom: e.target.value })} />
              <TextField fullWidth size="small" type="date" label="Access Expiry Date" InputLabelProps={{ shrink: true }} value={accessForm.availableUntil} onChange={(e) => setAccessForm({ ...accessForm, availableUntil: e.target.value })} />
            </Stack>
            <TextField fullWidth size="small" label="Notes" value={accessForm.notes} onChange={(e) => setAccessForm({ ...accessForm, notes: e.target.value })} />

            <Typography variant="subtitle2" fontWeight={700}>Configured Rules ({accessRules.filter((r) => r.isActive).length} active)</Typography>
            <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 220 }}>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Scope</TableCell>
                    <TableCell>Target</TableCell>
                    <TableCell>Rule</TableCell>
                    <TableCell>Status</TableCell>
                    <TableCell align="right">Action</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {accessRules.filter((r) => r.isActive).map((r) => (
                    <TableRow key={r.id}>
                      <TableCell>{r.accessScope}</TableCell>
                      <TableCell>{r.batchName ? `#${r.batchNumber} ${r.batchName}` : r.studentName ? `${r.studentCode} ${r.studentName}` : 'Entire Course'}</TableCell>
                      <TableCell><Chip size="small" label={r.permissionType} color={r.permissionType === 'REVOKE' ? 'error' : 'success'} /></TableCell>
                      <TableCell>Active</TableCell>
                      <TableCell align="right">
                        <Button size="small" color="error" onClick={() => adminMaterialApi.revokeAccessRule(r.id).then(() => handleOpenAccess(accessTarget!))}>
                          Revoke
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAccessTarget(null)}>Close</Button>
          <Button variant="contained" disabled={submitting} onClick={handleSaveAccess} sx={{ bgcolor: '#1e40af' }}>Apply Access Rules</Button>
        </DialogActions>
      </Dialog>

      {/* New Category Dialog */}
      <Dialog open={categoryOpen} onClose={() => setCategoryOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle fontWeight={700}>Create Material Category</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} mt={0.5}>
            <TextField fullWidth size="small" label="Category Name *" value={categoryForm.name} onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })} />
            <TextField fullWidth size="small" label="Description" value={categoryForm.description} onChange={(e) => setCategoryForm({ ...categoryForm, description: e.target.value })} />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCategoryOpen(false)}>Cancel</Button>
          <Button variant="contained" disabled={submitting} onClick={handleCreateCategory} startIcon={<AddIcon />} sx={{ bgcolor: '#1e40af' }}>Create</Button>
        </DialogActions>
      </Dialog>

      {/* Shared View Modal */}
      <MaterialViewerDialog
        open={Boolean(viewerTarget)}
        materialId={viewerTarget?.id || null}
        materialTitle={viewerTarget?.title}
        fileName={viewerTarget?.fileName}
        onClose={() => setViewerTarget(null)}
      />
    </Box>
  );
};
