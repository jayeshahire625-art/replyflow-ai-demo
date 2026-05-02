const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { env } = require("./config/env");
const { authRoutes } = require("./routes/authRoutes");
const { appRoutes } = require("./routes/appRoutes");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();

app.use(
  cors({
    origin: function (origin, callback) {
      if (
        !origin ||
        origin.includes("vercel.app") ||
        origin === "http://localhost:3000"
      ) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/health", (request, response) => {
  response.status(200).json({
    status: "ok",
    storageMode: env.storageMode
  });
});

app.use("/api/auth", authRoutes);
app.use("/api", appRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = { app };
