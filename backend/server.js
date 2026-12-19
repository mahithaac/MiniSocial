require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const authRoutes = require("./routes/auth");
const postRoutes = require("./routes/posts");

const app = express();

// Allow localhost during development and configured frontend origin(s) in production
const allowedOrigins = (
  process.env.CLIENT_ORIGIN ||
  "http://localhost:5173,https://mini-social-eta.vercel.app"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error("Not allowed by CORS"));
  },
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

app.use(express.json({ limit: "1mb" }));

// Health check for Render and quick verification
app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "minisocial-api" });
});

app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);

// Central error handler so unexpected failures return clean JSON
app.use((err, req, res, next) => {
  console.error("Unhandled server error:", err);
  if (err && err.message === "Not allowed by CORS") {
    return res.status(403).json({ message: "Origin not allowed by CORS." });
  }
  return res.status(500).json({ message: err.message || "Internal server error." });
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  if (!process.env.MONGO_URI || !process.env.JWT_SECRET) {
    console.error("Missing MONGO_URI or JWT_SECRET in backend/.env");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB Atlas");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
    process.exit(1);
  }
}

startServer();
