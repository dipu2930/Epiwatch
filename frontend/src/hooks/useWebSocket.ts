import { useEffect, useRef, useCallback } from 'react';
import { useAuthStore } from '../store/authStore';

type WSMessage = {
  type: string;
  data: any;
  timestamp: string;
};

type Handler = (data: any) => void;

export function useWebSocket(channels: string[] = ['*']) {
  const wsRef = useRef<WebSocket | null>(null);
  const handlersRef = useRef<Map<string, Set<Handler>>>(new Map());
  const reconnectTimeout = useRef<ReturnType<typeof setTimeout>>();
  const { isAuthenticated } = useAuthStore();

  const connect = useCallback(() => {
    if (!isAuthenticated) return;

    const wsUrl = import.meta.env.VITE_WS_URL ||
      `${window.location.protocol === 'https:' ? 'wss' : 'ws'}://${window.location.host}/ws`;

    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'subscribe', channels }));
    };

    ws.onmessage = (event) => {
      try {
        const msg: WSMessage = JSON.parse(event.data);
        const handlers = handlersRef.current.get(msg.type);
        if (handlers) handlers.forEach(h => h(msg.data));

        // Wildcard handlers
        const wildcard = handlersRef.current.get('*');
        if (wildcard) wildcard.forEach(h => h(msg));
      } catch {}
    };

    ws.onclose = () => {
      reconnectTimeout.current = setTimeout(connect, 5000);
    };

    ws.onerror = () => ws.close();
  }, [isAuthenticated, channels.join(',')]);

  useEffect(() => {
    connect();
    return () => {
      clearTimeout(reconnectTimeout.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const on = useCallback((type: string, handler: Handler) => {
    if (!handlersRef.current.has(type)) {
      handlersRef.current.set(type, new Set());
    }
    handlersRef.current.get(type)!.add(handler);
    return () => handlersRef.current.get(type)?.delete(handler);
  }, []);

  const send = useCallback((data: any) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(data));
    }
  }, []);

  return { on, send };
}
