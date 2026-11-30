
import api from "../api/axios";

export interface MessageReceipt {
  id?: number;
  message_id?: number;
  user_id: number;
  username?: string;
  delivered_at?: string | null;
  read_at?: string | null;
}

export interface Message {
  id: number;
  conversation_id: number;
  sender_id: number;
  sender_username?: string;
  content: string;
  created_at: string;
  edited_at?: string | null;
  receipts?: MessageReceipt[];
  reactions?: MessageReaction[];
}

export interface MessageCreate {
  conversation_id: number;
  content: string;
}

export const getMessages = async (
  conversationId: number
): Promise<Message[]> => {
  const response = await api.get<Message[]>(
    `/api/v1/messages/conversation/${conversationId}`
  );

  return response.data;
};

export const sendMessage = async (
  messageData: MessageCreate
): Promise<Message> => {
  const response = await api.post<Message>(
    "/api/v1/messages",
    messageData
  );

  return response.data;
};

export interface MessageReaction {
  id: number;
  message_id: number;
  user_id: number;
  emoji: string;
  created_at: string;
}

export const updateMessage = async (
  messageId: number,
  content: string
): Promise<Message> => {
  const response = await api.put<Message>(
    `/api/v1/messages/${messageId}`,
    { content }
  );

  return response.data;
};

export const deleteMessage = async (
  messageId: number
): Promise<void> => {
  await api.delete(`/api/v1/messages/${messageId}`);
};

export const markMessageRead = async (
  messageId: number
): Promise<void> => {
  await api.post(`/api/v1/messages/${messageId}/read`);
};
