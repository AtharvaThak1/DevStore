import React, { useEffect, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { API_BASE } from "../api/client";
import Card from "../components/Card";
import { useAuthStore } from "../store/useAuthStore";

const ERROR_MESSAGES = {
  email_exists:
    "That email is already linked to the other login provider. Sign in with the one you used first.",
  oauth_failed: "Sign-in did not complete. Please try again.",
};

// GitHub Icon
const GithubIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="24"
    height="24"
    fill="currentColor"
    aria-hidden="true"
  >
    <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.1c-3.1.68-3.76-1.32-3.76-1.32-.5-1.3-1.24-1.64-1.24-1.64-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 .1.77 2.1 3.4 1.57.1-.72.4-1.21.69-1.49-2.47-.28-5.07-1.24-5.07-5.5 0-1.22.44-2.21 1.15-2.99-.12-.28-.5-1.42.11-2.95 0 0 .94-.3 3.05 1.14a10.6 10.6 0 0 1 5.55 0c2.11-1.44 3.05-1.14 3.05-1.14.61 1.53.23 2.67.11 2.95.72.78 1.15 1.77 1.15 2.99 0 4.27-2.61 5.22-5.09 5.5.4.34.75 1.02.75 2.06v3.05c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
  </svg>
);

// Google Icon
const GoogleIcon = () => (
  <svg viewBox="0 0 48 48" width="24" height="24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.9 6-15Z"
    />
    <path
      fill="#34A853"
      d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 1.9-6.8 1.9-5.2 0-9.6-3.5-11.2-8.2H5.9v5.3A20 20 0 0 0 24 44Z"
    />
    <path
      fill="#FBBC05"
      d="M12.8 27.7a12 12 0 0 1 0-7.4V15H5.9a20 20 0 0 0 0 17.9l6.9-5.2Z"
    />
    <path
      fill="#EA4335"
      d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4a20 20 0 0 0-18.1 11l6.9 5.3c1.6-4.7 6-8.2 11.2-8.2Z"
    />
  </svg>
);

// Warning Icon
const WarningIcon = () => (
  <svg
    viewBox="0 0 24 24"
    width="22"
    height="22"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v5" />
    <path d="M12 16h.01" />
  </svg>
);

const Login = () => {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);
  const [redirecting, setRedirecting] = useState(null);
  const [searchParams] = useSearchParams();

  const errorMessage = ERROR_MESSAGES[searchParams.get("error")];

  useEffect(() => {
    const resetRedirect = () => setRedirecting(null);
    window.addEventListener("pageshow", resetRedirect);
    return () => window.removeEventListener("pageshow", resetRedirect);
  }, []);

  const handleOAuthLogin = (provider) => {
    if (redirecting) return;
    setRedirecting(provider);
    useAuthStore.setState({ loading: true });
    window.location.href = `${API_BASE}/auth/${provider}`;
  };

  if (loading && !redirecting) {
    return (
      <main className="min-h-screen w-full flex items-center justify-center bg-canvas text-secondary">
        Checking session...
      </main>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <main className="min-h-screen w-full flex items-center justify-center bg-canvas p-4">
      <Card w="w-full max-w-[515px]" p="p-8" gap="gap-5">
        {/* Heading */}
        <h1 className="text-[28px] font-semibold tracking-tight text-primary">
          Developer Sign In
        </h1>

        {/* Description */}
        <p className="text-[18px] leading-relaxed text-secondary">
          Accounts use GitHub or Google only. There is no email/password form
          and no register tab.
        </p>

        {/* Error Alert */}
        {errorMessage && (
          <div className="w-full flex items-center gap-3 rounded-xl border border-error-border bg-error-bg p-4 text-error">
            <div className="shrink-0">
              <WarningIcon />
            </div>

            <p className="text-base leading-snug">{errorMessage}</p>
          </div>
        )}

        {/* GitHub Login */}
        <button
          type="button"
          disabled={Boolean(redirecting)}
          onClick={() => handleOAuthLogin("github")}
          className="w-full h-[54px] flex items-center justify-center gap-3 rounded-xl bg-cta text-cta-ink text-lg font-medium transition-opacity hover:opacity-90 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <GithubIcon />
          {redirecting === "github"
            ? "Redirecting to GitHub..."
            : "Continue with GitHub"}
        </button>

        {/* Google Login */}
        <button
          type="button"
          disabled={Boolean(redirecting)}
          onClick={() => handleOAuthLogin("google")}
          className="w-full h-[54px] flex items-center justify-center gap-3 rounded-xl border border-strong bg-elevated text-primary text-lg font-medium transition-colors hover:bg-surface disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <GoogleIcon />
          {redirecting === "google"
            ? "Redirecting to Google..."
            : "Continue with Google"}
        </button>
      </Card>
    </main>
  );
};

export default Login;
