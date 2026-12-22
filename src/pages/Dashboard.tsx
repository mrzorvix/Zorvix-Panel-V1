import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Cpu,
  HardDrive,
  Plus,
  Search,
  Server,
  Activity,
} from "lucide-react";
import { useDashboardData } from "../hooks/useDashboardData";
import { useSettings } from "../context/SettingsContext";
import { useAuth } from "../context/AuthContext";
import { EngineIcon } from "../components/EngineIcon";
import mcCherryHero from "../assets/images/mc_real_hero_1797943069125.jpg";
import mcVillageShot from "../assets/images/mc_real_login_clean_1797943085334.jpg";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { servers: rawServers } = useDashboardData();
  const { panelName } = useSettings();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "online" | "offline">("all");

  const realServers = Array.isArray(rawServers) ? rawServers : [];
  const pName = panelName || "Zorvix Panel";
  const isOwnerOrAdmin = user?.role === "admin" || user?.role === "owner";

  const mappedServers = useMemo(
    () =>
      realServers.map((s) => ({
        rawId: s.id,
        name: s.name || "Untitled Server",
        shortId: s.id.substring(0, 8).toUpperCase(),
        type: (s.software || "MINECRAFT").toUpperCase(),
        version: s.version || "Latest",
        port: s.port,
        load: Math.round(Number(s.cpu) || 0),
        mem: Math.round(Number(s.memory) || 0),
        status: (s.status || "offline").toLowerCase(),
        owner: s.owner,
      })),
    [realServers]
  );

  const onlineCount = useMemo(
    () => mappedServers.filter((s) => s.status === "online").length,
    [mappedServers]
  );

  const avgCpu = useMemo(() => {
    if (!mappedServers.length) return 0;
    return Math.round(mappedServers.reduce((acc, s) => acc + s.load, 0) / mappedServers.length);
  }, [mappedServers]);

  const avgMem = useMemo(() => {
    if (!mappedServers.length) return 0;
    return Math.round(mappedServers.reduce((acc, s) => acc + s.mem, 0) / mappedServers.length);
  }, [mappedServers]);

  const myServers = useMemo(() => {
    const owned = user
      ? mappedServers.filter(
          (s) => !s.owner || s.owner === user.id || s.owner === user.username || s.owner === user.email
        )
      : mappedServers;

    return owned.filter((s) => {
      const matchesQuery =
        !query.trim() ||
        s.name.toLowerCase().includes(query.toLowerCase()) ||
        s.shortId.toLowerCase().includes(query.toLowerCase()) ||
        s.type.toLowerCase().includes(query.toLowerCase());
      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "online" ? s.status === "online" : s.status !== "online");
      return matchesQuery && matchesStatus;
    });
  }, [mappedServers, user, query, statusFilter]);

  const operatorServers = useMemo(() => {
    if (!user) return [];
    return mappedServers.filter(
      (s) => s.owner && s.owner !== user.id && s.owner !== user.username && s.owner !== user.email
    );
  }, [mappedServers, user]);

  const uniqueOperators = useMemo(() => {
    const map = new Map<
      string,
      { init: string; name: string; count: number; online: boolean; primaryServerId?: string }
    >();
    realServers.forEach((s) => {
      const owner = s.owner || "Admin";
      const existing = map.get(owner);
      if (!existing) {
        map.set(owner, {
          init: owner.substring(0, 2).toUpperCase(),
          name: owner,
          count: 1,
          online: s.status === "online",
          primaryServerId: s.id,
        });
      } else {
        existing.count += 1;
        if (s.status === "online") existing.online = true;
      }
    });
    return Array.from(map.values());
  }, [realServers]);

  return (
    <div className="space-y-5 text-white">
      {/* Compact Minecraft Shader Banner */}
      <section className="relative overflow-hidden rounded-xl border border-white/[0.08] bg-[#111015]">
        <img
          src={mcCherryHero}
          alt="Minecraft cherry grove watchtower"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-70"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0b0a0e]/92 via-[#0b0a0e]/70 to-[#0b0a0e]/25" />

        <div className="relative z-10 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white mb-1">
              {user?.username ? `Hey, ${user.username}` : pName}
            </h1>
            <p className="text-sm text-zinc-300 tabular-nums">
              {onlineCount} running · {mappedServers.length} total servers · {pName} v1
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {isOwnerOrAdmin && (
              <button
                onClick={() => navigate("/servers/create")}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>New Server</span>
              </button>
            )}
            <button
              onClick={() => navigate("/servers")}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0d0c11]/85 hover:bg-[#1a1822] border border-white/[0.14] text-white text-sm font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>My Servers</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* Stats Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl bg-[#111015]/88 border border-white/[0.08] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>Servers</span>
            <Server className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-white">
            {mappedServers.length}
          </div>
        </div>

        <div className="rounded-xl bg-[#111015]/88 border border-white/[0.08] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>Running</span>
            <Activity className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-white">
            {onlineCount}
            <span className="text-xs font-normal text-zinc-500 ml-1">/ {mappedServers.length}</span>
          </div>
        </div>

        <div className="rounded-xl bg-[#111015]/88 border border-white/[0.08] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>CPU Load</span>
            <Cpu className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-white">
            {avgCpu}%
          </div>
        </div>

        <div className="rounded-xl bg-[#111015]/88 border border-white/[0.08] p-4 sm:p-5">
          <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
            <span>RAM Used</span>
            <HardDrive className="w-4 h-4 text-zinc-500" />
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-white">
            {avgMem}%
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: Active Worlds */}
        <section className="lg:col-span-2 rounded-xl bg-[#111015]/88 border border-white/[0.08] overflow-hidden">
          <div className="px-5 py-4 border-b border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-white">Active Worlds</h2>
              <p className="text-xs text-zinc-500">
                Select a server to open console and files
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search instances..."
                  className="!w-44 !py-1.5 !pl-8 !pr-3 !text-xs !rounded-lg !bg-[#0b0a0e] !border-white/[0.1]"
                />
              </div>

              <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#0b0a0e] border border-white/[0.08]">
                {(["all", "online", "offline"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setStatusFilter(tab)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                      statusFilter === tab
                        ? "bg-purple-600 text-white"
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {myServers.length === 0 ? (
            <div className="p-10 text-center">
              <div className="w-11 h-11 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mx-auto mb-3">
                <Server className="w-5 h-5 text-zinc-400" />
              </div>
              <h3 className="text-sm font-medium text-white mb-1">
                {mappedServers.length === 0 ? "No servers yet" : "No matching servers"}
              </h3>
              <p className="text-xs text-zinc-500 mb-5 max-w-xs mx-auto">
                {mappedServers.length === 0
                  ? "Create your first Minecraft, Node.js, or Python server to get started."
                  : "Clear the search filter or change the status tab."}
              </p>
              {isOwnerOrAdmin && mappedServers.length === 0 && (
                <button
                  onClick={() => navigate("/servers/create")}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Server</span>
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {myServers.map((server) => (
                <button
                  key={server.rawId}
                  onClick={() => navigate(`/servers/${server.rawId}`)}
                  className="w-full p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <EngineIcon type={server.type} size={36} className="shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium text-sm text-white truncate">
                        {server.name}
                      </div>
                      <div className="text-xs text-zinc-500 font-mono truncate">
                        {server.type} · {server.version} · {server.shortId}
                        {server.port ? ` · :${server.port}` : ""}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 shrink-0">
                    <div className="w-24 hidden sm:block">
                      <div className="flex justify-between text-[11px] font-mono text-zinc-500 mb-1">
                        <span>CPU</span>
                        <span className="tabular-nums text-zinc-300">{server.load}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full bg-purple-500 rounded-full"
                          style={{ width: `${Math.min(100, server.load)}%` }}
                        />
                      </div>
                    </div>

                    <div className="w-24 hidden sm:block">
                      <div className="flex justify-between text-[11px] font-mono text-zinc-500 mb-1">
                        <span>RAM</span>
                        <span className="tabular-nums text-zinc-300">{server.mem}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full bg-purple-400 rounded-full"
                          style={{ width: `${Math.min(100, server.mem)}%` }}
                        />
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-xs font-medium min-w-[60px] justify-end">
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          server.status === "online" ? "bg-emerald-400" : "bg-zinc-600"
                        }`}
                      />
                      <span
                        className={
                          server.status === "online" ? "text-emerald-400" : "text-zinc-500"
                        }
                      >
                        {server.status === "online" ? "Online" : "Offline"}
                      </span>
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Right Column */}
        <aside className="space-y-5">
          {/* Supported Engines Card */}
          <div className="rounded-xl overflow-hidden border border-white/[0.08] bg-[#111015]/88">
            <div className="relative h-32">
              <img
                src={mcVillageShot}
                alt="Minecraft spruce village"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#111015] via-[#111015]/25 to-transparent" />
            </div>
            <div className="p-4 pt-1">
              <h3 className="text-sm font-semibold text-white mb-1">
                Supported Engines
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed mb-3.5">
                Paper, Purpur, Fabric, Forge, Velocity, Node.js, and Python ready to install.
              </p>
              <div className="flex items-center gap-1.5 mb-3.5">
                <EngineIcon type="paper" size={24} />
                <EngineIcon type="purpur" size={24} />
                <EngineIcon type="fabric" size={24} />
                <EngineIcon type="forge" size={24} />
                <EngineIcon type="velocity" size={24} />
                <EngineIcon type="nodejs" size={24} />
                <EngineIcon type="python" size={24} />
              </div>
              <button
                onClick={() => navigate(isOwnerOrAdmin ? "/servers/create" : "/servers")}
                className="w-full py-2 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-white text-xs font-medium transition-colors cursor-pointer"
              >
                {isOwnerOrAdmin ? "New Server" : "Browse Servers"}
              </button>
            </div>
          </div>

          {/* Owners */}
          <div className="rounded-xl border border-white/[0.08] bg-[#111015]/88 p-4">
            <h3 className="text-sm font-semibold text-white mb-3">Owners</h3>
            {uniqueOperators.length === 0 ? (
              <p className="text-xs text-zinc-500">No owners listed yet.</p>
            ) : (
              <div className="space-y-1.5">
                {uniqueOperators.map((op) => (
                  <button
                    key={op.name}
                    onClick={() =>
                      op.primaryServerId && navigate(`/servers/${op.primaryServerId}`)
                    }
                    className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-white/[0.04] transition-colors text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-md bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-[11px] font-semibold text-purple-200 shrink-0">
                        {op.init}
                      </div>
                      <div className="truncate">
                        <p className="text-xs font-medium text-white truncate">{op.name}</p>
                        <p className="text-[11px] text-zinc-500 tabular-nums">
                          {op.count} {op.count === 1 ? "world" : "worlds"}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] ${
                        op.online ? "text-emerald-400" : "text-zinc-500"
                      }`}
                    >
                      {op.online ? "Online" : "Offline"}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Shared Access */}
          {operatorServers.length > 0 && (
            <div className="rounded-xl border border-white/[0.08] bg-[#111015]/88 p-4">
              <h3 className="text-sm font-semibold text-white mb-2.5">Shared Access</h3>
              <div className="space-y-1.5">
                {operatorServers.map((s) => (
                  <button
                    key={s.rawId}
                    onClick={() => navigate(`/servers/${s.rawId}`)}
                    className="w-full flex items-center justify-between p-2 rounded-lg hover:bg-white/[0.04] transition-colors text-left cursor-pointer"
                  >
                    <div className="truncate">
                      <p className="text-xs font-medium text-white truncate">{s.name}</p>
                      <p className="text-[11px] text-zinc-500 truncate">{s.owner}</p>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
