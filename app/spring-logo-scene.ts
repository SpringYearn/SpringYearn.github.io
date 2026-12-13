import {
  Box3, CanvasTexture, Group, Mesh, NoBlending, OrthographicCamera, PlaneGeometry, Scene,
  ShaderMaterial, Texture, TextureLoader, Vector3, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { logoSensor } from "./logo-orientation";
import { blendDuration, LogoPlayback, logoStyles, logoTilt } from "./logo-cycle";
import { blendFragment, modelFragment, modelVertex, screenVertex, styleFragment } from "./logo-shaders";

function glyphAtlas() {
  const canvas = document.createElement("canvas");
  const symbols = ".,:+oxYS0%#@";
  canvas.width = 24 * symbols.length;
  canvas.height = 32;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.font = "bold 30px monospace";
  ctx.textAlign = "center";
  for (let i = 0; i < symbols.length; i++) ctx.fillText(symbols[i], i * 24 + 12, 26);
  return new CanvasTexture(canvas);
}

export async function mountSpringLogo(host: HTMLElement): Promise<() => void> {
  const renderer = new WebGLRenderer({ alpha: true, powerPreference: "low-power" });
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  renderer.setClearColor(0, 0);
  const normalMaterial = new ShaderMaterial({ vertexShader: modelVertex, fragmentShader: modelFragment });
  const model = new Group();
  const surface = new WebGLRenderTarget(1, 1, { samples: Math.min(4, renderer.capabilities.maxSamples) });
  const layers = [0, 1].map(() => ({
    target: new WebGLRenderTarget(1, 1, { depthBuffer: false }),
    style: -1, tick: -1,
  }));
  const letters = glyphAtlas();
  const wordLine = new Vector3();
  const baseline = new Vector3();
  const horizontal = new Vector3();
  const paint = new ShaderMaterial({
    vertexShader: screenVertex, fragmentShader: styleFragment,
    depthTest: false, depthWrite: false, blending: NoBlending,
    uniforms: {
      wordLine: { value: wordLine }, surface: { value: surface.texture }, style: { value: 0 }, seconds: { value: 0 }, dark: { value: 1 },
      letters: { value: letters }, photo: { value: null as Texture | null }, hasPhoto: { value: 0 },
    },
  });
  const blend = new ShaderMaterial({
    vertexShader: screenVertex, fragmentShader: blendFragment,
    depthTest: false, depthWrite: false, blending: NoBlending,
    uniforms: {
      fromMap: { value: layers[0].target.texture }, toMap: { value: layers[1].target.texture }, progress: { value: 0 },
    },
  });
  const screen = new Mesh(new PlaneGeometry(2, 2), paint);
  screen.frustumCulled = false;
  const scene = new Scene();
  scene.add(model);
  const camera = new OrthographicCamera(-1.8, 1.8, 1.8, -1.8, .1, 30);
  camera.position.z = 8;

  let disposed = false;
  function dispose() {
    disposed = true;
    host.classList.remove("is-rendered");
    delete host.dataset.logoStyle;
    canvas.remove();
    model.traverse(object => { if (object instanceof Mesh) object.geometry.dispose(); });
    normalMaterial.dispose();
    screen.geometry.dispose();
    paint.uniforms.photo.value?.dispose();
    letters.dispose();
    paint.dispose();
    blend.dispose();
    surface.dispose();
    for (const layer of layers) layer.target.dispose();
    renderer.dispose();
  }

  try {
    const { scene: asset } = await new GLTFLoader().loadAsync("/springyearn-logo.glb");
    if (!host.isConnected) {
      model.add(asset);
      dispose();
      return () => {};
    }
    asset.rotation.x = Math.PI / 2;
    asset.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(asset);
    const size = bounds.getSize(new Vector3());
    const scale = 2.68 / Math.max(size.x, size.y, size.z);
    asset.position.sub(bounds.getCenter(new Vector3())).multiplyScalar(scale);
    asset.scale.setScalar(scale);
    asset.traverse(object => {
      if (object instanceof Mesh) {
        const old = Array.isArray(object.material) ? object.material : [object.material];
        old.forEach(material => material.dispose());
        object.material = normalMaterial;
      }
    });
    model.add(asset);
  } catch (error) {
    dispose();
    throw error;
  }

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let reduceMotion = reduced.matches;
  let visible = false, lost = false, badShader = false;
  let frame = 0, timer = 0, needsSurface = true;
  let playback = new LogoPlayback();
  let last = 0, effectTime = 0, hovering = false;
  const sensor = logoSensor((x, y) => {
    if (hovering || !active() || reduceMotion) return;
    const tilt = logoTilt(x, y);
    if (Math.abs(tilt.pitch - target.pitch) + Math.abs(tilt.yaw - target.yaw) < .002) return;
    target = tilt;
    requestFrame();
  });
  let pitch = 0, yaw = 0, lastIso = -1;
  let target = logoTilt(.5, .5);
  let pointer: { x: number; y: number } | null = null;
  const active = () => !disposed && visible && !document.hidden && !lost && !badShader;
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    badShader = true;
    sensor.sync(false);
    host.classList.remove("is-rendered");
    console.warn("Logo shader unavailable", gl.getProgramInfoLog(program), gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs));
  };

  function requestFrame() {
    if (!active() || frame) return;
    clearTimeout(timer);
    frame = requestAnimationFrame(draw);
  }
  function invalidate() {
    for (const layer of layers) layer.style = -1;
    requestFrame();
  }
  function resize() {
    const edge = Math.round(host.clientWidth * Math.min(2, Math.max(1.5, window.devicePixelRatio)));
    if (!edge || surface.width === edge) return;
    renderer.setSize(edge, edge, false);
    surface.setSize(edge, edge);
    for (const layer of layers) layer.target.setSize(edge, edge);
    needsSurface = true;
    requestFrame();
  }
  function themeChanged() {
    paint.uniforms.dark.value = document.documentElement.dataset.theme === "light" ? 0 : 1;
    invalidate();
  }
  function center() {
    hovering = false;
    pointer = null;
    target = logoTilt(.5, .5);
    requestFrame();
  }
  function leave(event: PointerEvent) {
    if (event.pointerType === "mouse") center();
  }
  function follow(event: PointerEvent) {
    if (reduceMotion || event.pointerType !== "mouse" || event.buttons) return;
    hovering = true;
    pointer = { x: event.clientX, y: event.clientY };
    requestFrame();
  }
  function tick(now: number) {
    const delta = last && !reduceMotion ? now - last : 0;
    last = now;
    effectTime += delta;
    return playback.step(delta, reduceMotion);
  }
  function advance() {
    if (!active()) return;
    tick(performance.now());
    playback.next(reduceMotion);
    requestFrame();
    void sensor.enableOnTap();
  }
  function syncClock() {
    const now = performance.now();
    if (last) tick(now);
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    clearTimeout(timer);
    sensor.sync(active() && !reduceMotion);
    last = active() ? now : 0;
    if (active()) {
      requestFrame();
    } else {
      center();
    }
  }
  function preferenceChanged(event: MediaQueryListEvent) {
    // Change the pose, scheduler and sensor subscription together, even if a
    // render was already queued when the browser changed its motion setting.
    reduceMotion = event.matches;
    center();
    pitch = yaw = last = effectTime = 0;
    playback = new LogoPlayback();
    needsSurface = true;
    syncClock();
  }

  // Cache the two layers by style. Only time-dependent materials need new samples
  // while the pose is still. Resolving a transition costs one small texture blend.
  function renderLayer(index: number, time: number, dirty: boolean) {
    const layer = layers[index % 2];
    const name = logoStyles[index];
    const tick = name === "glitch" || name === "vhs" ? Math.floor(time * .012)
      : name === "chrome" ? time : name === "collage" ? Math.floor(time * .005) : 0;
    if (dirty || layer.style !== index || layer.tick !== tick) {
      paint.uniforms.seconds.value = time / 1000;
      paint.uniforms.style.value = index;
      screen.material = paint;
      renderer.setRenderTarget(layer.target);
      renderer.render(screen, camera);
      layer.style = index;
      layer.tick = tick;
    }
    return layer.target.texture;
  }

  function draw() {
    frame = 0;
    if (!active()) return;
    const now = performance.now();
    const delta = Math.max(0, now - last);
    const { current, next, blend: progress, iso, remaining } = tick(now);
    const name = logoStyles[current];

    if (pointer) {
      const rect = host.getBoundingClientRect();
      target = logoTilt((pointer.x - rect.left) / rect.width, (pointer.y - rect.top) / rect.height);
      pointer = null;
    }
    const moving = pitch !== target.pitch || yaw !== target.yaw;
    if (moving) {
      const k = 1 - Math.exp(-Math.min(delta, 32) / 95);
      pitch += (target.pitch - pitch) * k;
      yaw += (target.yaw - yaw) * k;
      if (Math.abs(target.pitch - pitch) + Math.abs(target.yaw - yaw) < .0005) {
        pitch = target.pitch;
        yaw = target.yaw;
      }
    }
    const dirty = needsSurface || moving || iso !== lastIso;
    if (dirty) {
      // The orthographic camera and equal foreshortening of all three axes
      // produce a true isometric view, eased in and out on the same timeline.
      const tilt = 1 - .42 * iso;
      model.rotation.set(
        -.085 * (1-iso) + Math.atan(1/Math.sqrt(2)) * iso + pitch * tilt,
        -.135 * (1-iso) - Math.PI/4 * iso + yaw * tilt,
        -.025 * (1-iso),
      );
      model.scale.set(1 - .075 * iso, 1 - .075 * iso, 1.18 + iso * 1.17);
      // Project the gap between symbol and lettering into the orthographic view.
      // The smaller texture scale stays on the letters even at steep angles.
      model.updateMatrix();
      horizontal.setFromMatrixColumn(model.matrix, 0);
      baseline.set(0, -1, 0).applyMatrix4(model.matrix);
      wordLine.set(-horizontal.y, horizontal.x, 0).normalize();
      wordLine.z = -wordLine.dot(baseline) / (camera.right - camera.left);
      renderer.setRenderTarget(surface);
      renderer.render(scene, camera);
      lastIso = iso;
      needsSurface = false;
    }

    if (name === "duotone" && !paint.uniforms.photo.value) {
      paint.uniforms.photo.value = new TextureLoader().load("/works/14-3-billion-years.jpg", () => {
        if (disposed) return;
        paint.uniforms.hasPhoto.value = 1;
        invalidate();
      });
    }
    const from = renderLayer(current, effectTime, dirty);
    const to = progress > 0 ? renderLayer(next, effectTime, dirty) : from;
    blend.uniforms.fromMap.value = from;
    blend.uniforms.toMap.value = to;
    blend.uniforms.progress.value = progress;
    screen.material = blend;
    renderer.setRenderTarget(null);
    renderer.render(screen, camera);
    if (badShader) return;
    // Shader compilation on first use can take a moment. Start counting
    // the first three seconds only after the first style is ready to show.
    if (host.dataset.logoStyle === undefined) last = performance.now();
    if (host.dataset.logoStyle !== name) {
      host.dataset.logoStyle = name;
      host.classList.add("is-rendered");
    }

    if (reduceMotion) return;
    const delay = remaining - blendDuration;
    if (moving || delay < 16 || name === "chrome") {
      requestFrame();
    } else {
      const refresh = name === "glitch" || name === "vhs" ? 1000/12 : name === "collage" ? 200 : Infinity;
      timer = window.setTimeout(requestFrame, Math.min(delay, refresh));
    }
  }

  function contextLost(event: Event) {
    event.preventDefault();
    lost = true;
    host.classList.remove("is-rendered");
    delete host.dataset.logoStyle;
    syncClock();
  }
  function contextRestored() {
    lost = false;
    needsSurface = true;
    syncClock();
  }
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncClock();
  });
  const size = new ResizeObserver(resize);
  const theme = new MutationObserver(themeChanged);
  host.appendChild(canvas);
  resize();
  themeChanged();
  visibility.observe(host);
  size.observe(host);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  host.addEventListener("click", advance);
  host.addEventListener("pointermove", follow, { passive: true });
  host.addEventListener("pointerenter", follow, { passive: true });
  host.addEventListener("pointerleave", leave);
  host.addEventListener("pointercancel", leave);
  reduced.addEventListener("change", preferenceChanged);
  window.addEventListener("blur", center);
  document.addEventListener("visibilitychange", syncClock);
  canvas.addEventListener("webglcontextlost", contextLost);
  canvas.addEventListener("webglcontextrestored", contextRestored);

  return () => {
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    visibility.disconnect();
    size.disconnect();
    theme.disconnect();
    sensor.sync(false);
    host.removeEventListener("click", advance);
    host.removeEventListener("pointermove", follow);
    host.removeEventListener("pointerenter", follow);
    host.removeEventListener("pointerleave", leave);
    host.removeEventListener("pointercancel", leave);
    reduced.removeEventListener("change", preferenceChanged);
    window.removeEventListener("blur", center);
    document.removeEventListener("visibilitychange", syncClock);
    canvas.removeEventListener("webglcontextlost", contextLost);
    canvas.removeEventListener("webglcontextrestored", contextRestored);
    dispose();
  };
}
