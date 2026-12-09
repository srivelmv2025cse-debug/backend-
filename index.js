require("dotenv").config();

const express = require("express");
const app = express();

const { connectDB } = require("./db/db");

const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRoutes = require("./routes/auth");
const taskRoutes = require("./routes/task");
const userRoutes = require("./routes/user");

const PORT = process.env.PORT || 5000;

// Middleware
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials: true,
  }),
);

// API Routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/task", taskRoutes);
app.use("/api/v1/user", userRoutes);

// Home Route
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "The data is running properly",
  });
});

// Verify Supabase before starting the server.
const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`APP is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
