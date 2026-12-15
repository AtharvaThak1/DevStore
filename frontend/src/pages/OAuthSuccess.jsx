import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { setToken } from "../api/client";
import { useAuthStore } from "../store/useAuthStore";
import LoadingScreen from "../components/LoadingScreen";

const OAuthSuccess = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const token = params.get("token");

    // strip the token from the address bar / history
    window.history.replaceState(null, "", window.location.pathname);

    if (!token) {
      navigate("/login?error=oauth_failed", { replace: true });
      return;
    }

    setToken(token);
    useAuthStore.setState({ loading: true });
    useAuthStore
      .getState()
      .fetchUser()
      .then(() => navigate("/", { replace: true }));
  }, [navigate]);

  return <LoadingScreen />;
};

export default OAuthSuccess;
