import { io, Socket } from "socket.io-client";

let socket: Socket | null = null;

/**
 * Connect socket with user identity
 */
export const connectSocket = (
  userId: string,
  role: string
): Socket => {
  if (!socket) {
    socket = io("http://localhost:5000", {
      query: {
        userId,
        role,
      },
    });
  }
  return socket;
};

/**
 * Get existing socket instance
 */
export const getSocket = (): Socket | null => socket;

/**
 * Disconnect socket
 */
export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
