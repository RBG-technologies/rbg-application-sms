import React, { useEffect, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  Chip,
  CircularProgress,
  Grid,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import VisibilityIcon from '@mui/icons-material/Visibility';
import BookmarkIcon from '@mui/icons-material/Bookmark';
import BookmarkBorderIcon from '@mui/icons-material/BookmarkBorder';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import HistoryIcon from '@mui/icons-material/History';
import { studentMaterialApi } from '../../api/materialApi';
import { useSearchParams } from 'react-router-dom';
import { CourseMaterial, MaterialCategory, MaterialType } from '../../types/material';
import { MaterialViewerDialog } from '../../components/materials/MaterialViewerDialog';

export const StudentMaterialsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const previewStudentId = searchParams.get('studentId') ? Number(searchParams.get('studentId')) : undefined;
  const [tab, setTab] = useState(0); // 0=All, 1=Bookmarks, 2=Recently Viewed
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [materials, setMaterials] = useState<CourseMaterial[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<CourseMaterial[]>([]);
  const [categories, setCategories] = useState<MaterialCategory[]>([]);

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState<number | ''>('');
  const [typeFilter, setTypeFilter] = useState<MaterialType | ''>('');

  const [viewerTarget, setViewerTarget] = useState<CourseMaterial | null>(null);

  useEffect(() => {
    studentMaterialApi.getCategories().then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    loadMaterials();
  }, [tab, categoryId, typeFilter]);

  const loadMaterials = async () => {
    setLoading(true);
    setError(null);
    try {
      if (tab === 2) {
        setRecentlyViewed(await studentMaterialApi.getRecentlyViewed(15, previewStudentId));
      } else {
        const res = await studentMaterialApi.getMaterials({
          search: search || undefined,
          categoryId,
          materialType: typeFilter,
          bookmarkedOnly: tab === 1,
          page: 0,
          size: 50,
          studentId: previewStudentId,
        });
        setMaterials(res.content || []);
      }
    } catch (err: any) {
      setError(err.response?.data?.message || 'Unable to load course materials.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleBookmark = async (m: CourseMaterial) => {
    try {
      await studentMaterialApi.setBookmark(m.id, !m.bookmarked);
      loadMaterials();
    } catch {
      // ignore
    }
  };

  const activeList = tab === 2 ? recentlyViewed : materials;

  return (
    <Box>
      <Typography variant="h4" fontWeight={800} color="var(--rbg-text-primary)" gutterBottom>
        Course Materials
      </Typography>
      <Typography variant="body2" color="text.secondary" mb={3}>
        View-only study resources, slides, spreadsheets, and recorded lectures assigned to your batch.
      </Typography>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}

      <Paper elevation={0} sx={{ borderRadius: 2.5, border: '1px solid var(--rbg-border)', mb: 3 }}>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto" sx={{ borderBottom: '1px solid var(--rbg-border)', px: 2 }}>
          <Tab label="All Assigned Materials" sx={{ textTransform: 'none', fontWeight: 600 }} />
          <Tab icon={<BookmarkIcon fontSize="small" />} iconPosition="start" label="My Bookmarks" sx={{ textTransform: 'none', fontWeight: 600 }} />
          <Tab icon={<HistoryIcon fontSize="small" />} iconPosition="start" label="Recently Viewed" sx={{ textTransform: 'none', fontWeight: 600 }} />
        </Tabs>

        {tab !== 2 && (
          <Box sx={{ p: 2.5, borderBottom: '1px solid var(--rbg-border)' }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} md={5}>
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Search material title, subject, or topic..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && loadMaterials()}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" color="action" />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>
              <Grid item xs={6} md={3}>
                <TextField select fullWidth size="small" label="Category" value={categoryId} onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : '')}>
                  <MenuItem value="">All Categories</MenuItem>
                  {categories.map((c) => <MenuItem key={c.id} value={c.id}>{c.name}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid item xs={6} md={2.5}>
                <TextField select fullWidth size="small" label="Material Type" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as MaterialType | '')}>
                  <MenuItem value="">All Types</MenuItem>
                  {['PDF', 'DOCUMENT', 'PRESENTATION', 'SPREADSHEET', 'IMAGE', 'VIDEO'].map((t) => (
                    <MenuItem key={t} value={t}>{t}</MenuItem>
                  ))}
                </TextField>
              </Grid>
              <Grid item xs={12} md={1.5}>
                <Button fullWidth variant="contained" onClick={loadMaterials} sx={{ bgcolor: '#1e40af', textTransform: 'none', height: 40 }}>
                  Search
                </Button>
              </Grid>
            </Grid>
          </Box>
        )}

        <Box sx={{ p: 2.5 }}>
          {loading ? (
            <Box sx={{ py: 5, textAlign: 'center' }}><CircularProgress /></Box>
          ) : activeList.length === 0 ? (
            <Typography textAlign="center" color="text.secondary" py={4}>
              {tab === 1 ? 'No bookmarked materials yet.' : tab === 2 ? 'No viewing history yet.' : 'No study materials available matching your filters.'}
            </Typography>
          ) : (
            <Grid container spacing={2.5}>
              {activeList.map((m) => (
                <Grid item xs={12} sm={6} lg={4} key={m.id}>
                  <Card elevation={0} sx={{ borderRadius: 2.5, border: '1px solid var(--rbg-border)', height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <CardContent sx={{ p: 2.5, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <Box>
                        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" mb={1}>
                          <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
                            <Chip size="small" label={m.materialType} color="primary" variant="outlined" />
                            {m.isNew && <Chip size="small" label="NEW" color="info" />}
                            {m.completed && <Chip size="small" icon={<CheckCircleIcon />} label="Viewed" color="success" variant="outlined" />}
                          </Stack>
                          <Tooltip title={m.bookmarked ? 'Remove Bookmark' : 'Bookmark Material'}>
                            <IconButton size="small" onClick={() => handleToggleBookmark(m)} color={m.bookmarked ? 'warning' : 'default'}>
                              {m.bookmarked ? <BookmarkIcon fontSize="small" /> : <BookmarkBorderIcon fontSize="small" />}
                            </IconButton>
                          </Tooltip>
                        </Stack>

                        <Typography variant="subtitle1" fontWeight={700} color="var(--rbg-text-primary)" gutterBottom>
                          {m.title}
                        </Typography>
                        {m.description && (
                          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                            {m.description}
                          </Typography>
                        )}
                      </Box>

                      <Box>
                        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                          {m.subject || m.courseName}{m.topic ? ` · ${m.topic}` : ''}
                          {m.lastViewedAt ? ` · Last viewed ${new Date(m.lastViewedAt).toLocaleDateString()}` : ''}
                        </Typography>
                        <Button
                          fullWidth
                          variant="contained"
                          startIcon={<VisibilityIcon />}
                          onClick={() => setViewerTarget(m)}
                          sx={{ bgcolor: '#1e40af', textTransform: 'none', fontWeight: 600 }}
                        >
                          {tab === 2 ? 'Continue Learning' : 'View Material'}
                        </Button>
                      </Box>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Box>
      </Paper>

      <MaterialViewerDialog
        open={Boolean(viewerTarget)}
        materialId={viewerTarget?.id || null}
        materialTitle={viewerTarget?.title}
        fileName={viewerTarget?.fileName}
        onClose={() => { setViewerTarget(null); loadMaterials(); }}
      />
    </Box>
  );
};

