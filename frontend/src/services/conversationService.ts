
import api from "../api/axios";

export interface Participant {
  id: number;
  user_id: number;
  joined_at: string;
}

export interface Conversation {
  id: number;
  name: string | null;
  is_group: boolean;
  created_at: string;
  participants: Participant[];
  unread_count?: number;
  is_pinned?: boolean;
}

export const getMyConversations = async (): Promise<Conversation[]> => {
  const response = await api.get<Conversation[]>(
    "/api/v1/conversations/"
  );

  return response.data;
};

export const createConversation = async (
  name: string | null,
  is_group: boolean,
  participant_ids: number[]
): Promise<Conversation> => {
  const response = await api.post<Conversation>(
    "/api/v1/conversations/",
    {
      name,
      is_group,
      participant_ids,
    }
  );

  return response.data;
};

export const startOneToOneConversation = async (
  userId: number
): Promise<Conversation> => {
  return createConversation(null, false, [userId]);
};

export const createGroupConversation = async (
  name: string,
  participantIds: number[]
): Promise<Conversation> => {
  return createConversation(name, true, participantIds);
};

export const addGroupParticipant = async (
  conversationId: number,
  userId: number
): Promise<Conversation> => {
  const response = await api.post<Conversation>(
    `/api/v1/conversations/${conversationId}/members/${userId}`
  );

  return response.data;
};

// Pin a conversation
export const pinConversation = async (
  conversationId: number
): Promise<void> => {
  await api.put(
    `/api/v1/conversations/${conversationId}/pin`
  );
};

// Unpin a conversation
export const unpinConversation = async (
  conversationId: number
): Promise<void> => {
  await api.delete(
    `/api/v1/conversations/${conversationId}/pin`
  );
};
