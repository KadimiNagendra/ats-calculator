import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Dashboard } from './pages/Dashboard';

const queryClient = new QueryClient();

const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: {
      main: '#818cf8',
      light: '#a5b4fc',
      dark: '#4f46e5',
    },
    secondary: {
      main: '#f472b6',
    },
    success: {
      main: '#34d399',
    },
    warning: {
      main: '#fbbf24',
    },
    error: {
      main: '#f87171',
    },
    background: {
      default: '#050508',
      paper: '#0d0e16',
    },
  },
  typography: {
    fontFamily: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'].join(','),
  },
  shape: {
    borderRadius: 20,
  },
  components: {
    MuiCard: {
      styleOverrides: {
        root: {
          border: '1px solid rgba(255,255,255,0.06)',
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
          background: 'rgba(13, 14, 22, 0.75)',
          backdropFilter: 'blur(28px)',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 14,
          textTransform: 'none',
          fontWeight: 700,
          boxShadow: 'none',
          '&:hover': {
            boxShadow: '0 8px 20px rgba(99, 102, 241, 0.25)',
          },
        },
      },
    },
    MuiTextField: {
      styleOverrides: {
        root: {
          '& .MuiOutlinedInput-root': {
            background: 'rgba(10, 11, 16, 0.6)',
            borderRadius: 14,
            border: '1px solid rgba(255, 255, 255, 0.04)',
            transition: 'all 200ms ease',
            '& fieldset': {
              border: 'none',
            },
            '&:hover fieldset': {
              border: 'none',
            },
            '&.Mui-focused fieldset': {
              border: 'none',
            },
            '&.Mui-focused': {
              border: '1px solid rgba(129, 140, 248, 0.45)',
              boxShadow: '0 0 15px rgba(129, 140, 248, 0.15)',
            },
          },
        },
      },
    },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Dashboard />} />
          </Routes>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
