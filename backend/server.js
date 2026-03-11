const express = require("express");
const cors = require("cors");
const http = require("http");
require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/auth.routes");
const patientRoutes = require("./routes/patient.routes");
const nurseRoutes = require("./routes/nurse.routes");
const simulationRoutes = require("./routes/simulation.routes");
const { initSocket } = require("./socket"); // ✅ SOCKET IMPORT

// 1️⃣ CREATE EXPRESS APP
const app = express();

// 2️⃣ MIDDLEWARES
app.use(cors());
app.use(express.json());

// 3️⃣ CONNECT DATABASE
connectDB();

// 4️⃣ ROUTES
app.use("/api/auth", authRoutes);
app.use("/api/patients", patientRoutes);
app.use("/api/nurses", nurseRoutes);
app.use("/api/simulation", simulationRoutes);

// 5️⃣ TEST ROUTE
app.get("/", (req, res) => {
  res.send("Hospital Backend Running");
});

// 6️⃣ CREATE HTTP SERVER (IMPORTANT FOR SOCKET.IO)
const server = http.createServer(app);

// 7️⃣ INITIALIZE SOCKET.IO
initSocket(server);

// 8️⃣ START SERVER
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server + Socket.IO running on port ${PORT}`);
});
