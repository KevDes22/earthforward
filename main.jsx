import React, { useState as state, useEffect as effect } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight as Up,
  ArrowRight as Right,
  ArrowLeft,
  Search,
  Menu,
  X,
  Pause,
  Play,
  MapPin,
  MoveHorizontal,
  Globe2,
  ChevronDown,
} from "lucide-react";
import { topics, posts } from "./data";
import "./style.css";
const pages = [
  "Home",
  "Our Planet",
  "Challenges",
  "Solutions",
  "Gallery",
  "Blog",
  "About",
  "Take Action",
];
const url = (p, i = "") =>
  "#" + pages[p].toLowerCase().replace(" ", "-") + (i !== "" ? "/" + i : "");
const img = (n) => (typeof n === "string" ? n : "/" + n + ".webp");
const slides = [
  [0, "Isle of Skye, Scotland", 3],
  [3, "Open ocean", 1],
  [1, "Temperate woodland", 0],
  [4, "Mountain wilderness", 3],
];
const groups = ["Land", "Water", "Wildlife", "Human impact"];
const photos = [
  "Green highlands",
  "Sunlit woodland",
  "Mountain lake",
  "Rolling waves",
  "Alpine valley",
  "Forest elephant",
  "Grasslands at dusk",
  "Pine trees",
  "Green valley",
  "Misty ridge",
  "Desert road",
  "River gorge",
  "Solar panels",
  "Wind farm",
  "Grain fields",
  "Hillside turbines",
  "",
  "Layered hills",
  "Tidal shore",
  "Sunset camp",
  "Coral reef",
  "City lights",
  "Mountain silhouette",
  "Turquoise lake",
  "Sandy beach",
  "Sea cliffs",
  "Sunlit horizon",
  "Snow peaks",
  "Woodland trail",
  "",
  "Underwater light",
  "",
  "Deer in a meadow",
  "Giraffe",
  "Flower meadow",
  "",
  "Growing seedlings",
  "Young plant",
  "Laboratory glassware",
  "",
  "Grain market",
  "Industrial plant",
  "",
  "",
  "Planting a tree",
  "Forest mist",
  "",
  "Tree canopy",
  "View from a plane",
  "",
  "Breaking wave",
].flatMap((t, n) =>
  t
    ? [
        [
          t,
          n,
          groups[
            [2, 3, 11, 18, 20, 23, 24, 25, 30, 50].includes(n)
              ? 1
              : [5, 32, 33].includes(n)
                ? 2
                : [10, 12, 13, 14, 15, 19, 21, 36, 38, 40, 41, 44, 48].includes(
                      n,
                    )
                  ? 3
                  : 0
          ],
        ],
      ]
    : [],
);
const initial = {
  topics,
  photos,
  slides,
  posts: posts.map((p, i) => [...p, true, i, false]),
  brand: "EarthForward",
  headline: "Our planet.",
  accent: "Our future.",
  intro:
    "Explore the world’s changing landscapes and discover practical solutions for a healthier planet.",
  about:
    "EarthForward connects landscapes with the people who shape them. Follow a photograph to discover what’s changing, why it matters and what you can do locally.",
  featured: [0, 1, 2],
};
let lists, site;
function load(data) {
  site = data || initial;
  if (!data) posts.splice(0, posts.length, ...initial.posts);
  if (data) {
    for (const [arr, key] of [
      [topics, "topics"],
      [photos, "photos"],
      [slides, "slides"],
      [posts, "posts"],
    ])
      arr.splice(0, arr.length, ...data[key]);
  }
  lists = [
    [],
    ...[0, 2, 4].map((k) => topics.map((t) => [t[k], t[k + 1]])),
    photos,
    posts.map((t) => [t[1], t[3], t[2]]),
  ];
  document.title = site.brand + " — Climate & Conservation";
}
const link = (p, i) => url(p, p === 5 ? posts[i][6] : i);
function swipe(change) {
  let x;
  return {
    onTouchStart: (e) => (x = e.touches[0].clientX),
    onTouchEnd: (e) => {
      let d = x - e.changedTouches[0].clientX;
      if (Math.abs(d) > 65) change(Math.sign(d));
    },
  };
}
function Brand() {
  return (
    <a className="brand" href="#home">
      <svg
        width="39"
        height="39"
        viewBox="0 0 40 40"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
      >
        <circle cx="20" cy="20" r="17" />
        <path d="M3 21Q15 25 22 15T35 12M5 28Q18 30 26 20T37 19M11 34Q22 35 30 26L36 24M4 15Q12 18 18 10L24 4" />
      </svg>
      {site.brand}
    </a>
  );
}
function Header({ p, show }) {
  const [open, set] = state(false);
  return (
    <header>
      <Brand />
      <nav className={open ? "open" : ""}>
        {pages.slice(0, 7).map((t, i) => (
          <a
            key={t}
            className={p === i ? "active" : ""}
            href={url(i)}
            onClick={() => set(false)}
          >
            {t}
          </a>
        ))}
      </nav>
      <aside>
        <button aria-label="Search" onClick={() => show("search")}>
          <Search />
        </button>
        <a className="pill" href={url(7)}>
          Take Action <Up size={18} />
        </a>
        <button aria-label="Menu" className="mobile" onClick={() => set(!open)}>
          {open ? <X /> : <Menu />}
        </button>
      </aside>
    </header>
  );
}
function Arrows({ go }) {
  return (
    <>
      <button className="circle" aria-label="Previous" onClick={() => go(-1)}>
        <ArrowLeft />
      </button>
      <button className="circle" aria-label="Next" onClick={() => go(1)}>
        <Right />
      </button>
    </>
  );
}
function Hero() {
  const [i, set] = state(0),
    [run, toggle] = state(!matchMedia("(prefers-reduced-motion)").matches);
  const go = (d) => set((v) => (v + d + 4) % 4);
  effect(() => {
    if (run) {
      let timer = setTimeout(() => go(1), 12000);
      return () => clearTimeout(timer);
    }
  }, [i, run]);
  return (
    <div className="hero" {...swipe(go)}>
      {slides.map(([n, t], j) => (
        <img className={i === j ? "on" : ""} key={j} src={img(n)} alt={t} />
      ))}
      <div className="copy">
        <small>Climate & Conservation</small>
        <h1>
          {site.headline}
          <br />
          <em>{site.accent}</em>
        </h1>
        <p>{site.intro}</p>
        <div className="row">
          <a className="pill" href={url(1)}>
            Explore Our Planet <Right />
          </a>
          <a className="outline pill" href={url(3)}>
            View Solutions <Up />
          </a>
        </div>
      </div>
      <div className="bar">
        <div className="row">
          <Arrows go={go} />
          <b>0{i + 1}</b>
          <span className="track">
            <div style={{ width: 25 * (1 + i) + "%" }} />
          </span>
          04
          <button
            aria-label={run ? "Pause" : "Play"}
            onClick={() => toggle(!run)}
          >
            {run ? <Pause size={15} /> : <Play size={15} />}
          </button>
        </div>
        <a className="loc" href={url(1, slides[i][2])}>
          <MapPin size={17} />
          {slides[i][1]}
        </a>
      </div>
    </div>
  );
}
function Cards({ p, limit, show }) {
  const [filter, set] = state("All"),
    list = lists[p],
    cats = ["All", ...new Set(list.map((x) => x[2]))];
  return (
    <>
      {cats.length > 2 && !limit && (
        <div className="filters">
          {cats.map((c) => (
            <button
              key={c}
              className={c === filter ? "selected" : ""}
              onClick={() => set(c)}
            >
              {c}
            </button>
          ))}
        </div>
      )}
      <div className={"grid g" + p}>
        {(limit && p < 4 ? site.featured : list.map((_, i) => i))
          .slice(0, limit)
          .map((i) => {
            const [t, n, c] = list[i];
            return filter === "All" || filter === c ? (
              <a
                key={i}
                className="card"
                href={link(p, i)}
                onClick={
                  p === 4
                    ? (e) => {
                        e.preventDefault();
                        show(i);
                      }
                    : undefined
                }
              >
                <img loading="lazy" src={img(n)} alt={t} />
                <div>
                  {c && <small>{c}</small>}
                  {t}
                </div>
                <Up />
              </a>
            ) : null;
          })}
      </div>
    </>
  );
}
function Compare() {
  const [x, set] = state(50);
  return (
    <section className="split">
      <div>
        <small>Earth from space</small>
        <h2>A disappearing sea</h2>
        <p>
          Drag across the Aral Sea to see fourteen years of change. Irrigation
          diverted its feeder rivers. Dry conditions in 2014 helped empty the
          eastern basin, exposing salt and dust that winds can carry onto
          farmland.
        </p>
        <a href="https://science.nasa.gov/earth/earth-observatory/world-of-change/aral-sea/">
          NASA Earth Observatory ↗
        </a>
      </div>
      <div className="compare">
        <img src="2014231.jpg" />
        <img
          src="2000238.jpg"
          style={{ clipPath: "inset(0 " + (100 - x) + "% 0 0)" }}
        />
        <b>2000</b>
        <b>2014</b>
        <span style={{ left: x + "%" }}>
          <MoveHorizontal />
        </span>
        <input
          type="range"
          aria-label="Compare years"
          value={x}
          onChange={(e) => set(e.target.value)}
        />
      </div>
    </section>
  );
}
function Action() {
  const [i, set] = state(0),
    [a, pick] = state(null);
  const [q, b, c, r] = [
    [
      "What causes sea level to rise?",
      "Melting land ice",
      "Melting floating ice",
      "Land ice adds water to the sea. Floating ice already displaces water.",
    ],
    [
      "Which measure best tracks reforestation?",
      "Seeds purchased",
      "Surviving trees",
      "Survival tells us how many plants have established.",
    ],
    [
      "What can trigger coral bleaching?",
      "Sustained ocean heat",
      "Normal tidal cycles",
      "Heat stress can cause corals to lose their algae.",
    ],
  ][i];
  return (
    <>
      <h2>Test your knowledge</h2>
      <small>Question {i + 1} / 3</small>
      <h3>{q}</h3>
      <div className="filters">
        {[b, c].map((t, j) => (
          <button
            key={t}
            className={a === j ? "selected" : ""}
            onClick={() => pick(j)}
          >
            {t}
          </button>
        ))}
      </div>
      {a !== null && (
        <>
          <p>
            {a === i % 2 ? "Correct. " : "Try again. "}
            {r}
          </p>
          <button
            className="pill"
            onClick={() => {
              pick(null);
              set((i + 1) % 3);
            }}
          >
            {i === 2 ? "Restart" : "Next question"} <Right />
          </button>
        </>
      )}
    </>
  );
}
function Modal({ m, show }) {
  const [s, set] = state(""),
    go = (d) => show((v) => (v + d + photos.length) % photos.length);
  effect(() => {
    let f = (e) => {
      if (e.key === "Escape") show(null);
      else if (
        typeof m === "number" &&
        ["ArrowLeft", "ArrowRight"].includes(e.key)
      )
        go(e.key === "ArrowRight" ? 1 : -1);
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", f);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", f);
    };
  }, [m]);
  return (
    <div className="modal" role="dialog" aria-modal="true">
      <button aria-label="Close" onClick={() => show(null)}>
        <X />
      </button>
      {m === "search" ? (
        <section>
          <input
            autoFocus
            placeholder={"Search " + site.brand}
            onChange={(e) => set(e.target.value)}
          />
          {lists
            .flatMap((list, p) =>
              list.map(
                ([t], i) =>
                  t.toLowerCase().includes(s.toLowerCase()) && (
                    <a
                      key={p + "-" + i}
                      onClick={() => show(p === 4 ? i : null)}
                      href={p === 4 ? undefined : link(p, i)}
                    >
                      {pages[p]} · {t} ↗
                    </a>
                  ),
              ),
            )
            .filter(Boolean)
            .slice(0, 15)
            .reduce((a, v) => [...a, v], [])}
          {!lists
            .flat()
            .some(([t]) => t.toLowerCase().includes(s.toLowerCase())) &&
            "No matches found."}
        </section>
      ) : (
        <div {...swipe(go)}>
          <img src={img(photos[m][1])} alt={photos[m][0]} />
          <div className="row">
            <Arrows go={go} />
            {photos[m][0]} · {m + 1}/{photos.length}
          </div>
        </div>
      )}
    </div>
  );
}
function Story({ p, i }) {
  const articleId = p === 5 ? posts[i][6] : null;
  effect(() => {
    if (articleId === null) return;
    const route = location.hash;
    let timer,
      counted = false;
    function cancel() {
      clearTimeout(timer);
    }
    function schedule() {
      cancel();
      if (counted || document.visibilityState !== "visible") return;
      timer = setTimeout(() => {
        if (
          document.visibilityState !== "visible" ||
          location.hash !== route ||
          counted
        )
          return;
        counted = true;
        fetch("/api/views", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: articleId }),
          keepalive: true,
        }).catch(() => {});
      }, 5000);
    }
    schedule();
    document.addEventListener("visibilitychange", schedule);
    window.addEventListener("pagehide", cancel);
    window.addEventListener("pageshow", schedule);
    return () => {
      cancel();
      document.removeEventListener("visibilitychange", schedule);
      window.removeEventListener("pagehide", cancel);
      window.removeEventListener("pageshow", schedule);
    };
  }, [articleId]);
  let [title, n] = lists[p][i],
    j = p === 5 ? posts[i][0] : i,
    t = topics[j];
  return (
    <article>
      <a href={url(p)}>← {pages[p]}</a>
      <h2>{title}</h2>
      <img src={img(n)} alt={title} />
      <p style={{ whiteSpace: "pre-line" }}>{p === 5 ? posts[i][4] : t[6]}</p>
      {!(p === 5 && posts[i][7]) && (
        <>
          {p !== 3 && <p>{t[7]}</p>}
          {p !== 2 && (
            <>
              <h3>{t[4]}</h3>
              <p>{t[8]}</p>
              <b>{t[9]}</b>
            </>
          )}
        </>
      )}
      <p>
        <a href="https://www.ipcc.ch/report/ar6/syr/">
          Further reading · IPCC synthesis report ↗
        </a>
      </p>
      <a className="pill" href={url(p === 3 ? 2 : 3, j)}>
        {p === 3 ? t[2] : t[4]} <Right />
      </a>
    </article>
  );
}
function App() {
  const [hash, route] = state(location.hash),
    [m, show] = state(null);
  effect(() => {
    onhashchange = () => {
      route(location.hash);
      show(null);
      window.scrollTo(0, 0);
    };
  }, []);
  let [path, i] = hash.split("/"),
    p = Math.max(
      0,
      pages.findIndex((_, k) => url(k) === path),
    );
  if (p === 5 && i !== undefined)
    i = posts.findIndex((t) => String(t[6]) === i);
  return (
    <>
      <Header key={`header-${hash}`} p={p} show={show} />
      {!p ? (
        <>
          <Hero />
          {[1, 2, 3, 5].map((k) => (
            <React.Fragment key={k}>
              <section>
                <div className="heading">
                  <h2>
                    {
                      [
                        "",
                        "Explore our planet",
                        "Climate challenges",
                        "Solutions in action",
                        "",
                        "From the blog",
                      ][k]
                    }
                  </h2>
                  <a href={url(k)}>
                    View all <Right />
                  </a>
                </div>
                <Cards p={k} limit={3} />
              </section>
              {k === 1 && <Compare />}
              {k === 2 && (
                <section className="stats">
                  <h2>1.1°C</h2>
                  <p>
                    Global surface warming in 2011–2020 compared with 1850–1900
                    <br />
                    <a href="https://www.ipcc.ch/report/ar6/syr/">
                      IPCC · 2023 ↗
                    </a>
                  </p>
                </section>
              )}
            </React.Fragment>
          ))}
        </>
      ) : (
        <main key={hash}>
          {lists[p]?.[i] ? (
            <Story p={p} i={i} />
          ) : (
            <section>
              <small>EarthForward</small>
              <h2>{pages[p]}</h2>
              {p < 6 ? (
                <Cards p={p} show={show} />
              ) : p === 6 ? (
                <article>
                  <p>{site.about}</p>
                  <img src={img(8)} />
                  <p>
                    Our guides draw on the{" "}
                    <a href="https://www.ipcc.ch/report/ar6/syr/">IPCC</a> and
                    NASA Earth Observatory. Landscape photos from{" "}
                    <a href="credits.txt">Unsplash</a> illustrate ecosystems.
                    Only the dated satellite comparison documents change at a
                    specific site.
                  </p>
                </article>
              ) : (
                <>
                  <p>
                    Choose a local project to try this month. Each guide
                    includes a way to measure progress.
                  </p>
                  <Cards p={3} limit={3} />
                  <Action />
                </>
              )}
            </section>
          )}
        </main>
      )}
      <footer>
        <Brand />
        <a href={url(4)}>Gallery</a>
        <a href={url(5)}>Blog</a>
        <a href={url(6)}>About</a>
        <a href="/admin">Admin</a>
        <a href={url(7)}>Take Action ↗</a>
      </footer>
      {m !== null && <Modal m={m} show={show} />}
    </>
  );
}
const root = createRoot(document.getElementById("root"));
if (/^\/admin\/?$/.test(location.pathname)) {
  import("./Admin").then(({ default: Admin }) =>
    root.render(<Admin initial={initial} img={img} />),
  );
} else {
  fetch("/api/content", { signal: AbortSignal.timeout(4500) })
    .then((r) => r.json())
    .catch(() => null)
    .then((data) => {
      load(data?.topics ? data : null);
      root.render(<App />);
    });
}
