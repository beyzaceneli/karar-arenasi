
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import './index.css';

import App from './App.tsx';
import AppRouter from './routes/AppRouter';

import {
  AuthProvider,
} from './features/auth/context/AuthProvider';

createRoot(
  document.getElementById('root')!
).render(
  <StrictMode>
    <AppRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </AppRouter>
  </StrictMode>
);
