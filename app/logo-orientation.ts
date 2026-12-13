import { Euler, Quaternion, Vector3 } from "three";

const radians = Math.PI / 180;
const screenNormal = new Vector3(0, 0, 1);

// Resolve the phone's forward direction in the coordinate frame of the initial
// grip. This avoids jumps when the compass wraps or the phone is held upright.
export class LogoOrientation {
  private readonly angles = new Euler();
  private readonly current = new Quaternion();
  private readonly inverse = new Quaternion();
  private readonly screen = new Quaternion();
  private readonly normal = new Vector3();
  private angle: number | null = null;

  reset() { this.angle = null; }

  read({ alpha, beta, gamma }: Pick<DeviceOrientationEvent, "alpha" | "beta" | "gamma">, angle: number) {
    if (beta == null || gamma == null || ![alpha ?? 0, beta, gamma, angle].every(Number.isFinite)) return;
    this.angles.set(beta * radians, gamma * radians, (alpha ?? 0) * radians, "ZXY");
    this.current.setFromEuler(this.angles);
    if (angle !== this.angle) {
      this.angle = angle;
      this.screen.setFromAxisAngle(screenNormal, -angle * radians);
      this.inverse.copy(this.current).multiply(this.screen).invert();
    }
    const v = this.normal.copy(screenNormal).applyQuaternion(this.current).applyQuaternion(this.inverse);
    // A small dead zone stops sensor jitter from keeping the renderer awake.
    const axis = (n: number) => Math.sign(n) * Math.min(1, Math.max(0, (Math.abs(n) - .014) / .36));
    return { x: .5 + .5 * axis(v.x), y: .5 - .5 * axis(v.y) };
  }
}

type OrientationAPI = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<PermissionState> };

export function logoSensor(onTilt: (x: number, y: number) => void) {
  const api = window.DeviceOrientationEvent as OrientationAPI | undefined;
  const touch = navigator.maxTouchPoints > 0 || window.matchMedia("(pointer: coarse)").matches;
  const available = window.isSecureContext && !!api && touch;
  const pose = new LogoOrientation();
  let allowed = !api?.requestPermission;
  let requested = false;
  let active = false;

  const read = (event: DeviceOrientationEvent) => {
    const position = pose.read(event, window.screen.orientation?.angle ?? window.orientation ?? 0);
    if (position) onTilt(position.x, position.y);
  };
  function sync(enabled: boolean) {
    active = enabled;
    if (active && available && allowed) {
      window.addEventListener("deviceorientation", read, { passive: true });
    } else {
      window.removeEventListener("deviceorientation", read);
      pose.reset();
    }
  }
  // Permission-gated browsers require the call inside an actual user gesture.
  async function enableOnTap() {
    if (!active || !available || allowed || requested || !api?.requestPermission) return;
    requested = true;
    try {
      allowed = await api.requestPermission() === "granted";
      sync(active);
    } catch { /* The logo can still be tapped and the automatic cycle continues. */ }
  }
  return { sync, enableOnTap };
}
