import axios from "axios";

export const API_BASE = String(import.meta.env.VITE_API_URL || "").replace(
  /\/+$/,
  "",
);

const client = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
});

client.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err.response?.data?.error || err.message || "Request failed";
    return Promise.reject(new Error(message));
  },
);

export default client;
