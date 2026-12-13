import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useSearchParams } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';

// Import Layout, Providers & Route Guard
import MainLayout from './components/layout/MainLayout';
import ProtectedRoute from './components/common/ProtectedRoute';
import { SidebarProvider } from './components/context/SidebarContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { JobProvider } from './context/JobContext';
import { ValidationJobProvider } from './context/ValidationJobContext';
import { ThemeProvider } from './context/ThemeContext';
import { NotificationProvider } from './context/NotificationContext';
import { NotesProvider } from './context/NotesContext';
import { SettingsProvider } from './context/SettingsContext';
import ErrorBoundary from './components/common/ErrorBoundary';

// Lazy-Loaded Pages for Optimal Bundle Splitting & Instant First Contentful Paint
const ExecutiveOverviewPage = lazy(() => import('./pages/ExecutiveOverviewPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const UploadBordero = lazy(() => import('./pages/UploadBordero'));
const FormFire = lazy(() => import('./pages/form/FormFire'));
const FormKredit = lazy(() => import('./pages/form/FormKredit'));
const ValidasiBordero = lazy(() => import('./pages/ValidasiBordero'));
const SoaMissingDashboard = lazy(() => import('./pages/SoaMissingDashboard'));
const LpcDashboard = lazy(() => import('./pages/LpcDashboard'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const SubmissionChecklist = lazy(() => import('./pages/SubmissionChecklist'));
const MasterMapping = lazy(() => import('./pages/MasterMapping'));
const FormIpr = lazy(() => import('./pages/FormIpr'));
const UserGuide = lazy(() => import('./pages/UserGuide'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
import IndoreLoader from './components/common/IndoreLoader';
import { PageShellSkeleton } from './components/ui/Skeleton';
const UserManagement = lazy(() => import('./pages/UserManagement'));

function PageLoadingFallback({ message = 'Memuat halaman...', fullScreen = false }) {
  if (fullScreen) {
    return <IndoreLoader fullScreen message={message} />;
  }
  return <PageShellSkeleton />;
}

/**
 * Root route director (/):
 * - Authenticated users proceed directly to /analytics (Monitoring Data).
 * - Unauthenticated users route to /login.
 */
function RootRoute() {
  const { isAuthenticated, loading } = useAuth();
  const [searchParams] = useSearchParams();
  if (loading) return <PageLoadingFallback fullScreen message="Memuat workspace..." />;
  if (searchParams.has('token')) {
    return <Navigate to={`/login?${searchParams.toString()}`} replace />;
  }
  return <Navigate to={isAuthenticated ? '/analytics' : '/login'} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <ThemeProvider>
          <AuthProvider>
            <NotificationProvider>
              <NotesProvider>
                <SettingsProvider>
                  <JobProvider>
                    <ValidationJobProvider>
                      <SidebarProvider>
                        <Suspense fallback={<PageLoadingFallback />}>
                          <Routes>
                            {/* Standalone Login Route */}
                            <Route path="/login" element={<LoginPage />} />

                            {/* Root Entrance Redirect */}
                            <Route path="/" element={<RootRoute />} />

                            {/* Protected Application Routes inside MainLayout */}
                            <Route element={<ProtectedRoute />}>
                              <Route element={<MainLayout />}>
                                <Route path="/overview" element={<Navigate to="/overview/summary-2" replace />} />
                                <Route path="/overview/summary-1" element={<ExecutiveOverviewPage variant="summary-1" />} />
                                <Route path="/overview/summary-2" element={<ExecutiveOverviewPage variant="summary-2" />} />
                                <Route path="/dashboard" element={<></>} />
                                <Route path="/analytics" element={<AnalyticsPage />} />
                                <Route path="/upload" element={<UploadBordero />} />
                                <Route path="/upload-bordero" element={<UploadBordero />} />
                                <Route path="/form/form-fire" element={<FormFire />} />
                                <Route path="/form/form-kredit" element={<FormKredit />} />
                                <Route path="/validasi-bordero" element={<ValidasiBordero />} />
                                <Route path="/soa-missing" element={<SoaMissingDashboard />} />
                                <Route path="/lpc-monitoring" element={<LpcDashboard />} />
                                <Route path="/history" element={<HistoryPage />} />
                                <Route path="/submission-matrix" element={<SubmissionChecklist />} />
                                <Route path="/master-mapping" element={<MasterMapping />} />
                                <Route path="/users" element={<UserManagement />} />
                                <Route path="/form-ipr" element={<FormIpr />} />
                                <Route path="/compare-ipr-excel" element={<Navigate to="/form-ipr" replace />} />
                                <Route path="/user-guide" element={<UserGuide />} />
                              </Route>
                            </Route>

                            {/* Unrecognized Route Fallback */}
                            <Route path="*" element={<Navigate to="/" replace />} />
                          </Routes>
                        </Suspense>
                      </SidebarProvider>
                    </ValidationJobProvider>
                  </JobProvider>
                </SettingsProvider>
              </NotesProvider>
            </NotificationProvider>
          </AuthProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
