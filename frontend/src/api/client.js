import axios from "axios";

const client = axios.create({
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
