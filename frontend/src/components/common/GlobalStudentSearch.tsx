import React, { useState, useEffect, useRef } from 'react';
import {
  Box,
  InputBase,
  Paper,
  IconButton,
  List,
  ListItemButton,
  ListItemText,
  Typography,
  CircularProgress,
  ClickAwayListener,
  Chip,
  Stack,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ClearIcon from '@mui/icons-material/Clear';
import { useNavigate } from 'react-router-dom';
import { studentApi } from '../../api/studentApi';
import { Student } from '../../types/student';

export const GlobalStudentSearch: React.FC = () => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const debounceTimer = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setOpen(false);
      return;
    }

    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }

    debounceTimer.current = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await studentApi.getStudents({
          search: query.trim(),
          page: 0,
          size: 6,
        });
        if (res.success) {
          setResults(res.data.content);
          setOpen(true);
        }
      } catch (e) {
        console.error('Global search error:', e);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      if (debounceTimer.current) {
        clearTimeout(debounceTimer.current);
      }
    };
  }, [query]);

  const handleSelect = (studentId: number) => {
    setOpen(false);
    setQuery('');
    navigate(`/students/${studentId}`);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setOpen(false);
  };

  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Box sx={{ position: 'relative', width: { xs: 160, sm: 260, md: 340 } }}>
        <Paper
          elevation={0}
          sx={{
            p: '2px 8px',
            display: 'flex',
            alignItems: 'center',
            borderRadius: 2,
            border: '1px solid var(--rbg-border-strong)',
            bgcolor: 'var(--rbg-bg-subtle)',
            '&:focus-within': {
              borderColor: 'var(--rbg-text-accent)',
              bgcolor: 'var(--rbg-bg-surface)',
              boxShadow: '0 0 0 2px rgba(30, 64, 175, 0.1)',
            },
          }}
        >
          <SearchIcon sx={{ color: '#64748b', fontSize: 20, mr: 0.5 }} />
          <InputBase
            placeholder="Search Student ID, Name, Phone..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              if (results.length > 0) setOpen(true);
            }}
            sx={{
              ml: 0.5,
              flex: 1,
              fontSize: '0.875rem',
              color: 'var(--rbg-text-primary)',
            }}
          />
          {loading && <CircularProgress size={16} sx={{ mr: 0.5 }} />}
          {query && !loading && (
            <IconButton size="small" onClick={handleClear} sx={{ p: 0.25 }}>
              <ClearIcon fontSize="small" />
            </IconButton>
          )}
        </Paper>

        {open && results.length > 0 && (
          <Paper
            elevation={4}
            sx={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              mt: 1,
              borderRadius: 2,
              maxHeight: 320,
              overflowY: 'auto',
              zIndex: 1400,
              border: '1px solid var(--rbg-border)',
            }}
          >
            <List dense disablePadding>
              {results.map((student) => (
                <ListItemButton
                  key={student.id}
                  onClick={() => handleSelect(student.id)}
                  sx={{
                    py: 1,
                    px: 1.5,
                    borderBottom: '1px solid var(--rbg-border)',
                    '&:hover': { bgcolor: 'var(--rbg-bg-soft-blue)' },
                  }}
                >
                  <ListItemText
                    primary={
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="body2" fontWeight={700} color="var(--rbg-text-primary)">
                          {student.fullName}
                        </Typography>
                        <Chip
                          label={student.studentCode}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            bgcolor: 'var(--rbg-bg-soft-blue)',
                            color: 'var(--rbg-text-accent)',
                          }}
                        />
                      </Stack>
                    }
                    secondary={
                      <Typography variant="caption" color="text.secondary">
                        {student.courseName} | Batch #{student.batchNumber} | {student.phone}
                      </Typography>
                    }
                  />
                </ListItemButton>
              ))}
            </List>
          </Paper>
        )}

        {open && query && !loading && results.length === 0 && (
          <Paper
            elevation={4}
            sx={{
              position: 'absolute',
              top: '100%',
              left: 0,
              right: 0,
              mt: 1,
              p: 2,
              borderRadius: 2,
              zIndex: 1400,
              border: '1px solid var(--rbg-border)',
              textAlign: 'center',
            }}
          >
            <Typography variant="body2" color="text.secondary">
              No students found matching "{query}"
            </Typography>
          </Paper>
        )}
      </Box>
    </ClickAwayListener>
  );
};
