import type { RouteObject } from 'react-router';
import { RootLayout } from './components/RootLayout';
import { ACCOUNT_DATA_PATH } from './features/account/accountDataPaths';
import { ADMIN_INSPECTORS_PATH } from './features/admin/adminInspectorsPaths';
import { AGENDA_PATH } from './features/agenda/agendaPaths';
import { MY_APPOINTMENTS_PATH } from './features/appointments/appointmentsPaths';
import {
  CONFIRM_EMAIL_PATH,
  FORGOT_PASSWORD_PATH,
  NEW_PASSWORD_PATH,
} from './features/auth/accountLinkPaths';
import { REGISTER_PATH } from './features/auth/registeredState';
import { RequireAuth } from './features/auth/RequireAuth';
import { INSPECTOR_PROFILE_PATH } from './features/inspectors/inspectorProfilePaths';
import { reportPath, sendReportPath } from './features/reports/reportPaths';
import {
  LISTINGS_PATH,
  REQUEST_EVALUATION_SEGMENT,
} from './features/listings/listingsParams';
import {
  editListingPath,
  listingPhotosPath,
  MY_LISTINGS_PATH,
  NEW_LISTING_PATH,
} from './features/listings/myListingsPaths';
import { AccountDataPage } from './pages/AccountDataPage';
import { AdminInspectorsPage } from './pages/AdminInspectorsPage';
import { AgendaPage } from './pages/AgendaPage';
import { ConfirmEmailPage } from './pages/ConfirmEmailPage';
import { EditListingPage } from './pages/EditListingPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { HomePage } from './pages/HomePage';
import { InspectorProfilePage } from './pages/InspectorProfilePage';
import { ListingDetailPage } from './pages/ListingDetailPage';
import { ListingPhotosPage } from './pages/ListingPhotosPage';
import { ListingsPage } from './pages/ListingsPage';
import { LoginPage } from './pages/LoginPage';
import { MyAppointmentsPage } from './pages/MyAppointmentsPage';
import { MyListingsPage } from './pages/MyListingsPage';
import { NewListingPage } from './pages/NewListingPage';
import { NewPasswordPage } from './pages/NewPasswordPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';
import { ReportPage } from './pages/ReportPage';
import { RequestEvaluationPage } from './pages/RequestEvaluationPage';
import { SendReportPage } from './pages/SendReportPage';

export const routes: RouteObject[] = [
  {
    // Layout-raiz sem caminho: a rolagem de todas as rotas.
    element: <RootLayout />,
    children: [
      {
        // Rotas que exigem sessão.
        element: <RequireAuth />,
        children: [
          { path: '/', element: <HomePage /> },
          { path: ACCOUNT_DATA_PATH, element: <AccountDataPage /> },
          { path: MY_APPOINTMENTS_PATH, element: <MyAppointmentsPage /> },
          { path: AGENDA_PATH, element: <AgendaPage /> },
          { path: INSPECTOR_PROFILE_PATH, element: <InspectorProfilePage /> },
          { path: ADMIN_INSPECTORS_PATH, element: <AdminInspectorsPage /> },
          { path: MY_LISTINGS_PATH, element: <MyListingsPage /> },
          { path: NEW_LISTING_PATH, element: <NewListingPage /> },
          {
            path: editListingPath(':id'),
            element: <EditListingPage />,
          },
          { path: listingPhotosPath(':id'), element: <ListingPhotosPage /> },
          { path: sendReportPath(':id'), element: <SendReportPage /> },
          { path: reportPath(':id'), element: <ReportPage /> },
          {
            path: `${LISTINGS_PATH}/:id/${REQUEST_EVALUATION_SEGMENT}`,
            element: <RequestEvaluationPage />,
          },
        ],
      },
      // Públicas: qualquer pessoa vê os anúncios, com ou sem login.
      { path: LISTINGS_PATH, element: <ListingsPage /> },
      { path: `${LISTINGS_PATH}/:id`, element: <ListingDetailPage /> },
      { path: '/login', element: <LoginPage /> },
      { path: REGISTER_PATH, element: <RegisterPage /> },
      { path: CONFIRM_EMAIL_PATH, element: <ConfirmEmailPage /> },
      { path: FORGOT_PASSWORD_PATH, element: <ForgotPasswordPage /> },
      { path: NEW_PASSWORD_PATH, element: <NewPasswordPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
