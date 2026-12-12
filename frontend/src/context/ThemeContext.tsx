import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createTheme, ThemeProvider, PaletteMode } from '@mui/material';

const STORAGE_KEY = 'rbg_theme_mode';

interface ThemeContextValue {
  mode: PaletteMode;
  isDark: boolean;
  toggleTheme: () => void;
  setMode: (mode: PaletteMode) => void;
}

const ThemeModeContext = createContext<ThemeContextValue | undefined>(undefined);

function getInitialMode(): PaletteMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export const ThemeModeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mode, setModeState] = useState<PaletteMode>(getInitialMode);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // Ignore storage errors
    }
    document.documentElement.setAttribute('data-theme', mode);
    document.documentElement.style.colorScheme = mode;
  }, [mode]);

  const toggleTheme = () => {
    setModeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  };

  const setMode = (nextMode: PaletteMode) => {
    setModeState(nextMode);
  };

  const theme = useMemo(() => {
    const dark = mode === 'dark';
    return createTheme({
      palette: {
        mode,
        primary: {
          main: dark ? '#3b82f6' : '#1e40af',
          light: dark ? '#60a5fa' : '#3b82f6',
          dark: dark ? '#2563eb' : '#1e3a8a',
        },
        secondary: {
          main: dark ? '#14b8a6' : '#0d9488',
        },
        background: {
          default: dark ? '#0b1120' : '#f8fafc',
          paper: dark ? '#111827' : '#ffffff',
        },
        text: {
          primary: dark ? '#f1f5f9' : '#0f172a',
          secondary: dark ? '#94a3b8' : '#64748b',
        },
        divider: dark ? '#1e293b' : '#e2e8f0',
      },
      typography: {
        fontFamily: '"Inter", "Helvetica", "Arial", sans-serif',
        h4: { fontWeight: 700 },
        h5: { fontWeight: 600 },
        h6: { fontWeight: 600 },
      },
      shape: {
        borderRadius: 8,
      },
      components: {
        MuiPaper: {
          styleOverrides: {
            root: {
              backgroundImage: 'none',
            },
          },
        },
        MuiCard: {
          styleOverrides: {
            root: {
              backgroundImage: 'none',
              ...(dark ? { borderColor: '#1e293b' } : {}),
            },
          },
        },
        MuiDialog: {
          styleOverrides: {
            paper: {
              backgroundImage: 'none',
              ...(dark ? { backgroundColor: '#111827', border: '1px solid #1e293b' } : {}),
            },
          },
        },
        MuiMenu: {
          styleOverrides: {
            paper: {
              backgroundImage: 'none',
              ...(dark ? { backgroundColor: '#111827', border: '1px solid #1e293b' } : {}),
            },
          },
        },
        MuiTableHead: {
          styleOverrides: {
            root: {
              ...(dark ? { backgroundColor: '#0f172a' } : {}),
            },
          },
        },
        MuiTableCell: {
          styleOverrides: {
            root: {
              borderBottomColor: dark ? '#1e293b' : '#e2e8f0',
            },
          },
        },
        MuiTableRow: {
          styleOverrides: {
            root: {
              ...(dark
                ? {
                    '&.MuiTableRow-hover:hover': {
                      backgroundColor: 'rgba(59, 130, 246, 0.08)',
                    },
                  }
                : {}),
            },
          },
        },
        MuiOutlinedInput: {
          styleOverrides: {
            root: {
              ...(dark
                ? {
                    '& .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#334155',
                    },
                    '&:hover .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#475569',
                    },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
                      borderColor: '#94a3b8',
                    },
                  }
                : {}),
            },
          },
        },
        MuiButton: {
          styleOverrides: {
            containedPrimary: {
              ...(dark
                ? {
                    backgroundColor: '#2563eb',
                    color: '#ffffff',
                    '&:hover': {
                      backgroundColor: '#1d4ed8',
                    },
                  }
                : {}),
            },
            outlinedPrimary: {
              ...(dark
                ? {
                    color: '#e2e8f0',
                    borderColor: '#334155',
                    '&:hover': {
                      borderColor: '#64748b',
                      backgroundColor: 'rgba(148, 163, 184, 0.08)',
                    },
                  }
                : {}),
            },
            textPrimary: {
              ...(dark
                ? {
                    color: '#e2e8f0',
                    '&:hover': {
                      backgroundColor: 'rgba(148, 163, 184, 0.08)',
                    },
                  }
                : {}),
            },
          },
        },
        MuiChip: {
          styleOverrides: {
            outlinedPrimary: {
              ...(dark
                ? {
                    color: '#cbd5e1',
                    borderColor: '#334155',
                  }
                : {}),
            },
          },
        },
        MuiTab: {
          styleOverrides: {
            root: {
              ...(dark
                ? {
                    color: '#94a3b8',
                    '&.Mui-selected': {
                      color: '#f8fafc',
                    },
                  }
                : {}),
            },
          },
        },
        MuiTabs: {
          styleOverrides: {
            indicator: {
              ...(dark
                ? {
                    backgroundColor: '#f8fafc',
                  }
                : {}),
            },
          },
        },
      },
    });
  }, [mode]);

  const value = useMemo(
    () => ({
      mode,
      isDark: mode === 'dark',
      toggleTheme,
      setMode,
    }),
    [mode]
  );

  return (
    <ThemeModeContext.Provider value={value}>
      <ThemeProvider theme={theme}>{children}</ThemeProvider>
    </ThemeModeContext.Provider>
  );
};

export const useThemeMode = (): ThemeContextValue => {
  const ctx = useContext(ThemeModeContext);
  if (!ctx) {
    throw new Error('useThemeMode must be used within ThemeModeProvider');
  }
  return ctx;
};

