// @ts-nocheck
import React, { useState } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import PageHeader from "../components/PageHeader";
import { Shield, User, CheckCircle2, AlertCircle } from "lucide-react";
import { LoadingOverlay } from "../components/LoadingOverlay";

export default function AccountPage(): React.ReactElement {
  const { user, logout, updateUser } = useAuth();

  const [newCustomUsername, setNewCustomUsername] = useState(user?.username || "");
  const [isChangingUsername, setIsChangingUsername] = useState(false);
  const [usernameMsg, setUsernameMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const handleChangeUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomUsername || newCustomUsername.trim().length < 3) {
      setUsernameMsg({ text: "Username must be at least 3 characters", type: "error" });
      return;
    }
    setIsChangingUsername(true);
    setUsernameMsg(null);
    try {
      const res = await axios.put("/api/auth/username", { newUsername: newCustomUsername.trim() });
      if (updateUser) updateUser({ username: res.data.username });
      setUsernameMsg({ text: "Username updated.", type: "success" });
    } catch (err: any) {
      setUsernameMsg({ text: err.response?.data?.error || "Failed to update username", type: "error" });
    } finally {
      setIsChangingUsername(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword.length < 8) {
      setPasswordMsg({ text: "Password must be at least 8 characters.", type: "error" });
      return;
    }
    setIsChangingPassword(true);
    try {
      await axios.put("/api/auth/password", { oldPassword, newPassword });
      setOldPassword("");
      setNewPassword("");
      setPasswordMsg({ text: "Password updated. Signing out...", type: "success" });
      setTimeout(() => logout(), 1200);
    } catch (err: any) {
      setPasswordMsg({ text: err.response?.data?.error || "Error changing password", type: "error" });
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="w-full relative z-10 flex flex-col">
      <PageHeader title="Account" subtitle="PREFERENCES" />

      <div className="mx-auto max-w-3xl space-y-6 pb-12 mt-6 w-full">
        <section className="bg-[#111015]/92 border border-white/[0.08] rounded-xl p-6 md:p-7 space-y-6">
          <h2 className="text-lg font-semibold flex items-center text-white">
            <User className="mr-2.5 text-purple-400 w-5 h-5" /> Profile
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#0b0a0e] border border-white/[0.07] p-4 rounded-lg">
              <p className="text-xs text-zinc-500 mb-1">Username</p>
              <p className="text-sm font-semibold text-white truncate">{user?.username}</p>
            </div>
            <div className="bg-[#0b0a0e] border border-white/[0.07] p-4 rounded-lg">
              <p className="text-xs text-zinc-500 mb-1">Email</p>
              <p className="text-sm font-mono text-zinc-300 truncate">{user?.email || "—"}</p>
            </div>
            <div className="bg-[#0b0a0e] border border-white/[0.07] p-4 rounded-lg">
              <p className="text-xs text-zinc-500 mb-1">Role</p>
              <p className="text-sm font-semibold text-white capitalize flex items-center gap-1.5">
                {user?.role}
                {(user?.role === "admin" || user?.role === "owner") && (
                  <Shield size={13} className={user?.role === "owner" ? "text-amber-400" : "text-purple-400"} />
                )}
              </p>
            </div>
          </div>

          <form onSubmit={handleChangeUsername} className="border-t border-white/[0.07] pt-5 space-y-3 max-w-md">
            <h3 className="text-sm font-semibold text-white">Update Username</h3>
            {usernameMsg && (
              <div
                className={`p-3 rounded-lg flex items-center gap-2 text-xs ${
                  usernameMsg.type === "success"
                    ? "bg-emerald-500/10 border border-emerald-500/25 text-emerald-300"
                    : "bg-rose-500/10 border border-rose-500/25 text-rose-300"
                }`}
              >
                {usernameMsg.type === "success" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                <span>{usernameMsg.text}</span>
              </div>
            )}
            <div className="flex gap-2.5">
              <input
                required
                minLength={3}
                value={newCustomUsername}
                onChange={(e) => setNewCustomUsername(e.target.value)}
                type="text"
                placeholder="New username"
                className="flex-1 !rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
              />
              <button
                type="submit"
                disabled={isChangingUsername || newCustomUsername.trim() === user?.username}
                className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg cursor-pointer"
              >
                {isChangingUsername ? "Saving..." : "Save"}
              </button>
            </div>
          </form>

          <form onSubmit={handleChangePassword} className="border-t border-white/[0.07] pt-5 space-y-3 max-w-md">
            <h3 className="text-sm font-semibold text-white">Change Password</h3>
            {passwordMsg && (
              <div
                className={`p-3 rounded-lg flex items-center gap-2 text-xs ${
                  passwordMsg.type === "success"
                    ? "bg-emerald-500/10 border border-emerald-500/25 text-emerald-300"
                    : "bg-rose-500/10 border border-rose-500/25 text-rose-300"
                }`}
              >
                {passwordMsg.type === "success" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                <span>{passwordMsg.text}</span>
              </div>
            )}
            <input
              required
              value={oldPassword}
              onChange={(e) => setOldPassword(e.target.value)}
              type="password"
              placeholder="Current password"
              className="w-full !rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
            />
            <div className="flex gap-2.5">
              <input
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                type="password"
                placeholder="New password (min 8 chars)"
                className="flex-1 !rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
              />
              <button
                type="submit"
                disabled={isChangingPassword}
                className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg cursor-pointer"
              >
                {isChangingPassword ? "Updating..." : "Update"}
              </button>
            </div>
          </form>
        </section>
      </div>

      {(isChangingUsername || isChangingPassword) && <LoadingOverlay />}
    </div>
  );
}
