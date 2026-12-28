import { useState, useEffect, useRef } from "react";
import { body, radius, step, type Body } from "./physics";
import type { Lang } from "./data";
const preset = () => [
  body(380, 200, 950, 0, -0.044),
  body(460, 200, 4, 0, 3.45),
  body(225, 200, 7, 0, -2.47),
  body(610, 200, 22, 0, 2.03),
];
export function Gravity({ t }: { t: Lang }) {
  const canvas = useRef<HTMLCanvasElement>(null),
    data = useRef<Body[]>(preset()),
    start = useRef<number[] | null>(null),
    end = useRef<number[]>([]);
  const [count, countTo] = useState(data.current.length),
    [mass, set] = useState(12),
    [speed, change] = useState(1),
    [paused, pause] = useState(false),
    [saved, save] = useState(!!localStorage.system),
    [notice, note] = useState("");
  function reset(items: Body[]) {
    data.current = items;
    countTo(items.length);
    note("");
  }
  useEffect(() => {
    const ctx = canvas.current!.getContext("2d")!;
    let frame = 0,
      prev = performance.now();
    function draw(now: number) {
      const list = data.current,
        dt = Math.min(0.1, (now - prev) / 1000) * 30 * speed;
      prev = now;
      if (!paused && !start.current) {
        const iterations = Math.ceil(dt / 0.12);
        for (let i = 0; i < iterations; i++) step(list, dt / iterations);
        countTo(list.length);
      }
      ctx.clearRect(0, 0, 760, 400);
      ctx.strokeStyle = "#142336";
      ctx.beginPath();
      for (let i = 0; i < 760; i += 40) {
        ctx.moveTo(i + 20, 0);
        ctx.lineTo(i + 20, 400);
        ctx.moveTo(0, i);
        ctx.lineTo(760, i);
      }
      ctx.stroke();
      for (const b of list) {
        const color = b.m > 250 ? "#ffbc61" : b.m > 25 ? "#df9fff" : "#78d7ff";
        if (!paused && !start.current) {
          b.trail.push([b.x, b.y]);
          if (b.trail.length > 200) b.trail.shift();
        }
        ctx.beginPath();
        for (const [x, y] of b.trail) ctx.lineTo(x, y);
        ctx.strokeStyle = color + "70";
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(b.x, b.y, radius(b), 0, Math.PI * 2);
        ctx.shadowBlur = 15;
        ctx.shadowColor = color;
        ctx.fillStyle = color;
        ctx.fill();
        ctx.shadowBlur = 0;
      }
      if (start.current) {
        const [x, y] = start.current;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(end.current[0], end.current[1]);
        ctx.strokeStyle = "white";
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, radius(body(x, y, mass)), 0, Math.PI * 2);
        ctx.fillStyle = "#fff";
        ctx.fill();
      }
      frame = requestAnimationFrame(draw);
    }
    draw(prev);
    return () => cancelAnimationFrame(frame);
  }, [paused, speed, mass]);
  function point(e: React.PointerEvent<HTMLCanvasElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * 760) / r.width,
      ((e.clientY - r.top) * 400) / r.height,
    ];
  }
  return (
    <>
      <p>
        {t(
          "Нажмите на поле, чтобы добавить тело. Потяните в сторону запуска — длина линии задаёт скорость.",
          "Tap to add a body. Drag in the launch direction to set velocity.",
        )}
      </p>
      <div className="tabs">
        <button className="active" onClick={() => pause(!paused)}>
          {paused ? t("Пуск", "Play") : t("Пауза", "Pause")}
        </button>
        <button onClick={() => reset(preset())}>{t("Орбиты", "Orbits")}</button>
        <button
          onClick={() => {
            reset([body(210, 200, 140, 2), body(550, 200, 140, -2)]);
            pause(false);
          }}
        >
          {t("Столкновение", "Collision")}
        </button>
        <button onClick={() => reset([])}>{t("Очистить", "Clear")}</button>
      </div>
      <canvas
        ref={canvas}
        width="760"
        height="400"
        className="map"
        onPointerDown={(e) => {
          if (data.current.length >= 100) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = end.current = point(e);
        }}
        onPointerMove={(e) => {
          end.current = point(e);
        }}
        onPointerCancel={() => (start.current = null)}
        onPointerUp={(e) => {
          if (!start.current) return;
          const [x, y] = start.current,
            [a, b] = point(e);
          data.current.push(body(x, y, mass, (a - x) / 25, (b - y) / 25));
          countTo(data.current.length);
          start.current = null;
          note("");
        }}
      />
      <div className="row">
        <label>
          {t("Масса", "Mass")} · {mass}
          <input
            type="range"
            min={1}
            max={1000}
            value={mass}
            onChange={(e) => set(+e.target.value)}
          />
        </label>
        <label>
          {t("Время", "Time")} · {speed}×
          <input
            type="range"
            min={0.25}
            max={5}
            step={0.25}
            value={speed}
            onChange={(e) => change(+e.target.value)}
          />
        </label>
      </div>
      <div className="tabs">
        <strong>{count} / 100</strong>
        <button
          onClick={() => {
            localStorage.system = JSON.stringify(
              data.current.map((b) => ({ ...b, trail: [] })),
            );
            save(true);
            note(t("Сохранено", "Saved"));
          }}
        >
          {t("Сохранить", "Save")}
        </button>
        {saved && (
          <button
            onClick={() => {
              reset(JSON.parse(localStorage.system));
              note(t("Загружено", "Loaded"));
            }}
          >
            {t("Загрузить", "Load")}
          </button>
        )}
      </div>
      <small>
        {notice}　
        {t(
          "Модель Ньютона в 2D. Условные единицы, G = 1. При контакте тела сливаются.",
          "Newtonian 2D model. Arbitrary units, G = 1. Bodies merge on contact.",
        )}
      </small>
    </>
  );
}
