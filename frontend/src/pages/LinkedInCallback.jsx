import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { WorkMarkPageLoader } from '../components/WorkMarkLoader';
import { toast } from 'sonner';

const LinkedInCallback = () => {
  const { linkedinLogin } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const exchangedCodeRef = useRef(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('code');
    const state = params.get('state');
    const oauthError = params.get('error_description') || params.get('error');

    if (oauthError) {
      setError(oauthError);
      return;
    }

    if (!code) {
      setError('Missing LinkedIn authorization code.');
      return;
    }

    // Prevent React 18 StrictMode double-effect from exchanging a single-use code twice
    if (exchangedCodeRef.current === code) {
      return;
    }
    exchangedCodeRef.current = code;

    const completeAuth = async () => {
      try {
        const redirectUri = `${window.location.origin}/auth/linkedin/callback`;
        const result = await linkedinLogin(code, state, redirectUri);
        toast.success('Authenticated with LinkedIn');
        if (result.role === 'evaluator') navigate('/evaluator/dashboard', { replace: true });
        else if (result.role === 'admin') navigate('/admin/dashboard', { replace: true });
        else navigate('/dashboard', { replace: true });
      } catch (err) {
        setError(err.response?.data?.message || 'LinkedIn authentication failed.');
      }
    };

    completeAuth();
  }, [linkedinLogin, navigate]);

  if (error) {
    return (
      <div className="max-w-md mx-auto px-4 py-20">
        <Card className="p-6 text-center space-y-4">
          <h1 className="text-xl font-bold font-display text-foreground">LinkedIn sign-in failed</h1>
          <p className="text-sm text-[#B42318] dark:text-[#F87171]">{error}</p>
          <Link to="/login" className="inline-block">
            <Button variant="outline">Back to Sign In</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <WorkMarkPageLoader
      showWordmark
      label="Completing LinkedIn authentication…"
    />
  );
};

export default LinkedInCallback;

