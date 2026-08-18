export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

// Origin used for the Socket.io connection (API_URL without the trailing /api).
export const SOCKET_ORIGIN = API_URL.replace(/\/api\/?$/, "");
