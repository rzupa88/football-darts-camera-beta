import { useEffect, useRef, useState } from "react";
import { cameraAdvance, type CameraHit, type CameraSnapshot } from "@shared/camera-scoring";

type Options = {
  enabled: boolean;
  key: string;
  record: (hit: CameraHit, signal: AbortSignal) => Promise<void>;
  disable: () => void;
};

export function useCameraScoring({ enabled, key, record, disable }: Options) {
  const callbacks = useRef({ record, disable });
  useEffect(() => { callbacks.current = { record, disable }; }, [record, disable]);
  const [message, setMessage] = useState("");
  const [posting, setPosting] = useState(false);
  const [pausedReason, setPausedReason] = useState("");

  useEffect(() => {
    if (!enabled) return;
    const abort = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    const signal = abort.signal;
    let previous: CameraSnapshot["throws"] | null = null;
    let failures = 0;

    const stop = (reason: string) => {
      if (!signal.aborted) {
        setPausedReason(reason);
        callbacks.current.disable();
      }
    };
    const run = async () => {
      while (!signal.aborted) {
        let board: CameraSnapshot | undefined;
        try {
          const r = await fetch("/api/camera/autodarts-state", { signal, cache: "no-store" });
          if (r.ok) board = await r.json() as CameraSnapshot;
        } catch { /* bounded retry for a state read only */ }
        if (signal.aborted) return;
        if (!board) {
          if (++failures >= 3) return stop("Camera unavailable. Manual scoring is still available.");
        } else {
          failures = 0;
          if (!board.running) return stop("Start detection in AutoDarts, then re-enable camera scoring.");
          try {
            const step = cameraAdvance(previous, board.throws);
            previous = step.next;
            setMessage(step.ready ? "Camera ready. Make one throw at a time." : "Clear the board to start camera scoring.");
            for (const hit of step.added) {
              if (signal.aborted) return;
              setPosting(true);
              try {
                await callbacks.current.record(hit, signal);
              } finally {
                setPosting(false);
              }
            }
          } catch (error) {
            return stop(error instanceof Error ? error.message : "Camera paused. Check the game before restarting.");
          }
        }
        await new Promise<void>((resolve) => {
          const finish = () => {
            signal.removeEventListener("abort", finish);
            resolve();
          };
          if (signal.aborted) return finish();
          timer = setTimeout(finish, 700);
          signal.addEventListener("abort", finish, { once: true });
        });
      }
    };

    setPausedReason("");
    setMessage("Connecting to AutoDarts…");
    if (!navigator.locks) {
      stop("Open the beta at localhost on the Pi to enable camera scoring.");
    } else {
      void navigator.locks.request("football-darts-camera-controller", { ifAvailable: true }, async (lock) => {
        if (signal.aborted) return;
        if (!lock) return stop("Camera scoring is already on in another tab.");
        await run();
      }).catch(() => stop("Camera lock unavailable. Manual scoring is still available."));
    }
    return () => {
      abort.abort();
      if (timer !== undefined) clearTimeout(timer);
    };
  }, [enabled, key]);

  return { message, pausedReason, posting };
}
