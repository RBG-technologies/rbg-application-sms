import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Box, CircularProgress } from '@mui/material';

interface ProtectedRouteProps {
  children: React.ReactElement;
  requiredPermission?: string;
  requiredRole?: string;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredPermission,
  requiredRole,
}) => {
  const { user, isAuthenticated, isLoading, hasPermission, hasRole } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', height: '100vh', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const isStudentOnly = user?.roles?.includes('STUDENT') &&
    !user?.roles?.some(r => ['SUPER_ADMIN', 'ADMIN', 'TRAINER', 'ACCOUNTS', 'COUNSELLOR', 'PLACEMENT', 'VIEWER'].includes(r));

  const isStudentPortalPerm = requiredPermission && [
    'STUDENT_PORTAL_VIEW',
    'MATERIAL_VIEW',
    'STUDENT_SUPPORT_CREATE',
    'ASSIGNMENT_VIEW',
    'ASSIGNMENT_SUBMIT',
  ].includes(requiredPermission);

  if (requiredPermission && !hasPermission(requiredPermission) && !(isStudentOnly && isStudentPortalPerm)) {
    if (isStudentOnly) {
      return <Navigate to="/student-dashboard" replace />;
    }
    return <Navigate to="/unauthorized" replace />;
  }

  if (requiredRole && !hasRole(requiredRole)) {
    if (isStudentOnly) {
      return <Navigate to="/student-dashboard" replace />;
    }
    return <Navigate to="/unauthorized" replace />;
  }

  return children;
};
