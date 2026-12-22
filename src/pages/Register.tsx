// @ts-nocheck
import React, { useState } from "react";
import { LoadingOverlay } from "../components/LoadingOverlay";
import { ZorvixLogo } from "../components/ZorvixLogo";
import { useSettings } from "../context/SettingsContext";
import { useNavigate, Link } from "react-router-dom";
import { ArrowRight, Lock, Mail, User } from "lucide-react";
import axios from "axios";
import mcCherryHero from "../assets/images/mc_real_hero_1797943069125.jpg";

export default function Register() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const { panelName, panelLogo, enableRegistration } = useSettings();
  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (enableRegistration === false) {
      setError("User registration is currently disabled by administrator.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setIsLoading(true);
    try {
      await axios.post("/api/auth/register", { username, email, password, confirmPassword });
      setSuccess("Account created successfully! Redirecting to sign in...");
      setTimeout(() => navigate("/login"), 1500);
    } catch (err: any) {
      setError(err.response?.data?.error || "Registration failed.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-[#0b0a0e] text-foreground selection:bg-purple-600/30">
      <div className="hidden lg:flex w-1/2 relative overflow-hidden items-end border-r border-white/[0.08]">
        <img
          src={mcCherryHero}
          alt="Minecraft cherry grove watchtower"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0a0e] via-[#0b0a0e]/45 to-[#0b0a0e]/20" />

        <div className="relative z-10 max-w-lg p-12 text-left">
          <h2 className="text-3xl font-bold mb-3 leading-tight text-white">
            Your worlds, one panel.
          </h2>
          <p className="text-sm text-zinc-200 mb-5 leading-relaxed">
            Create an account to access servers assigned to you inside {panelName || "Zorvix Panel"}.
          </p>
          <div className="flex items-center gap-2 text-xs text-zinc-300">
            <span>Console</span>
            <span aria-hidden="true">·</span>
            <span>Files &amp; Backups</span>
            <span aria-hidden="true">·</span>
            <span>Mods &amp; Plugins</span>
          </div>
        </div>
      </div>

      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 sm:p-12 lg:p-20 relative z-10">
        <div className="w-full max-w-sm mx-auto">
          <div className="flex items-center gap-3 mb-9">
            {panelLogo ? (
              <img src={panelLogo} alt="Logo" className="w-10 h-10 rounded-xl object-cover" />
            ) : (
              <ZorvixLogo size={40} />
            )}
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">{panelName || "Zorvix Panel"}</h1>
              <p className="text-xs text-purple-300/75 font-mono">v1</p>
            </div>
          </div>

          <div className="mb-7">
            <h2 className="text-3xl font-bold tracking-tight mb-2 text-white">Create account</h2>
            <p className="text-muted-foreground text-sm">Sign up with a username and email.</p>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">
            {enableRegistration === false && (
              <div className="p-3 bg-purple-600/15 border border-purple-500/30 text-purple-200 text-sm rounded-xl">
                User registration is currently disabled by administrator.
              </div>
            )}
            {error && (
              <div className="p-3 bg-rose-500/15 border border-rose-500/30 text-rose-200 text-sm rounded-xl">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 text-sm rounded-xl">
                {success}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-zinc-200">Username</label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-300/70 w-4 h-4" />
                <input
                  type="text"
                  name="username"
                  required
                  placeholder="Choose a username"
                  className="w-full bg-[#100c18] border border-purple-500/25 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl py-3 pl-10 pr-4 outline-none transition-all text-white"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-zinc-200">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-300/70 w-4 h-4" />
                <input
                  type="email"
                  name="email"
                  placeholder="you@example.com"
                  className="w-full bg-[#100c18] border border-purple-500/25 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl py-3 pl-10 pr-4 outline-none transition-all text-white"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-zinc-200">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-300/70 w-4 h-4" />
                <input
                  type="password"
                  name="password"
                  required
                  placeholder="••••••••"
                  className="w-full bg-[#100c18] border border-purple-500/25 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl py-3 pl-10 pr-4 outline-none transition-all text-white"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-sm font-medium text-zinc-200">Confirm Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-purple-300/70 w-4 h-4" />
                <input
                  type="password"
                  name="confirmPassword"
                  required
                  placeholder="••••••••"
                  className="w-full bg-[#100c18] border border-purple-500/25 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-xl py-3 pl-10 pr-4 outline-none transition-all text-white"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading || !!success || enableRegistration === false}
              className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-500 text-white py-3 px-4 rounded-xl font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed mt-2 cursor-pointer"
            >
              {isLoading ? "Creating account..." : "Create account"}
              {!isLoading && <ArrowRight size={18} />}
            </button>
          </form>

          <div className="mt-7 text-center">
            <p className="text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link to="/login" className="text-purple-400 hover:text-purple-300 font-medium transition-colors">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>

      {isLoading && <LoadingOverlay message="Processing..." />}
    </div>
  );
}
