import { useAuth } from './auth/AuthProvider';
import Login from './auth/Login';
import AccessDenied from './auth/AccessDenied';
import FestNavigation from './pages/FestNavigation';

export default function App() {
  const {
    session,
    authorized,
    passwordRecovery,
    loading: authLoading,
  } = useAuth();

  if (passwordRecovery) {
    return <Login passwordRecovery />;
  }

  if (authLoading) {
    return (
      <div className="auth-loading">
        Checking authorization...
      </div>
    );
  }

  if (!session) {
    return <Login />;
  }

  if (authorized === null) {
    return (
      <div className="auth-loading">
        Checking authorization...
      </div>
    );
  }

  if (authorized === false) {
    return <AccessDenied />;
  }

  return <FestNavigation />;
}
