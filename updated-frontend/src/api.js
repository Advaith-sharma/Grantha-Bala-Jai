import axios from "axios";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:4000";

export const api = axios.create({
  baseURL: API_BASE,
});

// attach token if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// simple helpers
export const handle = async (promise) => {
  try {
    const { data } = await promise;
    return [data, null];
  } catch (e) {
    const msg = e?.response?.data?.error || e.message || "Error";
    return [null, msg];
  }
};
