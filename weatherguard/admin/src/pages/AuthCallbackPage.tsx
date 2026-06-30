import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { CloudLightning, Loader2 } from 'lucide-react';

export default function AuthCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { refresh } = useAuth();

  useEffect(() => {
    const token = params.get('token');
    if (token) {
      localStorage.setItem('wg_token', token);
      refresh().then(() => {
        navigate('/dashboard', { replace: true });
      });
    } else {
      navigate('/login', { replace: true });
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col items-center justify-center"
         style={{ background: '#0c1a2e' }}>
      <CloudLightning size={40} style={{ color: '#38bdf8' }} className="mb-4" />
      <Loader2 size={24} className="animate-spin text-slate-400" />
      <p className="text-slate-400 mt-3 text-sm">Signing you in…</p>
    </div>
  );
}
