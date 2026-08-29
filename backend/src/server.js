import "dotenv/config";
import express from "express";
import cors from "cors";
import { initSchema } from "./lib/db.js";
import { seedTemplates } from "./lib/seed.js";

import authRoutes from "./routes/auth.js";
import settingsRoutes from "./routes/settings.js";
import templatesRoutes from "./routes/templates.js";
import batchesRoutes from "./routes/batches.js";
import studentsRoutes from "./routes/students.js";
import certificatesRoutes from "./routes/certificates.js";

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(",") || "*" }));
app.use(express.json({ limit: "10mb" }));

app.get("/api/health", (req, res) => res.json({ ok: true, service: "educert-backend" }));

app.use("/api/auth", authRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/templates", templatesRoutes);
app.use("/api/batches", batchesRoutes);
app.use("/api/students", studentsRoutes);
app.use("/api/certificates", certificatesRoutes);

// generic error handler - never leak stack traces to the client
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.publicMessage || "Something went wrong. Please try again." });
});

const port = process.env.PORT || 4000;

async function start() {
  await initSchema();
  await seedTemplates();
  app.listen(port, () => {
    console.log(`EduCert backend listening on http://localhost:${port}`);
    console.log(`Database: ${process.env.TURSO_DATABASE_URL ? "Turso (cloud, persistent)" : "local SQLite file (dev only)"}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
