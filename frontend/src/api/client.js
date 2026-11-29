import axios from "axios";

const baseURL = import.meta.env.PROD
  ? "/api"
  : import.meta.env.VITE_API_URL ||
    "http://localhost:5002/api";

const api = axios.create({
  baseURL,
  withCredentials: true,
  timeout: 15000,
});

export default api;
