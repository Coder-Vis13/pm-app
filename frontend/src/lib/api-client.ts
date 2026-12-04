import axios, { AxiosError } from "axios";
import { signOut, supabase } from "./supabase";

const API_BASE_URL = import.meta.env.VITE_API_URL;
const DEMO_MODE = import.meta.env.VITE_DEMO_MODE === "true";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

api.interceptors.request.use(async (config) => {
  if (DEMO_MODE) {
    config.headers["x-demo-mode"] = "true";
  }

  // getSession() refreshes the access token first if it has expired.
  const { data } = await supabase.auth.getSession();
  if (data.session) {
    config.headers.Authorization = `Bearer ${data.session.access_token}`;
  }

  return config;
});

// The backend rejected the session (expired, or the user no longer exists).
api.interceptors.response.use(undefined, async (error) => {
  if (error instanceof AxiosError && error.response?.status === 401) {
    await signOut();
  }
  return Promise.reject(error);
});

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(status: number, message: string, data?: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

function handleApiError(error: unknown): never {
  if (error instanceof AxiosError) {
    const status = error.response?.status ?? 500;

    // The backend's errorHandler sends `{ error }`; a few routes send `{ message }`.
    const data = error.response?.data as { message?: string; error?: string } | undefined;
    const message =
      data?.message ??
      data?.error ??
      error.message ??
      "An unexpected error occurred";

    throw new ApiError(status, message, error.response?.data);
  }

  throw error;
}

export const get = async (
  url: string,
  params?: Record<string, unknown>
) => {
  try {
    const response = await api.get(url, { params });
    return response.data;
  } catch (error) {
    handleApiError(error);
  }
};

export const post = async (
  url: string,
  body?: unknown,
  params?: Record<string, unknown>
) => {
  try {
    const response = await api.post(url, body, { params });
    return response.data;
  } catch (error) {
    handleApiError(error);
  }
};

export const patch = async (
  url: string,
  body?: unknown,
  params?: Record<string, unknown>
) => {
  try {
    const response = await api.patch(url, body, { params });
    return response.data;
  } catch (error) {
    handleApiError(error);
  }
};

export const del = async (
  url: string,
  body?: unknown,
  params?: Record<string, unknown>
) => {
  try {
    const response = await api.delete(url, {
      data: body,
      params,
    });

    return response.data;
  } catch (error) {
    handleApiError(error);
  }
};

export default api;
