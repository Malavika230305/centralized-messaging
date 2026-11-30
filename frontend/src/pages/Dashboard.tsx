
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import {
  getMyProfile,
  getAllUsers,
} from "../services/userService";

import type { UserProfile } from "../services/userService";

import {
  getMyConversations,
  startOneToOneConversation,
  pinConversation,
  unpinConversation,
} from "../services/conversationService";

import type { Conversation } from "../services/conversationService";

import Sidebar from "../components/layout/sidebar";

import ConversationList, {
  type ConversationItem,
} from "../components/chat/ConversationList";

import ChatWindow from "../components/chat/ChatWindow";
import UserDirectory from "../components/chat/UserDirectory";
import GroupModal from "../components/chat/GroupModal";

import {
  getMessages,
  type Message,
} from "../services/messageService";

function Dashboard() {
  const navigate = useNavigate();

  const [user, setUser] = useState<UserProfile | null>(null);
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [selectedId, setSelectedId] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [onlineUserIds, setOnlineUserIds] = useState<number[]>([]);

  const [showUserDirectory, setShowUserDirectory] = useState(false);

  const [showGroupModal, setShowGroupModal] = useState(false);
  const [groupModalMode, setGroupModalMode] = useState<"create" | "add">(
    "create"
  );

  const [activeGroupId, setActiveGroupId] = useState<number | undefined>();
  const [activeGroupParticipantIds, setActiveGroupParticipantIds] =
    useState<number[]>([]);

  const [viewFilter, setViewFilter] = useState<"all" | "groups">("all");

  // Convert API conversations into frontend items.
  const formatConversations = (
    apiConversations: Conversation[],
    users: UserProfile[],
    currentUserId: number
  ): ConversationItem[] => {
    return apiConversations.map((conversation) => {
      const otherParticipant = conversation.participants.find(
        (participant) => participant.user_id !== currentUserId
      );

      const otherUser = users.find(
        (item) => item.id === otherParticipant?.user_id
      );

      const conversationName = conversation.is_group
        ? conversation.name || `Group ${conversation.id}`
        : otherUser?.username ||
          `User ${otherParticipant?.user_id ?? ""}`;

      return {
        id: conversation.id,
        name: conversationName,
        unreadCount: Number(conversation.unread_count ?? 0),
        isPinned: Boolean(conversation.is_pinned),
        message: "Start a conversation",
        time: new Date(conversation.created_at).toLocaleDateString(),
        group: conversation.is_group,

        online:
          !conversation.is_group &&
          otherParticipant != null &&
          onlineUserIds.includes(otherParticipant.user_id),

        participantUserId: conversation.is_group
          ? null
          : otherParticipant?.user_id ?? null,

        participantUserIds: conversation.participants.map(
          (participant) => participant.user_id
        ),
      };
    });
  };

  // Get the latest message preview for each conversation.
  const addLatestMessagePreviews = async (
    items: ConversationItem[],
    currentUserId: number
  ): Promise<ConversationItem[]> => {
    return Promise.all(
      items.map(async (chat) => {
        try {
          const messages = await getMessages(chat.id);

          if (messages.length === 0) {
            return chat;
          }

          const latestMessage = [...messages].sort(
            (a, b) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          )[0];

          const sender =
            latestMessage.sender_id === currentUserId
              ? "You"
              : latestMessage.sender_username || "User";

          const preview = chat.group
            ? `${sender}: ${latestMessage.content}`
            : `${sender === "You" ? "You: " : ""}${latestMessage.content}`;

          return {
            ...chat,
            message: preview,
            time: new Date(latestMessage.created_at).toLocaleTimeString(
              [],
              {
                hour: "2-digit",
                minute: "2-digit",
              }
            ),
          };
        } catch {
          // Keep the conversation visible if message loading fails.
          return chat;
        }
      })
    );
  };

  // Refresh conversations and their latest message previews.
  const refreshConversations = async () => {
    if (!user) return;

    const [apiConversations, users] = await Promise.all([
      getMyConversations(),
      getAllUsers(),
    ]);

    const formatted = formatConversations(
      apiConversations,
      users,
      user.id
    );

    const conversationsWithPreviews = await addLatestMessagePreviews(
      formatted,
      user.id
    );

    setConversations(conversationsWithPreviews);
  };

  // Select a conversation and clear its unread badge.
  const handleSelectConversation = (conversationId: number) => {
    setSelectedId(conversationId);

    setConversations((previous) =>
      previous.map((chat) =>
        chat.id === conversationId
          ? { ...chat, unreadCount: 0 }
          : chat
      )
    );
  };

  // Pin or unpin a conversation.
  const handleTogglePin = async (
    conversationId: number,
    isPinned: boolean
  ) => {
    try {
      if (isPinned) {
        await pinConversation(conversationId);
      } else {
        await unpinConversation(conversationId);
      }

      // Update the conversation list after successful API response.
      setConversations((previous) =>
        previous.map((chat) =>
          chat.id === conversationId
            ? { ...chat, isPinned }
            : chat
        )
      );

    } catch (error) {
      console.error("Unable to update conversation pin status:", error);
      window.alert("Unable to update pin status. Please try again.");
    }
};

  // Load profile and conversations.
  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");

        const profile = await getMyProfile();

        if (!active) return;

        setUser(profile);

        const [conversationResult, userResult] =
          await Promise.allSettled([
            getMyConversations(),
            getAllUsers(),
          ]);

        if (!active) return;

        if (conversationResult.status === "rejected") {
          throw conversationResult.reason;
        }

        const apiConversations = conversationResult.value;

        const users =
          userResult.status === "fulfilled"
            ? userResult.value
            : [];

        const formattedConversations = formatConversations(
          apiConversations,
          users,
          profile.id
        );

        const conversationsWithPreviews =
          await addLatestMessagePreviews(
            formattedConversations,
            profile.id
          );

        if (!active) return;

        setConversations(conversationsWithPreviews);

        if (conversationsWithPreviews.length > 0) {
          setSelectedId(conversationsWithPreviews[0].id);
        }
      } catch (err: any) {
        if (
          err.response?.status === 401 ||
          err.response?.status === 403
        ) {
          sessionStorage.removeItem("access_token");
          navigate("/login", { replace: true });
          return;
        }

        if (active) {
          setError("Unable to load conversations. Please try again.");
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();

    return () => {
      active = false;
    };
  }, [navigate]);

  // Shared WebSocket connection.
  useEffect(() => {
    if (!user) return;

    const token = sessionStorage.getItem("access_token");
    const wsUrl = import.meta.env.VITE_WS_BASE_URL;

    if (!token || !wsUrl) {
      console.error("WebSocket token or URL is missing.");
      return;
    }

    const connection = new WebSocket(
      `${wsUrl}?token=${encodeURIComponent(token)}`
    );

    setSocket(connection);

    connection.onopen = () => {
      console.log("Quivora WebSocket connected.");
    };

    connection.onmessage = (event) => {
      try {
        const result = JSON.parse(event.data);

        // Update latest message preview and unread count.
        if (result.type === "new_message" && result.data) {
          const incoming = result.data as Message;

          setConversations((previous) => {
            const conversationIndex = previous.findIndex(
              (chat) => chat.id === incoming.conversation_id
            );

            if (conversationIndex === -1) {
              // Refresh in case this is a newly added conversation.
              void refreshConversations();
              return previous;
            }

            const currentConversation = previous[conversationIndex];

            const isIncomingMessage = incoming.sender_id !== user.id;
            const isInactiveConversation =
              incoming.conversation_id !== selectedId;

            const sender =
              incoming.sender_id === user.id
                ? "You"
                : incoming.sender_username || "User";

            const preview = currentConversation.group
              ? `${sender}: ${incoming.content}`
              : `${sender === "You" ? "You: " : ""}${incoming.content}`;

            const updatedConversation: ConversationItem = {
              ...currentConversation,
              message: preview,
              time: new Date(incoming.created_at).toLocaleTimeString(
                [],
                {
                  hour: "2-digit",
                  minute: "2-digit",
                }
              ),

              unreadCount:
                isIncomingMessage && isInactiveConversation
                  ? (currentConversation.unreadCount ?? 0) + 1
                  : currentConversation.unreadCount ?? 0,
            };

            // Move the conversation with the latest message to the top.
            return [
              updatedConversation,
              ...previous.filter(
                (chat) => chat.id !== incoming.conversation_id
              ),
            ];
          });
        }

        // Online users snapshot.
        if (result.type === "presence_snapshot") {
          setOnlineUserIds(
            (result.online_user_ids || []).map(Number)
          );
        }

        // Individual online/offline status.
        if (result.type === "presence") {
          const changedUserId = Number(result.user_id);

          setOnlineUserIds((previous) => {
            if (result.is_online) {
              return previous.includes(changedUserId)
                ? previous
                : [...previous, changedUserId];
            }

            return previous.filter((id) => id !== changedUserId);
          });
        }

        // Real-time group creation / membership updates.
        if (result.type === "conversation_updated") {
          void (async () => {
            try {
              await refreshConversations();

              const updatedConversationId = Number(
                result.data?.id
              );

              if (updatedConversationId) {
                setSelectedId((previous) =>
                  previous || updatedConversationId
                );
              }
            } catch {
              console.error("Unable to refresh conversations.");
            }
          })();
        }
      } catch {
        console.error("Invalid WebSocket event.");
      }
    };

    connection.onerror = () => {
      console.error("Quivora WebSocket connection error.");
    };

    connection.onclose = () => {
      console.log("Quivora WebSocket disconnected.");

      setSocket((previous) =>
        previous === connection ? null : previous
      );
    };

    return () => {
      connection.close();

      setSocket((previous) =>
        previous === connection ? null : previous
      );
    };
  }, [user?.id, selectedId]);

  // Update online indicators.
  useEffect(() => {
    setConversations((previous) =>
      previous.map((conversation) => ({
        ...conversation,
        online:
          conversation.participantUserId != null &&
          onlineUserIds.includes(conversation.participantUserId),
      }))
    );
  }, [onlineUserIds]);

  // Start one-to-one conversation.
  const handleStartChat = async (selectedUser: UserProfile) => {
    const conversation = await startOneToOneConversation(
      selectedUser.id
    );

    const existingConversation = conversations.find(
      (item) => item.id === conversation.id
    );

    if (!existingConversation) {
      const newConversation: ConversationItem = {
        id: conversation.id,
        name: selectedUser.username,
        message: "Start a conversation",
        time: new Date(conversation.created_at).toLocaleDateString(),
        group: false,
        online: onlineUserIds.includes(selectedUser.id),
        unreadCount: 0,
        participantUserId: selectedUser.id,
        participantUserIds: [user!.id, selectedUser.id],
      };

      setConversations((previous) => [
        newConversation,
        ...previous,
      ]);
    }

    handleSelectConversation(conversation.id);
    setShowUserDirectory(false);
  };

  // Create group modal.
  const handleCreateGroup = () => {
    setGroupModalMode("create");
    setActiveGroupId(undefined);
    setActiveGroupParticipantIds([]);
    setShowGroupModal(true);
  };

  // Add members modal.
  const handleAddMembers = (conversation: ConversationItem) => {
    if (!conversation.group) return;

    setGroupModalMode("add");
    setActiveGroupId(conversation.id);

    setActiveGroupParticipantIds(
      conversation.participantUserIds || []
    );

    setShowGroupModal(true);
  };

  // Refresh after group operation.
  const handleGroupCompleted = async () => {
    try {
      const previousIds = new Set(
        conversations.map((item) => item.id)
      );

      await refreshConversations();

      if (groupModalMode === "add" && activeGroupId != null) {
        handleSelectConversation(activeGroupId);
      }

      if (groupModalMode === "create") {
        const apiConversations = await getMyConversations();
        const users = await getAllUsers();

        const formatted = formatConversations(
          apiConversations,
          users,
          user!.id
        );

        const updated = await addLatestMessagePreviews(
          formatted,
          user!.id
        );

        setConversations(updated);

        const newlyCreatedGroup = updated.find(
          (item) => item.group && !previousIds.has(item.id)
        );

        if (newlyCreatedGroup) {
          handleSelectConversation(newlyCreatedGroup.id);
        }
      }

      setShowGroupModal(false);
    } catch {
      setError(
        "Group operation completed, but the conversation list could not refresh."
      );
    }
  };

  // Logout.
  const handleLogout = () => {
    sessionStorage.removeItem("access_token");
    navigate("/login", { replace: true });
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
        Loading dashboard...
      </div>
    );
  }

  if (error || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-red-600 dark:bg-slate-950 dark:text-red-400">
        {error || "Unable to load your profile."}
      </div>
    );
  }

  const selectedConversation = conversations.find(
    (conversation) => conversation.id === selectedId
  );

  const selectedUserOnline =
    selectedConversation?.participantUserId != null &&
    onlineUserIds.includes(selectedConversation.participantUserId);

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 dark:bg-slate-950">
      <Sidebar
        username={user.username}
        email={user.email}
        onLogout={handleLogout}
        onViewChange={setViewFilter}
      />

      <ConversationList
        conversations={conversations}
        selectedId={selectedId}
        onSelect={handleSelectConversation}
        onNewChat={() => setShowUserDirectory(true)}
        onCreateGroup={handleCreateGroup}
        onTogglePin={handleTogglePin}
        viewFilter={viewFilter}
      />

      <ChatWindow
        conversation={selectedConversation}
        currentUserId={user.id}
        socket={socket}
        isOnline={selectedUserOnline}
        onAddMembers={() => {
          if (selectedConversation?.group) {
            handleAddMembers(selectedConversation);
          }
        }}
      />

      {showUserDirectory && (
        <UserDirectory
          currentUserId={user.id}
          onlineUserIds={onlineUserIds}
          onClose={() => setShowUserDirectory(false)}
          onStartChat={handleStartChat}
        />
      )}

      {showGroupModal && (
        <GroupModal
          mode={groupModalMode}
          conversationId={activeGroupId}
          currentUserId={user.id}
          existingParticipantIds={activeGroupParticipantIds}
          onClose={() => setShowGroupModal(false)}
          onCompleted={handleGroupCompleted}
        />
      )}
    </div>
  );
}

export default Dashboard;

