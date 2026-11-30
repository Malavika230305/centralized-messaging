
import { Search, Plus, Users, Pin } from "lucide-react";
import { useState } from "react";

export interface ConversationItem {
  id: number;
  name: string;
  message: string;
  time: string;
  group: boolean;
  online: boolean;
  unreadCount?: number;
  participantUserId?: number | null;
  participantUserIds?: number[];
  isPinned?: boolean;
}

interface Props {
  conversations: ConversationItem[];
  selectedId: number;
  onSelect: (id: number) => void;
  onNewChat: () => void;
  onCreateGroup: () => void;
  onTogglePin: (id: number, isPinned: boolean) => void;
  viewFilter: "all" | "groups";
}

function ConversationList({
  conversations,
  selectedId,
  onSelect,
  onNewChat,
  onCreateGroup,
  onTogglePin,
  viewFilter,
}: Props) {
  const [search, setSearch] = useState("");

  // Filter conversations based on sidebar selection and search.
  const filtered = conversations.filter((chat) => {
    const matchesSearch = chat.name
      .toLowerCase()
      .includes(search.toLowerCase().trim());

    const matchesView = viewFilter === "all" || chat.group;

    return matchesSearch && matchesView;
  });

  // Display pinned conversations first.
  const sortedConversations = [...filtered].sort(
    (a, b) => Number(b.isPinned ?? false) - Number(a.isPinned ?? false)
  );

  return (
    <section className="flex h-full w-full shrink-0 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:w-[320px]">

      {/* Header */}
      <div className="border-b border-slate-200 p-5 dark:border-slate-800">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {viewFilter === "groups" ? "Groups" : "Messages"}
            </h1>

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {viewFilter === "groups"
                ? "Your group conversations"
                : "Stay connected"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              title="New conversation"
              onClick={onNewChat}
              className="rounded-lg bg-blue-600 p-2 text-white transition hover:bg-blue-700"
            >
              <Plus size={20} />
            </button>

            <button
              type="button"
              title="Create group"
              onClick={onCreateGroup}
              className="rounded-lg bg-indigo-600 p-2 text-white transition hover:bg-indigo-700"
            >
              <Users size={19} />
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-3 dark:bg-slate-800">
          <Search size={18} className="shrink-0 text-slate-400" />

          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={
              viewFilter === "groups"
                ? "Search groups..."
                : "Search conversations..."
            }
            className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />
        </div>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto p-3">
        <p className="mb-3 px-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          {viewFilter === "groups"
            ? "Your groups"
            : "Recent conversations"}
        </p>

        {sortedConversations.map((chat) => (
          <div
            key={chat.id}
            className={`mb-2 flex items-center gap-2 rounded-xl transition ${
              selectedId === chat.id
                ? "bg-blue-50 dark:bg-blue-950/50"
                : "hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            {/* Conversation selection */}
            <button
              type="button"
              onClick={() => onSelect(chat.id)}
              className="flex min-w-0 flex-1 items-center gap-3 p-3 text-left"
            >
              {/* Avatar */}
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-semibold text-white">
                {chat.group ? (
                  <Users size={20} />
                ) : (
                  chat.name.charAt(0).toUpperCase()
                )}

                {/* Online indicator */}
                {!chat.group && chat.online && (
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-green-500 dark:border-slate-900" />
                )}
              </div>

              {/* Conversation details */}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {chat.name}
                  </span>

                  <div className="flex shrink-0 items-center gap-2">
                    <span className="text-[10px] text-slate-400">
                      {chat.time}
                    </span>

                    {/* Unread message badge */}
                    {(chat.unreadCount ?? 0) > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1.5 text-[10px] font-bold text-white">
                        {chat.unreadCount! > 99
                          ? "99+"
                          : chat.unreadCount}
                      </span>
                    )}
                  </div>
                </div>

                <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
                  {chat.online && !chat.group
                    ? "Online"
                    : chat.message}
                </p>
              </div>
            </button>

            {/* Pin / Unpin button */}
            <button
              type="button"
              title={chat.isPinned ? "Unpin conversation" : "Pin conversation"}
              aria-label={chat.isPinned ? "Unpin conversation" : "Pin conversation"}
              onClick={() => onTogglePin(chat.id, !chat.isPinned)}
              className={`mr-2 rounded-lg p-2 transition ${
                chat.isPinned
                  ? "text-blue-600 hover:bg-blue-100 dark:text-blue-400 dark:hover:bg-blue-900/40"
                  : "text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white"
              }`}
            >
              <Pin
                size={17}
                className={chat.isPinned ? "fill-current" : ""}
              />
            </button>
          </div>
        ))}

        {/* Empty state */}
        {sortedConversations.length === 0 && (
          <div className="px-4 py-10 text-center">
            <div className="mb-3 flex justify-center text-slate-400">
              <Users size={30} />
            </div>

            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              {viewFilter === "groups"
                ? "No groups found"
                : "No conversations found"}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {search
                ? "Try another search."
                : viewFilter === "groups"
                  ? "Create a group to get started."
                  : "Start a new conversation."}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default ConversationList;
