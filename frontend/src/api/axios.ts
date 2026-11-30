
import axios, { AxiosError } from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 10000,
});

// Automatically attach JWT to protected API requests
api.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem("access_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Convert API errors into user-friendly messages
export const getApiErrorMessage = (
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string => {
  if (!axios.isAxiosError(error)) {
    return fallback;
  }

  const axiosError = error as AxiosError;

  // Request timeout
  if (axiosError.code === "ECONNABORTED") {
    return "The request timed out. Please try again.";
  }

  // Backend unavailable or network issue
  if (!axiosError.response) {
    return "Unable to connect to the server. Please check your internet connection.";
  }

  // HTTP status-based messages
  switch (axiosError.response.status) {
    case 400:
      return "Invalid request. Please check your details.";

    case 401:
      return "Invalid credentials or session expired. Please sign in again.";

    case 403:
      return "You don't have permission to perform this action.";

    case 404:
      return "The requested information was not found.";

    case 409:
      return "This information already exists.";

    case 422:
      return "Please check the information you entered.";

    case 500:
      return "Internal server error. Please try again later.";

    case 503:
      return "The server is temporarily unavailable. Please try again later.";

    default:
      return fallback;
  }
};

export default api;
