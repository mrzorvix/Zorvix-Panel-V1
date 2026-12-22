import React from "react";
import { UserPlus, Shield, Trash2, Key } from "lucide-react";

interface AdminControlsProps {
  user: any;
  users: any[];
  username: string;
  setUsername: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  password: string;
  setPassword: (v: string) => void;
  role: string;
  setRole: (v: string) => void;
  isCreatingUser: boolean;
  createUser: (e: React.FormEvent) => void;
  editingUserId: string | null;
  setEditingUserId: (id: string | null) => void;
  adminUserNewPassword: string;
  setAdminUserNewPassword: (v: string) => void;
  changeUserPassword: (id: string) => void;
  deleteUser: (id: string) => void;
  changeUserRole: (id: string, newRole: string) => void;
}

export default function AdminControls({
  user,
  users,
  username,
  setUsername,
  email,
  setEmail,
  password,
  setPassword,
  role,
  setRole,
  isCreatingUser,
  createUser,
  editingUserId,
  setEditingUserId,
  adminUserNewPassword,
  setAdminUserNewPassword,
  changeUserPassword,
  deleteUser,
  changeUserRole,
}: AdminControlsProps) {
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);
  return (
    <div className="bg-[#111015]/92 border border-white/[0.08] rounded-xl p-6 md:p-7">
      <h2 className="text-lg font-semibold mb-5 flex items-center text-white">
        <UserPlus className="mr-2.5 text-purple-400 w-5 h-5" /> User Management
      </h2>
      <div className="flex flex-col gap-7">
        {/* Create User Form */}
        <div>
          <h3 className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-3 pb-2 border-b border-white/[0.06]">
            Create New User
          </h3>
          <form onSubmit={createUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              type="text"
              placeholder="Username"
              className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
            />
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              placeholder="Email (optional)"
              className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
            />
            <input
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="Password"
              className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
            >
              <option value="user">User</option>
              {user?.role === "owner" && <option value="admin">Admin</option>}
            </select>
            <button
              disabled={isCreatingUser}
              type="submit"
              className="bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors flex items-center justify-center whitespace-nowrap cursor-pointer"
            >
              {isCreatingUser ? "Creating..." : "Create User"}
            </button>
          </form>
        </div>

        {/* User List */}
        <div>
          <h3 className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-3 pb-2 border-b border-white/[0.06]">
            Existing Users ({users.length})
          </h3>
          <div className="bg-[#0b0a0e] border border-white/[0.08] rounded-xl overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-white/[0.03] text-zinc-400 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3 font-medium">Username</th>
                  <th className="px-4 py-3 font-medium">Email</th>
                  <th className="px-4 py-3 font-medium">Role</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {users.map((u: any) => (
                  <tr key={u.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3 text-white font-medium">
                      <span className="inline-flex items-center gap-2">
                        {u.username}
                        {u.role === "owner" && <Shield size={13} className="text-amber-400" />}
                        {u.role === "admin" && <Shield size={13} className="text-purple-400" />}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-400 font-mono text-xs">{u.email || "—"}</td>
                    <td className="px-4 py-3 text-zinc-300 capitalize">{u.role}</td>
                    <td className="px-4 py-3 text-right">
                      {editingUserId === u.id ? (
                        <div className="flex items-center justify-end gap-2">
                          <input
                            type="password"
                            placeholder="New pass (8+)"
                            value={adminUserNewPassword}
                            onChange={(e) => setAdminUserNewPassword(e.target.value)}
                            className="bg-[#111015] border border-white/[0.12] focus:border-purple-500 rounded-lg px-2.5 py-1 text-xs w-32 text-white outline-none"
                          />
                          <button
                            onClick={() => changeUserPassword(u.id)}
                            className="bg-purple-600 hover:bg-purple-500 text-white text-xs px-2.5 py-1 rounded-lg cursor-pointer"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingUserId(null)}
                            className="bg-white/[0.05] hover:bg-white/[0.1] text-zinc-300 text-xs px-2.5 py-1 rounded-lg cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : confirmDeleteId === u.id ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <span className="text-xs text-rose-400 mr-1">Delete?</span>
                          <button
                            onClick={() => {
                              deleteUser(u.id);
                              setConfirmDeleteId(null);
                            }}
                            className="bg-rose-600 hover:bg-rose-500 text-white text-xs px-2 py-1 rounded-lg cursor-pointer"
                          >
                            Yes
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="bg-white/[0.06] text-zinc-300 text-xs px-2 py-1 rounded-lg cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          {user?.role === "owner" && u.role !== "owner" && (
                            <select
                              value={u.role}
                              onChange={(e) => changeUserRole(u.id, e.target.value)}
                              className="bg-[#111015] text-xs border border-white/[0.1] rounded-md px-2 py-1 text-zinc-200"
                            >
                              <option value="user">User</option>
                              <option value="admin">Admin</option>
                            </select>
                          )}
                          {u.role !== "owner" && (user?.role === "owner" || u.role !== "admin") && (
                            <button
                              onClick={() => {
                                setEditingUserId(u.id);
                                setConfirmDeleteId(null);
                              }}
                              className="p-1.5 text-purple-400 hover:bg-purple-500/15 rounded-lg transition-colors cursor-pointer"
                              title="Change Password"
                            >
                              <Key size={15} />
                            </button>
                          )}
                          {u.role !== "owner" && (user?.role === "owner" || u.role !== "admin") && (
                            <button
                              onClick={() => {
                                setConfirmDeleteId(u.id);
                                setEditingUserId(null);
                              }}
                              className="p-1.5 text-rose-400 hover:bg-rose-500/15 rounded-lg transition-colors cursor-pointer"
                              title="Delete User"
                            >
                              <Trash2 size={15} />
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
                {users.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-zinc-500 text-sm">
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
