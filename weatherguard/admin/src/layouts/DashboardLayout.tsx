
import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Sidebar from '../components/Sidebar';
import { Loader2 } from 'lucide-react';

export default function DashboardLayout() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0c1a2e' }}>
        <Loader2 className="animate-spin text-sky-400" size={32} />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="flex min-h-screen" style={{ background: '#0c1a2e' }}>
      <Sidebar />
      <main className="flex-1 ml-60 p-8 max-w-5xl">
        <Outlet />
      </main>
    </div>
  );
}
