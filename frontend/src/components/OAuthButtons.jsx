import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/api';
import { Button } from './ui/Button';
import { toast } from 'sonner';

const GoogleMark = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
    />
  </svg>
);

const LinkedInMark = () => (
  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0 fill-[#0A66C2]" aria-hidden="true">
    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  </svg>
);

const OAuthButtons = ({ role = 'student', mode = 'signin' }) => {
  const { googleLogin } = useAuth();
  const navigate = useNavigate();
  const googleContainerRef = useRef(null);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [linkedinBusy, setLinkedinBusy] = useState(false);

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const actionLabel = mode === 'signup' ? 'Sign up' : 'Continue';

  const navigateByRole = (userRole) => {
    if (userRole === 'evaluator') navigate('/evaluator/dashboard');
    else if (userRole === 'admin') navigate('/admin/dashboard');
    else navigate('/dashboard');
  };

  useEffect(() => {
    if (!googleClientId) return undefined;

    const handleGoogleCredential = async (response) => {
      setGoogleBusy(true);
      try {
        const result = await googleLogin(response.credential, role);
        toast.success('Authenticated with Google');
        navigateByRole(result.role);
      } catch (err) {
        toast.error(err.response?.data?.message || 'Google authentication failed');
      } finally {
        setGoogleBusy(false);
      }
    };

    const initGoogleButton = () => {
      if (!window.google?.accounts?.id || !googleContainerRef.current) return;
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: handleGoogleCredential,
      });
      googleContainerRef.current.innerHTML = '';
      window.google.accounts.id.renderButton(googleContainerRef.current, {
        theme: 'outline',
        size: 'large',
        width: googleContainerRef.current.offsetWidth || 320,
        text: mode === 'signup' ? 'signup_with' : 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      initGoogleButton();
      return undefined;
    }

    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript) {
      existingScript.addEventListener('load', initGoogleButton);
      return () => existingScript.removeEventListener('load', initGoogleButton);
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.addEventListener('load', initGoogleButton);
    document.head.appendChild(script);
    return () => script.removeEventListener('load', initGoogleButton);
  }, [googleClientId, googleLogin, mode, role]);

  const handleFallbackGoogleClick = () => {
    toast.error('Google OAuth requires VITE_GOOGLE_CLIENT_ID and GOOGLE_CLIENT_ID in your .env files.');
  };

  const handleLinkedInClick = async () => {
    try {
      setLinkedinBusy(true);
      const redirectUri = `${window.location.origin}/auth/linkedin/callback`;
      const { url } = await authService.getLinkedInUrl(role, redirectUri);
      if (url) {
        window.location.href = url;
      }
    } catch (err) {
      toast.error(
        err.response?.data?.message ||
          'LinkedIn OAuth requires LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET in backend/.env.'
      );
      setLinkedinBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-border" />
        <span className="px-3 text-xs text-muted-foreground shrink-0">or continue with</span>
        <div className="flex-grow border-t border-border" />
      </div>

      <div className="space-y-2.5">
        {googleClientId ? (
          <div
            ref={googleContainerRef}
            className="w-full min-h-[44px] flex justify-center"
            aria-busy={googleBusy}
          />
        ) : (
          <Button
            type="button"
            variant="outline"
            className="w-full"
            onClick={handleFallbackGoogleClick}
            icon={<GoogleMark />}
          >
            {actionLabel} with Google
          </Button>
        )}

        <Button
          type="button"
          variant="outline"
          className="w-full"
          loading={linkedinBusy}
          onClick={handleLinkedInClick}
          icon={<LinkedInMark />}
        >
          {linkedinBusy ? 'Connecting to LinkedIn…' : `${actionLabel} with LinkedIn`}
        </Button>
      </div>
    </div>
  );
};

export default OAuthButtons;

