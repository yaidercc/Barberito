import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { AppProviders } from '@/app/providers';
import { routes } from '@/app/router';
import { UpdateNotice } from '@/app/UpdateNotice';
import '@/styles/index.css';

const root = document.getElementById('root');
if (!root) throw new Error('No se encontró el elemento #root en index.html');

const router = createBrowserRouter(routes);

createRoot(root).render(
  <StrictMode>
    <AppProviders>
      <RouterProvider router={router} />
      <UpdateNotice />
    </AppProviders>
  </StrictMode>,
);
