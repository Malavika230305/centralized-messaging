
import { useState } from "react";
import {
  MessageCircle,
  Users,
  UserRound,
  Settings,
  LogOut,
  X,
  Mail,
  Palette,
} from "lucide-react";

import ThemeToggle from "../common/ThemeToggle";

interface Props {
  username: string;
  email: string;
  onLogout: () => void;
  onViewChange: (view: "all" | "groups") => void;
}

function Sidebar({
  username,
  email,
  onLogout,
  onViewChange,
}: Props) {
  const [showProfile, setShowProfile] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [activeView, setActiveView] = useState<"all" | "groups">("all");

  const handleViewChange = (view: "all" | "groups") => {
    setActiveView(view);
    onViewChange(view);
    setShowProfile(false);
    setShowSettings(false);
  };

  return (
    <aside className="relative flex w-[76px] shrink-0 flex-col items-center border-r border-slate-200 bg-white py-5 dark:border-slate-800 dark:bg-slate-900">

      {/* Quivora Logo */}
      <div
        title="Quivora"
        className="mb-10 flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg"
      >
        <MessageCircle size={24} />
      </div>

      {/* Navigation */}
      <nav className="flex flex-1 flex-col gap-5">

        {/* Messages */}
        <button
          type="button"
          title="Messages"
          onClick={() => handleViewChange("all")}
          className={`rounded-xl p-3 transition ${
            activeView === "all"
              ? "bg-blue-600 text-white"
              : "text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          <MessageCircle size={21} />
        </button>

        {/* Groups */}
        <button
          type="button"
          title="Groups"
          onClick={() => handleViewChange("groups")}
          className={`rounded-xl p-3 transition ${
            activeView === "groups"
              ? "bg-blue-600 text-white"
              : "text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          <Users size={21} />
        </button>

        {/* Profile */}
        <button
          type="button"
          title="Profile"
          onClick={() => {
            setShowProfile(true);
            setShowSettings(false);
          }}
          className="rounded-xl p-3 text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <UserRound size={21} />
        </button>

        {/* Settings */}
        <button
          type="button"
          title="Settings"
          onClick={() => {
            setShowSettings(true);
            setShowProfile(false);
          }}
          className={`rounded-xl p-3 transition ${
            showSettings
              ? "bg-blue-600 text-white"
              : "text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          }`}
        >
          <Settings size={21} />
        </button>
      </nav>

      {/* Theme Toggle */}
      <div className="mb-5">
        <ThemeToggle />
      </div>

      {/* User Avatar */}
      <button
        type="button"
        title={username}
        onClick={() => {
          setShowProfile(true);
          setShowSettings(false);
        }}
        className="mb-4 flex h-10 w-10 items-center justify-center rounded-full bg-indigo-600 font-semibold text-white"
      >
        {username.charAt(0).toUpperCase()}
      </button>

      {/* Logout */}
      <button
        type="button"
        onClick={onLogout}
        title="Logout"
        className="rounded-xl p-3 text-red-500 hover:bg-red-50 dark:hover:bg-slate-800"
      >
        <LogOut size={21} />
      </button>

      {/* Profile Panel */}
      {showProfile && (
        <div className="absolute bottom-20 left-[85px] z-50 w-72 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900">

          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              My Profile
            </h2>

            <button
              type="button"
              onClick={() => setShowProfile(false)}
              className="text-slate-500 hover:text-red-500"
            >
              <X size={20} />
            </button>
          </div>

          <div className="mb-5 flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-xl font-bold text-white">
              {username.charAt(0).toUpperCase()}
            </div>

            <div className="min-w-0">
              <p className="font-semibold text-slate-900 dark:text-white">
                {username}
              </p>
              <p className="text-sm text-slate-500">
                Quivora User
              </p>
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-700">
            <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
              <UserRound size={17} />
              <span>{username}</span>
            </div>

            <div className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
              <Mail size={17} />
              <span className="break-all">{email}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100 dark:bg-red-950 dark:text-red-400"
          >
            <LogOut size={17} />
            Logout
          </button>
        </div>
      )}

      {/* Settings Panel */}
      {showSettings && (
        <div className="absolute bottom-20 left-[85px] z-50 w-64 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-700 dark:bg-slate-900">

          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Settings
            </h2>

            <button
              type="button"
              onClick={() => setShowSettings(false)}
              className="text-slate-500 hover:text-red-500"
            >
              <X size={20} />
            </button>
          </div>

          <div className="flex items-center gap-3 border-b border-slate-200 pb-4 dark:border-slate-700">
            <Palette size={19} className="text-slate-500" />

            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                Appearance
              </p>
              <p className="text-xs text-slate-500">
                Change application theme
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <span className="text-sm text-slate-700 dark:text-slate-300">
              Theme
            </span>

            <ThemeToggle />
          </div>
        </div>
      )}
    </aside>
  );
}

export default Sidebar;
