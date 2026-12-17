import type { Express } from "express";
import { cameraSnapshot } from "@shared/camera-scoring";

const autoDartsState = "http://127.0.0.1:3180/api/state";

export function registerCameraRoutes(app: Express) {
  app.get("/api/camera/autodarts-state", async (_req, res) => {
    res.set("Cache-Control", "no-store");
    try {
      const response = await fetch(autoDartsState, {
        signal: AbortSignal.timeout(1500),
        redirect: "error",
      });
      if (!response.ok) throw new Error("AutoDarts unavailable");
      return res.json(cameraSnapshot(await response.json()));
    } catch {
      return res.status(502).json({ error: "AutoDarts is unavailable or between updates." });
    }
  });
}
