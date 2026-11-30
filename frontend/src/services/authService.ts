
import api from "../api/axios";

export interface RegisterData {
  username: string;
  email: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
}

export const registerUser = async (data: RegisterData) => {
  const response = await api.post("/api/v1/auth/register", data);
  return response.data;
};

export const loginUser = async (data: LoginData): Promise<AuthResponse> => {
  const response = await api.post<AuthResponse>(
    "/api/v1/auth/login",
    data
  );
  return response.data;
};
