import { ThemeProvider } from '@/context/ThemeContext';
import { AuthProvider } from '@/context/AuthContext';
import { DataProvider } from '@/context/DataContext';
import { UniversityConfigProvider } from '@/context/UniversityConfigContext';
import { LandingPage } from '@/components/pages/LandingPage';
import { DashboardPage } from '@/components/pages/DashboardPage';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { ErrorBoundary } from '@/components/ErrorBoundary';

function AppContent() {
  return (
    <ProtectedRoute fallback={<LandingPage />}>
      <DashboardPage />
    </ProtectedRoute>
  );
}

export function App() {
  return (
    // Outermost boundary: catches provider-level failures too.
    <ErrorBoundary area="app-root">
      <ThemeProvider>
        <UniversityConfigProvider>
          <AuthProvider>
            <DataProvider>
              <AppContent />
            </DataProvider>
          </AuthProvider>
        </UniversityConfigProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
