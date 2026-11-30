import { useEffect, useState } from "react";
import { Search, X, MessageCircle, Users } from "lucide-react";

import {
  getAllUsers,
  type UserProfile,
} from "../../services/userService";

interface Props {
  currentUserId: number;
  onlineUserIds: number[];
  onClose: () => void;
  onStartChat: (user: UserProfile) => Promise<void>;
}

function UserDirectory({
  currentUserId,
  onlineUserIds,
  onClose,
  onStartChat,
}: Props) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadUsers = async () => {
      try {
        setLoading(true);
        setError("");

        const result = await getAllUsers(search, 0, 100);

        if (active) {
          setUsers(
            result.filter(
                (user) => Number(user.id) !== Number(currentUserId)
            )
            );
        }
      } catch {
        if (active) {
          setError("Unable to load users. Please try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const timeout = window.setTimeout(loadUsers, 250);

    return () => {
      active = false;
      window.clearTimeout(timeout);
    };
  }, [search, currentUserId]);

  const handleStartChat = async (user: UserProfile) => {
    try {
      setSelectedUserId(user.id);
      setError("");
      await onStartChat(user);
    } catch {
      setError("Unable to start conversation. Please try again.");
      setSelectedUserId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <section className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <header className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              New Conversation
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Find and connect with Quivora users
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Close"
          >
            <X size={20} />
          </button>
        </header>

        <div className="p-4">
          <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-3 dark:bg-slate-800">
            <Search size={18} className="text-slate-400" />

            <input
              autoFocus
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search username or email..."
              className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
            />
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          {loading && (
            <p className="p-6 text-center text-sm text-slate-500">
              Loading users...
            </p>
          )}

          {!loading && error && (
            <p className="p-6 text-center text-sm text-red-500">
              {error}
            </p>
          )}

          {!loading && !error && users.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">
              No users found.
            </p>
          )}

          {!loading &&
            users.map((user) => {
              const online = onlineUserIds.includes(user.id);

              return (
                <div
                  key={user.id}
                  className="mb-2 flex items-center gap-3 rounded-xl p-3 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-semibold text-white">
                    {user.username.charAt(0).toUpperCase()}

                    <span
                      className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white dark:border-slate-900 ${
                        online ? "bg-green-500" : "bg-slate-400"
                      }`}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {user.username}
                    </p>

                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {user.email}
                    </p>

                    <p className="mt-1 text-[11px] text-slate-500">
                      {online ? "Online" : "Offline"}
                    </p>
                  </div>

                  <button
                    onClick={() => handleStartChat(user)}
                    disabled={selectedUserId !== null}
                    className="flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {selectedUserId === user.id ? (
                      "Opening..."
                    ) : (
                      <>
                        <MessageCircle size={15} />
                        Chat
                      </>
                    )}
                  </button>
                </div>
              );
            })}
        </div>

        <footer className="flex items-center gap-2 border-t border-slate-200 px-5 py-3 text-xs text-slate-500 dark:border-slate-800">
          <Users size={15} />
          Registered Quivora users
        </footer>
      </section>
    </div>
  );
}

export default UserDirectory;