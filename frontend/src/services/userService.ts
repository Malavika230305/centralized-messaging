import api from "../api/axios";

export interface UserProfile {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  last_seen: string | null;
  created_at: string;
}

export const getMyProfile = async (): Promise<UserProfile> => {
  const response = await api.get<UserProfile>("/api/v1/users/me");
  return response.data;
};

export const getAllUsers = async (
  search = "",
  skip = 0,
  limit = 100
): Promise<UserProfile[]> => {
  const response = await api.get<UserProfile[]>("/api/v1/users", {
    params: { search: search || undefined, skip, limit },
  });

  return response.data;
};