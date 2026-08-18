"use client";

import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { createStaffSocket } from "@/lib/socket";
import { useStaffAuthStore } from "@/store/staffAuthStore";
import type { Socket } from "socket.io-client";

interface OrderNewPayload {
  orderId: string;
  code: string;
  total: number;
  createdAt: string;
}

interface StockLowPayload {
  productId: string;
  productName: string;
  stock: number;
  message: string;
}

/**
 * Connects to the backend Socket.io namespace while a staff/admin is logged
 * in, listens for `order:new` / `stock:low` events, shows a toast and
 * invalidates the relevant TanStack Query caches. Safe to mount even when
 * the backend is offline - connection errors are swallowed.
 */
export function useAdminSocket() {
  const token = useStaffAuthStore((s) => s.token);
  const queryClient = useQueryClient();
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    if (!token) return;

    const socket = createStaffSocket(token);
    socketRef.current = socket;

    socket.on("order:new", (payload: OrderNewPayload) => {
      toast.success(`Đơn hàng mới: ${payload.code}`);
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["statistics", "summary"] });
    });

    socket.on("stock:low", (payload: StockLowPayload) => {
      toast(`Sắp hết hàng: ${payload.productName} (còn ${payload.stock})`, {
        icon: "⚠️",
      });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["statistics", "summary"] });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [token, queryClient]);
}
