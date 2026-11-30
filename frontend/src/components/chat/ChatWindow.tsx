
import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";

import {
  Phone,
  Video,
  MoreVertical,
  Paperclip,
  Send,
  Users,
  Pencil,
  Trash2,
  Check,
  CheckCheck,
  X,
  SmilePlus,
} from "lucide-react";

import type { ConversationItem } from "./ConversationList";

import {
  getMessages,
  sendMessage,
  updateMessage,
  deleteMessage,
  markMessageRead,
  type Message,
} from "../../services/messageService";

import { getApiErrorMessage } from "../../api/axios";

interface Props {
  conversation: ConversationItem | undefined;
  currentUserId: number;
  socket: WebSocket | null;
  isOnline: boolean;
  onAddMembers: () => void;
}

interface TypingUser {
  userId: number;
  username: string;
}

const REACTION_EMOJIS = [
  "👍",
  "❤️",
  "😂",
  "😮",
  "😢",
  "🙏",
  "🔥",
  "👏",
];

function ChatWindow({
  conversation,
  currentUserId,
  socket,
  isOnline,
  onAddMembers,
}: Props) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editContent, setEditContent] = useState("");

  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [reactionPickerMessageId, setReactionPickerMessageId] =
    useState<number | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const typingStopTimerRef =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  const typingUsersTimersRef = useRef<
    Record<number, ReturnType<typeof setTimeout>>
  >({});

  const isTypingRef = useRef(false);

  // ----------------------------------
  // TYPING INDICATOR
  // ----------------------------------

  const sendTypingStatus = (isTyping: boolean) => {
    if (!conversation || socket?.readyState !== WebSocket.OPEN) {
      return;
    }

    try {
      socket.send(
        JSON.stringify({
          type: "typing",
          conversation_id: conversation.id,
          is_typing: isTyping,
        })
      );
    } catch (err) {
      console.error("Unable to send typing status:", err);
    }
  };

  const stopTyping = () => {
    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
      typingStopTimerRef.current = null;
    }

    if (isTypingRef.current) {
      sendTypingStatus(false);
      isTypingRef.current = false;
    }
  };

  const handleMessageChange = (value: string) => {
    setMessage(value);

    if (!value.trim()) {
      stopTyping();
      return;
    }

    if (!isTypingRef.current) {
      isTypingRef.current = true;
      sendTypingStatus(true);
    }

    if (typingStopTimerRef.current) {
      clearTimeout(typingStopTimerRef.current);
    }

    typingStopTimerRef.current = setTimeout(() => {
      sendTypingStatus(false);
      isTypingRef.current = false;
      typingStopTimerRef.current = null;
    }, 1500);
  };

  // ----------------------------------
  // LOAD CONVERSATION MESSAGES
  // ----------------------------------

  useEffect(() => {
    if (!conversation) {
      setMessages([]);
      setError("");
      setLoading(false);
      return;
    }

    let active = true;

    const loadMessages = async () => {
      try {
        setLoading(true);
        setError("");
        setMessages([]);

        const data = await getMessages(conversation.id);

        if (!active) return;

        setMessages(data);

        // Mark received messages as read.
        data
          .filter((item) => item.sender_id !== currentUserId)
          .forEach((item) => {
            if (socket?.readyState === WebSocket.OPEN) {
              try {
                socket.send(
                  JSON.stringify({
                    type: "read_message",
                    message_id: item.id,
                  })
                );
              } catch {
                void markMessageRead(item.id).catch(() => {});
              }
            } else {
              void markMessageRead(item.id).catch(() => {});
            }
          });
      } catch (err: unknown) {
        if (active) {
          setError(
            getApiErrorMessage(
              err,
              "Unable to load messages. Please try again."
            )
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadMessages();

    return () => {
      active = false;
    };
  }, [conversation?.id, currentUserId, socket]);

  // ----------------------------------
  // WEBSOCKET MESSAGE EVENTS
  // ----------------------------------

  useEffect(() => {
    if (!socket || !conversation) return;

    const handleSocketMessage = (event: MessageEvent) => {
      try {
        const result = JSON.parse(event.data);
        const data = result.data;

        // Typing indicator
        if (result.type === "typing" && data) {
          const typingConversationId = Number(data.conversation_id);
          const typingUserId = Number(data.user_id);

          if (
            typingConversationId !== conversation.id ||
            typingUserId === currentUserId
          ) {
            return;
          }

          if (typingUsersTimersRef.current[typingUserId]) {
            clearTimeout(
              typingUsersTimersRef.current[typingUserId]
            );
          }

          if (data.is_typing) {
            setTypingUsers((previous) => {
              const exists = previous.some(
                (item) => item.userId === typingUserId
              );

              if (exists) {
                return previous.map((item) =>
                  item.userId === typingUserId
                    ? {
                        ...item,
                        username:
                          data.username || `User ${typingUserId}`,
                      }
                    : item
                );
              }

              return [
                ...previous,
                {
                  userId: typingUserId,
                  username:
                    data.username || `User ${typingUserId}`,
                },
              ];
            });

            typingUsersTimersRef.current[typingUserId] =
              setTimeout(() => {
                setTypingUsers((previous) =>
                  previous.filter(
                    (item) => item.userId !== typingUserId
                  )
                );

                delete typingUsersTimersRef.current[typingUserId];
              }, 10000);
          } else {
            setTypingUsers((previous) =>
              previous.filter(
                (item) => item.userId !== typingUserId
              )
            );

            delete typingUsersTimersRef.current[typingUserId];
          }

          return;
        }

        // New message
        if (result.type === "new_message" && data) {
          const incoming = data as Message;

          if (incoming.conversation_id !== conversation.id) return;

          setMessages((previous) => {
            if (previous.some((item) => item.id === incoming.id)) {
              return previous;
            }

            return [...previous, incoming];
          });

          // Automatically mark received messages as read.
          if (incoming.sender_id !== currentUserId) {
            if (socket.readyState === WebSocket.OPEN) {
              socket.send(
                JSON.stringify({
                  type: "read_message",
                  message_id: incoming.id,
                })
              );
            } else {
              void markMessageRead(incoming.id).catch(() => {});
            }
          }

          return;
        }

        // Message edited
        if (result.type === "message_updated" && data) {
          const updated = data as Message;

          if (updated.conversation_id !== conversation.id) return;

          setMessages((previous) =>
            previous.map((item) =>
              item.id === updated.id ? updated : item
            )
          );

          return;
        }

        // Message deleted
        if (result.type === "message_deleted") {
          const deletedId = Number(
            data?.message_id ?? result.message_id
          );

          setMessages((previous) =>
            previous.filter((item) => item.id !== deletedId)
          );

          return;
        }

        // Read receipt update
        if (result.type === "message_read" && data) {
          const messageId = Number(data.message_id);
          const readerId = Number(data.user_id);

          setMessages((previous) =>
            previous.map((item) => {
              if (item.id !== messageId) {
                return item;
              }

              const existingReceipts = item.receipts ?? [];

              const receiptExists = existingReceipts.some(
                (receipt) =>
                  Number(receipt.user_id) === readerId
              );

              const updatedReceipts = receiptExists
                ? existingReceipts.map((receipt) =>
                    Number(receipt.user_id) === readerId
                      ? { ...receipt, ...data }
                      : receipt
                  )
                : [...existingReceipts, data];

              return {
                ...item,
                receipts: updatedReceipts,
              };
            })
          );

          return;
        }

        // Message reactions
        if (
          (result.type === "reaction_added" ||
            result.type === "reaction_removed") &&
          data
        ) {
          const updatedMessage = data as Message;

          if (
            updatedMessage.conversation_id !== conversation.id
          ) {
            return;
          }

          setMessages((previous) =>
            previous.map((item) =>
              item.id === updatedMessage.id
                ? updatedMessage
                : item
            )
          );

          return;
        }

        // WebSocket error
        if (result.type === "error") {
          console.error("WebSocket error:", result.message);

          setError(
            result.message ||
              "Message operation failed. Please try again."
          );
        }
      } catch {
        console.error("Invalid WebSocket response.");
      }
    };

    socket.addEventListener("message", handleSocketMessage);

    return () => {
      socket.removeEventListener("message", handleSocketMessage);
    };
  }, [socket, conversation?.id, currentUserId]);

  // ----------------------------------
  // TYPING TIMER CLEANUP
  // ----------------------------------

  useEffect(() => {
    setTypingUsers([]);

    return () => {
      if (typingStopTimerRef.current) {
        clearTimeout(typingStopTimerRef.current);
        typingStopTimerRef.current = null;
      }

      if (
        isTypingRef.current &&
        socket?.readyState === WebSocket.OPEN
      ) {
        socket.send(
          JSON.stringify({
            type: "typing",
            conversation_id: conversation?.id,
            is_typing: false,
          })
        );
      }

      isTypingRef.current = false;

      Object.values(typingUsersTimersRef.current).forEach(
        (timer) => clearTimeout(timer)
      );

      typingUsersTimersRef.current = {};
    };
  }, [conversation?.id, socket]);

  // ----------------------------------
  // AUTO SCROLL
  // ----------------------------------

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, typingUsers]);

  // ----------------------------------
  // SEND MESSAGE
  // ----------------------------------

  const handleSend = async (
    event?: FormEvent<HTMLFormElement>
  ) => {
    event?.preventDefault();

    const content = message.trim();

    if (!content || !conversation) return;

    stopTyping();

    setError("");
    setMessage("");

    try {
      if (socket?.readyState === WebSocket.OPEN) {
        socket.send(
          JSON.stringify({
            type: "send_message",
            conversation_id: conversation.id,
            content,
          })
        );
      } else {
        const savedMessage = await sendMessage({
          conversation_id: conversation.id,
          content,
        });

        setMessages((previous) =>
          previous.some((item) => item.id === savedMessage.id)
            ? previous
            : [...previous, savedMessage]
        );
      }
    } catch (err: unknown) {
      setMessage(content);

      setError(
        getApiErrorMessage(
          err,
          "Unable to send message. Please try again."
        )
      );
    }
  };

  // Enter sends; Shift + Enter inserts a new line.
  const handleInputKeyDown = (
    event: KeyboardEvent<HTMLTextAreaElement>
  ) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSend();
    }
  };

  // ----------------------------------
  // MESSAGE REACTIONS
  // ----------------------------------

  const handleReaction = (item: Message, emoji: string) => {
    if (socket?.readyState !== WebSocket.OPEN) {
      setError("Reconnect to the chat before reacting.");
      return;
    }

    const existingReaction = (item.reactions ?? []).find(
      (reaction) => reaction.user_id === currentUserId
    );

    const action =
      existingReaction?.emoji === emoji
        ? "remove_reaction"
        : "react_message";

    try {
      setError("");

      socket.send(
        JSON.stringify(
          action === "remove_reaction"
            ? {
                type: "remove_reaction",
                message_id: item.id,
              }
            : {
                type: "react_message",
                message_id: item.id,
                emoji,
              }
        )
      );

      setReactionPickerMessageId(null);
    } catch {
      setError("Unable to send reaction. Please try again.");
    }
  };

  const getReactionGroups = (item: Message) => {
    const groups = new Map<
      string,
      { emoji: string; count: number; selected: boolean }
    >();

    (item.reactions ?? []).forEach((reaction) => {
      const existing = groups.get(reaction.emoji);

      if (existing) {
        existing.count += 1;

        if (reaction.user_id === currentUserId) {
          existing.selected = true;
        }
      } else {
        groups.set(reaction.emoji, {
          emoji: reaction.emoji,
          count: 1,
          selected: reaction.user_id === currentUserId,
        });
      }
    });

    return Array.from(groups.values());
  };

  // ----------------------------------
  // EDIT OWN MESSAGE
  // ----------------------------------

  const handleEdit = async (item: Message) => {
    const updatedContent = editContent.trim();

    if (!updatedContent || updatedContent === item.content) {
      setEditingId(null);
      return;
    }

    try {
      setError("");

      const updated = await updateMessage(
        item.id,
        updatedContent
      );

      setMessages((previous) =>
        previous.map((messageItem) =>
          messageItem.id === updated.id ? updated : messageItem
        )
      );

      setEditingId(null);
      setEditContent("");
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Unable to edit this message. Please try again."
        )
      );
    }
  };

  // ----------------------------------
  // DELETE OWN MESSAGE
  // ----------------------------------

  const handleDelete = async (messageId: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this message?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await deleteMessage(messageId);

      setMessages((previous) =>
        previous.filter((item) => item.id !== messageId)
      );
    } catch (err: unknown) {
      setError(
        getApiErrorMessage(
          err,
          "Unable to delete this message. Please try again."
        )
      );
    }
  };

  // ----------------------------------
  // FORMAT MESSAGE TIME
  // ----------------------------------

  const formatTime = (date: string) =>
    new Date(date).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

  // ----------------------------------
  // MESSAGE STATUS
  // ----------------------------------

  const getMessageStatus = (item: Message) => {
    const receipts = item.receipts ?? [];

    if (receipts.length === 0) {
      return "sent";
    }

    const everyoneRead = receipts.every(
      (receipt) => Boolean(receipt.read_at)
    );

    return everyoneRead ? "read" : "sent";
  };

  const MessageStatus = ({ item }: { item: Message }) => {
    const status = getMessageStatus(item);

    if (status === "read") {
      return (
        <CheckCheck
          size={14}
          className="text-cyan-200"
          aria-label="Read"
        />
      );
    }

    return <Check size={14} aria-label="Sent" />;
  };

  // ----------------------------------
  // EMPTY SCREEN
  // ----------------------------------

  if (!conversation) {
    return (
      <main className="flex h-full w-0 min-w-0 flex-1 flex-col items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-950">
            <Send size={24} />
          </div>

          <h2 className="font-semibold text-slate-800 dark:text-white">
            Welcome to Quivora
          </h2>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Select a conversation to start messaging.
          </p>
        </div>
      </main>
    );
  }

  // ----------------------------------
  // CHAT WINDOW
  // ----------------------------------

  return (
    <main className="flex h-full min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <header className="flex shrink-0 items-center justify-between border-b border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-semibold text-white">
            {conversation.group ? (
              <Users size={20} />
            ) : (
              conversation.name.charAt(0).toUpperCase()
            )}
          </div>

          <div className="min-w-0">
            <h2 className="truncate font-semibold text-slate-900 dark:text-white">
              {conversation.name}
            </h2>

            <p className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
              {!conversation.group && (
                <span
                  className={`h-2 w-2 rounded-full ${
                    isOnline ? "bg-green-500" : "bg-slate-400"
                  }`}
                />
              )}

              {conversation.group
                ? "Group conversation"
                : isOnline
                  ? "Online"
                  : "Offline"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3 text-slate-500 dark:text-slate-300">
          {conversation.group && (
            <button
              type="button"
              onClick={onAddMembers}
              title="Add participants"
              className="rounded-lg p-2 hover:bg-slate-100 hover:text-blue-600 dark:hover:bg-slate-800"
            >
              <Users size={19} />
            </button>
          )}

          <button
            type="button"
            title="Voice call"
            className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Phone size={19} />
          </button>

          <button
            type="button"
            title="Video call"
            className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <Video size={19} />
          </button>

          <button
            type="button"
            title="More options"
            className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <MoreVertical size={19} />
          </button>
        </div>
      </header>

      {/* Messages */}
      <section className="chat-wallpaper flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-6">
        {loading && (
          <p className="text-center text-sm text-slate-400">
            Loading messages...
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="text-center text-sm text-red-500"
          >
            {error}
          </p>
        )}

        {!loading && !error && messages.length === 0 && (
          <p className="text-center text-sm text-slate-400">
            No messages yet. Start the conversation!
          </p>
        )}

        {messages.map((item) => {
          const isMine = item.sender_id === currentUserId;
          const reactionGroups = getReactionGroups(item);

          return (
            <div
              key={item.id}
              className={`message-animate message-bubble group relative max-w-[80%] rounded-2xl p-4 ${
                isMine
                  ? "self-end rounded-tr-sm bg-blue-600 text-white"
                  : "self-start rounded-tl-sm bg-white text-slate-800 shadow-sm dark:bg-slate-800 dark:text-slate-200"
              }`}
            >
              {!isMine && conversation.group && (
                <p className="mb-1 text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                  {item.sender_username || `User ${item.sender_id}`}
                </p>
              )}

              {editingId === item.id ? (
                <div className="min-w-[220px]">
                  <textarea
                    value={editContent}
                    onChange={(event) =>
                      setEditContent(event.target.value)
                    }
                    rows={2}
                    autoFocus
                    className="w-full resize-y rounded-lg bg-white p-2 text-sm text-slate-900 outline-none dark:bg-slate-900 dark:text-white"
                  />

                  <div className="mt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      title="Cancel edit"
                      onClick={() => setEditingId(null)}
                      className="rounded p-1 hover:bg-black/10"
                    >
                      <X size={16} />
                    </button>

                    <button
                      type="button"
                      title="Save edit"
                      onClick={() => void handleEdit(item)}
                      className="rounded p-1 hover:bg-black/10"
                    >
                      <Check size={16} />
                    </button>
                  </div>
                </div>
              ) : (
                <p className="whitespace-pre-wrap break-words text-sm">
                  {item.content}
                </p>
              )}

              <div className="mt-2 flex items-center justify-end gap-2 text-[10px] opacity-75">
                {item.edited_at && <span>Edited</span>}

                <span>{formatTime(item.created_at)}</span>

                {isMine && <MessageStatus item={item} />}
              </div>

              {/* Edit and delete controls */}
              {isMine && editingId !== item.id && (
                <div className="mt-2 flex justify-end gap-2 opacity-0 transition group-hover:opacity-100">
                  <button
                    type="button"
                    title="Edit message"
                    onClick={() => {
                      setEditingId(item.id);
                      setEditContent(item.content);
                    }}
                    className="rounded p-1 hover:bg-white/20"
                  >
                    <Pencil size={13} />
                  </button>

                  <button
                    type="button"
                    title="Delete message"
                    onClick={() => void handleDelete(item.id)}
                    className="rounded p-1 hover:bg-white/20"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              )}

              {/* Message reactions */}
              <div className="mt-2 flex flex-wrap items-center gap-1">
                {reactionGroups.map((reaction) => (
                  <button
                    key={reaction.emoji}
                    type="button"
                    title="Click to add or remove your reaction"
                    onClick={() =>
                      handleReaction(item, reaction.emoji)
                    }
                    className={`flex items-center gap-1 rounded-full border px-2 py-1 text-xs transition ${
                      reaction.selected
                        ? "border-blue-300 bg-blue-100 text-blue-800 dark:border-blue-400 dark:bg-blue-950 dark:text-blue-200"
                        : "border-slate-300 bg-white/80 text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200"
                    }`}
                  >
                    <span>{reaction.emoji}</span>
                    <span>{reaction.count}</span>
                  </button>
                ))}

                <button
                  type="button"
                  title="Add reaction"
                  onClick={() =>
                    setReactionPickerMessageId(
                      reactionPickerMessageId === item.id
                        ? null
                        : item.id
                    )
                  }
                  className="rounded-full border border-transparent p-1.5 text-slate-500 transition hover:border-slate-300 hover:bg-white/70 hover:text-blue-600 dark:hover:border-slate-600 dark:hover:bg-slate-700"
                >
                  <SmilePlus size={15} />
                </button>
              </div>

              {/* Emoji picker */}
              {reactionPickerMessageId === item.id && (
                <div className="mt-2 flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-700 dark:bg-slate-900">
                  {REACTION_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      title={`React with ${emoji}`}
                      onClick={() => handleReaction(item, emoji)}
                      className="rounded-lg p-2 text-lg transition hover:scale-110 hover:bg-slate-100 dark:hover:bg-slate-700"
                    >
                      {emoji}
                    </button>
                  ))}

                  <button
                    type="button"
                    title="Close emoji picker"
                    onClick={() => setReactionPickerMessageId(null)}
                    className="rounded-lg px-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                  >
                    <X size={15} />
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div className="self-start rounded-xl bg-white/90 px-4 py-2 text-xs text-slate-500 shadow-sm dark:bg-slate-800 dark:text-slate-300">
            {typingUsers.map((item) => item.username).join(", ")}{" "}
            {typingUsers.length === 1 ? "is" : "are"} typing...
            <span className="ml-1 animate-pulse">●●●</span>
          </div>
        )}

        <div ref={bottomRef} />
      </section>

      {/* Message input */}
      <form
        onSubmit={handleSend}
        className="flex shrink-0 items-end gap-3 border-t border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <button
          type="button"
          title="Attach file"
          className="mb-3 text-slate-500 hover:text-blue-600"
        >
          <Paperclip size={20} />
        </button>

        <textarea
          value={message}
          onChange={(event) => handleMessageChange(event.target.value)}
          onBlur={stopTyping}
          onKeyDown={handleInputKeyDown}
          placeholder="Type your message..."
          rows={1}
          className="max-h-32 min-h-12 min-w-0 flex-1 resize-y rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-blue-500 dark:bg-slate-800 dark:text-white"
        />

        <button
          type="submit"
          disabled={!message.trim()}
          className="mb-1 shrink-0 rounded-xl bg-blue-600 p-3 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
          title="Send message"
        >
          <Send size={19} />
        </button>
      </form>
    </main>
  );
}

export default ChatWindow;
