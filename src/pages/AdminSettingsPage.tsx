// @ts-nocheck
import AdminControls from "../components/AdminControls";
import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { Check, User, Trash2, Layout, Upload, RefreshCw, Image, Settings, ArrowLeft, Menu, X } from "lucide-react";
import { Link } from "react-router-dom";
import { ImageCropper } from "../components/ImageCropper";
import { LoadingOverlay } from "../components/LoadingOverlay";

export default function AdminSettingsPage(): React.ReactElement {
  const [activeTab, setActiveTab] = useState("branding");
  const [mobileOpen, setMobileOpen] = useState(false);
  const adminTabs = [
    { id: "branding", label: "Branding", icon: <Layout size={18} /> },
    { id: "features", label: "Features", icon: <Settings size={18} /> },
    { id: "appearance", label: "Appearance", icon: <Image size={18} /> },
    { id: "users", label: "Users", icon: <User size={18} /> },
    { id: "system", label: "System", icon: <RefreshCw size={18} /> },
  ];

  const scrollToTab = (id: string) => {
    setActiveTab(id);
    setMobileOpen(false);
    const element = document.getElementById(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActiveTab(entry.target.id);
        });
      },
      { root: document.getElementById("settings-scroll-container"), rootMargin: "-10% 0px -60% 0px", threshold: 0 }
    );
    adminTabs.forEach((tab) => {
      const el = document.getElementById(tab.id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const { user, logout } = useAuth();
  const {
    panelName,
    panelLogo,
    panelBackgroundImage,
    panelBackgroundBlur,
    enablePlayit,
    enableTutorial,
    enableRegistration,
    theme,
    setTheme,
    customAccentColor,
    setCustomAccentColor,
    applyAccentTheme,
    fetchSettings,
  } = useSettings();

  const [users, setUsers] = useState<any[]>([]);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");

  const [newPanelName, setNewPanelName] = useState(panelName);
  const [newEnablePlayit, setNewEnablePlayit] = useState(enablePlayit);
  const [newEnableTutorial, setNewEnableTutorial] = useState(enableTutorial);
  const [newEnableRegistration, setNewEnableRegistration] = useState(enableRegistration);

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [croppingType, setCroppingType] = useState<"logo" | "background" | null>(null);
  const [tempBgBlur, setTempBgBlur] = useState<number>(10);
  const [customBgUrlInput, setCustomBgUrlInput] = useState<string>("");
  const [customHexInput, setCustomHexInput] = useState<string>(customAccentColor || "#9333ea");
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [adminUserNewPassword, setAdminUserNewPassword] = useState("");
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [isUpdatingLogo, setIsUpdatingLogo] = useState(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isUpdatingSystem, setIsUpdatingSystem] = useState(false);
  const [notice, setNotice] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const bgFileInputRef = useRef<HTMLInputElement>(null);

  const showNotice = (text: string, type: "success" | "error" = "success") => {
    setNotice({ text, type });
    setTimeout(() => setNotice(null), 3500);
  };

  useEffect(() => {
    setNewPanelName(panelName);
    setNewEnablePlayit(enablePlayit);
    setNewEnableTutorial(enableTutorial);
    setNewEnableRegistration(enableRegistration);
    setCustomBgUrlInput(panelBackgroundImage || "");
    if (customAccentColor) setCustomHexInput(customAccentColor);
  }, [panelName, panelBackgroundImage, enablePlayit, enableTutorial, enableRegistration, customAccentColor]);

  const fetchUsers = async () => {
    if (!user || (user.role !== "admin" && user.role !== "owner")) return;
    try {
      const res = await axios.get("/api/system/users");
      setUsers(Array.isArray(res.data) ? res.data : []);
    } catch {}
  };

  useEffect(() => {
    fetchUsers();
    if (panelBackgroundBlur !== undefined) setTempBgBlur(panelBackgroundBlur);
  }, [user]);

  const handleSystemUpdate = async () => {
    try {
      setIsUpdatingSystem(true);
      await axios.post("/api/system/update");
      showNotice("System update started.");
    } catch {
      showNotice("Failed to trigger system update.", "error");
    } finally {
      setIsUpdatingSystem(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: "logo" | "background" = "logo") => {
    if (e.target.files && e.target.files.length > 0) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.addEventListener("load", async () => {
        const base64 = reader.result?.toString() || null;
        if (base64) {
          if (type === "logo") {
            setSelectedImage(base64);
            setCroppingType(type);
          } else {
            setIsProcessing(true);
            try {
              await axios.put("/api/system/settings", { panelBackgroundImage: base64 });
              await fetchSettings();
              showNotice("Background updated.");
            } catch {
              showNotice("Failed to update background.", "error");
            } finally {
              setIsProcessing(false);
            }
          }
        }
      });
      reader.readAsDataURL(file);
    }
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (bgFileInputRef.current) bgFileInputRef.current.value = "";
  };

  const handleCropComplete = async (croppedImageBase64: string) => {
    const type = croppingType;
    setSelectedImage(null);
    setCroppingType(null);
    if (type === "logo") {
      setIsUpdatingLogo(true);
      try {
        await axios.put("/api/system/settings", { panelLogo: croppedImageBase64 });
        await fetchSettings();
        showNotice("Logo updated.");
      } catch (err: any) {
        showNotice(err.response?.data?.error || "Error updating logo", "error");
      } finally {
        setIsUpdatingLogo(false);
      }
    }
  };

  const createUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingUser(true);
    try {
      await axios.post("/api/system/users", { username, email, password, role });
      setUsername("");
      setEmail("");
      setPassword("");
      fetchUsers();
      showNotice("User created.");
    } catch (e: any) {
      showNotice(e.response?.data?.error || "Error creating user", "error");
    } finally {
      setIsCreatingUser(false);
    }
  };

  const changeUserRole = async (id: string, newRole: string) => {
    try {
      await axios.put(`/api/system/users/${id}/role`, { newRole });
      fetchUsers();
      showNotice("Role updated.");
    } catch (err: any) {
      showNotice(err.response?.data?.error || "Failed to change role", "error");
    }
  };

  const changeUserPassword = async (id: string) => {
    try {
      if (adminUserNewPassword.length < 8) {
        showNotice("Password must be at least 8 characters.", "error");
        return;
      }
      await axios.put(`/api/system/users/${id}/password`, { newPassword: adminUserNewPassword });
      setEditingUserId(null);
      setAdminUserNewPassword("");
      showNotice("Password updated.");
      if (user.id === id) logout();
    } catch (e: any) {
      showNotice(e.response?.data?.error || "Error changing password", "error");
    }
  };

  const deleteUser = async (id: string) => {
    try {
      await axios.delete(`/api/system/users/${id}`);
      fetchUsers();
      showNotice("User deleted.");
    } catch (e: any) {
      showNotice(e.response?.data?.error || "Failed to delete user", "error");
    }
  };

  if (!user || (user.role !== "admin" && user.role !== "owner")) {
    return (
      <div className="w-full flex items-center justify-center py-20 text-zinc-400">
        You do not have permission to view this page.
      </div>
    );
  }

  return (
    <div className="flex h-[100dvh] w-full bg-transparent text-white font-sans overflow-hidden">
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[60] md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Left Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-[70] transform flex-shrink-0 bg-[#0d0c11]/95 backdrop-blur-md border-r border-white/[0.08] transition-transform duration-200 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } md:relative md:translate-x-0 w-60 h-full flex flex-col`}
      >
        <div className="h-16 flex items-center justify-between border-b border-white/[0.08] px-5 flex-shrink-0">
          <span className="font-semibold text-sm tracking-wide uppercase text-white">
            Panel Config
          </span>
          <button onClick={() => setMobileOpen(false)} className="md:hidden text-zinc-400 hover:text-white cursor-pointer">
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 w-full px-3 py-5 space-y-1 overflow-y-auto">
          {adminTabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => scrollToTab(tab.id)}
                className={`relative flex w-full items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors cursor-pointer ${
                  isActive
                    ? "bg-purple-600/15 text-white border border-purple-500/30"
                    : "text-zinc-400 hover:text-white hover:bg-white/[0.04] border border-transparent"
                }`}
              >
                <span className={isActive ? "text-purple-400" : "text-zinc-500"}>{tab.icon}</span>
                <span className="font-medium">{tab.label}</span>
              </button>
            );
          })}

          <div className="pt-6 mt-6 border-t border-white/[0.07]">
            <Link
              to="/"
              className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-zinc-400 hover:text-white hover:bg-white/[0.04] transition-colors"
            >
              <ArrowLeft size={18} />
              <span>Back to Home</span>
            </Link>
          </div>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-transparent">
        <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0d0c11]/90 backdrop-blur-md flex-shrink-0 h-16 flex items-center justify-between px-4 md:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 -ml-2 text-zinc-400 hover:text-white rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-semibold text-lg text-white">
              {adminTabs.find((t) => t.id === activeTab)?.label || "Panel Config"}
            </h1>
          </div>
          {notice && (
            <div
              className={`text-xs px-3 py-1.5 rounded-lg border ${
                notice.type === "success"
                  ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-300"
                  : "bg-rose-500/10 border-rose-500/25 text-rose-300"
              }`}
            >
              {notice.text}
            </div>
          )}
        </header>

        <main id="settings-scroll-container" className="flex-1 w-full overflow-y-auto p-4 sm:p-6 md:p-8">
          <div className="max-w-4xl mx-auto w-full pb-12 space-y-8">
            {/* Branding */}
            <section id="branding" className="scroll-mt-24 bg-[#111015]/92 border border-white/[0.08] rounded-xl p-6 md:p-7 space-y-6">
              <h2 className="text-lg font-semibold flex items-center text-white">
                <Layout className="mr-2.5 text-purple-400 w-5 h-5" /> Branding
              </h2>

              <form
                onSubmit={async (e: any) => {
                  e.preventDefault();
                  setIsSavingSettings(true);
                  try {
                    await axios.put("/api/system/settings", { panelName: newPanelName });
                    await fetchSettings();
                    showNotice("Panel name saved.");
                  } catch (err: any) {
                    showNotice(err.response?.data?.error || "Error updating settings", "error");
                  } finally {
                    setIsSavingSettings(false);
                  }
                }}
                className="space-y-2"
              >
                <label className="block text-xs font-medium text-zinc-400">Panel Name</label>
                <div className="flex gap-3">
                  <input
                    required
                    value={newPanelName}
                    onChange={(e) => setNewPanelName(e.target.value)}
                    type="text"
                    placeholder="Zorvix Panel"
                    className="flex-1 !rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2.5"
                  />
                  <button
                    disabled={isSavingSettings}
                    type="submit"
                    className="bg-purple-600 hover:bg-purple-500 text-white text-sm font-medium px-5 py-2.5 rounded-lg disabled:opacity-50 cursor-pointer"
                  >
                    {isSavingSettings ? "Saving..." : "Save"}
                  </button>
                </div>
              </form>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-2.5">Panel Logo</label>
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                  <div className="w-16 h-16 rounded-xl bg-[#0b0a0e] border border-white/[0.1] flex items-center justify-center overflow-hidden flex-shrink-0 relative group">
                    {panelLogo ? (
                      <img src={panelLogo} alt="Panel Logo" className="w-full h-full object-cover" />
                    ) : (
                      <Layout className="w-6 h-6 text-zinc-600" />
                    )}
                    {panelLogo && (
                      <button
                        onClick={async () => {
                          try {
                            await axios.put("/api/system/settings", { panelLogo: "" });
                            await fetchSettings();
                            showNotice("Logo removed.");
                          } catch {}
                        }}
                        className="absolute inset-0 bg-black/70 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        title="Remove logo"
                      >
                        <Trash2 size={16} className="text-rose-400" />
                      </button>
                    )}
                  </div>
                  <div className="flex-1 text-center sm:text-left">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      ref={fileInputRef}
                      onChange={(e) => handleFileChange(e, "logo")}
                    />
                    <button
                      disabled={isUpdatingLogo}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 bg-white/[0.05] hover:bg-white/[0.1] text-white border border-white/[0.1] text-sm font-medium px-4 py-2 rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      <Upload size={15} />
                      {isUpdatingLogo ? "Uploading..." : panelLogo ? "Replace Logo" : "Upload Logo"}
                    </button>
                    <p className="text-xs text-zinc-500 mt-1.5">Square PNG or JPG, at least 256×256px.</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Features */}
            <section id="features" className="scroll-mt-24 bg-[#111015]/92 border border-white/[0.08] rounded-xl p-6 md:p-7 space-y-4">
              <h2 className="text-lg font-semibold flex items-center text-white mb-2">
                <Settings className="mr-2.5 text-purple-400 w-5 h-5" /> Features
              </h2>

              {[
                {
                  title: "Playit Tunnel Integration",
                  desc: "Allow users to expose servers using playit.gg tunnels.",
                  checked: newEnablePlayit,
                  onToggle: async (val: boolean) => {
                    setNewEnablePlayit(val);
                    await axios.put("/api/system/settings", { enablePlayit: val });
                    await fetchSettings();
                  },
                },
                {
                  title: "Onboarding Tutorial",
                  desc: "Show a quick guided tour to new users on first login.",
                  checked: newEnableTutorial,
                  onToggle: async (val: boolean) => {
                    setNewEnableTutorial(val);
                    await axios.put("/api/system/settings", { enableTutorial: val });
                    await fetchSettings();
                  },
                },
                {
                  title: "User Registration",
                  desc: "Allow new standard users to register an account on the panel.",
                  checked: newEnableRegistration,
                  onToggle: async (val: boolean) => {
                    setNewEnableRegistration(val);
                    await axios.put("/api/system/settings", { enableRegistration: val });
                    await fetchSettings();
                  },
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="flex items-start justify-between gap-4 p-4 rounded-lg bg-[#0b0a0e] border border-white/[0.07]"
                >
                  <div>
                    <h3 className="font-medium text-white text-sm">{item.title}</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">{item.desc}</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer flex-shrink-0 mt-0.5">
                    <input
                      type="checkbox"
                      checked={Boolean(item.checked)}
                      onChange={(e) => item.onToggle(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-zinc-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600" />
                  </label>
                </div>
              ))}
            </section>

            {/* Appearance */}
            <section id="appearance" className="scroll-mt-24 bg-[#111015]/92 border border-white/[0.08] rounded-xl p-6 md:p-7 space-y-6">
              <h2 className="text-lg font-semibold flex items-center text-white">
                <Image className="mr-2.5 text-purple-400 w-5 h-5" /> Appearance
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <label className="block text-xs font-medium text-zinc-400">Custom Background Image</label>
                  <div className="flex items-end gap-3">
                    <div className="w-28 h-16 rounded-lg border border-white/[0.1] bg-[#0b0a0e] overflow-hidden flex items-center justify-center shrink-0">
                      {panelBackgroundImage ? (
                        <img
                          src={panelBackgroundImage}
                          alt="Background"
                          className="w-full h-full object-cover"
                          style={{ filter: `blur(${Math.min(tempBgBlur, 8)}px)` }}
                        />
                      ) : (
                        <Image className="w-5 h-5 text-zinc-600" />
                      )}
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        ref={bgFileInputRef}
                        onChange={(e) => handleFileChange(e, "background")}
                      />
                      <button
                        disabled={isProcessing}
                        onClick={() => bgFileInputRef.current?.click()}
                        className="inline-flex items-center gap-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium px-3.5 py-2 rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        <Upload size={14} /> Upload
                      </button>
                      <button
                        disabled={isProcessing}
                        onClick={async () => {
                          setIsProcessing(true);
                          try {
                            await axios.put("/api/system/settings", { panelBackgroundImage: "", panelBackgroundBlur: 10 });
                            setCustomBgUrlInput("");
                            setTempBgBlur(10);
                            await fetchSettings();
                            showNotice("Background reset.");
                          } finally {
                            setIsProcessing(false);
                          }
                        }}
                        className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-zinc-200 text-xs font-medium px-3.5 py-2 rounded-lg cursor-pointer"
                      >
                        Reset
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-xs text-zinc-500">Or Custom Image URL</label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        placeholder="https://example.com/wallpaper.jpg"
                        value={customBgUrlInput}
                        onChange={(e) => setCustomBgUrlInput(e.target.value)}
                        className="flex-1 !rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !py-2"
                      />
                      <button
                        onClick={async () => {
                          if (!customBgUrlInput.trim()) return;
                          setIsProcessing(true);
                          try {
                            await axios.put("/api/system/settings", { panelBackgroundImage: customBgUrlInput.trim() });
                            await fetchSettings();
                            showNotice("Background URL applied.");
                          } finally {
                            setIsProcessing(false);
                          }
                        }}
                        className="bg-white/[0.06] hover:bg-white/[0.12] text-white text-xs font-medium px-3.5 py-2 rounded-lg border border-white/[0.1] cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-5">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-medium text-zinc-400">Background Blur ({tempBgBlur}px)</label>
                      <span className="text-xs text-zinc-500">
                        {tempBgBlur === 0 ? "Sharp" : tempBgBlur > 20 ? "Heavy" : "Soft"}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="40"
                      value={tempBgBlur}
                      onChange={(e) => setTempBgBlur(Number(e.target.value))}
                      onMouseUp={async () => {
                        await axios.put("/api/system/settings", { panelBackgroundBlur: tempBgBlur });
                        await fetchSettings();
                      }}
                      onTouchEnd={async () => {
                        await axios.put("/api/system/settings", { panelBackgroundBlur: tempBgBlur });
                        await fetchSettings();
                      }}
                      className="w-full accent-purple-600"
                    />
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-2.5">Button &amp; Accent Color</label>
                      <div className="flex flex-wrap gap-2.5">
                        {[
                          { name: "purple", color: "#9333ea" },
                          { name: "blue", color: "#2563eb" },
                          { name: "cyan", color: "#0891b2" },
                          { name: "green", color: "#059669" },
                          { name: "amber", color: "#d97706" },
                          { name: "orange", color: "#ea580c" },
                          { name: "red", color: "#dc2626" },
                          { name: "pink", color: "#db2777" },
                          { name: "white", color: "#e4e4e7" },
                        ].map((t) => {
                          const selected = !customAccentColor && theme === t.name;
                          return (
                            <button
                              key={t.name}
                              type="button"
                              onClick={async () => {
                                setCustomAccentColor("");
                                setTheme(t.name);
                                applyAccentTheme(t.name, "");
                                try {
                                  await axios.put("/api/system/settings", { theme: t.name, customAccentColor: "" });
                                  showNotice(`Accent color set to ${t.name}.`);
                                } catch (err: any) {
                                  showNotice(err.response?.data?.error || "Failed to save color.", "error");
                                }
                              }}
                              className={`w-9 h-9 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                                selected ? "ring-2 ring-offset-2 ring-offset-[#111015] ring-white scale-105" : "opacity-80 hover:opacity-100"
                              }`}
                              style={{ backgroundColor: t.color }}
                              title={t.name}
                            >
                              {selected && <Check size={14} className={t.name === "white" ? "text-zinc-900" : "text-white"} />}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs text-zinc-500">Custom Color (Hex)</label>
                      <div className="flex items-center gap-2">
                        <label className="relative w-10 h-10 rounded-lg border border-white/[0.15] overflow-hidden cursor-pointer shrink-0" title="Pick custom color">
                          <input
                            type="color"
                            value={/^#[0-9a-fA-F]{6}$/.test(customHexInput) ? customHexInput : "#9333ea"}
                            onChange={(e) => {
                              const hex = e.target.value;
                              setCustomHexInput(hex);
                              applyAccentTheme("custom", hex);
                            }}
                            className="absolute -inset-2 w-14 h-14 cursor-pointer border-0 bg-transparent"
                          />
                        </label>
                        <input
                          type="text"
                          value={customHexInput}
                          onChange={(e) => setCustomHexInput(e.target.value)}
                          placeholder="#9333ea"
                          maxLength={7}
                          className="flex-1 !rounded-lg !bg-[#0b0a0e] !border-white/[0.1] !text-sm !font-mono !py-2"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            const hex = customHexInput.trim();
                            if (!/^#[0-9a-fA-F]{6}$/.test(hex)) {
                              showNotice("Enter a valid hex color like #22c55e.", "error");
                              return;
                            }
                            setCustomAccentColor(hex);
                            setTheme("custom");
                            applyAccentTheme("custom", hex);
                            try {
                              await axios.put("/api/system/settings", { theme: "custom", customAccentColor: hex });
                              showNotice(`Custom color ${hex} applied.`);
                            } catch (err: any) {
                              showNotice(err.response?.data?.error || "Failed to save custom color.", "error");
                            }
                          }}
                          className="bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium px-3.5 py-2 rounded-lg cursor-pointer"
                        >
                          Apply
                        </button>
                        {customAccentColor && (
                          <button
                            type="button"
                            onClick={async () => {
                              setCustomAccentColor("");
                              setTheme("purple");
                              setCustomHexInput("#9333ea");
                              applyAccentTheme("purple", "");
                              await axios.put("/api/system/settings", { theme: "purple", customAccentColor: "" });
                              showNotice("Color reset to default.");
                            }}
                            className="bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-zinc-200 text-xs font-medium px-3 py-2 rounded-lg cursor-pointer"
                          >
                            Reset
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-zinc-500">
                        Updates buttons, active tabs, toggles, focus rings, and login accents across the panel.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Users */}
            <div id="users" className="scroll-mt-24">
              <AdminControls
                user={user}
                users={users}
                username={username}
                setUsername={setUsername}
                email={email}
                setEmail={setEmail}
                password={password}
                setPassword={setPassword}
                role={role}
                setRole={setRole}
                isCreatingUser={isCreatingUser}
                createUser={createUser}
                editingUserId={editingUserId}
                setEditingUserId={setEditingUserId}
                adminUserNewPassword={adminUserNewPassword}
                setAdminUserNewPassword={setAdminUserNewPassword}
                changeUserPassword={changeUserPassword}
                deleteUser={deleteUser}
                changeUserRole={changeUserRole}
              />
            </div>

            {/* System */}
            <section id="system" className="scroll-mt-24 bg-[#111015]/92 border border-white/[0.08] rounded-xl p-6 md:p-7 space-y-5">
              <h2 className="text-lg font-semibold flex items-center text-white">
                <RefreshCw className="mr-2.5 text-purple-400 w-5 h-5" /> System
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-lg bg-[#0b0a0e] border border-white/[0.07]">
                  <div className="text-[11px] uppercase font-mono text-zinc-500">Version</div>
                  <div className="text-sm font-semibold font-mono text-purple-400 mt-0.5">v1</div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#0b0a0e] border border-white/[0.07]">
                  <div className="text-[11px] uppercase font-mono text-zinc-500">Status</div>
                  <div className="text-sm font-semibold font-mono text-emerald-400 mt-0.5">Up to date</div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#0b0a0e] border border-white/[0.07]">
                  <div className="text-[11px] uppercase font-mono text-zinc-500">Main Port</div>
                  <div className="text-sm font-semibold font-mono text-white mt-0.5">6767</div>
                </div>
                <div className="p-3.5 rounded-lg bg-[#0b0a0e] border border-white/[0.07]">
                  <div className="text-[11px] uppercase font-mono text-zinc-500">Driver</div>
                  <div className="text-sm font-semibold font-mono text-white mt-0.5">Docker</div>
                </div>
              </div>

              <p className="text-zinc-400 text-sm max-w-2xl">
                Trigger an automatic update of Zorvix Panel. This pulls the latest code and rebuilds the panel.
              </p>
              <button
                onClick={handleSystemUpdate}
                disabled={isUpdatingSystem}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/[0.05] hover:bg-white/[0.1] text-white text-sm font-medium rounded-lg border border-white/[0.1] disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${isUpdatingSystem ? "animate-spin" : ""}`} />
                {isUpdatingSystem ? "Updating..." : "Update Panel"}
              </button>
            </section>
          </div>
        </main>
      </div>

      {selectedImage && (
        <ImageCropper
          imageSrc={selectedImage}
          onCropComplete={handleCropComplete}
          onCancel={() => {
            setSelectedImage(null);
            setCroppingType(null);
          }}
          aspectRatio={1}
          title="Crop Logo"
        />
      )}

      {(isProcessing || isUpdatingLogo || isSavingSettings || isCreatingUser || isUpdatingSystem) && <LoadingOverlay />}
    </div>
  );
}
