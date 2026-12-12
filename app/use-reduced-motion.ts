"use client";

import { useSyncExternalStore } from "react";
import { REDUCED_MOTION_QUERY } from "./swarm/availability";

function watchMotion(listener: () => void) {
  const motion = matchMedia(REDUCED_MOTION_QUERY);
  motion.addEventListener("change", listener);
  return () => motion.removeEventListener("change", listener);
}

const reducedMotion = () => matchMedia(REDUCED_MOTION_QUERY).matches;
const serverMotion = () => true;

export function useReducedMotion() {
  return useSyncExternalStore(watchMotion, reducedMotion, serverMotion);
}
