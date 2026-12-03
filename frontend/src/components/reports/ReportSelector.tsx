import React from 'react';
import {
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  ListSubheader,
  Box,
  Typography,
} from '@mui/material';
import { ReportType, REPORT_REGISTRY } from '../../types/report';
import { useAuth } from '../../context/AuthContext';

interface ReportSelectorProps {
  selectedReport: ReportType;
  onSelectReport: (report: ReportType) => void;
}

export const ReportSelector: React.FC<ReportSelectorProps> = ({
  selectedReport,
  onSelectReport,
}) => {
  const { hasPermission } = useAuth();

  // Group reports by category
  const categories: Array<'Students' | 'Attendance' | 'Exams' | 'Fees & Payments' | 'Academic Summary'> = [
    'Students',
    'Attendance',
    'Exams',
    'Fees & Payments',
    'Academic Summary',
  ];

  const categoryIcons: Record<string, string> = {
    Students: '🎓',
    Attendance: '📅',
    Exams: '📝',
    'Fees & Payments': '💰',
    'Academic Summary': '🏫',
  };

  return (
    <Box sx={{ width: '100%', maxWidth: { xs: '100%', md: 450 } }}>
      <FormControl fullWidth size="medium">
        <InputLabel id="report-type-select-label" sx={{ fontWeight: 600 }}>
          Select Report
        </InputLabel>
        <Select
          labelId="report-type-select-label"
          id="report-type-select"
          value={selectedReport}
          label="Select Report"
          onChange={(e) => onSelectReport(e.target.value as ReportType)}
          sx={{
            borderRadius: 2,
            bgcolor: 'background.paper',
            fontWeight: 600,
            '& .MuiSelect-select': {
              display: 'flex',
              alignItems: 'center',
              gap: 1.5,
              py: 1.5,
            },
          }}
        >
          {categories.map((category) => {
            const reports = REPORT_REGISTRY.filter((r) => r.category === category);
            // Filter out financial reports if user doesn't have permission
            const accessibleReports = reports.filter((r) => {
              if (!r.requiredPermission) return true;
              return hasPermission(r.requiredPermission);
            });

            if (accessibleReports.length === 0) return null;

            return [
              <ListSubheader
                key={`header-${category}`}
                sx={{
                  bgcolor: 'action.hover',
                  fontWeight: 700,
                  fontSize: '0.82rem',
                  lineHeight: '36px',
                  color: 'primary.main',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 1,
                }}
              >
                <span>{categoryIcons[category]}</span> {category.toUpperCase()}
              </ListSubheader>,
              ...accessibleReports.map((report) => (
                <MenuItem
                  key={report.type}
                  value={report.type}
                  sx={{
                    py: 1.2,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    borderLeft: selectedReport === report.type ? '3px solid' : '3px solid transparent',
                    borderLeftColor: 'primary.main',
                  }}
                >
                  <Typography variant="body2" fontWeight={selectedReport === report.type ? 700 : 500}>
                    {report.displayName}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: '0.74rem' }}>
                    {report.description}
                  </Typography>
                </MenuItem>
              )),
            ];
          })}
        </Select>
      </FormControl>
    </Box>
  );
};

export default ReportSelector;
