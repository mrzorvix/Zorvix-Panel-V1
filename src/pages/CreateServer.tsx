import React, { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  AlertCircle,
  Cpu,
  HardDrive,
  MemoryStick,
  Server,
  Globe,
  User,
  GitBranch,
  Rocket,
  Terminal,
  Sparkles,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import CategorizedVersionDropdown from "../components/CategorizedVersionDropdown";
import { EngineIcon } from "../components/EngineIcon";
import { ZorvixLogo } from "../components/ZorvixLogo";
import { getJavaVersionForMinecraft } from "../utils/minecraftJava";

const RAM_OPTIONS = [
  { v: 1, label: "Testing" },
  { v: 2, label: "Light" },
  { v: 4, label: "Starter" },
  { v: 8, label: "Survival" },
  { v: 16, label: "Community" },
  { v: 24, label: "Modpack" },
  { v: 32, label: "Network" },
  { v: 48, label: "Heavy" },
  { v: 64, label: "Max" },
];

const CPU_MAP: Record<number, number> = {
  1: 100,
  2: 100,
  4: 150,
  8: 200,
  16: 300,
  24: 400,
  32: 500,
  48: 700,
  64: 800,
};

const MINECRAFT_SOFTWARE = [
  { id: "paper", name: "Paper", desc: "Fast plugins" },
  { id: "purpur", name: "Purpur", desc: "Paper fork" },
  { id: "spigot", name: "Spigot", desc: "Classic plugins" },
  { id: "fabric", name: "Fabric", desc: "Light mods" },
  { id: "forge", name: "Forge", desc: "Modpacks" },
  { id: "bungeecord", name: "BungeeCord", desc: "Classic proxy" },
  { id: "velocity", name: "Velocity", desc: "Modern proxy" },
];

const APP_SOFTWARE = [
  { id: "nodejs", name: "Node.js", desc: "JS / TS apps & bots" },
  { id: "python", name: "Python", desc: "Python 3 scripts & APIs" },
];

const ALL_SOFTWARE = [...MINECRAFT_SOFTWARE, ...APP_SOFTWARE];
const STEPS = ["Details", "Resources", "Node & Port", "Software", "Review"];

interface NodeOption {
  id: string;
  name: string;
  ip?: string;
  hostname?: string;
  port?: number;
  location?: string;
  status: "online" | "pending" | "offline";
}

export default function CreateServer() {
  const { panelName } = useSettings();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === "admin" || user?.role === "owner";

  const [nodes, setNodes] = useState<NodeOption[]>([]);
  const [nodesLoaded, setNodesLoaded] = useState(false);
  const [users, setUsers] = useState<any[]>([]);
  const [versions, setVersions] = useState<string[]>([]);

  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [portStatus, setPortStatus] = useState<"idle" | "checking" | "used" | "available" | "invalid" | "error">("idle");
  const portCheckRef = useRef(0);

  const [deploying, setDeploying] = useState(false);
  const [deployProgress, setDeployProgress] = useState(0);
  const [deployed, setDeployed] = useState(false);

  const [form, setForm] = useState({
    name: "",
    desc: "",
    ram: 4,
    cpu: 150,
    disk: 10,
    ip: "",
    port: 25565,
    owner: user?.id || "",
    ownerQuery: "",
    node: "",
    software: "paper",
    version: "",
    autoCpu: true,
  });

  const onlineNodes = nodes.filter((n) => n.status === "online");
  const selectedNode = nodes.find((n) => n.id === form.node);

  const fetchNodes = async () => {
    try {
      const res = await axios.get<NodeOption[]>("/api/nodes");
      const list = Array.isArray(res.data) ? res.data : [];
      setNodes(list);
      setForm((prev) => {
        if (prev.node && list.some((n) => n.id === prev.node && n.status === "online")) {
          return prev;
        }
        const firstOnline = list.find((n) => n.status === "online");
        return { ...prev, node: firstOnline?.id || "" };
      });
    } catch {
      setNodes([]);
    } finally {
      setNodesLoaded(true);
    }
  };

  useEffect(() => {
    fetchNodes();
    const iv = setInterval(fetchNodes, 5000);
    if (user?.role === "admin" || user?.role === "owner") {
      axios.get("/api/auth/users").then((res) => setUsers(Array.isArray(res.data) ? res.data : [])).catch(() => {});
    }
    return () => clearInterval(iv);
  }, []);

  useEffect(() => {
    setForm((prev) => ({ ...prev, version: "" }));
    axios
      .get(`/api/system/versions?type=${form.software}`)
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data.versions || [];
        setVersions(list);
        if (list.length > 0) setForm((prev) => ({ ...prev, version: list[0] }));
      })
      .catch(() => {
        setVersions(["latest"]);
        setForm((prev) => ({ ...prev, version: "latest" }));
      });
  }, [form.software]);

  useEffect(() => {
    if (step !== 2) return;
    if (!form.port || form.port < 1 || form.port > 65535) {
      setPortStatus("invalid");
      return;
    }
    const id = ++portCheckRef.current;
    setPortStatus("checking");
    const timer = setTimeout(() => {
      axios
        .get(`/api/servers/check-port?port=${form.port}`)
        .then((res) => {
          if (id === portCheckRef.current) setPortStatus(res.data.inUse ? "used" : "available");
        })
        .catch(() => {
          if (id === portCheckRef.current) setPortStatus("error");
        });
    }, 350);
    return () => clearTimeout(timer);
  }, [form.port, step]);

  const setRam = (ram: number) => {
    setForm((prev) => ({
      ...prev,
      ram,
      cpu: prev.autoCpu ? CPU_MAP[ram] || 100 : prev.cpu,
    }));
  };

  const handleNext = () => {
    setError("");
    if (step === 0 && !form.name.trim()) {
      setError("Server name is required.");
      return;
    }
    if (step === 2) {
      if (!selectedNode || selectedNode.status !== "online") {
        setError("Select an online connected node before continuing.");
        return;
      }
      if (!form.port || form.port < 1 || form.port > 65535) {
        setError("Enter a valid port between 1 and 65535.");
        return;
      }
      if (portStatus === "used") {
        setError("That port is already used by another server.");
        return;
      }
      if (portStatus === "checking") return;
    }
    if (step < STEPS.length - 1) {
      setStep((s) => s + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      handleLaunch();
    }
  };

  const handleLaunch = async () => {
    if (deploying || deployed) return;
    if (!selectedNode || selectedNode.status !== "online") {
      setError("A connected online node is required to create a server.");
      return;
    }
    setError("");
    setDeploying(true);
    setDeployProgress(12);
    const iv = setInterval(() => {
      setDeployProgress((p) => Math.min(88, p + 8));
    }, 300);

    try {
      await axios.post("/api/servers", {
        name: form.name.trim(),
        description: form.desc.trim(),
        ram: form.ram,
        cpu: form.cpu,
        cpuLimit: form.cpu,
        disk: form.disk,
        diskLimit: form.disk,
        port: form.port,
        ipAlias: form.ip.trim(),
        type: form.software,
        version: form.version || "latest",
        ownerId: form.ownerQuery.trim() || form.owner || user?.id,
        runtimeType: "docker",
        nodeId: selectedNode.id,
      });
      clearInterval(iv);
      setDeployProgress(100);
      setDeployed(true);
      setTimeout(() => navigate("/servers"), 1400);
    } catch (err: any) {
      clearInterval(iv);
      setDeployProgress(0);
      setDeploying(false);
      setError(err.response?.data?.error || "Failed to create server.");
    }
  };

  const isAppRuntime = form.software === "nodejs" || form.software === "python";
  const currentSoftwareMeta = ALL_SOFTWARE.find((s) => s.id === form.software);

  if (!isAdmin) {
    return (
      <div className="min-h-screen w-full bg-transparent text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-xl border border-white/[0.08] bg-[#111015]/95 p-7 text-center space-y-4">
          <div className="w-11 h-11 rounded-xl bg-purple-600/15 border border-purple-500/30 flex items-center justify-center mx-auto">
            <AlertCircle className="w-5 h-5 text-purple-400" />
          </div>
          <h1 className="text-lg font-semibold text-white">Admin Access Required</h1>
          <p className="text-sm text-zinc-400">
            Only administrators can create new servers and assign them to users.
          </p>
          <button
            onClick={() => navigate("/servers")}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-sm font-medium text-white cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to My Servers</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-transparent text-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#0d0c11]/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <button
            onClick={() => navigate("/servers")}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-sm text-zinc-300 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>My Servers</span>
          </button>

          <Link to="/" className="flex items-center gap-2.5">
            <ZorvixLogo size={28} />
            <span className="text-sm font-semibold text-white">{panelName || "Zorvix Panel"}</span>
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* Heading */}
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">New Server</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Configure resources, pick an online VPS node, and choose your Minecraft or app engine.
          </p>
        </div>

        {/* Online Node Gate */}
        {nodesLoaded && onlineNodes.length === 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-[#141112]/95 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0 mt-0.5">
                <Terminal className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">
                  {nodes.length === 0 ? "No node installed yet" : "No node is online right now"}
                </h2>
                <p className="text-xs text-zinc-400 mt-0.5 leading-relaxed">
                  {nodes.length === 0
                    ? "Create a node first and run its connect command on your VPS before creating a Minecraft server."
                    : "Your node is waiting for connection or offline. Open Nodes, run the connect command on your VPS, and wait until it turns Online."}
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate("/nodes")}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium shrink-0 cursor-pointer"
            >
              <span>Open Nodes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Stepper */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {STEPS.map((label, idx) => {
            const done = idx < step;
            const active = idx === step;
            return (
              <button
                key={label}
                type="button"
                disabled={idx > step || deploying || deployed}
                onClick={() => idx < step && setStep(idx)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors border ${
                  active
                    ? "bg-purple-600/20 border-purple-500/40 text-white"
                    : done
                    ? "bg-white/[0.04] border-white/[0.08] text-zinc-300 hover:bg-white/[0.08] cursor-pointer"
                    : "bg-[#111015]/60 border-white/[0.05] text-zinc-500 cursor-default"
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-md flex items-center justify-center text-[11px] font-mono ${
                    active
                      ? "bg-purple-600 text-white"
                      : done
                      ? "bg-emerald-500/20 text-emerald-400"
                      : "bg-white/[0.05] text-zinc-500"
                  }`}
                >
                  {done ? <Check className="w-3 h-3" /> : idx + 1}
                </span>
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Main Card */}
        <div className="rounded-xl border border-white/[0.08] bg-[#111015]/92 p-5 sm:p-7 space-y-6">
          {error && (
            <div className="rounded-lg bg-rose-500/10 border border-rose-500/25 px-3.5 py-2.5 text-sm text-rose-200 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Step 0: Details */}
          {step === 0 && (
            <div className="space-y-5">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">Server Name *</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Survival SMP"
                  className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">Description (optional)</label>
                <textarea
                  value={form.desc}
                  onChange={(e) => setForm((p) => ({ ...p, desc: e.target.value }))}
                  placeholder="Short note about this server"
                  rows={3}
                  className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                />
              </div>
            </div>
          )}

          {/* Step 1: Resources */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <label className="flex items-center gap-2 text-xs font-medium text-zinc-300 mb-2.5">
                  <MemoryStick className="w-4 h-4 text-purple-400" /> RAM Allocation
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                  {RAM_OPTIONS.map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => setRam(opt.v)}
                      className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                        form.ram === opt.v
                          ? "bg-purple-600/15 border-purple-500/50 text-white"
                          : "bg-[#0b0a0e] border-white/[0.08] text-zinc-300 hover:border-white/[0.18]"
                      }`}
                    >
                      <div className="text-base font-semibold font-mono tabular-nums">{opt.v} GB</div>
                      <div className="text-[11px] text-zinc-500">{opt.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                      <Cpu className="w-4 h-4 text-purple-400" /> CPU Limit (%)
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((p) => ({
                          ...p,
                          autoCpu: !p.autoCpu,
                          cpu: !p.autoCpu ? CPU_MAP[p.ram] || 100 : p.cpu,
                        }))
                      }
                      className="text-[11px] font-mono text-purple-300 hover:text-purple-200 cursor-pointer"
                    >
                      {form.autoCpu ? "Auto (on)" : "Manual"}
                    </button>
                  </div>
                  <input
                    type="number"
                    min={50}
                    max={1600}
                    value={form.cpu}
                    disabled={form.autoCpu}
                    onChange={(e) => setForm((p) => ({ ...p, cpu: parseInt(e.target.value, 10) || 100 }))}
                    className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5 font-mono"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 mb-1.5">
                    <HardDrive className="w-4 h-4 text-purple-400" /> Disk Limit (GB)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={form.disk}
                    onChange={(e) => setForm((p) => ({ ...p, disk: parseInt(e.target.value, 10) || 10 }))}
                    className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5 font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Node & Port */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300">
                    <Server className="w-4 h-4 text-purple-400" /> Target Node *
                  </label>
                  <button
                    type="button"
                    onClick={() => navigate("/nodes")}
                    className="text-xs text-purple-300 hover:text-purple-200 cursor-pointer"
                  >
                    Manage Nodes
                  </button>
                </div>

                {nodes.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-white/[0.15] bg-[#0b0a0e] p-5 text-center">
                    <p className="text-sm text-zinc-300 mb-2">No nodes connected yet.</p>
                    <button
                      type="button"
                      onClick={() => navigate("/nodes")}
                      className="px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-xs font-medium text-white cursor-pointer"
                    >
                      Create & Connect a Node
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {nodes.map((n) => {
                      const online = n.status === "online";
                      const active = form.node === n.id;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          disabled={!online}
                          onClick={() => online && setForm((p) => ({ ...p, node: n.id }))}
                          className={`p-3.5 rounded-lg border text-left transition-colors ${
                            active && online
                              ? "bg-purple-600/15 border-purple-500/50 text-white"
                              : "bg-[#0b0a0e] border-white/[0.08] text-zinc-300 hover:border-white/[0.18]"
                          } ${!online ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-sm font-medium truncate">{n.name}</span>
                            <span
                              className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                                online ? "text-emerald-400" : "text-amber-300"
                              }`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${online ? "bg-emerald-400" : "bg-amber-400"}`} />
                              {online ? "Online" : n.status === "pending" ? "Waiting" : "Offline"}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-zinc-500 truncate">
                            {n.ip || n.hostname || "Awaiting IP"} · {n.location || "Default"}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="flex items-center justify-between text-xs font-medium text-zinc-300 mb-1.5">
                    <span>Server Port *</span>
                    <span className="font-mono text-[11px]">
                      {portStatus === "checking" && <span className="text-zinc-400">Checking...</span>}
                      {portStatus === "available" && <span className="text-emerald-400">Available</span>}
                      {portStatus === "used" && <span className="text-rose-400">In use</span>}
                      {portStatus === "invalid" && <span className="text-rose-400">Invalid</span>}
                    </span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={65535}
                    value={form.port}
                    onChange={(e) => setForm((p) => ({ ...p, port: parseInt(e.target.value, 10) || 0 }))}
                    className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5 font-mono"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 mb-1.5">
                    <Globe className="w-3.5 h-3.5 text-zinc-400" /> Domain / IP Alias (optional)
                  </label>
                  <input
                    type="text"
                    value={form.ip}
                    onChange={(e) => setForm((p) => ({ ...p, ip: e.target.value }))}
                    placeholder="play.example.com"
                    className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5 font-mono"
                  />
                </div>
              </div>

              {isAdmin && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.06]">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 mb-1.5">
                      <User className="w-3.5 h-3.5 text-zinc-400" /> Assign Owner (Select User)
                    </label>
                    <select
                      value={form.owner}
                      onChange={(e) => setForm((p) => ({ ...p, owner: e.target.value, ownerQuery: "" }))}
                      className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                    >
                      {users.length === 0 && <option value={user?.id || ""}>{user?.username} (you)</option>}
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.username}{u.email ? ` — ${u.email}` : ""} ({u.role})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                      Or Enter Username / Email
                    </label>
                    <input
                      type="text"
                      value={form.ownerQuery}
                      onChange={(e) => setForm((p) => ({ ...p, ownerQuery: e.target.value }))}
                      placeholder="player123 or user@example.com"
                      className="!rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Step 3: Software */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <div className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-3">
                  Minecraft Engines
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {MINECRAFT_SOFTWARE.map((s) => {
                    const active = form.software === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, software: s.id }))}
                        className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                          active
                            ? "bg-purple-600/15 border-purple-500/50 text-white"
                            : "bg-[#0b0a0e] border-white/[0.08] text-zinc-300 hover:border-white/[0.2]"
                        }`}
                      >
                        <EngineIcon type={s.id} size={34} className="shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium truncate">{s.name}</div>
                          <div className="text-[11px] text-zinc-500 truncate">{s.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium text-zinc-400 uppercase tracking-wider mb-3">
                  App Runtimes
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {APP_SOFTWARE.map((s) => {
                    const active = form.software === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setForm((p) => ({ ...p, software: s.id }))}
                        className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                          active
                            ? "bg-purple-600/15 border-purple-500/50 text-white"
                            : "bg-[#0b0a0e] border-white/[0.08] text-zinc-300 hover:border-white/[0.2]"
                        }`}
                      >
                        <EngineIcon type={s.id} size={36} className="shrink-0" />
                        <div className="min-w-0">
                          <div className="text-sm font-medium">{s.name}</div>
                          <div className="text-[11px] text-zinc-500">{s.desc}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-medium text-zinc-300 mb-2">
                  <GitBranch className="w-4 h-4 text-purple-400" /> Version
                </label>
                <CategorizedVersionDropdown
                  value={form.version}
                  onChange={(v: string) => setForm((p) => ({ ...p, version: v }))}
                  versions={versions}
                  software={form.software}
                  placeholder="Select version..."
                />
                {!isAppRuntime && form.version && (
                  <div className="mt-2.5 inline-flex items-center gap-1.5 text-xs text-emerald-400 font-mono">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Auto Java: Java {getJavaVersionForMinecraft(form.version, form.software)}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Step 4: Review */}
          {step === 4 && (
            <div className="space-y-4">
              {!deploying && !deployed && (
                <div className="rounded-xl bg-[#0b0a0e] border border-white/[0.08] divide-y divide-white/[0.06] text-sm">
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-zinc-400">Engine</span>
                    <span className="inline-flex items-center gap-2 font-medium text-white">
                      <EngineIcon type={form.software} size={22} />
                      {currentSoftwareMeta?.name || form.software} · {form.version || "latest"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-zinc-400">Server Name</span>
                    <span className="text-white font-medium">{form.name}</span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-zinc-400">Target Node</span>
                    <span className="text-emerald-400 font-medium">
                      {selectedNode ? `${selectedNode.name} (Online)` : "None selected"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-zinc-400">Resources</span>
                    <span className="font-mono text-zinc-200 tabular-nums">
                      {form.ram} GB RAM · {form.cpu}% CPU · {form.disk} GB Disk
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3">
                    <span className="text-zinc-400">Address</span>
                    <span className="font-mono text-zinc-200">
                      {form.ip ? `${form.ip}:${form.port}` : `:${form.port}`}
                    </span>
                  </div>
                </div>
              )}

              {deploying && !deployed && (
                <div className="rounded-xl bg-[#0b0a0e] border border-white/[0.08] p-6 space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-300">Creating server on {selectedNode?.name}...</span>
                    <span className="font-mono text-white tabular-nums">{deployProgress}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      className="h-full bg-purple-500 rounded-full transition-all duration-300"
                      style={{ width: `${deployProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {deployed && (
                <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-6 text-center space-y-2">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                    <Check className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-white">Server created</h3>
                  <p className="text-xs text-zinc-300">Redirecting to My Servers...</p>
                </div>
              )}
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between pt-5 border-t border-white/[0.08]">
            <button
              type="button"
              disabled={step === 0 || deploying || deployed}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-sm text-zinc-300 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back</span>
            </button>

            <span className="text-xs font-mono text-zinc-500 hidden sm:inline">
              Step {step + 1} of {STEPS.length}
            </span>

            <button
              type="button"
              disabled={deploying || deployed || (step === 2 && portStatus === "checking")}
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span>{step === STEPS.length - 1 ? "Create Server" : "Continue"}</span>
              {step === STEPS.length - 1 ? (
                <Rocket className="w-4 h-4" />
              ) : (
                <ArrowRight className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
