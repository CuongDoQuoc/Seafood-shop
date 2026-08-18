import { io, Socket } from "socket.io-client";
import { SOCKET_ORIGIN } from "@/lib/env";

export function createStaffSocket(token: string): Socket {
  const socket = io(SOCKET_ORIGIN, {
    auth: { token },
    transports: ["websocket", "polling"],
    reconnectionAttempts: 5,
    autoConnect: true,
  });

  // A backend that isn't running yet (or a network issue) must never crash
  // the app - just swallow/log the error so the UI keeps working without
  // realtime updates until the socket (re)connects.
  socket.on("connect_error", (err) => {
    console.warn("[socket] connect_error:", err.message);
  });
  socket.on("error", (err) => {
    console.warn("[socket] error:", err);
  });

  return socket;
}
