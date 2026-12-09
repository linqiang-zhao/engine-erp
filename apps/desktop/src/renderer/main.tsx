import React from 'react';
import ReactDOM from 'react-dom/client';
import { StyledEngineProvider, ThemeProvider, createTheme } from '@mui/material/styles';
import App from './App';
import './index.css';

const theme = createTheme({
  palette: {
    primary: { main: '#2563eb' },
    error: { main: '#e11d48' }
  },
  typography: {
    fontFamily: '"Source Han Sans SC", "Noto Sans SC", system-ui, sans-serif'
  },
  shape: { borderRadius: 12 }
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <StyledEngineProvider injectFirst>
      <ThemeProvider theme={theme}>
        <App />
      </ThemeProvider>
    </StyledEngineProvider>
  </React.StrictMode>
);
