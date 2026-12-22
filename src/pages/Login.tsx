// @ts-nocheck
import React, { useState } from "react";
import { LoadingOverlay } from "../components/LoadingOverlay";
import { ZorvixLogo } from "../components/ZorvixLogo";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import mcLoginBg from "../assets/images/mc_real_login_clean_1797943085334.jpg";
import "./Login.css";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { login } = useAuth();
  const { panelName, panelLogo, enableRegistration } = useSettings();
  const navigate = useNavigate();

  const displayName = panelName || "Zorvix Panel";

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");
    try {
      const res = await axios.post("/api/auth/login", { username, password });
      login(res.data.token, res.data.user);
      navigate("/");
    } catch (err: any) {
      setError(err.response?.data?.error || "Login failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="desert-wrapper">
      <img src={mcLoginBg} alt="" referrerPolicy="no-referrer" className="login-bg-image" />
      <div className="login-bg-overlay" />

      <div className="login-card">
        <div className="flex justify-center mb-4">
          {panelLogo ? (
            <img src={panelLogo} alt={displayName} referrerPolicy="no-referrer" className="w-11 h-11 rounded-xl object-contain" />
          ) : (
            <ZorvixLogo size={44} />
          )}
        </div>
        <h2 className="login-title">{displayName}</h2>
        <p className="login-subtitle">Sign in to manage your servers · v1</p>

        <form onSubmit={handleLogin} className="login-form">
          {error && <div className="login-error">{error}</div>}

          <div className="input-group">
            <i className="ri-user-line input-icon"></i>
            <input
              type="text"
              name="username"
              required
              placeholder="Username or Email"
              className="login-input"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          <div className="input-group">
            <i className="ri-lock-line input-icon"></i>
            <input
              type="password"
              name="password"
              required
              placeholder="Password"
              className="login-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <button type="submit" className="login-button" disabled={isLoading}>
            {isLoading ? "Signing in..." : "Continue"}
          </button>
        </form>

        {enableRegistration !== false && (
          <div className="mt-5 text-center text-sm text-zinc-300/80">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="text-purple-300 hover:text-purple-200 font-semibold underline">
              Register
            </Link>
          </div>
        )}
      </div>

      {isLoading && <LoadingOverlay message="Authenticating..." />}
    </div>
  );
}
