import type { RouteObject } from 'react-router';
import { RootLayout } from './components/RootLayout';
import { REGISTER_PATH } from './features/auth/registeredState';
import { RequireAuth } from './features/auth/RequireAuth';
import { LISTINGS_PATH } from './features/listings/listingsParams';
import { HomePage } from './pages/HomePage';
import { ListingDetailPage } from './pages/ListingDetailPage';
import { ListingsPage } from './pages/ListingsPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';

export const routes: RouteObject[] = [
  {
    // Layout-raiz sem caminho: a rolagem de todas as rotas.
    element: <RootLayout />,
    children: [
      {
        // Rotas que exigem sessão.
        element: <RequireAuth />,
        children: [{ path: '/', element: <HomePage /> }],
      },
      // Públicas: qualquer pessoa vê os anúncios, com ou sem login.
      { path: LISTINGS_PATH, element: <ListingsPage /> },
      { path: `${LISTINGS_PATH}/:id`, element: <ListingDetailPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: REGISTER_PATH, element: <RegisterPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
