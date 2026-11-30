
import { useEffect, useState } from "react";
import { Search, X, Users, Check } from "lucide-react";

import {
  getAllUsers,
  type UserProfile,
} from "../../services/userService";

import {
  createGroupConversation,
  addGroupParticipant,
} from "../../services/conversationService";

interface Props {
  mode: "create" | "add";
  conversationId?: number;
  currentUserId: number;
  existingParticipantIds?: number[];
  onClose: () => void;
  onCompleted: () => void;
}

function GroupModal({
  mode,
  conversationId,
  currentUserId,
  existingParticipantIds = [],
  onClose,
  onCompleted,
}: Props) {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [groupName, setGroupName] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    const loadUsers = async () => {
      try {
        const result = await getAllUsers();

        if (active) {
          setUsers(
            result.filter(
              (user) =>
                Number(user.id) !== Number(currentUserId) &&
                !existingParticipantIds.includes(Number(user.id))
            )
          );
        }
      } catch {
        if (active) setError("Unable to load users.");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadUsers();

    return () => {
      active = false;
    };
  }, [currentUserId, existingParticipantIds]);

  const toggleUser = (userId: number) => {
    setSelectedIds((previous) =>
      previous.includes(userId)
        ? previous.filter((id) => id !== userId)
        : [...previous, userId]
    );
  };

  const filteredUsers = users.filter((user) => {
    const term = search.toLowerCase();

    return (
      user.username.toLowerCase().includes(term) ||
      user.email.toLowerCase().includes(term)
    );
  });

  const handleSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();
    setError("");

    if (mode === "create" && !groupName.trim()) {
      setError("Please enter a group name.");
      return;
    }

    if (mode === "create" && selectedIds.length < 2) {
      setError("Select at least two other users to create a group.");
      return;
    }

    if (mode === "add" && selectedIds.length < 1) {
      setError("Select at least one user to add.");
      return;
    }

    try {
      setSubmitting(true);

      if (mode === "create") {
        await createGroupConversation(groupName.trim(), selectedIds);
      } else {
        if (!conversationId) {
          throw new Error("Group conversation ID is missing.");
        }

        for (const userId of selectedIds) {
          await addGroupParticipant(conversationId, userId);
        }
      }

      onCompleted();
    } catch (err: any) {
      setError(
        err.response?.data?.detail ||
          err.message ||
          "Unable to complete the group operation."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <header className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {mode === "create" ? "Create Group" : "Add Participants"}
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {mode === "create"
                ? "Create a group and connect with multiple users"
                : "Select users to add to this group"}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Close"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={20} />
          </button>
        </header>

        <div className="space-y-3 p-4">
          {mode === "create" && (
            <input
              value={groupName}
              onChange={(event) => setGroupName(event.target.value)}
              placeholder="Enter group name"
              maxLength={100}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          )}

          <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3 py-3 dark:bg-slate-800">
            <Search size={18} className="text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search users..."
              className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
            />
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Select participants</span>
            <span>{selectedIds.length} selected</span>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
          {loading && (
            <p className="p-6 text-center text-sm text-slate-500">
              Loading users...
            </p>
          )}

          {!loading && filteredUsers.length === 0 && (
            <p className="p-6 text-center text-sm text-slate-500">
              No available users found.
            </p>
          )}

          {!loading &&
            filteredUsers.map((user) => {
              const selected = selectedIds.includes(Number(user.id));

              return (
                <button
                  key={user.id}
                  type="button"
                  onClick={() => toggleUser(Number(user.id))}
                  className={`mb-2 flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                    selected
                      ? "bg-blue-50 ring-1 ring-blue-500 dark:bg-blue-950/40"
                      : "hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-semibold text-white">
                    {user.username.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {user.username}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {user.email}
                    </p>
                  </div>

                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                      selected
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-300 text-transparent dark:border-slate-600"
                    }`}
                  >
                    <Check size={14} />
                  </span>
                </button>
              );
            })}
        </div>

        <footer className="border-t border-slate-200 p-4 dark:border-slate-800">
          {error && (
            <p className="mb-3 text-sm text-red-500">{error}</p>
          )}

          <button
            type="submit"
            disabled={submitting || loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Users size={17} />
            {submitting
              ? "Please wait..."
              : mode === "create"
                ? "Create Group"
                : "Add Selected Members"}
          </button>
        </footer>
      </form>
    </div>
  );
}

export default GroupModal;