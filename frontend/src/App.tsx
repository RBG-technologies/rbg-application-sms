import React from 'react';
import { ThemeProvider, createTheme, CssBaseline, Box, Typography, Paper, Chip, Container, Stack } from '@mui/material';
import SchoolIcon from '@mui/icons-material/School';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';

const theme = createTheme({
  palette: {
    primary: {
      main: '#1e40af', // Deep institute blue
      light: '#3b82f6',
      dark: '#1e3a8a',
    },
    secondary: {
      main: '#0d9488', // Teal accent
    },
    background: {
      default: '#f8fafc',
      paper: '#ffffff',
    },
  },
  typography: {
    fontFamily: '"Inter", "Helvetica", "Arial", sans-serif',
    h4: {
      fontWeight: 700,
    },
    h6: {
      fontWeight: 600,
    },
  },
  shape: {
    borderRadius: 8,
  },
});

export const App: React.FC = () => {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <Box sx={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', bgcolor: '#f1f5f9' }}>
        {/* Top Navbar Header */}
        <Paper
          elevation={1}
          sx={{
            py: 2,
            px: 4,
            bgcolor: '#ffffff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #e2e8f0',
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <SchoolIcon color="primary" sx={{ fontSize: 32 }} />
            <Typography variant="h6" color="primary">
              RBG Institute
            </Typography>
            <Typography variant="subtitle1" color="text.secondary">
              | Student Management System
            </Typography>
          </Stack>
          <Chip label="Phase 1: Project Foundation Ready" color="success" size="small" icon={<CheckCircleOutlineIcon />} />
        </Paper>

        {/* Main Content Area */}
        <Container maxWidth="md" sx={{ mt: 6, mb: 6 }}>
          <Paper elevation={2} sx={{ p: 4, borderRadius: 3, bgcolor: '#ffffff' }}>
            <Typography variant="h4" gutterBottom color="#0f172a">
              RBG Institute Student Management System
            </Typography>
            <Typography variant="body1" color="text.secondary" paragraph>
              The enterprise-grade student lifecycle, batch, attendance, examination, coding assessment, assignment, fees, and placement platform.
            </Typography>

            <Box sx={{ mt: 3, p: 2.5, bgcolor: '#f8fafc', borderRadius: 2, border: '1px solid #e2e8f0' }}>
              <Typography variant="subtitle2" color="primary" gutterBottom>
                CORE ARCHITECTURE VERIFIED
              </Typography>
              <Typography variant="body2" color="text.secondary">
                • <strong>Frontend:</strong> React 18, TypeScript, Vite, Material UI, Axios, React Router, Zod<br />
                • <strong>Backend:</strong> Java 21, Spring Boot 3.3, Spring Data JPA, Spring Security, Apache POI<br />
                • <strong>Database:</strong> MySQL (Relational 3NF with normalized schema, separate student_code RBG760001)
              </Typography>
            </Box>
          </Paper>
        </Container>
      </Box>
    </ThemeProvider>
  );
};

export default App;
