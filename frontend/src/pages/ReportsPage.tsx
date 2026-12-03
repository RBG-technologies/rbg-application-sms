import React, { useEffect, useState, useCallback } from 'react';
import {
  Box,
  Typography,
  Container,
  Stack,
  IconButton,
  Tooltip,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import AssessmentIcon from '@mui/icons-material/Assessment';
import { ReportType, ReportFilter, ReportPageResponse } from '../types/report';
import reportApi from '../api/reportApi';
import ReportSelector from '../components/reports/ReportSelector';
import ReportFilterBar from '../components/reports/ReportFilterBar';
import ReportSummaryHeader from '../components/reports/ReportSummaryHeader';
import ReportTable from '../components/reports/ReportTable';
import ReportExportButton from '../components/reports/ReportExportButton';

export const ReportsPage: React.FC = () => {
  const [selectedReport, setSelectedReport] = useState<ReportType>('STUDENT_MASTER');
  const [filter, setFilter] = useState<ReportFilter>({
    page: 0,
    size: 25,
  });

  const [reportData, setReportData] = useState<ReportPageResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(
    async (type: ReportType, currentFilter: ReportFilter) => {
      setIsLoading(true);
      setError(null);

      try {
        const response = await reportApi.getReport(type, currentFilter);
        setReportData(response);
      } catch (err: any) {
        console.error('Failed to load report:', err);
        setError(err?.response?.data?.message || 'Unable to load report. Please try again.');
        setReportData(null);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Load report when selectedReport or filter changes
  useEffect(() => {
    loadReport(selectedReport, filter);
  }, [selectedReport, filter, loadReport]);

  const handleSelectReport = (newType: ReportType) => {
    setSelectedReport(newType);
    // Reset filters to defaults for new report type
    setFilter({
      page: 0,
      size: 25,
    });
  };

  const handleFilterChange = (newFilter: ReportFilter) => {
    setFilter(newFilter);
  };

  const handleClearFilter = () => {
    setFilter({
      page: 0,
      size: filter.size || 25,
    });
  };

  const handlePageChange = (newPage: number) => {
    setFilter((prev) => ({ ...prev, page: newPage }));
  };

  const handleRowsPerPageChange = (newSize: number) => {
    setFilter((prev) => ({ ...prev, size: newSize, page: 0 }));
  };

  const handleRefresh = () => {
    loadReport(selectedReport, filter);
  };

  return (
    <Container maxWidth="xl" sx={{ py: 3.5, px: { xs: 2, sm: 3 } }}>
      {/* Top Header */}
      <Box sx={{ mb: 3 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          alignItems={{ xs: 'flex-start', md: 'center' }}
          justifyContent="space-between"
        >
          <Box>
            <Typography variant="h4" fontWeight={800} color="text.primary" sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <AssessmentIcon fontSize="large" color="primary" />
              Institute Reports & Analytics
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Operational student records, daily attendance tracking, exam performance, and financial Excel exports.
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} alignItems="center">
            <Tooltip title="Refresh Report Data">
              <IconButton onClick={handleRefresh} disabled={isLoading} sx={{ bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}>
                <RefreshIcon />
              </IconButton>
            </Tooltip>
            <ReportExportButton
              reportType={selectedReport}
              filter={filter}
              disabled={isLoading || !reportData || reportData.content.length === 0}
            />
          </Stack>
        </Stack>
      </Box>

      {/* Report Selector Row */}
      <Box sx={{ mb: 2.5 }}>
        <ReportSelector selectedReport={selectedReport} onSelectReport={handleSelectReport} />
      </Box>

      {/* Filter Controls Bar */}
      <ReportFilterBar
        reportType={selectedReport}
        filter={filter}
        onFilterChange={handleFilterChange}
        onClearFilter={handleClearFilter}
        isLoading={isLoading}
      />

      {/* Summary KPI Cards & Applied Tags */}
      {reportData && (
        <ReportSummaryHeader
          reportTitle={reportData.reportTitle}
          summary={reportData.summary}
          appliedFilters={reportData.appliedFilters}
        />
      )}

      {/* Results Table */}
      <ReportTable
        reportType={selectedReport}
        data={reportData?.content || []}
        totalElements={reportData?.totalElements || 0}
        page={filter.page || 0}
        size={filter.size || 25}
        isLoading={isLoading}
        error={error}
        onPageChange={handlePageChange}
        onRowsPerPageChange={handleRowsPerPageChange}
      />
    </Container>
  );
};

export default ReportsPage;
