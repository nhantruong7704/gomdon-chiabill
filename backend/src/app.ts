import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { env } from "./config/env.js";
import { errorHandler } from "./middlewares/error.middleware.js";
import type { SessionRepository } from "./modules/sessions/session.repository.js";
import { createSessionRouter } from "./modules/sessions/session.routes.js";

export function createApp(sessionRepo?: SessionRepository) {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          return callback(null, true);
        }

        const allowedOrigin =
          /^https:\/\/([a-z0-9-]+\.)?gomdon-chiabill\.pages\.dev$/i;

        if (allowedOrigin.test(origin)) {
          return callback(null, true);
        }

        return callback(new Error("Not allowed by CORS"));
      },
    }),
  );
  app.use(express.json());
  if (process.env.NODE_ENV !== "test") {
    app.use(morgan("dev"));
  }

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/sessions", createSessionRouter(sessionRepo));
  app.use(errorHandler);

  return app;
}
