import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import 'katex/dist/katex.min.css';
import './styles/tokens.css';
import './styles/global.css';
import './styles/ui.css';
import { PreferencesProvider } from './app/preferences';
import { router } from './app/router';
import { ServicesProvider } from './services/ServicesProvider';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PreferencesProvider>
      <ServicesProvider>
        <RouterProvider router={router} />
      </ServicesProvider>
    </PreferencesProvider>
  </StrictMode>,
);
