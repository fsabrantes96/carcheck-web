import type { RouteObject } from 'react-router';
import { REGISTER_PATH } from './features/auth/registeredState';
import { RequireAuth } from './features/auth/RequireAuth';
import { HomePage } from './pages/HomePage';
import { ListingsPage } from './pages/ListingsPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';

export const routes: RouteObject[] = [
  {
    // Rotas que exigem sessão.
    element: <RequireAuth />,
    children: [{ path: '/', element: <HomePage /> }],
  },
  // Pública: qualquer pessoa vê os anúncios, com ou sem login.
  { path: '/anuncios', element: <ListingsPage /> },
  { path: '/login', element: <LoginPage /> },
  { path: REGISTER_PATH, element: <RegisterPage /> },
  { path: '*', element: <NotFoundPage /> },
];
