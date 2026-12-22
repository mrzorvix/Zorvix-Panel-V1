import React, { useState, useEffect, useCallback } from "react";
import {
  Plus,
  X,
  Copy,
  Check,
  Terminal,
  Trash2,
  Cpu,
  HardDrive,
  MemoryStick,
  Clock,
  RefreshCw,
  Server,
  Globe,
  AlertCircle,
} from "lucide-react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";

interface NodeItem {
  id: string;
  name: string;
  hostname?: string;
  ip?: string;
  port: number;
  location?: string;
  memory: number;
  disk: number;
  connected: boolean;
  status: "online" | "pending" | "offline";
  lastSeen: string | null;
  createdAt: string | null;
  cpuUsage: number;
  cores: number;
  ramTotal: number;
  ramUsed: number;
  diskTotal: number;
  diskUsed: number;
  uptime: number;
  platform?: string;
  dockerAvailable?: boolean;
  serverCount: number;
  connectCommand?: string;
}

function formatBytes(bytes: number) {
  if (!bytes || bytes <= 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(sizes.length - 1, Math.floor(Math.log(bytes) / Math.log(k)));
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
}

function formatUptime(seconds: number) {
  if (!seconds || seconds <= 0) return "—";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d}d ${h}h`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

function formatRelative(iso: string | null) {
  if (!iso) return "Never";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 10) return "Just now";
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export default function Nodes() {
  const { user } = useAuth();
  const isAdmin = user?.role === "admin" || user?.role === "owner";

  const [nodes, setNodes] = useState<NodeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [connectTarget, setConnectTarget] = useState<{
    id: string;
    name: string;
    command: string;
    port: number;
    status: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: "",
    hostname: "",
    port: 6768,
    memory: 8192,
    disk: 50000,
    location: "Default",
  });

  const fetchNodes = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await axios.get<NodeItem[]>("/api/nodes");
      const list = Array.isArray(res.data) ? res.data : [];
      setNodes(list);
      setError("");

      // Live-update status if connect modal is open
      setConnectTarget((prev) => {
        if (!prev) return prev;
        const match = list.find((n) => n.id === prev.id);
        return match ? { ...prev, status: match.status } : prev;
      });
    } catch (err: any) {
      if (!silent) setError(err.response?.data?.error || "Failed to load nodes");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNodes(false);
    const interval = setInterval(() => fetchNodes(true), 5000);
    return () => clearInterval(interval);
  }, [fetchNodes]);

  const handleCreateNode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setCreating(true);
    try {
      const res = await axios.post("/api/nodes", formData);
      const created: NodeItem = res.data.node;
      const cmd: string = res.data.connectCommand || created.connectCommand || "";
      setIsCreateOpen(false);
      setFormData({
        name: "",
        hostname: "",
        port: 6768,
        memory: 8192,
        disk: 50000,
        location: "Default",
      });
      await fetchNodes(true);
      setConnectTarget({
        id: created.id,
        name: created.name,
        command: cmd,
        port: created.port,
        status: created.status,
      });
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to create node");
    } finally {
      setCreating(false);
    }
  };

  const openConnectModal = async (node: NodeItem) => {
    if (node.connectCommand) {
      setConnectTarget({
        id: node.id,
        name: node.name,
        command: node.connectCommand,
        port: node.port,
        status: node.status,
      });
      return;
    }
    try {
      const res = await axios.get(`/api/nodes/${node.id}/connect-command`);
      setConnectTarget({
        id: node.id,
        name: node.name,
        command: res.data.connectCommand,
        port: res.data.port,
        status: res.data.status,
      });
    } catch (err: any) {
      setError(err.response?.data?.error || "Could not fetch connect command");
    }
  };

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  };

  const handleDeleteNode = async (node: NodeItem) => {
    setError("");
    setDeletingId(node.id);
    try {
      await axios.delete(`/api/nodes/${node.id}`);
      await fetchNodes(true);
    } catch (err: any) {
      setError(err.response?.data?.error || "Failed to delete node");
    } finally {
      setDeletingId(null);
    }
  };

  const onlineCount = nodes.filter((n) => n.status === "online").length;

  return (
    <div className="space-y-6 text-white">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Nodes</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Add unlimited Ubuntu VPS nodes — each node gets its own 1-click connect command.
            {nodes.length > 0 && (
              <span className="ml-2 font-mono text-xs text-zinc-300 tabular-nums">
                ({onlineCount}/{nodes.length} online)
              </span>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => fetchNodes(false)}
            className="p-2.5 rounded-lg bg-[#111015] border border-white/[0.08] text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
            title="Refresh nodes"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          {isAdmin && (
            <button
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 px-4 py-2.5 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Create Node</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 px-4 py-3 text-sm text-rose-200 flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty State */}
      {!loading && nodes.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#111015]/90 p-8 sm:p-10">
          <div className="max-w-2xl mx-auto text-center">
            <div className="w-12 h-12 rounded-xl bg-purple-600/15 border border-purple-500/25 flex items-center justify-center mx-auto mb-4">
              <Server className="w-6 h-6 text-purple-400" />
            </div>
            <h2 className="text-lg font-semibold text-white mb-1.5">No nodes connected yet</h2>
            <p className="text-sm text-zinc-400 mb-7">
              This panel does not use a built-in local node. Connect at least one Linux VPS to start creating Minecraft servers.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-left mb-7">
              <div className="rounded-lg bg-[#0b0a0e] border border-white/[0.07] p-4">
                <div className="text-xs font-mono text-purple-400 mb-1">01</div>
                <div className="text-sm font-medium text-white mb-1">Create node</div>
                <p className="text-xs text-zinc-500">Give your VPS a name, port, and location in the panel.</p>
              </div>
              <div className="rounded-lg bg-[#0b0a0e] border border-white/[0.07] p-4">
                <div className="text-xs font-mono text-purple-400 mb-1">02</div>
                <div className="text-sm font-medium text-white mb-1">Run connect cmd</div>
                <p className="text-xs text-zinc-500">Paste the generated bash command into your VPS terminal.</p>
              </div>
              <div className="rounded-lg bg-[#0b0a0e] border border-white/[0.07] p-4">
                <div className="text-xs font-mono text-purple-400 mb-1">03</div>
                <div className="text-sm font-medium text-white mb-1">Create servers</div>
                <p className="text-xs text-zinc-500">Once status turns online, deploy Minecraft servers onto it.</p>
              </div>
            </div>

            {isAdmin && (
              <button
                onClick={() => setIsCreateOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-purple-600 hover:bg-purple-500 px-5 py-2.5 text-sm font-medium text-white transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Create First Node</span>
              </button>
            )}
          </div>
        </div>
      ) : loading && nodes.length === 0 ? (
        <div className="rounded-xl border border-white/[0.08] bg-[#111015]/80 p-10 text-center text-sm text-zinc-400">
          Loading nodes...
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {nodes.map((node) => {
            const isOnline = node.status === "online";
            const isPending = node.status === "pending";
            const ramTotalBytes = node.ramTotal || node.memory * 1024 * 1024;
            const ramPct = ramTotalBytes > 0 ? Math.min(100, Math.round((node.ramUsed / ramTotalBytes) * 100)) : 0;
            const diskTotalBytes = node.diskTotal || node.disk * 1024 * 1024;
            const diskPct = diskTotalBytes > 0 ? Math.min(100, Math.round((node.diskUsed / diskTotalBytes) * 100)) : 0;

            return (
              <div
                key={node.id}
                className="rounded-xl border border-white/[0.08] bg-[#111015]/90 p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center shrink-0">
                      <Server className={`w-5 h-5 ${isOnline ? "text-purple-400" : "text-zinc-500"}`} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-white truncate">{node.name}</h3>
                      <p className="text-xs font-mono text-zinc-500 truncate">
                        {node.ip || node.hostname || "Awaiting VPS IP"}:{node.port} · {node.location || "Default"}
                      </p>
                    </div>
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-md border shrink-0 ${
                      isOnline
                        ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-400"
                        : isPending
                        ? "bg-amber-500/10 border-amber-500/25 text-amber-300"
                        : "bg-zinc-500/10 border-white/[0.1] text-zinc-400"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        isOnline ? "bg-emerald-400" : isPending ? "bg-amber-400" : "bg-zinc-500"
                      }`}
                    />
                    {isOnline ? "Online" : isPending ? "Waiting" : "Offline"}
                  </span>
                </div>

                {/* Live Metrics */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-lg bg-[#0b0a0e] border border-white/[0.06] p-3">
                    <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1.5">
                      <span className="inline-flex items-center gap-1"><Cpu className="w-3 h-3" /> CPU</span>
                      <span className="font-mono text-zinc-300 tabular-nums">{isOnline ? `${node.cpuUsage}%` : "—"}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                      <div className="h-full bg-purple-500 rounded-full" style={{ width: `${isOnline ? node.cpuUsage : 0}%` }} />
                    </div>
                    <div className="text-[10px] text-zinc-600 mt-1.5 font-mono">
                      {node.cores ? `${node.cores} cores` : "Auto"}
                    </div>
                  </div>

                  <div className="rounded-lg bg-[#0b0a0e] border border-white/[0.06] p-3">
                    <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1.5">
                      <span className="inline-flex items-center gap-1"><MemoryStick className="w-3 h-3" /> RAM</span>
                      <span className="font-mono text-zinc-300 tabular-nums">{isOnline ? `${ramPct}%` : "—"}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                      <div className="h-full bg-purple-400 rounded-full" style={{ width: `${isOnline ? ramPct : 0}%` }} />
                    </div>
                    <div className="text-[10px] text-zinc-600 mt-1.5 font-mono truncate">
                      {isOnline ? `${formatBytes(node.ramUsed)} / ${formatBytes(ramTotalBytes)}` : `${Math.round(node.memory / 1024)} GB alloc`}
                    </div>
                  </div>

                  <div className="rounded-lg bg-[#0b0a0e] border border-white/[0.06] p-3">
                    <div className="flex items-center justify-between text-[11px] text-zinc-500 mb-1.5">
                      <span className="inline-flex items-center gap-1"><HardDrive className="w-3 h-3" /> Disk</span>
                      <span className="font-mono text-zinc-300 tabular-nums">{isOnline ? `${diskPct}%` : "—"}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                      <div className="h-full bg-purple-300 rounded-full" style={{ width: `${isOnline ? diskPct : 0}%` }} />
                    </div>
                    <div className="text-[10px] text-zinc-600 mt-1.5 font-mono truncate">
                      {isOnline ? `${formatBytes(node.diskUsed)} / ${formatBytes(diskTotalBytes)}` : `${Math.round(node.disk / 1024)} GB alloc`}
                    </div>
                  </div>
                </div>

                {/* Meta Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 pt-1 border-t border-white/[0.06]">
                  <div className="flex items-center gap-4">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5" />
                      {isOnline ? `Up ${formatUptime(node.uptime)}` : `Last seen: ${formatRelative(node.lastSeen)}`}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5" />
                      {node.serverCount} {node.serverCount === 1 ? "server" : "servers"}
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openConnectModal(node)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
                      >
                        <Terminal className="w-3.5 h-3.5 text-purple-400" />
                        <span>Connect Cmd</span>
                      </button>
                      <button
                        onClick={() => handleDeleteNode(node)}
                        disabled={deletingId === node.id}
                        className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer disabled:opacity-40"
                        title="Delete node"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Node Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-white/[0.1] bg-[#111015] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <h2 className="text-base font-semibold text-white">Create VPS Node</h2>
              <button
                onClick={() => setIsCreateOpen(false)}
                className="p-1 text-zinc-400 hover:text-white rounded-md cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleCreateNode} className="p-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">Node Name *</label>
                <input
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                  placeholder="e.g. India-VPS-01"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">IP / Domain (optional)</label>
                  <input
                    type="text"
                    value={formData.hostname}
                    onChange={(e) => setFormData({ ...formData, hostname: e.target.value })}
                    className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                    placeholder="Auto-detect"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">Daemon Port</label>
                  <input
                    type="number"
                    min={1}
                    max={65535}
                    value={formData.port}
                    onChange={(e) => setFormData({ ...formData, port: parseInt(e.target.value, 10) || 6768 })}
                    className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">Memory (MB)</label>
                  <input
                    type="number"
                    min={512}
                    value={formData.memory}
                    onChange={(e) => setFormData({ ...formData, memory: parseInt(e.target.value, 10) || 8192 })}
                    className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-zinc-300">Disk (MB)</label>
                  <input
                    type="number"
                    min={1024}
                    value={formData.disk}
                    onChange={(e) => setFormData({ ...formData, disk: parseInt(e.target.value, 10) || 50000 })}
                    className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-zinc-300">Location</label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                  placeholder="Mumbai / Singapore / Germany"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm text-zinc-400 hover:text-white hover:bg-white/[0.05] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-60"
                >
                  {creating ? "Creating..." : "Create & Get Command"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Connect Command Modal */}
      {connectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xl rounded-xl border border-white/[0.1] bg-[#111015] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <Terminal className="w-4 h-4 text-purple-400" />
                <h2 className="text-base font-semibold text-white">Connect {connectTarget.name}</h2>
              </div>
              <button
                onClick={() => setConnectTarget(null)}
                className="p-1 text-zinc-400 hover:text-white rounded-md cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between rounded-lg bg-[#0b0a0e] border border-white/[0.07] px-3.5 py-2.5">
                <span className="text-xs text-zinc-400">Live connection status</span>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                    connectTarget.status === "online" ? "text-emerald-400" : "text-amber-300"
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      connectTarget.status === "online" ? "bg-emerald-400" : "bg-amber-400"
                    }`}
                  />
                  {connectTarget.status === "online"
                    ? "Online & ready for servers!"
                    : "Waiting for VPS command..."}
                </span>
              </div>

              <div>
                <p className="text-xs text-zinc-400 mb-2">
                  Run this command as <span className="text-zinc-200 font-mono">root</span> (or with <span className="text-zinc-200 font-mono">sudo</span>) on your Ubuntu/Debian VPS. It installs Docker, Node.js, PM2, and the <span className="text-zinc-200 font-mono">zorvix-node</span> daemon and connects automatically:
                </p>
                <div className="relative rounded-lg bg-[#08070b] border border-white/[0.1] p-3.5 pr-12">
                  <pre className="text-xs font-mono text-purple-200 whitespace-pre-wrap break-all leading-relaxed">
                    {connectTarget.command}
                  </pre>
                  <button
                    onClick={() => handleCopy(connectTarget.command, connectTarget.id)}
                    className="absolute top-2.5 right-2.5 p-2 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 cursor-pointer"
                    title="Copy command"
                  >
                    {copiedId === connectTarget.id ? (
                      <Check className="w-4 h-4 text-emerald-400" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="text-xs text-zinc-500 space-y-1">
                <p>• Allow inbound port <span className="font-mono text-zinc-300">{connectTarget.port}</span> in your VPS firewall if needed.</p>
                <p>• This window checks automatically every 5 seconds until your node connects.</p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setConnectTarget(null)}
                  className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
