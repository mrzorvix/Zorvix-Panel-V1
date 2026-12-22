// @ts-nocheck
import PageHeader from "../components/PageHeader";
import React, { useState, useEffect } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import {
  Search,
  Trash2,
  Edit2,
  Play,
  Square,
  RotateCw,
  PauseCircle,
  MoreVertical,
  ChevronRight,
  UserCheck,
  Plus,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { EngineIcon } from "../components/EngineIcon";

export default function AdminServers() {
  const { user } = useAuth();
  const [servers, setServers] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const [editingServer, setEditingServer] = useState<any>(null);
  const [ram, setRam] = useState("");
  const [cpu, setCpu] = useState("");
  const [disk, setDisk] = useState("");

  const [transferServer, setTransferServer] = useState<any>(null);
  const [targetOwnerSelect, setTargetOwnerSelect] = useState("");
  const [targetOwnerInput, setTargetOwnerInput] = useState("");

  const [suspendingServer, setSuspendingServer] = useState<any>(null);
  const [suspendDuration, setSuspendDuration] = useState("null");

  const [deletingServer, setDeletingServer] = useState<any>(null);

  const showNotice = (text: string, type: "success" | "error" = "success") => {
    setNotice({ text, type });
    setTimeout(() => setNotice(null), 3500);
  };

  const fetchData = async () => {
    try {
      const [serversRes, usersRes] = await Promise.all([
        axios.get("/api/servers"),
        axios.get("/api/system/users"),
      ]);
      setServers(Array.isArray(serversRes.data) ? serversRes.data : []);
      setUsers(Array.isArray(usersRes.data) ? usersRes.data : []);
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getOwnerLabel = (id: string) => {
    const u = users.find((u) => u.id === id);
    if (!u) return "Unknown";
    return u.email ? `${u.username} (${u.email})` : u.username;
  };

  const handlePower = async (server: any, action: "start" | "stop" | "restart") => {
    setBusyId(server.id);
    try {
      await axios.post(`/api/servers/${server.id}/${action}`);
      showNotice(`${server.name}: ${action} sent.`);
      await fetchData();
    } catch (err: any) {
      showNotice(err.response?.data?.error || `Failed to ${action} server`, "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateResources = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await axios.put(`/api/servers/${editingServer.id}/resources`, {
        ram: Number(ram),
        cpu: Number(cpu),
        disk: Number(disk),
      });
      setEditingServer(null);
      showNotice("Resources updated.");
      fetchData();
    } catch (err: any) {
      showNotice(err.response?.data?.error || "Failed to update resources", "error");
    }
  };

  const handleTransferOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    const owner = targetOwnerInput.trim() || targetOwnerSelect;
    if (!owner) return;
    try {
      const res = await axios.put(`/api/servers/${transferServer.id}/owner`, { owner });
      setTransferServer(null);
      setTargetOwnerInput("");
      showNotice(`Assigned ${transferServer.name} to ${res.data?.username || owner}.`);
      fetchData();
    } catch (err: any) {
      showNotice(err.response?.data?.error || "Failed to transfer server", "error");
    }
  };

  const handleUpdateSuspend = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const duration = suspendDuration === "null" ? null : suspendDuration;
      await axios.put(`/api/servers/${suspendingServer.id}/suspend`, {
        suspendDuration: duration,
      });
      setSuspendingServer(null);
      showNotice("Suspension updated.");
      fetchData();
    } catch (err: any) {
      showNotice(err.response?.data?.error || "Failed to update suspension", "error");
    }
  };

  const handleDelete = async () => {
    try {
      await axios.delete(`/api/servers/${deletingServer.id}`);
      setDeletingServer(null);
      showNotice("Server deleted.");
      fetchData();
    } catch (err: any) {
      showNotice(err.response?.data?.error || "Failed to delete server", "error");
    }
  };

  if (!user || (user.role !== "admin" && user.role !== "owner")) {
    return (
      <div className="w-full py-20 text-center text-zinc-400">
        Only administrators can view all servers.
      </div>
    );
  }

  const filteredServers = servers.filter((s) => {
    const q = searchTerm.toLowerCase();
    const ownerLabel = getOwnerLabel(s.owner).toLowerCase();
    return (
      (s.name || "").toLowerCase().includes(q) ||
      (s.id || "").toLowerCase().includes(q) ||
      ownerLabel.includes(q)
    );
  });

  return (
    <div className="w-full relative z-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <PageHeader title="All Instances" subtitle={`FLEET ADMINISTRATION · ${servers.length} TOTAL`} />
        <Link
          to="/servers/create"
          className="inline-flex items-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 px-4 py-2.5 text-sm font-medium text-white transition-colors shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Server</span>
        </Link>
      </div>

      {notice && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-sm flex items-center gap-2 ${
            notice.type === "success"
              ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
              : "bg-rose-500/10 border-rose-500/25 text-rose-300"
          }`}
        >
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      <div className="bg-[#111015]/90 border border-white/[0.08] rounded-xl px-4 py-3 flex items-center gap-3">
        <Search className="w-4 h-4 text-zinc-500" />
        <input
          type="text"
          placeholder="Search by server name, ID, owner username, or email..."
          className="bg-transparent outline-none flex-1 text-sm text-white placeholder:text-zinc-500"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3">
          {filteredServers.map((server) => {
            const online = server.status === "online";
            const busy = busyId === server.id;
            return (
              <div
                key={server.id}
                className="bg-[#111015]/92 border border-white/[0.08] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 bg-[#0b0a0e] rounded-xl flex items-center justify-center border border-white/[0.08] shrink-0">
                    <EngineIcon type={server.type || "paper"} size={28} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h3 className="font-semibold text-base text-white truncate">{server.name}</h3>
                      <span
                        className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                          online
                            ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                            : "bg-zinc-500/10 border-white/[0.1] text-zinc-400"
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${online ? "bg-emerald-400" : "bg-zinc-500"}`} />
                        {online ? "Online" : "Offline"}
                      </span>
                      {server.suspended && (
                        <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-rose-500/15 border border-rose-500/30 text-rose-300">
                          Suspended
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-zinc-400 mt-1 font-mono">
                      <span className="uppercase">{server.type} {server.version}</span>
                      <span>· {server.nodeName || "Node"}</span>
                      <span>· :{server.port}</span>
                      <span>· {server.ram} GB</span>
                      <span className="text-purple-300 font-sans">Owner: {getOwnerLabel(server.owner)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    disabled={busy || online || server.suspended}
                    onClick={() => handlePower(server, "start")}
                    className="p-2 rounded-lg bg-[#0b0a0e] hover:bg-emerald-500/15 border border-white/[0.08] text-emerald-400 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    title="Start"
                  >
                    <Play className="w-4 h-4" />
                  </button>
                  <button
                    disabled={busy || !online}
                    onClick={() => handlePower(server, "restart")}
                    className="p-2 rounded-lg bg-[#0b0a0e] hover:bg-amber-500/15 border border-white/[0.08] text-amber-300 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    title="Restart"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                  <button
                    disabled={busy || !online}
                    onClick={() => handlePower(server, "stop")}
                    className="p-2 rounded-lg bg-[#0b0a0e] hover:bg-rose-500/15 border border-white/[0.08] text-rose-400 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    title="Stop"
                  >
                    <Square className="w-4 h-4" />
                  </button>

                  <ActionMenu
                    server={server}
                    setEditingServer={setEditingServer}
                    setRam={setRam}
                    setCpu={setCpu}
                    setDisk={setDisk}
                    setTransferServer={(s: any) => {
                      setTransferServer(s);
                      setTargetOwnerSelect(s.owner || "");
                      setTargetOwnerInput("");
                    }}
                    setSuspendingServer={setSuspendingServer}
                    setSuspendDuration={setSuspendDuration}
                    setDeletingServer={setDeletingServer}
                  />

                  <Link
                    to={`/servers/${server.id}`}
                    className="flex items-center gap-1.5 px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg transition-colors text-xs font-medium"
                  >
                    <span>Manage</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
          {filteredServers.length === 0 && (
            <div className="bg-[#111015]/80 border border-white/[0.08] rounded-xl text-center py-12 text-sm text-zinc-400">
              No servers found.
            </div>
          )}
        </div>
      )}

      {/* Transfer Owner Modal */}
      <AnimatePresence>
        {transferServer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-[#111015] border border-white/[0.1] rounded-xl p-6 max-w-md w-full"
            >
              <h2 className="text-base font-semibold text-white mb-1">Assign / Transfer Server</h2>
              <p className="text-xs text-zinc-400 mb-5">
                Transfer <strong className="text-white">{transferServer.name}</strong> to another user.
              </p>
              <form onSubmit={handleTransferOwner} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">Pick Existing User</label>
                  <select
                    value={targetOwnerSelect}
                    onChange={(e) => {
                      setTargetOwnerSelect(e.target.value);
                      setTargetOwnerInput("");
                    }}
                    className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                  >
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.username}{u.email ? ` — ${u.email}` : ""} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1.5">Or Type Username / Email</label>
                  <input
                    type="text"
                    value={targetOwnerInput}
                    onChange={(e) => setTargetOwnerInput(e.target.value)}
                    placeholder="player123 or user@example.com"
                    className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setTransferServer(null)}
                    className="px-4 py-2 bg-white/[0.05] hover:bg-white/[0.1] rounded-lg text-sm text-zinc-300 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-sm font-medium text-white cursor-pointer"
                  >
                    Assign Owner
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Resources Modal */}
      <AnimatePresence>
        {editingServer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-[#111015] border border-white/[0.1] rounded-xl p-6 max-w-md w-full"
            >
              <h2 className="text-base font-semibold text-white mb-4">Edit Resources · {editingServer.name}</h2>
              <form onSubmit={handleUpdateResources} className="space-y-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">RAM (GB)</label>
                  <input type="number" value={ram} onChange={(e) => setRam(e.target.value)} required min="1" className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">CPU (%)</label>
                  <input type="number" value={cpu} onChange={(e) => setCpu(e.target.value)} required min="50" className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5" />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Disk (GB)</label>
                  <input type="number" value={disk} onChange={(e) => setDisk(e.target.value)} required min="1" className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5" />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setEditingServer(null)} className="px-4 py-2 bg-white/[0.05] rounded-lg text-sm text-zinc-300 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg text-sm font-medium text-white cursor-pointer">Save</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Suspend Modal */}
      <AnimatePresence>
        {suspendingServer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-[#111015] border border-white/[0.1] rounded-xl p-6 max-w-md w-full"
            >
              <h2 className="text-base font-semibold text-white mb-4">Suspension · {suspendingServer.name}</h2>
              <form onSubmit={handleUpdateSuspend} className="space-y-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Duration</label>
                  <select
                    value={suspendDuration}
                    onChange={(e) => setSuspendDuration(e.target.value)}
                    className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                  >
                    <option value="null">Active (Not Suspended)</option>
                    <option value="24_hours">24 Hours</option>
                    <option value="1_week">1 Week</option>
                    <option value="1_month">1 Month</option>
                    <option value="2_months">2 Months</option>
                    <option value="permanent">Permanent</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setSuspendingServer(null)} className="px-4 py-2 bg-white/[0.05] rounded-lg text-sm text-zinc-300 cursor-pointer">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg text-sm font-medium text-white cursor-pointer">Apply</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Modal */}
      <AnimatePresence>
        {deletingServer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="bg-[#111015] border border-rose-500/30 rounded-xl p-6 max-w-md w-full"
            >
              <h2 className="text-base font-semibold text-rose-400 mb-2">Delete Server?</h2>
              <p className="text-sm text-zinc-400 mb-6">
                Permanently delete <strong className="text-white">{deletingServer.name}</strong> and all its files? This cannot be undone.
              </p>
              <div className="flex justify-end gap-2">
                <button onClick={() => setDeletingServer(null)} className="px-4 py-2 bg-white/[0.05] rounded-lg text-sm text-zinc-300 cursor-pointer">Cancel</button>
                <button onClick={handleDelete} className="px-4 py-2 bg-rose-600 hover:bg-rose-500 rounded-lg text-sm font-medium text-white cursor-pointer">Delete</button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ActionMenu({
  server,
  setEditingServer,
  setRam,
  setCpu,
  setDisk,
  setTransferServer,
  setSuspendingServer,
  setSuspendDuration,
  setDeletingServer,
}: any) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handleClick = () => setOpen(false);
    if (open) document.addEventListener("click", handleClick);
    return () => document.removeEventListener("click", handleClick);
  }, [open]);

  return (
    <div className="relative" onClick={(e) => e.stopPropagation()}>
      <button
        onClick={() => setOpen(!open)}
        className="p-2 bg-[#0b0a0e] hover:bg-white/[0.08] text-zinc-300 rounded-lg transition-colors border border-white/[0.08] cursor-pointer"
      >
        <MoreVertical className="w-4 h-4" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.12 }}
            className="absolute right-0 mt-2 w-48 bg-[#16151c] border border-white/[0.1] rounded-xl shadow-2xl z-40 overflow-hidden py-1"
          >
            <button
              onClick={() => {
                setTransferServer(server);
                setOpen(false);
              }}
              className="flex w-full items-center px-3.5 py-2 text-xs text-zinc-200 hover:bg-white/[0.06] text-left cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5 mr-2.5 text-purple-400" />
              Assign / Transfer Owner
            </button>
            <button
              onClick={() => {
                setEditingServer(server);
                setRam(String(server.ram || 1));
                setCpu(String(server.cpu || 100));
                setDisk(String(server.disk || 10));
                setOpen(false);
              }}
              className="flex w-full items-center px-3.5 py-2 text-xs text-zinc-200 hover:bg-white/[0.06] text-left cursor-pointer"
            >
              <Edit2 className="w-3.5 h-3.5 mr-2.5 text-zinc-400" />
              Edit Resources
            </button>
            <button
              onClick={() => {
                setSuspendingServer(server);
                setSuspendDuration(server.suspendDuration || "null");
                setOpen(false);
              }}
              className="flex w-full items-center px-3.5 py-2 text-xs text-zinc-200 hover:bg-white/[0.06] text-left cursor-pointer"
            >
              <PauseCircle className="w-3.5 h-3.5 mr-2.5 text-amber-400" />
              {server.suspended ? "Manage Suspension" : "Suspend Server"}
            </button>
            <div className="h-px bg-white/[0.08] my-1 mx-2" />
            <button
              onClick={() => {
                setDeletingServer(server);
                setOpen(false);
              }}
              className="flex w-full items-center px-3.5 py-2 text-xs text-rose-400 hover:bg-rose-500/10 text-left cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5 mr-2.5" />
              Delete Server
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
