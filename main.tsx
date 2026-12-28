import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  Orbit,
  BookOpen,
  Search,
  Settings,
  Maximize,
  Minimize,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Compass,
  Bookmark,
  Diameter,
  Thermometer,
  Sun,
  Plus,
  Minus,
  Scan,
  Pause,
  Play,
  ChevronsRight,
  ChevronsLeft,
  X,
  Layers,
  Globe2,
  ArrowLeft,
  Check,
  Network,
  Menu,
  Scale,
  Satellite,
  Star,
  GalleryHorizontal,
  Navigation,
  SlidersHorizontal,
  Eye,
  MapPin,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "@fontsource/orbitron/600.css";
import "./style.css";
import Scene from "./Scene";
import { objects, texture, missions } from "./data";
const Tools = () => import("./Tools");
const Sky = React.lazy(async () => ({ default: (await Tools()).Sky }));
const Exo = React.lazy(async () => ({ default: (await Tools()).Exo }));
const Nasa = React.lazy(async () => ({ default: (await Tools()).Nasa }));
const Galaxy = React.lazy(async () => ({ default: (await Tools()).Galaxy }));
const Gravity = React.lazy(async () => ({ default: (await Tools()).Gravity }));
const speeds = [-86400, -3600, -60, -1, 1, 60, 3600, 86400, 604800, 2592000];
function usePref<T>(key: string, start: T) {
  const [v, set] = useState<T>(
    () => JSON.parse(localStorage.getItem(key) ?? "null") ?? start,
  );
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(v));
  }, [v, key]);
  return [v, set] as const;
}
function App() {
  const [ru, language] = usePref("ru", true),
    [quality, setQ] = usePref("quality", 0),
    [labels, setL] = usePref("labels", true),
    [clouds, setC] = usePref("clouds", true),
    [saved, save] = usePref<number[]>("saved", []);
  const [id, select] = useState(3),
    [mode, setMode] = useState("focus"),
    [panel, open] = useState(""),
    [query, search] = useState(""),
    [action, act] = useState({ type: "" }),
    [speed, rate] = useState(4),
    [paused, pause] = useState(false),
    [full, expand] = useState(false),
    [fail, error] = useState(false),
    [other, compare] = useState(4);
  const t = (a: string, b: string) => (ru ? a : b),
    name = (i: number) => objects[i][ru ? 0 : 1],
    num = (n: number) =>
      n.toLocaleString(ru ? "ru-RU" : "en-US", { maximumFractionDigits: 4 });
  const days = useRef(0),
    clock = useRef<HTMLSpanElement>(null);
  const focus = mode === "focus",
    sys = mode === "system",
    surface = mode === "surface",
    galaxy = mode === "galaxy",
    hole = mode === "hole";
  const multiplier = paused ? 0 : speeds[speed];
  function go(m: string) {
    setMode(m);
    open("");
    if (m === "system" && speed === 4) rate(7);
    if (m !== "system" && speed > 5) rate(4);
  }
  function pick(i: number) {
    select(i);
    go("focus");
  }
  function back() {
    if (panel) open("");
    else go("focus");
  }
  useEffect(() => {
    document.documentElement.lang = ru ? "ru" : "en";
    document.title = "SpaceOS · " + name(id);
  }, [ru, id]);
  useEffect(() => {
    let prev = performance.now();
    const update = () => {
      let n = performance.now();
      days.current += ((n - prev) * multiplier) / 86400000;
      prev = n;
      if (clock.current)
        clock.current.textContent =
          (days.current >= 0 ? "+" : "") +
          days.current.toFixed(2) +
          t(" сут.", " d");
    };
    let timer = setInterval(update, 80);
    return () => clearInterval(timer);
  }, [multiplier, ru]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") back();
      if (panel && e.key === "Tab") {
        const list = document.querySelectorAll<HTMLElement>(
          ".dialog :is(button:not(:disabled),input,select,a)",
        );
        if (e.shiftKey && document.activeElement === list[0]) {
          list[list.length - 1]?.focus();
          e.preventDefault();
        } else if (
          !e.shiftKey &&
          document.activeElement === list[list.length - 1]
        ) {
          list[0]?.focus();
          e.preventDefault();
        }
      }
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (e.key === "/") {
        e.preventDefault();
        open("search");
        search("");
      }
      if (panel) return;
      if (e.code === "Space" && e.target === document.body) {
        e.preventDefault();
        pause((v) => !v);
      }
      if (e.key === "ArrowRight" || e.key === "ArrowLeft")
        step(e.key === "ArrowRight" ? 1 : -1);
    }
    function change() {
      expand(!!document.fullscreenElement);
    }
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", change);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", change);
    };
  });
  useEffect(() => {
    if (panel === "search") search("");
    (
      document.querySelector<HTMLElement>(".dialog input:not([type=range])") ||
      document.querySelector<HTMLElement>(".dialog button.close")
    )?.focus();
  }, [panel]);
  function step(v: number) {
    pick(((id === 9 ? 3 : id === 10 ? 6 : id) + v + 9) % 9);
  }
  const nav = [
    ["focus", t("Исследование", "Explore"), Compass],
    ["atlas", t("Атлас", "Atlas"), Network],
    ["lab", t("Симулятор", "Simulator"), Orbit],
    ["library", t("База знаний", "Library"), BookOpen],
  ] as const;
  const atlas = [
    ["system", t("Солнечная система", "Solar system"), Orbit],
    ["sky", t("Карта созвездий", "Constellations"), Network],
    ["galaxy", t("Спиральная галактика", "Spiral galaxy"), Star],
    ["hole", t("Чёрная дыра", "Black hole"), Eye],
    ["exo", t("Экзопланеты", "Exoplanets"), Globe2],
  ] as const;
  const library = [
    ["search", t("Энциклопедия", "Encyclopedia"), BookOpen],
    ["history", t("История и миссии", "History & missions"), Satellite],
    ["nasa", t("Фототека NASA", "NASA images"), GalleryHorizontal],
    ["compare", t("Сравнение объектов", "Compare objects"), Scale],
    ["saved", t("Избранное", "Bookmarks"), Bookmark],
    ["about", t("Источники и модель", "Sources & model"), SlidersHorizontal],
  ] as const;
  const titles: Record<string, string> = Object.fromEntries(
    [...nav, ...atlas, ...library].map(([k, n]) => [k, n]),
  );
  Object.assign(titles, {
    menu: t("Меню", "Menu"),
    settings: t("Настройки", "Settings"),
    layers: t("Слои", "Layers"),
    info: name(id),
    speed: t("Ход времени", "Time scale"),
    travel: t("Перелёт", "Fly to"),
    surface: t("Обзор поверхности", "Surface explorer"),
    lang: t("Язык", "Language"),
  });
  function route(k: string) {
    if (k === "compare" && other === id) compare(id === 3 ? 4 : 3);
    if (k === "exo" && panel !== "search") search("");
    if (["focus", "system", "hole", "surface", "galaxy"].includes(k)) go(k);
    else open(k);
  }
  const icon = (
    label: string,
    child: React.ReactNode,
    f: () => void,
    cls = "",
  ) => (
    <button
      className={"icon " + cls}
      title={label}
      aria-label={label}
      onClick={f}
    >
      {child}
    </button>
  );
  const km = t("км", "km"),
    obj = objects[id],
    favorite = saved.includes(id);
  function facts(i: number) {
    let o = objects[i];
    return [
      [Diameter, t("Диаметр", "Diameter"), num(o[3]) + " " + km],
      [
        Sun,
        i === 10
          ? t("До Сатурна", "From Saturn")
          : i === 9
            ? t("До Земли", "From Earth")
            : i
              ? t("До Солнца", "From Sun")
              : t("Гравитация", "Gravity"),
        i === 10
          ? "1 222 000 " + km
          : i === 9
            ? "384 400 " + km
            : i
              ? num(o[7]) + t(" млн км", " M km")
              : "274 " + t("м/с²", "m/s²"),
      ],
      [
        Thermometer,
        t("Температура", "Temperature"),
        (o[5] > 0 ? "+" : "") + num(o[5]) + " °C",
      ],
    ] as const;
  }
  function table(i: number) {
    return (
      <div className="facts">
        {facts(i).map(([I, k, v]) => (
          <div key={k}>
            <I />
            {k}
            <b>{v}</b>
          </div>
        ))}
      </div>
    );
  }
  const bookmark = icon(
    t("Избранное", "Bookmark"),
    <Bookmark fill={favorite ? "currentColor" : "none"} />,
    () => save(favorite ? saved.filter((i) => i !== id) : [...saved, id]),
    "round " + (favorite ? "active" : ""),
  );
  const options = (
    group: readonly (readonly [string, string, React.ElementType])[],
  ) => (
    <div className="list">
      {group.map(([k, n, I]) => (
        <button key={k} onClick={() => route(k)}>
          <I />
          {n}
          <ChevronRight />
        </button>
      ))}
    </div>
  );
  const toggle = (n: string, v: boolean, f: (v: boolean) => void) => (
    <button
      className="toggle"
      role="switch"
      aria-checked={v}
      onClick={() => f(!v)}
    >
      {n}
      <i />
    </button>
  );
  const speedName = (v: number) =>
    Math.abs(v) < 3600
      ? v + "×"
      : (v < 0 ? "−" : "") +
        (Math.abs(v) < 86400
          ? t("1 ч/с", "1 h/s")
          : Math.abs(v) / 86400 + t(" д/с", " d/s"));
  const chooser = (i: number, f: (i: number) => void) => (
    <select value={i} onChange={(e) => f(+e.target.value)}>
      {objects.map((_, j) => (
        <option key={j} value={j}>
          {name(j)}
        </option>
      ))}
    </select>
  );
  return (
    <MotionConfig reducedMotion="user">
      <main>
        <div className="space" />
        {galaxy ? (
          <React.Suspense>
            <Galaxy speed={multiplier} />
          </React.Suspense>
        ) : !fail ? (
          <Scene
            {...{
              id,
              mode,
              quality,
              labels,
              clouds,
              ru,
              pick,
              action,
              days,
              speed: multiplier,
              onFail: () => error(true),
            }}
          />
        ) : (
          <div className="fallback">
            <div
              className={"thumb t" + id}
              style={{ backgroundImage: "url(" + texture(id) + ")" }}
            />
            <small>
              {t(
                "WebGL 2 недоступен · статичный вид",
                "WebGL 2 unavailable · static view",
              )}
            </small>
          </div>
        )}
        <header>
          <button className="logo" onClick={() => pick(3)}>
            <svg viewBox="0 0 54 46">
              <circle cx="27" cy="23" r="16" fill="white" stroke="none" />
              <g transform="rotate(-32 27 23)">
                <path
                  d="M11 22 C-8 32 60 32 43 22"
                  fill="none"
                  stroke="#050911"
                  strokeWidth="5"
                />
                <path
                  d="M12 18 C-17 30 71 30 42 18"
                  fill="none"
                  stroke="white"
                  strokeWidth="2.5"
                />
              </g>
            </svg>
            Space<span>OS</span>
          </button>
          <nav>
            {nav.map(([k, n, I]) => (
              <button
                key={k}
                className={
                  panel === k ||
                  (!panel && (focus || surface ? k === "focus" : k === "atlas"))
                    ? "current"
                    : ""
                }
                onClick={() => route(k)}
              >
                <I />
                {n}
              </button>
            ))}
          </nav>
          <div className="actions">
            {icon(t("Поиск", "Search"), <Search />, () => open("search"))}
            <em />
            <button className="lang" onClick={() => open("lang")}>
              {ru ? "RU" : "EN"}
              <ChevronDown />
            </button>
            {icon(titles.settings, <Settings />, () => open("settings"))}
            {document.fullscreenEnabled &&
              icon(
                t("На весь экран", "Fullscreen"),
                full ? <Minimize /> : <Maximize />,
                () => {
                  if (full) document.exitFullscreen();
                  else document.documentElement.requestFullscreen();
                },
                "expand",
              )}
            {icon(titles.menu, <Menu />, () => open("menu"), "burger")}
          </div>
        </header>
        <div className="crumb">
          {focus ? (
            <button onClick={() => go("system")}>
              <Orbit />
              {titles.system}
              <ChevronDown />
            </button>
          ) : (
            <button onClick={() => go("focus")}>
              <ArrowLeft />
              {name(id)}
            </button>
          )}
        </div>
        {focus && (
          <motion.section
            className="summary"
            key={id}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <div className="kicker">
              <i />
              {id === 0
                ? t("Звезда", "Star")
                : id >= 9
                  ? t("Спутник", "Moon")
                  : t("Планета", "Planet") + "  /  0" + id}
            </div>
            <h1 className={name(id).length >= 7 ? "long" : ""}>{name(id)}</h1>
            <p>{obj[ru ? 10 : 11]}</p>
            {table(id)}
            <div className="row">
              <button className="primary" onClick={() => open("info")}>
                <Compass />
                {t("Исследовать", "Explore")}
              </button>
              {bookmark}
            </div>
          </motion.section>
        )}
        {!focus && (
          <div className="caption">
            <h2>{titles[mode]}</h2>
            {sys
              ? t(
                  "Условные масштабы и фазы · Перетаскивание, колесо, WASD + QE",
                  "Simplified scale & phases · Drag, scroll, WASD + QE",
                )
              : surface
                ? t(
                    "Вращайте и приближайте карту · ",
                    "Drag and zoom the map · ",
                  ) + name(id)
                : hole
                  ? t(
                      "Художественная модель линзирования · Масштабируйте колесом",
                      "Illustrative gravitational lensing · Scroll to zoom",
                    )
                  : t(
                      "Художественная модель · Вращайте мышью или пальцем",
                      "Artistic model · Drag to rotate",
                    )}
          </div>
        )}
        {sys && (
          <button className="travel secondary" onClick={() => open("travel")}>
            <Navigation />
            {titles.travel}
          </button>
        )}
        {surface && <div className="reticle">＋</div>}
        {!galaxy && (
          <aside>
            {!hole &&
              icon(titles.layers, <Layers />, () => open("layers"), "round")}
            <div>
              {icon(t("Приблизить", "Zoom in"), <Plus />, () =>
                act({ type: "+" }),
              )}
              {icon(t("Отдалить", "Zoom out"), <Minus />, () =>
                act({ type: "-" }),
              )}
            </div>
            {icon(
              t("Сбросить вид", "Reset view"),
              <Scan />,
              () => act({ type: "reset" }),
              "round",
            )}
          </aside>
        )}
        {!galaxy && (
          <div className="time">
            {icon(t("Медленнее", "Slower"), <ChevronsLeft />, () => {
              rate(Math.max(0, speed - 1));
              pause(false);
            })}
            {icon(
              paused ? t("Продолжить", "Play") : t("Пауза", "Pause"),
              paused ? (
                <Play fill="currentColor" />
              ) : (
                <Pause fill="currentColor" />
              ),
              () => pause(!paused),
              "play",
            )}
            {icon(t("Быстрее", "Faster"), <ChevronsRight />, () => {
              rate(Math.min(speeds.length - 1, speed + 1));
              pause(false);
            })}
            <em />
            <button onClick={() => open("speed")}>
              {speedName(speeds[speed])}
              <ChevronDown />
            </button>
            <span hidden={!sys} ref={clock} />
          </div>
        )}
        {focus && (
          <footer>
            {icon(t("Предыдущая", "Previous"), <ChevronLeft />, () => step(-1))}
            <div className="dock">
              {objects.slice(0, 9).map((_, i) => (
                <button
                  ref={(b) => {
                    if (i === id && b) {
                      let p = b.parentElement!;
                      p.scrollLeft =
                        b.offsetLeft - (p.clientWidth - b.clientWidth) / 2;
                    }
                  }}
                  className={i === id ? "chosen" : ""}
                  key={i}
                  onClick={() => pick(i)}
                >
                  <Thumb i={i} />
                  {name(i)}
                </button>
              ))}
            </div>
            {icon(t("Следующая", "Next"), <ChevronRight />, () => step(1))}
          </footer>
        )}
        <AnimatePresence>
          {panel && (
            <motion.div
              className="overlay"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) open("");
              }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                role="dialog"
                aria-modal="true"
                aria-label={titles[panel]}
                className={"dialog " + panel}
                key={panel}
                initial={{ y: 12, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.23 }}
              >
                <div className="heading">
                  <h2>{titles[panel]}</h2>
                  {icon(t("Закрыть", "Close"), <X />, () => open(""), "close")}
                </div>
                {panel === "travel" && (
                  <div className="list">
                    {objects.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          act({ type: "fly" + i });
                          open("");
                        }}
                      >
                        <Thumb i={i} />
                        {name(i)}
                        <Navigation />
                      </button>
                    ))}
                  </div>
                )}
                {panel === "menu" && options(nav)}
                {panel === "atlas" && options(atlas)}
                {panel === "library" && options(library)}
                {panel === "lang" && (
                  <div className="list">
                    {["Русский", "English"].map((n, i) => (
                      <button
                        key={i}
                        onClick={() => {
                          language(!i);
                          open("");
                        }}
                      >
                        {n}
                        {ru === !i && <Check />}
                      </button>
                    ))}
                  </div>
                )}
                {panel === "settings" && (
                  <>
                    <p>{t("Качество графики", "Graphics quality")}</p>
                    <div className="tabs">
                      {[
                        t("Авто", "Auto"),
                        t("Низкое", "Low"),
                        t("Высокое", "High"),
                      ].map((n, i) => (
                        <button
                          className={i === quality ? "active" : ""}
                          key={i}
                          onClick={() => setQ(i)}
                        >
                          {n}
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {["settings", "layers"].includes(panel) && (
                  <>
                    {toggle(
                      t("Названия объектов", "Object labels"),
                      labels,
                      setL,
                    )}
                    {toggle(t("Облака Земли", "Earth clouds"), clouds, setC)}
                    {options([["about", titles.about, BookOpen]])}
                  </>
                )}
                {panel === "speed" && (
                  <>
                    <div className="tabs">
                      {speeds.map((v, i) => (
                        <button
                          key={v}
                          className={speed === i ? "active" : ""}
                          onClick={() => {
                            rate(i);
                            pause(false);
                            open("");
                          }}
                        >
                          {speedName(v)}
                        </button>
                      ))}
                    </div>
                    <button
                      className="secondary"
                      onClick={() => {
                        days.current = 0;
                        rate(4);
                        pause(false);
                        open("");
                      }}
                    >
                      {t("Вернуться к началу", "Reset simulation")}
                    </button>
                  </>
                )}
                {panel === "info" && (
                  <>
                    <p>{obj[ru ? 10 : 11]}</p>
                    {table(id)}
                    <dl>
                      {[
                        [t("Масса", "Mass"), mass(obj[6], ru)],
                        [
                          t("Ускорение свободного падения", "Gravity"),
                          num(obj[4]) + t(" м/с²", " m/s²"),
                        ],
                        [
                          t("Период вращения", "Rotation period"),
                          num(Math.abs(obj[9])) + t(" сут.", " d"),
                        ],
                        ...(id
                          ? [
                              [
                                t("Орбитальный период", "Orbital period"),
                                num(obj[8]) + t(" сут.", " d"),
                              ],
                            ]
                          : []),
                      ].map(([a, b]) => (
                        <div key={String(a)}>
                          <dt>{a}</dt>
                          <dd>{b}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="row">
                      <button className="primary" onClick={() => go("surface")}>
                        <MapPin />
                        {(id > 4 && id < 9) || id === 2
                          ? t("Облачный слой", "Cloud layer")
                          : t("Поверхность", "Surface")}
                      </button>
                      {bookmark}
                    </div>
                    {options([
                      ["compare", titles.compare, Scale],
                      ["system", titles.system, Orbit],
                      ["about", titles.about, BookOpen],
                    ])}
                  </>
                )}
                {["search", "saved"].includes(panel) && (
                  <>
                    {panel === "search" && (
                      <input
                        autoFocus
                        placeholder={t("Поиск по названию", "Search by name")}
                        value={query}
                        onChange={(e) => search(e.target.value)}
                      />
                    )}
                    <div className="list">
                      {objects.map(
                        (o, i) =>
                          (panel === "saved"
                            ? saved.includes(i)
                            : (o[0] + o[1])
                                .toLowerCase()
                                .includes(query.toLowerCase().trim())) && (
                            <button
                              key={i}
                              onClick={() => {
                                pick(i);
                                open("info");
                              }}
                            >
                              <Thumb i={i} />
                              {name(i)}
                              <ChevronRight />
                            </button>
                          ),
                      )}
                    </div>
                    {panel === "saved" && !saved.length && (
                      <p>
                        {t(
                          "Нажмите на закладку рядом с названием объекта, чтобы сохранить его.",
                          "Use the bookmark button to save an object here.",
                        )}
                      </p>
                    )}
                    {panel === "search" &&
                      options([
                        ["exo", titles.exo, Globe2],
                        ["sky", titles.sky, Network],
                      ])}
                  </>
                )}
                {panel === "compare" && (
                  <>
                    <div className="pair">
                      {[id, other].map((i, j) => (
                        <div key={j}>
                          <div className="size">
                            <Thumb
                              i={i}
                              size={
                                (132 * objects[i][3]) /
                                Math.max(obj[3], objects[other][3])
                              }
                            />
                          </div>
                          {chooser(i, j ? compare : select)}
                          <p>
                            {num(objects[i][3])} {km}
                          </p>
                          <p>{mass(objects[i][6], ru)}</p>
                          <p>{objects[i][5]} °C</p>
                        </div>
                      ))}
                    </div>
                    <small>
                      {t(
                        "Диаметры в одном масштабе · Масса · Температура",
                        "Diameters to scale · Mass · Temperature",
                      )}
                    </small>
                  </>
                )}
                {panel === "history" &&
                  missions.map(([yr, a, b, c, d]) => (
                    <article key={a}>
                      <strong>
                        {yr}　{t(a, b)}
                      </strong>
                      <p>{t(c, d)}</p>
                    </article>
                  ))}
                <React.Suspense fallback={<p>…</p>}>
                  {panel === "sky" && <Sky t={t} ru={ru} />}
                  {panel === "lab" && <Gravity t={t} />}
                  {panel === "exo" && <Exo t={t} initial={query} />}
                  {panel === "nasa" && <Nasa t={t} initial={obj[1]} />}
                </React.Suspense>
                {panel === "about" && (
                  <>
                    <p>
                      {t(
                        "Диаметры, массы, ускорения и температуры округлены. Для гигантов даны ориентировочные температуры атмосферы, для Солнца — фотосферы. Расстояния соответствуют большим полуосям орбит.",
                        "Rounded diameters, masses, gravity and temperatures. Giant temperatures represent atmospheric estimates and the Sun’s refers to its photosphere. Distances are orbital semi-major axes.",
                      )}
                    </p>
                    <p>
                      {t(
                        "Круговые орбиты с условными начальными фазами. Наклоны, освещение, масштабы и цвета художественные. Поверхность показана как сферическая карта. Для Венеры виден облачный слой.",
                        "Circular orbits with illustrative initial phases. Tilts, lighting, scales and colors are artistic. Surface view uses spherical maps. Venus shows its clouds.",
                      )}
                    </p>
                    {Object.entries({
                      "NASA NSSDCA":
                        "https://nssdc.gsfc.nasa.gov/planetary/factsheet/",
                      "NASA Science": "https://science.nasa.gov/solar-system/",
                      "NASA Exoplanet Archive":
                        "https://exoplanetarchive.ipac.caltech.edu/",
                      "Solar System Scope · CC BY 4.0":
                        "https://www.solarsystemscope.com/textures/",
                      "Titan · NASA/JPL-Caltech/Space Science Institute":
                        "https://images.nasa.gov/details/PIA19658",
                      "D3 Celestial · Olaf Frohn":
                        "https://github.com/ofrohn/d3-celestial",
                    }).map(([k, v]) => (
                      <a key={k} href={v} target="_blank" rel="noreferrer">
                        {k} ↗
                      </a>
                    ))}
                  </>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </MotionConfig>
  );
}
function mass(m: number, ru: boolean) {
  let [n, e] = m.toExponential(3).split("e+");
  return (
    <>
      {ru ? n.replace(".", ",") : n} × 10<sup>{e}</sup> {ru ? "кг" : "kg"}
    </>
  );
}
function Thumb({ i, size }: { i: number; size?: number }) {
  return (
    <span
      className={"thumb t" + i}
      style={{
        backgroundImage: "url(" + texture(i).replace("2k_", "thumb_") + ")",
        width: size,
        height: size,
      }}
    />
  );
}
createRoot(document.getElementById("root")!).render(<App />);

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("./sw.js", { scope: "./", updateViaCache: "none" })
      .catch((error) =>
        console.warn("SpaceOS offline cache unavailable", error),
      );
  });
}
