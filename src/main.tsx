import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ConfigHubProvider, ProtectedRoute } from '@confighub/ui-react';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';

import { App } from './App';
import { appTheme } from './theme';
import './style.css';

const enableConfigHubAuth = import.meta.env.VITE_ENABLE_CONFIGHUB_AUTH === 'true';

const appBody = (
  <ThemeProvider theme={appTheme}>
    <CssBaseline />
    <BrowserRouter>
      <App authEnabled={enableConfigHubAuth} />
    </BrowserRouter>
  </ThemeProvider>
);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {enableConfigHubAuth ? (
      <ConfigHubProvider>
        <ProtectedRoute loadingFallback={<div>Checking ConfigHub session...</div>}>
          {appBody}
        </ProtectedRoute>
      </ConfigHubProvider>
    ) : (
      appBody
    )}
  </StrictMode>,
);
