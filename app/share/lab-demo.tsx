"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { Localized } from "../localized";
import { useReducedMotion } from "../use-reduced-motion";
import { mountPreview } from "./preview-player";

export function LabDemo({ id, children }: { id: string; children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<ReturnType<typeof mountPreview>>(undefined);
  const reduced = useReducedMotion();
  const [override, setOverride] = useState<{ reduced: boolean; paused: boolean }>();
  const paused = override?.reduced === reduced ? override.paused : reduced;

  useEffect(() => {
    const element = canvas.current;
    if (!element) return;
    const preview = mountPreview(element, id);
    player.current = preview;
    return () => { preview?.destroy(); player.current = undefined; };
  }, [id]);
  useEffect(() => { player.current?.pause(paused); }, [id, paused]);

  return <div className="lab-demo" data-demo={id}>
    {children}
    <Localized>
      <button className="lab-demo-surface" type="button" aria-label="Interact with preview"
        aria-description="Move the pointer or use the arrow keys. Press to try a variation."
        onClick={() => player.current?.trigger()}
        onKeyDown={event => {
          if (!event.key.startsWith("Arrow") || event.altKey || event.metaKey || event.ctrlKey) return;
          event.preventDefault();
          player.current?.step(event.key);
        }}>
        <canvas ref={canvas} aria-hidden="true" width="640" height="400" />
      </button>
      <button className="lab-demo-playback" type="button" aria-label={paused ? "Play preview" : "Pause preview"}
        onClick={() => setOverride({ reduced, paused: !paused })}>{paused ? <Play /> : <Pause />}</button>
    </Localized>
  </div>;
}
