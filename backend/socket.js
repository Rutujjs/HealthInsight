const { Server } = require("socket.io");
const User = require("./models/User");

let io;

const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: "*", // later restrict to frontend URL
    },
  });

  io.on("connection", async (socket) => {
    console.log("🟢 Socket connected:", socket.id);

    const { userId, role } = socket.handshake.query;

    // 🔵 Nurse becomes ACTIVE
    if (role === "nurse" && userId) {
      await User.findByIdAndUpdate(userId, { isActive: true });

      io.emit("nurse-status-updated", {
        nurseId: userId,
        isActive: true,
      });

      console.log(`🟢 Nurse ${userId} is ACTIVE`);
    }

    socket.on("disconnect", async () => {
      console.log("🔴 Socket disconnected:", socket.id);

      // 🔵 Nurse becomes INACTIVE
      if (role === "nurse" && userId) {
        await User.findByIdAndUpdate(userId, { isActive: false });

        io.emit("nurse-status-updated", {
          nurseId: userId,
          isActive: false,
        });

        console.log(`🔴 Nurse ${userId} is INACTIVE`);
      }
    });
  });
};

const getIO = () => {
  if (!io) {
    throw new Error("Socket.io not initialized");
  }
  return io;
};

module.exports = { initSocket, getIO };
