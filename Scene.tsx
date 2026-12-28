import { useEffect, useRef } from "react";
import * as T from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { objects, texture } from "./data";
import { vertex, planet, glow, lens } from "./shaders";
export type SceneProps = {
  id: number;
  mode: string;
  speed: number;
  quality: number;
  labels: boolean;
  clouds: boolean;
  ru: boolean;
  pick: (id: number) => void;
  action: { type: string };
  days: { current: number };
  onFail: () => void;
};
export default function Scene(props: SceneProps) {
  const host = useRef<HTMLDivElement>(null),
    state = useRef(props);
  state.current = props;
  const { mode, id, quality } = props;
  useEffect(() => {
    const el = host.current!,
      sys = mode === "system",
      hole = mode === "hole",
      surface = mode === "surface";
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({
        alpha: true,
        antialias: quality !== 1,
        powerPreference: "high-performance",
      });
    } catch {
      props.onFail();
      return;
    }
    const canvas = renderer.domElement;
    el.append(canvas);
    const scene = new T.Scene(),
      cam = new T.PerspectiveCamera(sys ? 48 : 12, 1, 0.01, 500);
    cam.position.set(0, sys ? 12 : 0, sys ? 19 : 14);
    const controls = sys ? new OrbitControls(cam, canvas) : null;
    if (controls) {
      controls.enableDamping = true;
      controls.maxDistance = 80;
      controls.minDistance = 0.14;
      controls.update();
      controls.saveState();
    }
    let w = 0,
      h = 0,
      zoom = 1,
      target = surface ? 2.9 : 1,
      alive = true,
      action = props.action,
      frame = 0,
      lat = 0.26,
      lon = -2.24,
      dx = 0,
      dy = 0,
      dist = 0,
      drag = false,
      moved = false,
      elapsed = 0;
    let dpr = Math.min(
      devicePixelRatio,
      quality === 1 ? 1 : quality === 2 ? 2 : 1.65,
    );
    const resize = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    const tex: T.Texture[] = [],
      loader = new T.TextureLoader();
    function load(url: string) {
      let t = loader.load(url, (t) => {
        if (!alive) t.dispose();
      });
      tex.push(t);
      return t;
    }
    const high = !sys && (quality === 2 || (quality === 0 && w > 700));
    const sky = hole || sys ? load("./4k_stars.jpg") : null;
    const uniforms = {
      t: { value: 0 },
      sky: { value: sky },
      size: { value: new T.Vector2() },
      scale: { value: 7 },
    };
    if (hole)
      scene.add(
        new T.Mesh(
          new T.PlaneGeometry(2, 2),
          new T.ShaderMaterial({
            uniforms,
            vertexShader:
              "varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}",
            fragmentShader: lens,
          }),
        ),
      );
    if (sys && sky) {
      sky.colorSpace = T.SRGBColorSpace;
      scene.add(
        new T.Mesh(
          new T.SphereGeometry(150, 48, 32),
          new T.MeshBasicMaterial({
            map: sky,
            side: T.BackSide,
            color: 0xcccccc,
          }),
        ),
      );
    }
    const bodies: {
      i: number;
      group: T.Group;
      mesh: T.Mesh<T.SphereGeometry, T.ShaderMaterial>;
      label: HTMLButtonElement;
      r: number;
    }[] = [];
    const sizes = [
      0.94, 0.089, 0.16, 0.17, 0.12, 0.53, 0.46, 0.32, 0.31, 0.05, 0.071,
    ];
    const radii = [0, 1.7, 2.6, 3.6, 4.7, 6.6, 9, 11.4, 14, 0.41, 1.38];
    const segments = quality === 1 ? 48 : sys ? 64 : 160;
    const sphere = new T.SphereGeometry(1, segments, segments / 2),
      low = new T.SphereGeometry(1, 24, 16);
    const selected = sys
      ? objects.map((_, i) => i)
      : hole
        ? []
        : id === 3 && !surface
          ? [3, 9]
          : id === 6 && !surface
            ? [6, 10]
            : [id];
    for (const i of selected) {
      let group = new T.Group(),
        r = sys ? sizes[i] : i === id ? 1 : i === 10 ? 0.174 : 0.116;
      scene.add(group);
      group.scale.setScalar(r);
      const map = load(texture(i, high));
      const lightDirection = { value: new T.Vector3(-0.83, 0.52, 0.19) };
      const extra = (name: string) =>
        load("./" + (high ? "4" : "2") + "k_earth_" + name + ".jpg");
      const mesh = new T.Mesh(
        sphere,
        new T.ShaderMaterial({
          vertexShader: vertex,
          fragmentShader: planet,
          uniforms: {
            lightDirection,
            dayMap: { value: map },
            nightMap: { value: i === 3 ? extra("nightmap") : null },
            cloudMap: { value: i === 3 ? extra("clouds") : null },
            id: { value: i },
            clouds: { value: 1 },
          },
        }),
      );
      group.add(mesh);
      if (i === 3 || i === 0) {
        const halo = new T.Mesh(
          new T.PlaneGeometry(3, 3),
          new T.ShaderMaterial({
            vertexShader: vertex,
            fragmentShader: glow,
            transparent: true,
            blending: T.NormalBlending,
            depthWrite: false,
            uniforms: { lightDirection, sun: { value: i === 0 } },
          }),
        );
        halo.position.z = -0.045;
        halo.name = "halo";
        group.add(halo);
      }
      if (i === 6) {
        const geo = new T.RingGeometry(1.14, 2.26, 192);
        const pos = geo.attributes.position;
        for (let j = 0; j < pos.count; j++)
          geo.attributes.uv.setXY(
            j,
            (Math.hypot(pos.getX(j), pos.getY(j)) - 1.14) / 1.12,
            0.5,
          );
        const rings = new T.Mesh(
          geo,
          new T.MeshBasicMaterial({
            map: load("./ring.png"),
            color: 0xecd6bb,
            transparent: true,
            side: T.DoubleSide,
          }),
        );
        rings.rotation.order = "ZXY";
        rings.rotation.set(1.25, 0, 0.34);
        group.add(rings);
      }
      if (sys && i > 0 && i < 9) {
        let points = Array.from(
          { length: 240 },
          (_, j) =>
            new T.Vector3(
              Math.cos((j * Math.PI) / 120) * radii[i],
              0,
              Math.sin((j * Math.PI) / 120) * radii[i],
            ),
        );
        scene.add(
          new T.LineLoop(
            new T.BufferGeometry().setFromPoints(points),
            new T.LineBasicMaterial({
              color: 0x7c9fc4,
              transparent: true,
              opacity: 0.36,
            }),
          ),
        );
      }
      const label = document.createElement("button");
      label.className = "label";
      label.onclick = () => state.current.pick(i);
      el.append(label);
      bodies.push({ i, mesh, label, group, r });
    }
    const pointers = new Map<number, PointerEvent>();
    const pinch = () => {
      let [a, b] = [...pointers.values()];
      return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    };
    canvas.onpointerdown = (e) => {
      pointers.set(e.pointerId, e);
      canvas.setPointerCapture(e.pointerId);
      dx = e.clientX;
      dy = e.clientY;
      drag = true;
      moved = false;
      if (pointers.size === 2) dist = pinch();
    };
    canvas.onpointermove = (e) => {
      if (!drag) return;
      pointers.set(e.pointerId, e);
      if (pointers.size === 2) {
        let d = pinch();
        if (dist) target *= d / dist;
        dist = d;
        moved = true;
        return;
      }
      const x = e.clientX - dx,
        y = e.clientY - dy;
      if (Math.abs(x) + Math.abs(y) > 1) moved = true;
      lon += (x * 0.006) / zoom;
      lat = T.MathUtils.clamp(lat + (y * 0.006) / zoom, -1.55, 1.55);
      dx = e.clientX;
      dy = e.clientY;
    };
    canvas.onpointerup = (e) => {
      pointers.delete(e.pointerId);
      drag = false;
      if (!moved) {
        const ray = new T.Raycaster();
        ray.setFromCamera(
          new T.Vector2((e.offsetX / w) * 2 - 1, 1 - (e.offsetY / h) * 2),
          cam,
        );
        const hit = ray.intersectObjects(bodies.map((b) => b.mesh))[0];
        if (hit) {
          let i = bodies.find((b) => b.mesh === hit.object)!.i;
          if (sys || i !== id) state.current.pick(i);
        }
      }
    };
    canvas.onpointercancel = () => {
      drag = false;
      pointers.clear();
    };
    if (!sys)
      canvas.onwheel = (e) => {
        e.preventDefault();
        target *= Math.exp(-e.deltaY * 0.001);
      };
    const keys = new Set<string>();
    function down(e: KeyboardEvent) {
      if (!document.querySelector(".dialog")) keys.add(e.code);
    }
    function up(e: KeyboardEvent) {
      keys.delete(e.code);
    }
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    let flight = -1,
      progress = 0;
    const origin = new T.Vector3(),
      aim = new T.Vector3(),
      destination = new T.Vector3(),
      offset = new T.Vector3();
    controls?.addEventListener("start", () => {
      flight = -1;
    });
    const readout = document.createElement("small");
    if (surface) {
      readout.className = "coordinates";
      el.append(readout);
    }
    const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
    let last = performance.now(),
      samples = 0,
      total = 0;
    function draw(now: number) {
      frame = requestAnimationFrame(draw);
      const s = state.current,
        dt = Math.min(0.12, (now - last) * 0.001);
      last = now;
      elapsed += dt;
      if (
        document.hidden ||
        (document.querySelector(".dialog") && elapsed > 0.8)
      )
        return;
      if (quality === 0 && elapsed > 1 && samples < 50) {
        total += dt;
        if (++samples === 50 && total > 1.9) {
          dpr = 0.85;
          resize();
        }
      }
      if (action !== s.action) {
        action = s.action;
        let z = action.type === "+" ? 1.3 : 1 / 1.3;
        if (action.type.startsWith("fly") && controls) {
          flight = Number(action.type.slice(3));
          progress = 0;
          origin.copy(cam.position);
          aim.copy(controls.target);
        } else if (action.type === "reset") {
          flight = -1;
          target = surface ? 2.9 : 1;
          lon = -2.24;
          lat = 0.26;
          controls?.reset();
        } else if (controls) {
          flight = -1;
          cam.position
            .sub(controls.target)
            .multiplyScalar(1 / z)
            .add(controls.target);
        } else target *= z;
      }
      target = T.MathUtils.clamp(target, 0.52, 12);
      zoom += (target - zoom) * Math.min(1, dt * 9);
      const mobile = w <= 720 && h > w;
      const radius =
        (surface
          ? Math.min(w, h) * 0.35
          : mobile
            ? Math.min(w * 0.34, h * 0.176)
            : Math.min(h * 0.297, w * 0.218)) *
        (id === 6 && !surface ? 0.56 : 1);
      const intro = reduced ? 1 : 1 - 0.21 * Math.exp(-elapsed * 4.3);
      if (!sys && !hole) {
        cam.zoom =
          (radius * zoom * intro * 2 * 14 * Math.tan(Math.PI / 30)) / h;
        cam.setViewOffset(
          w,
          h,
          surface ? 0 : mobile ? 0 : -w * 0.106,
          surface ? 0 : h * (mobile ? 0.197 : 0.055),
          w,
          h,
        );
      }
      uniforms.t.value +=
        dt * Math.sign(s.speed) * Math.min(10, Math.sqrt(Math.abs(s.speed)));
      uniforms.size.value.set(w, h);
      uniforms.scale.value = 7 / zoom;
      if (controls) {
        const v = new T.Vector3(
          +keys.has("KeyD") - +keys.has("KeyA"),
          Number(keys.has("KeyE")) - Number(keys.has("KeyQ")),
          Number(keys.has("KeyS")) - Number(keys.has("KeyW")),
        )
          .applyQuaternion(cam.quaternion)
          .multiplyScalar(dt * 4);
        if (v.lengthSq() > 0) flight = -1;
        cam.position.add(v);
        controls.target.add(v);
        if (flight >= 0) {
          let b = bodies[flight];
          progress = Math.min(1, progress + (reduced ? 1 : dt * 0.57));
          const ease = progress * progress * (3 - 2 * progress);
          destination.copy(b.group.position);
          offset.set(0, 0.98, Math.max(4.5, (3.5 * h) / w)).multiplyScalar(b.r);
          controls.target.lerpVectors(aim, destination, ease);
          cam.position.lerpVectors(origin, destination.add(offset), ease);
        }
        controls.update();
      }
      cam.updateMatrixWorld();
      const placed: number[][] = [];
      for (const { mesh, i, group, label, r } of bodies) {
        let a = i ? (s.days.current * Math.PI * 2) / objects[i][8] : 0;
        if (sys) {
          if (i)
            group.position.set(
              Math.cos(i * 2.4 + a) * radii[i],
              0,
              Math.sin(i * 2.4 + a) * radii[i],
            );
          if (i >= 9)
            group.position.add(bodies[i === 9 ? 3 : 6].group.position);
          if (i)
            mesh.material.uniforms.lightDirection.value
              .copy(group.position)
              .negate()
              .transformDirection(cam.matrixWorldInverse);
          const halo = group.getObjectByName("halo");
          if (halo) {
            halo.quaternion.copy(cam.quaternion);
            halo.position.set(0, 0, -0.045).applyQuaternion(cam.quaternion);
          }
          mesh.geometry =
            (r * h) / cam.position.distanceTo(group.position) < 25
              ? low
              : sphere;
        } else if (i !== id) {
          const orbit = (i === 10 ? 2.27 : 0.54) + a;
          group.position.set(
            (mobile ? 1.42 : Math.min(1.9, (w * 0.29) / radius)) *
              Math.cos(orbit),
            Math.sin(orbit) * (i === 10 ? 1.57 : 0.94),
            -0.4,
          );
        }
        mesh.material.uniforms.clouds.value = +s.clouds;
        mesh.rotation.order = "XYZ";
        mesh.rotation.x = sys ? 0.1 : lat;
        mesh.rotation.y =
          (sys ? 0 : lon) + (s.days.current * Math.PI * 2) / objects[i][9];
        if (surface) {
          const longitude =
            T.MathUtils.euclideanModulo(
              90 - T.MathUtils.radToDeg(mesh.rotation.y),
              360,
            ) - 180;
          readout.textContent =
            T.MathUtils.radToDeg(lat).toFixed(2) +
            "°  /  " +
            longitude.toFixed(2) +
            "°  ·  " +
            zoom.toFixed(1) +
            "×";
        }
        let point = group.position.clone().project(cam);
        label.hidden =
          !s.labels || (!sys && i === id) || point.z > 1 || point.z < -1;
        if (!label.hidden) {
          let title = objects[i][s.ru ? 0 : 1];
          if (label.textContent !== title) label.textContent = title;
          const x = ((point.x + 1) * w) / 2;
          let y =
            ((1 - point.y) * h) / 2 +
            (sys
              ? (r * h * 1.1) / cam.position.distanceTo(group.position) + 7
              : radius * zoom * r + 8);
          if (sys) {
            while (
              placed.some(
                ([a, b]) => Math.abs(x - a) < 82 && Math.abs(y - b) < 20,
              )
            )
              y += 21;
            placed.push([x, y]);
          }
          label.style.left = x + "px";
          label.style.top = y + "px";
        }
      }
      renderer.render(scene, cam);
    }
    draw(last);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      observer.disconnect();
      controls?.dispose();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      scene.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.LineLoop) {
          o.geometry.dispose();
          o.material.dispose();
        }
      });
      sphere.dispose();
      low.dispose();
      tex.forEach((t) => t.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      el.replaceChildren();
    };
  }, [mode, id, quality]);
  return <div className={"scene " + mode} ref={host} />;
}
