const path = require("node:path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

function getBoolean(value, fallback) {
  if (value === undefined) {
    return fallback;
  }
  return value === "true";
}

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 8080),
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:3000",
  backendUrl: process.env.BACKEND_URL || "http://localhost:8080",
  databaseUrl: process.env.DATABASE_URL || "",
  jwtSecret: process.env.JWT_SECRET || "development-jwt-secret",
  storageMode: process.env.STORAGE_MODE || (process.env.DATABASE_URL ? "postgres" : "mock"),
  autoMigrate: getBoolean(process.env.AUTO_MIGRATE, true),
  cookieSecure: getBoolean(process.env.COOKIE_SECURE, process.env.NODE_ENV === "production")
};

module.exports = { env };
