import { useEffect, useRef, useCallback } from "react";
import { KITCHEN_WS_URL } from "./config";

type StaffSocketMessage = {
  event: "item_ready_for_you";
  order_item_id: string;
  kitchen_item_name?: string;
  table_label?: string | null;
};

type UseStaffSocketOptions = {
  staffId: string | null | undefined;
  onMessage: (msg: StaffSocketMessage) => void;
  enabled?: boolean;
};

/**
 * Connects a waiter's own device to the staff notification channel, so they
 * get pushed a live "your item is ready" alert without needing to check the
 * KDS board themselves. Mirrors useKitchenSocket, but keyed by staff_id
 * instead of a kitchen device token, and push-only (no send()).
 */
export function useStaffSocket({ staffId, onMessage, enabled = true }: UseStaffSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connect = useCallback(() => {
    if (!enabled || !staffId) return;

    const ws = new WebSocket(`${KITCHEN_WS_URL}/kitchen/ws/staff?staff_id=${staffId}`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg: StaffSocketMessage = JSON.parse(event.data);
        onMessage(msg);
      } catch {
        console.error("Staff WS: failed to parse message", event.data);
      }
    };

    ws.onclose = () => {
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = (err) => {
      console.error("Staff WS error:", err);
      ws.close();
    };
  }, [staffId, onMessage, enabled]);

  useEffect(() => {
    connect();
    return () => {
      reconnectTimer.current && clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);
}
