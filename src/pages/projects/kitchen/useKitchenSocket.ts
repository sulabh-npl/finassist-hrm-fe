import { useEffect, useRef, useCallback } from "react";
import { KITCHEN_WS_URL } from "./config";

type KitchenSocketMessage = {
  event:
    | "new_order_item"
    | "order_item_accepted"
    | "order_item_removed"
    | "order_item_ready"
    | "order_item_dined"
    | "order_item_assigned";
  order_item_id: string;
  order_id?: string;
  pos_order_id?: string;
  table_ref?: string;
  kitchen_item_id?: string;
  notes?: string;
  status?: string;
  assigned_staff_id?: string | null;
};

type UseKitchenSocketOptions = {
  token: string;
  onMessage: (msg: KitchenSocketMessage) => void;
  enabled?: boolean;
};

/**
 * Connects a kitchen device to the WebSocket server.
 * Automatically reconnects if the connection drops.
 *
 * Usage (on the kitchen display screen):
 *   const { send } = useKitchenSocket({ token: deviceToken, onMessage: handleMessage });
 *   send({ action: "accept", order_item_id: "..." });
 */
export function useKitchenSocket({ token, onMessage, enabled = true }: UseKitchenSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connect = useCallback(() => {
    if (!enabled || !token) return;

    const ws = new WebSocket(`${KITCHEN_WS_URL}/kitchen/ws?token=${token}`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg: KitchenSocketMessage = JSON.parse(event.data);
        onMessage(msg);
      } catch {
        console.error("Kitchen WS: failed to parse message", event.data);
      }
    };

    ws.onclose = () => {
      // Reconnect after 3 seconds on unexpected close
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = (err) => {
      console.error("Kitchen WS error:", err);
      ws.close();
    };
  }, [token, onMessage, enabled]);

  useEffect(() => {
    connect();
    return () => {
      reconnectTimer.current && clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const send = useCallback((data: Record<string, any>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    }
  }, []);

  return { send };
}