import { useState, useEffect, useRef } from "react";
import type { Lang } from "./data";
import stars from "./stars.json";
import { Search, ChevronLeft, ChevronRight, Plus, Minus } from "lucide-react";
export { Gravity } from "./Gravity";
type Tool = { t: Lang };
const rad = Math.PI / 180;
export function Sky({ t, ru }: Tool & { ru: boolean }) {
  const [id, choose] = useState(stars.findIndex((c) => c.id === "Ori"));
  const [zoom, setZ] = useState(1),
    [center, look] = useState([84, 0]);
  const drag = useRef<number[] | null>(null);
  function goto(i: number) {
    const points = stars[i].lines.flat(),
      mean = (f: (p: number[]) => number) =>
        points.reduce((s, p) => s + f(p), 0) / points.length;
    choose(i);
    look([
      Math.atan2(
        mean((p) => Math.sin(p[0] * rad)),
        mean((p) => Math.cos(p[0] * rad)),
      ) / rad,
      mean((p) => p[1]),
    ]);
    setZ(0.91);
  }
  const [ra, dec] = center,
    tilt = dec * rad;
  function project([a, d]: number[]) {
    const x = (a - ra) * rad,
      y = d * rad,
      u = Math.cos(y) * Math.cos(x),
      z = Math.sin(y) * Math.sin(tilt) + u * Math.cos(tilt);
    const f = (zoom * 1140) / (1 + z);
    return [
      400 - f * Math.cos(y) * Math.sin(x),
      220 - f * (Math.sin(y) * Math.cos(tilt) - u * Math.sin(tilt)),
      z,
    ];
  }
  return (
    <>
      <div className="row">
        <select value={id} onChange={(e) => goto(+e.target.value)}>
          {stars.map((s, i) => (
            <option key={i} value={i}>
              {ru ? s.ru : s.en} · {s.id}
            </option>
          ))}
        </select>
        <button
          aria-label="−"
          className="icon"
          onClick={() => setZ(Math.max(0.26, zoom * 0.8))}
        >
          <Minus />
        </button>
        <button
          aria-label="+"
          className="icon"
          onClick={() => setZ(Math.min(5, zoom * 1.25))}
        >
          <Plus />
        </button>
      </div>
      <svg
        className="map"
        viewBox="0 0 800 440"
        preserveAspectRatio="xMidYMid slice"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = [e.clientX, e.clientY, ra, dec];
        }}
        onPointerMove={(e) => {
          if (drag.current) {
            let [x, y, a, d] = drag.current;
            look([
              a + ((e.clientX - x) / zoom) * 0.12,
              Math.max(-90, Math.min(90, d + ((e.clientY - y) / zoom) * 0.12)),
            ]);
          }
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        {stars.map((s, i) => {
          const lines = s.lines.map((l) => l.map(project)),
            points = lines.flat().filter((p) => p[2] > 0.01);
          if (!points.length) return null;
          let x = points.reduce((a, p) => a + p[0], 0) / points.length,
            y = Math.max(...points.map((p) => p[1]));
          return (
            <g key={i} opacity={i === id ? 1 : 0.62}>
              {lines.map((line, j) => (
                <polyline
                  key={j}
                  points={line
                    .filter((p) => p[2] > 0)
                    .map((p) => p.slice(0, 2).join(","))
                    .join(" ")}
                  fill="none"
                  stroke={i === id ? "#7ed3ff" : "#537da4"}
                  strokeWidth={i === id ? 1.6 : 0.8}
                />
              ))}
              {points.map(([x, y], j) => (
                <circle
                  key={j}
                  cx={x}
                  cy={y}
                  r={i === id ? 3 : 1.6}
                  fill="#fff"
                />
              ))}
              <text
                fontSize="13"
                fill="#99d9ff"
                textAnchor="middle"
                x={x}
                y={y + 19}
              >
                {zoom < 0.6 ? s.id : ru ? s.ru : s.en}
              </text>
            </g>
          );
        })}
      </svg>
      <small>
        {t(
          "Перетаскивайте звёздную карту. Стереографическая проекция, условная яркость звёзд.",
          "Drag to pan. Stereographic projection with illustrative star brightness.",
        )}
        　RA {((((ra % 360) + 360) % 360) / 15).toFixed(2)} h　Dec{" "}
        {dec.toFixed(1)}°
      </small>
    </>
  );
}
type Exoplanet = {
  pl_name: string;
  pl_rade: number | null;
  sy_dist: number | null;
  pl_orbper: number | null;
};
export function Exo({ t, initial }: Tool & { initial: string }) {
  const [data, set] = useState<Exoplanet[]>([]),
    [q, query] = useState(initial),
    [page, show] = useState(0);
  useEffect(() => {
    fetch("./exo.json")
      .then((r) => r.json())
      .then(set);
  }, []);
  const filtered = data.filter((o) =>
    o.pl_name.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const n = (v: number | null) => (v === null ? "—" : +v.toPrecision(5));
  return (
    <>
      <input
        value={q}
        onChange={(e) => {
          query(e.target.value);
          show(0);
        }}
        placeholder="TRAPPIST-1, Kepler, Proxima…"
      />
      <div className="row">
        <strong>
          {filtered.length} / {data.length}
        </strong>
        <button
          className="icon"
          aria-label="←"
          disabled={!page}
          onClick={() => show(page - 1)}
        >
          <ChevronLeft />
        </button>
        {page + 1} / {Math.max(1, Math.ceil(filtered.length / 12))}
        <button
          className="icon"
          aria-label="→"
          disabled={(page + 1) * 12 >= filtered.length}
          onClick={() => show(page + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <table>
        <thead>
          <tr>
            <th>{t("Планета", "Planet")}</th>
            <th>{t("Период, сут.", "Period, d")}</th>
            <th>{t("Радиус", "Radius")} R⊕</th>
            <th>{t("Расст., пк", "Dist., pc")}</th>
          </tr>
        </thead>
        <tbody>
          {filtered.slice(page * 12, page * 12 + 12).map((o) => (
            <tr key={o.pl_name}>
              <td>{o.pl_name}</td>
              <td>{n(o.pl_orbper)}</td>
              <td>{n(o.pl_rade)}</td>
              <td>{n(o.sy_dist)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <small>
        NASA Exoplanet Archive · PSCompPars ·{" "}
        {t(
          "Локальный срез. Радиусы могут быть модельными оценками.",
          "Local snapshot. Radii can include model estimates.",
        )}
      </small>
    </>
  );
}
export function Nasa({ t, initial }: Tool & { initial: string }) {
  const [q, query] = useState(initial),
    [key, set] = useState({ q: initial }),
    [photos, show] = useState<string[][]>([]),
    [status, msg] = useState("loading");
  useEffect(() => {
    const controller = new AbortController();
    msg("loading");
    show([]);
    fetch(
      "https://images-api.nasa.gov/search?q=" +
        encodeURIComponent(key.q) +
        "&media_type=image",
      {
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8500)]),
      },
    )
      .then((r) => r.json())
      .then((data) => {
        const items = data.collection.items
          .filter((x: any) => x.links?.length)
          .slice(0, 24);
        show(
          items.map((x: any) => [
            x.data[0].title,
            (
              x.links.find((l: any) => l.rel === "preview") || x.links[0]
            ).href.replace("http:", "https:"),
            "https://images.nasa.gov/details/" + x.data[0].nasa_id,
          ]),
        );
        msg(items.length ? "" : "empty");
      })
      .catch(async () => {
        if (controller.signal.aborted) return;
        const cached = await fetch("./nasa.json").then((r) => r.json());
        if (!controller.signal.aborted) {
          msg("cached");
          show(cached);
        }
      });
    return () => controller.abort();
  }, [key]);
  return (
    <>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) set({ q });
        }}
      >
        <input
          value={q}
          onChange={(e) => query(e.target.value)}
          placeholder="Apollo, Saturn…"
        />
        <button className="icon" aria-label={t("Поиск", "Search")}>
          <Search />
        </button>
      </form>
      <p>
        {status === "cached"
          ? t(
              "Сеть недоступна. Сохранённые снимки Земли из NASA.",
              "Network unavailable. Saved NASA Earth images.",
            )
          : status === "empty"
            ? t(
                "Нет снимков. Попробуйте запрос на английском.",
                "No matches. Try another term.",
              )
            : status === "loading"
              ? t("Загрузка…", "Loading…")
              : "NASA Image and Video Library"}
      </p>
      <div className="gallery">
        {photos.map(([title, url, link], i) => (
          <a key={i} href={link || url} target="_blank" rel="noreferrer">
            <img
              loading="lazy"
              src={url}
              onError={(e) => (e.currentTarget.hidden = true)}
              alt=""
            />
            {title}
          </a>
        ))}
      </div>
    </>
  );
}
export function Galaxy({ speed }: { speed: number }) {
  const ref = useRef<HTMLCanvasElement>(null),
    rate = useRef(speed);
  rate.current = speed;
  useEffect(() => {
    const c = ref.current!,
      ctx = c.getContext("2d")!;
    let a = 0,
      tilt = 0.66,
      z = 1,
      frame = 0;
    const points = Array.from({ length: 19000 }, (_, i) => {
      let r = Math.pow(Math.random(), 1.4),
        phi = r * 6 + ((i % 4) * Math.PI) / 2 + Math.random() ** 2 * 1.3;
      return [
        r * Math.cos(phi),
        r * Math.sin(phi),
        (Math.random() - 0.5) * (0.045 + 0.17 * Math.exp(-r * 7)),
        Math.random() ** 4 * 1.6 + 0.3,
        r,
      ];
    });
    c.onpointerdown = (e) => c.setPointerCapture(e.pointerId);
    c.onpointermove = (e) => {
      if (c.hasPointerCapture(e.pointerId)) {
        a += e.movementX * 0.006;
        tilt += e.movementY * 0.006;
      }
    };
    c.onwheel = (e) => (z = Math.min(5, Math.max(0.5, z - e.deltaY * 0.001)));
    function draw() {
      if (c.width !== innerWidth || c.height !== innerHeight) {
        c.width = innerWidth;
        c.height = innerHeight;
      }
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.save();
      ctx.translate(c.width / 2, c.height * 0.54);
      ctx.rotate(-0.3);
      ctx.globalCompositeOperation = "lighter";
      let k = Math.min(c.width * 0.5, c.height * 0.74) * z;
      ctx.save();
      ctx.scale(1, Math.max(0.12, Math.abs(Math.sin(tilt))));
      const core = ctx.createRadialGradient(0, 0, 0, 0, 0, k);
      core.addColorStop(0, "#fff6cb");
      core.addColorStop(0.07, "#ffb35295");
      core.addColorStop(0.24, "#c5a7ff30");
      core.addColorStop(0.72, "#5076c610");
      core.addColorStop(1, "#00000000");
      ctx.fillStyle = core;
      ctx.fillRect(-k, -k, k * 2, k * 2);
      ctx.restore();
      for (const [x, y, h, size, r] of points) {
        const u = (x * Math.cos(a) - y * Math.sin(a)) * k,
          v =
            ((y * Math.cos(a) + x * Math.sin(a)) * Math.sin(tilt) +
              h * Math.cos(tilt)) *
            k;
        ctx.fillStyle =
          r < 0.25 ? "#ffbc8260" : size > 1 ? "#bedfff98" : "#607aff99";
        ctx.fillRect(u, v, size, size);
        if (size > 1.45) {
          ctx.globalAlpha = 0.055;
          ctx.fillRect(u - 4, v - 4, 10, 10);
          ctx.globalAlpha = 1;
        }
      }
      ctx.restore();
      a += Math.sign(rate.current) * 0.001;
      frame = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <div className="scene">
      <canvas ref={ref} />
    </div>
  );
}
