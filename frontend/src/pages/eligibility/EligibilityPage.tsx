import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Typography,
  Container,
  Stack,
  IconButton,
  Tooltip,
  Alert,
  Snackbar,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import FactCheckIcon from '@mui/icons-material/FactCheck';
import {
  BulkEligibilityFilter,
  EligibilityPageResponse,
  StudentEligibility,
} from '../../types/eligibility';
import eligibilityApi from '../../api/eligibilityApi';
import EligibilityFilterBar from '../../components/eligibility/EligibilityFilterBar';
import EligibilitySummaryCards from '../../components/eligibility/EligibilitySummaryCards';
import EligibilityTable from '../../components/eligibility/EligibilityTable';
import EligibilityDetailsModal from '../../components/eligibility/EligibilityDetailsModal';

export const EligibilityPage: React.FC = () => {
  const [filter, setFilter] = useState<BulkEligibilityFilter>({
    context: 'GENERAL',
    page: 0,
    size: 25,
    sortBy: 'studentCode',
    sortDir: 'asc',
  });

  const [eligibilityData, setEligibilityData] = useState<EligibilityPageResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Selected student for details dialog
  const [selectedStudent, setSelectedStudent] = useState<StudentEligibility | null>(null);
  const [detailsModalOpen, setDetailsModalOpen] = useState<boolean>(false);

  // Snackbar state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastSeverity, setToastSeverity] = useState<'success' | 'error' | 'info'>('info');

  const loadEligibility = useCallback(
    async (currentFilter: BulkEligibilityFilter) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await eligibilityApi.getBulkEligibility(currentFilter);
        setEligibilityData(response);
      } catch (err: any) {
        console.error('Failed to load eligibility records:', err);
        setError(
          err?.response?.data?.message || 'Unable to calculate eligibility. Please try again.'
        );
        setEligibilityData(null);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    loadEligibility(filter);
  }, [filter, loadEligibility]);

  const handleFilterChange = (newFilter: BulkEligibilityFilter) => {
    setFilter(newFilter);
  };

  const handleClearFilter = () => {
    setFilter({
      context: 'GENERAL',
      page: 0,
      size: 25,
      sortBy: 'studentCode',
      sortDir: 'asc',
    });
  };

  const handlePageChange = (newPage: number) => {
    setFilter((prev) => ({ ...prev, page: newPage }));
  };

  const handleRowsPerPageChange = (newSize: number) => {
    setFilter((prev) => ({ ...prev, size: newSize, page: 0 }));
  };

  const handleSelectStudent = (student: StudentEligibility) => {
    setSelectedStudent(student);
    setDetailsModalOpen(true);
  };

  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      await eligibilityApi.exportEligibilityExcel(filter);
      setToastMessage('Eligibility report exported successfully as Excel workbook (.xlsx)');
      setToastSeverity('success');
    } catch (err: any) {
      console.error('Export failed:', err);
      setToastMessage(err?.response?.data?.message || 'Failed to export Excel report. Please try again.');
      setToastSeverity('error');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* Header */}
      <Box sx={{ mb: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Box
            sx={{
              width: 44,
              height: 44,
              borderRadius: 2,
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <FactCheckIcon fontSize="medium" />
          </Box>
          <Box>
            <Typography variant="h5" fontWeight={700} color="text.primary">
              Eligibility Engine
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Real-time, explainable qualification decision layer for student activities and Job Guarantee programs
            </Typography>
          </Box>
        </Stack>

        <Stack direction="row" spacing={1}>
          <Tooltip title="Refresh Decisions">
            <IconButton
              onClick={() => loadEligibility(filter)}
              disabled={isLoading}
              color="primary"
              id="refresh-eligibility-btn"
              sx={{ bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}
            >
              <RefreshIcon />
            </IconButton>
          </Tooltip>
        </Stack>
      </Box>

      {/* Error Alert */}
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError(null)}>
          {error}
        </Alert>
      )}

      {/* Summary KPI Cards & Active Thresholds */}
      <EligibilitySummaryCards
        summary={eligibilityData?.summary}
        context={filter.context}
        loading={isLoading}
      />

      {/* Filter Bar */}
      <EligibilityFilterBar
        filter={filter}
        onFilterChange={handleFilterChange}
        onClearFilter={handleClearFilter}
        onExportExcel={handleExportExcel}
        isLoading={isLoading}
        isExporting={isExporting}
      />

      {/* Table */}
      <EligibilityTable
        students={eligibilityData?.content || []}
        context={filter.context}
        totalElements={eligibilityData?.totalElements || 0}
        page={filter.page || 0}
        rowsPerPage={filter.size || 25}
        onPageChange={handlePageChange}
        onRowsPerPageChange={handleRowsPerPageChange}
        onSelectStudent={handleSelectStudent}
        isLoading={isLoading}
      />

      {/* Student Details Dialog */}
      <EligibilityDetailsModal
        open={detailsModalOpen}
        onClose={() => setDetailsModalOpen(false)}
        eligibility={selectedStudent}
      />

      {/* Toast Notification */}
      <Snackbar
        open={!!toastMessage}
        autoHideDuration={4000}
        onClose={() => setToastMessage(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setToastMessage(null)}
          severity={toastSeverity}
          sx={{ width: '100%', fontWeight: 600 }}
        >
          {toastMessage}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default EligibilityPage;
