"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { Localized } from "../localized";
import { useReducedMotion } from "../use-reduced-motion";
import { mountPreview } from "./preview-player";

const controls: Record<string, string> = {
  "LAB-01": "Aim the dotted arc and press to launch a ball. Arrow keys also work.",
  "LAB-02": "Choose a cell to fill its connected area. Press to change the fill color. Arrow keys also work.",
  "LAB-03": "Move the light. Press to compare a clean lens with dust and reflections. Arrow keys also work.",
  "LAB-04": "Move the car. Press to switch tracking between the front and rear wheels. Arrow keys also work.",
  "LAB-05": "Rotate the model. Press to compare the point cloud with overlapping splats. Arrow keys also work.",
  "LAB-06": "Slide the divider to compare noise levels. Press to swap sides. Arrow keys also work.",
  "LAB-07": "Move vertically to place the glitch and horizontally to adjust the offset. Press for a new pattern. Arrow keys also work.",
  "LAB-08": "Move the marker to check that input and output match. Press to switch test patterns. Arrow keys also work.",
  "LAB-09": "Move left or right to follow the strokes of 春. Press to switch pen weights. Arrow keys also work.",
  "LAB-10": "Move left or right to orbit the cloud and up or down to set its height. Press to switch between cloud and mist. Arrow keys also work.",
  "LAB-11": "Move the Bézier handle to warp the grid. Press to switch between pulling highlights and shadows. Arrow keys also work.",
  "LAB-12": "Move horizontally to separate the color channels and vertically to warp the lines. Press to shift the wave. Arrow keys also work.",
  "LAB-13": "Move the light to see how reflections and shadows change. Press to switch between wireframe and render. Arrow keys also work.",
  "LAB-14": "Move left or right to change the wind and up or down to adjust intensity. Press to cycle through petals, rain, leaves and snow. Arrow keys also work.",
  "LAB-15": "Move horizontally to scrub the replay and vertically to orbit the runner. Press to change cameras. Arrow keys also work.",
  "LAB-16": "Choose a sample plug-in row. Press to roll back that version or restore the update. Arrow keys also work.",
  "LAB-17": "Move across the skyline to select buildings and up or down to change their height. Press to generate a new block. Arrow keys also work.",
};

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
        aria-description={controls[id] ?? "Move the pointer or use the arrow keys. Press to try a variation."}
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
