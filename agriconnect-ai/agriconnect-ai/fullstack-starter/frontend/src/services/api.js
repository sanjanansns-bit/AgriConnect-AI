// One place for all backend communication.
import axios from "axios";
import { io } from "socket.io-client";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

// Phase 4: attach the login token to every request automatically
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("agri_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Creates a Socket.IO connection to the live server
export function createSocket() {
  return io(API_URL, { transports: ["websocket", "polling"] });
}

export async function getHealth() {
  const { data } = await api.get("/api/health");
  return data;
}
