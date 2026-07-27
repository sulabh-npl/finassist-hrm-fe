import { useEffect, useRef, useCallback } from "react";
import { KITCHEN_WS_URL } from "./config";

type KitchenBoardSocketMessage = {
  event:
    | "new_order_item"
    | "order_item_accepted"
    | "order_item_removed"
    | "order_item_ready"
    | "order_item_dined"
    | "order_item_assigned";
  order_item_id: string;
  [key: string]: unknown;
};

type UseKitchenBoardSocketOptions = {
  kitchenId: string | null | undefined;
  onMessage: (msg: KitchenBoardSocketMessage) => void;
  enabled?: boolean;
};

/**
 * Read-only live channel for a logged-in supervisor's kitchen detail page.
 * Mirrors useStaffSocket - push-only, keyed by kitchen_id instead of a
 * device token, auto-reconnects. The board itself is refetched via REST
 * whenever a message arrives, rather than being reconstructed from events.
 */
export function useKitchenBoardSocket({ kitchenId, onMessage, enabled = true }: UseKitchenBoardSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const connect = useCallback(() => {
    if (!enabled || !kitchenId) return;

    const ws = new WebSocket(`${KITCHEN_WS_URL}/kitchen/ws/board/${kitchenId}`);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg: KitchenBoardSocketMessage = JSON.parse(event.data);
        onMessage(msg);
      } catch {
        console.error("Kitchen board WS: failed to parse message", event.data);
      }
    };

    ws.onclose = () => {
      reconnectTimer.current = setTimeout(connect, 3000);
    };

    ws.onerror = (err) => {
      console.error("Kitchen board WS error:", err);
      ws.close();
    };
  }, [kitchenId, onMessage, enabled]);

  useEffect(() => {
    connect();
    return () => {
      reconnectTimer.current && clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);
}
