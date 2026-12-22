import React from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Server,
  Home,
  Plus,
  LogOut,
  X,
  Sliders,
  KeyRound,
  User,
  Cpu,
  Layers,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { ZorvixLogo } from "./ZorvixLogo";

interface SidebarProps {
  onClose?: () => void;
  isCollapsed?: boolean;
  toggleCollapse?: () => void;
}

interface NavItem {
  name: string;
  path: string;
  icon: React.ReactNode;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

export function Sidebar({ onClose, isCollapsed, toggleCollapse }: SidebarProps) {
  const location = useLocation();
  const { user, logout } = useAuth();
  const { panelName, panelLogo } = useSettings();

  const pName = panelName || "Zorvix Panel";
  const nameParts = pName.split(" ");
  const firstWord = nameParts[0];
  const restWords = nameParts.slice(1).join(" ") || "Panel";

  const isOwnerOrAdmin = user?.role === "admin" || user?.role === "owner";

  const sections: NavSection[] = [
    {
      title: "Panel",
      items: [
        { name: "Home", path: "/", icon: <Home size={18} /> },
        { name: "My Servers", path: "/servers", icon: <Server size={18} /> },
        { name: "Nodes", path: "/nodes", icon: <Cpu size={18} /> },
      ],
    },
    ...(isOwnerOrAdmin
      ? [
          {
            title: "Admin",
            items: [
              { name: "New Server", path: "/servers/create", icon: <Plus size={18} /> },
              { name: "All Instances", path: "/admin/servers", icon: <Layers size={18} /> },
              { name: "Access Tokens", path: "/api-keys", icon: <KeyRound size={18} /> },
              { name: "Panel Config", path: "/admin/settings", icon: <Sliders size={18} /> },
            ],
          },
        ]
      : []),
    {
      title: "Profile",
      items: [{ name: "Account", path: "/account", icon: <User size={18} /> }],
    },
  ];

  return (
    <aside
      className={`h-full flex flex-col bg-[#0d0c11]/95 backdrop-blur-md text-white font-sans border-r border-white/[0.08] transition-all duration-200 z-30 select-none ${
        isCollapsed ? "w-20" : "w-64"
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-white/[0.08] flex-shrink-0">
        {!isCollapsed ? (
          <Link to="/" className="flex items-center gap-2.5 min-w-0" onClick={onClose}>
            {panelLogo ? (
              <img src={panelLogo} alt="Logo" className="w-8 h-8 rounded-lg object-contain flex-shrink-0" />
            ) : (
              <ZorvixLogo size={32} className="flex-shrink-0" />
            )}
            <div className="truncate">
              <div className="font-semibold text-sm tracking-tight text-white truncate">
                {firstWord} <span className="text-zinc-400 font-normal">{restWords}</span>
              </div>
              <div className="text-[11px] font-mono text-zinc-500">v1</div>
            </div>
          </Link>
        ) : (
          <Link to="/" className="mx-auto" onClick={onClose} title={pName}>
            {panelLogo ? (
              <img src={panelLogo} alt="Logo" className="w-8 h-8 rounded-lg object-contain" />
            ) : (
              <ZorvixLogo size={32} />
            )}
          </Link>
        )}

        {onClose && (
          <button
            onClick={onClose}
            className="md:hidden p-1.5 text-zinc-400 hover:text-white hover:bg-white/[0.06] rounded-md transition-colors"
            title="Close menu"
          >
            <X size={18} />
          </button>
        )}

        <button
          onClick={toggleCollapse}
          className="hidden md:flex p-1.5 text-zinc-500 hover:text-white hover:bg-white/[0.06] rounded-md transition-colors cursor-pointer"
          title={isCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
        >
          {isCollapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      {/* Primary Action */}
      {!isCollapsed && isOwnerOrAdmin && (
        <div className="px-3 pt-4 pb-1">
          <Link
            to="/servers/create"
            onClick={onClose}
            className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium transition-colors"
          >
            <Plus size={16} />
            <span>New Server</span>
          </Link>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 w-full px-3 py-4 space-y-5 overflow-y-auto custom-scrollbar">
        {sections.map((section, sIdx) => (
          <div key={sIdx} className="space-y-0.5">
            {!isCollapsed && (
              <p className="px-2.5 pb-1.5 text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
                {section.title}
              </p>
            )}
            {section.items.map((item) => {
              const isActive =
                location.pathname === item.path ||
                (item.path !== "/" && location.pathname.startsWith(item.path) && item.path !== "/servers/create");

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  title={isCollapsed ? item.name : undefined}
                  className={`relative flex items-center gap-3 px-2.5 py-2 rounded-lg text-sm transition-colors ${
                    isCollapsed ? "justify-center" : ""
                  } ${
                    isActive
                      ? "bg-white/[0.07] text-white font-medium"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.04]"
                  }`}
                >
                  {isActive && !isCollapsed && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r bg-purple-500" />
                  )}
                  <span className={isActive ? "text-purple-400" : "text-zinc-500"}>{item.icon}</span>
                  {!isCollapsed && <span className="truncate">{item.name}</span>}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer Profile */}
      <div className="w-full p-3 border-t border-white/[0.08] mt-auto">
        {!isCollapsed ? (
          <div className="flex items-center justify-between p-2 rounded-lg bg-white/[0.03] border border-white/[0.07]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-md bg-purple-600 flex items-center justify-center font-semibold text-xs text-white flex-shrink-0">
                {user?.username?.[0]?.toUpperCase() || "U"}
              </div>
              <div className="truncate">
                <p className="text-xs font-medium text-white truncate">{user?.username || "Admin"}</p>
                <p className="text-[11px] text-zinc-500 capitalize truncate">
                  {user?.role || "Owner"} · v1
                </p>
              </div>
            </div>

            <button
              onClick={logout}
              className="p-1.5 text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors flex-shrink-0 cursor-pointer"
              title="Log out"
            >
              <LogOut size={15} />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <div
              className="w-8 h-8 rounded-md bg-purple-600 flex items-center justify-center font-semibold text-xs text-white"
              title={`${user?.username || "User"} (${user?.role || "Admin"})`}
            >
              {user?.username?.[0]?.toUpperCase() || "U"}
            </div>
            <button
              onClick={logout}
              title="Log out"
              className="p-2 text-zinc-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-md transition-colors cursor-pointer"
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
