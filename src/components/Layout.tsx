import React, { useState, useEffect } from "react";
import { Sidebar } from "./Sidebar";
import { Menu, ChevronRight } from "lucide-react";
import { useLocation, matchPath, Link } from "react-router-dom";
import { useSettings } from "../context/SettingsContext";
import GlobalSearchModal from "./GlobalSearchModal";
import NotificationsDropdown from "./NotificationsDropdown";
import { ZorvixLogo } from "./ZorvixLogo";

export default function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();
  const { panelName, panelLogo } = useSettings();

  const pName = panelName || "Zorvix Panel";
  const nameParts = pName.split(" ");
  const firstWord = nameParts[0];
  const restWords = nameParts.slice(1).join(" ") || "Panel";

  useEffect(() => {
    const handleToggle = () => {
      if (window.innerWidth < 768) {
        setMobileOpen((prev) => !prev);
      } else {
        setIsCollapsed((prev) => !prev);
      }
    };
    window.addEventListener("toggle-sidebar", handleToggle);
    return () => window.removeEventListener("toggle-sidebar", handleToggle);
  }, []);

  const isServerView = matchPath("/servers/:id/*", location.pathname) && !matchPath("/servers/create", location.pathname);
  const isCreateServer = matchPath("/servers/create", location.pathname);
  const isAdminSettings = matchPath("/admin/settings", location.pathname);

  const getBreadcrumb = () => {
    const path = location.pathname;
    if (path === "/") return "Home";
    if (path === "/servers") return "My Servers";
    if (path === "/nodes") return "Nodes";
    if (path === "/servers/create") return "New Server";
    if (path.startsWith("/servers/")) return "Live Console";
    if (path === "/admin/servers") return "All Instances";
    if (path === "/admin/settings") return "Panel Config";
    if (path === "/account") return "Account";
    if (path === "/api-keys") return "Access Tokens";
    return "Panel";
  };

  if (isServerView || isCreateServer || isAdminSettings) {
    return (
      <div className="flex h-[100dvh] w-full bg-transparent text-foreground font-sans overflow-hidden selection:bg-purple-600/30">
        <main className="flex-1 w-full h-full relative z-10 overflow-auto">
          {children}
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] w-full bg-transparent text-foreground font-sans overflow-hidden selection:bg-purple-600/30">
      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <div
        className={`fixed inset-y-0 left-0 z-50 transform flex-shrink-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } md:relative md:translate-x-0 transition-transform duration-300 ease-in-out`}
      >
        <Sidebar
          onClose={() => setMobileOpen(false)}
          isCollapsed={isCollapsed}
          toggleCollapse={() => setIsCollapsed(!isCollapsed)}
        />
      </div>

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden relative bg-transparent">
        {/* Top Bar */}
        <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0d0c11]/88 backdrop-blur-md flex-shrink-0">
          <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                onClick={() => window.dispatchEvent(new CustomEvent("toggle-sidebar"))}
                className="md:hidden p-2 -ml-2 text-zinc-400 hover:text-white hover:bg-white/[0.06] rounded-lg transition-colors cursor-pointer flex items-center justify-center"
                title="Toggle Sidebar Menu"
                aria-label="Toggle Sidebar Menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              {/* Mobile logo */}
              <div className="md:hidden">
                <Link to="/" className="flex items-center gap-2">
                  {panelLogo ? (
                    <img src={panelLogo} alt="Logo" className="w-7 h-7 object-contain rounded-lg" />
                  ) : (
                    <ZorvixLogo size={28} />
                  )}
                  <span className="font-semibold text-sm tracking-tight text-white whitespace-nowrap">
                    {firstWord} <span className="text-zinc-400 font-normal">{restWords}</span>
                  </span>
                </Link>
              </div>

              {/* Desktop breadcrumbs */}
              <div className="hidden md:flex items-center gap-2 text-sm text-zinc-400 whitespace-nowrap">
                <Link to="/" className="hover:text-white transition-colors">
                  {pName}
                </Link>
                <ChevronRight className="w-3.5 h-3.5 text-zinc-600" />
                <span className="text-white font-medium">{getBreadcrumb()}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-3 ml-auto shrink-0">
              <GlobalSearchModal />
              <NotificationsDropdown />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full h-full relative z-0 overflow-x-hidden overflow-y-auto pb-safe custom-scrollbar">
          <div className="p-4 sm:p-6 md:p-8 max-w-7xl mx-auto w-full">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
