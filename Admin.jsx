import React, { useState, useEffect } from "react";
import {
  ChartColumn,
  LayoutDashboard,
  Newspaper,
  Images,
  Globe,
  Leaf,
  House,
  Settings,
  ArrowUpRight,
  LogOut,
  Plus,
  ChevronRight,
} from "lucide-react";
import "./admin.css";
const tabs = [
  "Overview",
  "Blog",
  "Gallery",
  "Challenges",
  "Solutions",
  "Homepage",
  "Settings",
  "Analytics",
];
const icons = [
  LayoutDashboard,
  Newspaper,
  Images,
  Globe,
  Leaf,
  House,
  Settings,
  ChartColumn,
];
let key = "";
async function request(path = "admin", method = "GET", body) {
  const res = await fetch("/api/" + path, {
    method,
    body,
    headers: {
      ...(key ? { Authorization: "Bearer " + key } : {}),
      ...(method === "PUT" ? { "Content-Type": "application/json" } : {}),
    },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data)
    throw new Error(
      data?.error || "Service unavailable. Check the Pages deployment.",
    );
  return data;
}
async function upload(file) {
  const image = await createImageBitmap(file);
  const canvas = document.createElement("canvas"),
    scale = Math.min(1, 2000 / Math.max(image.width, image.height));
  canvas.width = image.width * scale;
  canvas.height = image.height * scale;
  canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  for (const quality of [0.85, 0.72, 0.58, 0.42, 0.28]) {
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality),
    );
    if (!blob || blob.type !== "image/webp")
      throw Error("Could not convert photo to WebP");
    if (blob.size <= 1000000)
      return (await request("upload", "POST", blob)).url;
  }
  throw Error("Photo exceeds 1 MB after compression. Try a smaller image.");
}
export default function Admin({ initial, img }) {
  const [session, set] = useState(null),
    [message, msg] = useState("Checking access…"),
    [tab, select] = useState(0),
    [edit, open] = useState(null),
    [busy, wait] = useState(false),
    [query, search] = useState(""),
    [preview, view] = useState(false);
  async function login() {
    try {
      const s = await request();
      set({ ...s, data: s.data || initial });
      msg("");
    } catch (e) {
      msg(e.message);
    }
  }
  useEffect(() => {
    login();
  }, []);
  if (!session)
    return (
      <div className="studio gate">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            key = e.target.elements.secret.value.trim();
            login();
          }}
        >
          <Leaf size={36} />
          <h2>EarthForward</h2>
          <strong>Administrator sign in</strong>
          <p role="status">{message}</p>
          {!message.startsWith("Setup required") &&
            message !== "Checking access…" && (
              <>
                <label>
                  Admin key
                  <input
                    name="secret"
                    type="password"
                    required
                    autoComplete="current-password"
                  />
                </label>
                <button>Sign in</button>
              </>
            )}
          <button
            type="button"
            className="soft"
            onClick={() => {
              key = "";
              msg("");
              set({ demo: true, data: initial, activity: [] });
            }}
          >
            Explore demo
          </button>
          <a href="/">Back to website ↗</a>
        </form>
      </div>
    );
  const { data: d, activity, demo } = session;
  const group = ["", "posts", "photos", "topics", "topics"][tab];
  const title = (r) => r[[0, 1, 0, 2, 4][tab]];
  function go(n) {
    select(n);
    search("");
    msg("");
    open(n >= 5 && n < 7 ? { row: structuredClone(d) } : null);
    view(false);
    window.scrollTo(0, 0);
  }
  function start(i) {
    const row =
      i !== undefined
        ? structuredClone(d[group][i])
        : tab === 1
          ? [0, "", "Land", 1, "", false, Date.now(), true]
          : tab === 2
            ? ["", 1, "Land"]
            : ["", 1, "", 1, "", 1, "", "", "", ""];
    open({ i, row });
    view(false);
    msg("");
    window.scrollTo(0, 0);
  }
  function change(k, v) {
    open({
      ...edit,
      row: Object.assign(structuredClone(edit.row), { [k]: v }),
    });
  }
  async function save(remove = false) {
    const data = structuredClone(d),
      { i, row } = edit;
    if (remove && !confirm("Remove this entry from the website?")) return;
    if (tab >= 5) Object.assign(data, row);
    else if (remove) data[group].splice(i, 1);
    else if (i === undefined)
      tab === 3 ? data[group].push(row) : data[group].unshift(row);
    else data[group][i] = row;
    const action =
      (remove
        ? "Removed "
        : i === undefined && tab < 5
          ? "Added "
          : "Updated ") + (tab >= 5 ? tabs[tab] : title(row));
    wait(true);
    try {
      const saved = demo
        ? { data, activity: [{ at: Date.now(), action }, ...activity] }
        : await request(
            "admin",
            "PUT",
            JSON.stringify({ data, action, version: session.version }),
          );
      set({ ...session, ...saved });
      go(tab);
      if (tab >= 5) open({ row: structuredClone(saved.data) });
      msg(demo ? "Demo change only" : "Saved successfully");
    } catch (e) {
      msg(e.message);
    } finally {
      wait(false);
    }
  }
  const r = edit?.row;
  function field(k, label, long = false) {
    const Input = long ? "textarea" : "input";
    return (
      <label>
        {label}
        <Input
          required
          maxLength={long ? 40000 : 180}
          rows={long ? 5 : undefined}
          value={r[k]}
          onChange={(e) => change(k, e.target.value)}
        />
      </label>
    );
  }
  function topic(value, setValue, label = "Related landscape") {
    return (
      <label>
        {label}
        <select value={value} onChange={(e) => setValue(+e.target.value)}>
          {d.topics.map((t, i) => (
            <option value={i} key={i}>
              {t[0]}
            </option>
          ))}
        </select>
      </label>
    );
  }
  function photo(value, update) {
    const available = [
      ...new Map(
        [...initial.photos, ...d.photos].map(([name, n]) => [n, name]),
      ),
    ];
    return (
      <div className="chooser">
        <img src={img(value)} alt="Selected photo" />
        <div>
          <label>
            Photo
            <select
              value={JSON.stringify(value)}
              onChange={(e) => update(JSON.parse(e.target.value))}
            >
              {!available.some(([n]) => n === value) && (
                <option value={JSON.stringify(value)}>Current photo</option>
              )}
              {available.map(([n, t]) => (
                <option key={n} value={JSON.stringify(n)}>
                  {t}
                </option>
              ))}
            </select>
          </label>
          {!demo && (
            <label>
              Upload photo
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={async (e) => {
                  const f = e.target.files[0];
                  if (!f) return;
                  wait(true);
                  try {
                    update(await upload(f));
                    msg("Photo uploaded. Save to use it.");
                  } catch (err) {
                    msg(err.message);
                  } finally {
                    wait(false);
                  }
                }}
              />
            </label>
          )}
        </div>
      </div>
    );
  }
  function list(n) {
    const data = n === 1 ? d.posts : n === 2 ? d.photos : d.topics;
    return (
      <div className="records">
        {data
          .map((row, i) => ({ row, i }))
          .filter(({ row }) =>
            title(row).toLowerCase().includes(query.toLowerCase()),
          )
          .map(({ row, i }) => (
            <button key={i} onClick={() => start(i)}>
              <img src={img(row[[0, 3, 1, 3, 5][n]])} />
              <span>{title(row)}</span>
              <sup>
                {n === 1
                  ? row[5]
                    ? "Published"
                    : "Draft"
                  : n === 2
                    ? row[2]
                    : row[0]}
              </sup>
              <ChevronRight size={18} />
            </button>
          ))}
      </div>
    );
  }
  return (
    <div className="studio">
      <div className="rail">
        <strong>
          <Leaf /> EarthForward
        </strong>
        {tabs.map((t, n) => {
          const Icon = icons[n];
          return (
            <button
              key={n}
              disabled={busy}
              className={tab === n ? "chosen" : ""}
              onClick={() => go(n)}
            >
              <Icon size={19} />
              {t}
            </button>
          );
        })}
        <a href="/" target="_blank">
          View website <ArrowUpRight size={17} />
        </a>
        <button
          onClick={() => {
            key = "";
            location.replace(
              session.access ? "/cdn-cgi/access/logout" : "/admin",
            );
          }}
        >
          <LogOut size={18} />
          {demo ? "Exit demo" : "Sign out"}
        </button>
      </div>
      <div className="desk">
        {demo && (
          <div className="notice">
            Demo · Changes stay in this tab and disappear on refresh.
          </div>
        )}
        <small>Content studio</small>
        <h2>{tabs[tab]}</h2>
        {message && (
          <div role="status" className="notice">
            {message}
          </div>
        )}
        {tab === 7 ? (
          <Analytics posts={d.posts} demo={demo} img={img} />
        ) : !tab ? (
          <>
            <div className="metrics">
              {[d.posts, d.photos, d.topics, d.topics].map((items, i) => (
                <button key={i} onClick={() => go(i + 1)}>
                  <img src={img([20, 3, 4, 13][i])} />
                  <strong>{items.length}</strong>
                  {tabs[i + 1]}
                </button>
              ))}
            </div>
            <button className="soft analytics-link" onClick={() => go(7)}>
              <ChartColumn size={18} /> View blog analytics{" "}
              <ArrowUpRight size={17} />
            </button>
            <h3>Recent activity</h3>
            <div className="panel">
              {activity.length ? (
                activity.map(({ at, action }, i) => (
                  <p key={i}>
                    {action} · {new Date(at).toLocaleString()}
                  </p>
                ))
              ) : (
                <p>No changes yet. Open a section to edit its content.</p>
              )}
            </div>
            <button
              onClick={() => {
                go(1);
                open({ row: [0, "", "Land", 1, "", false, Date.now(), true] });
              }}
            >
              <Plus /> New article
            </button>
          </>
        ) : !edit ? (
          <>
            <div className="tools">
              <input
                placeholder="Search by title"
                value={query}
                onChange={(e) => search(e.target.value)}
              />
              {tab !== 4 && (
                <button onClick={() => start()}>
                  <Plus /> Add {["", "article", "photo", "topic"][tab]}
                </button>
              )}
            </div>
            {list(tab)}
          </>
        ) : (
          <form
            className="panel"
            onSubmit={(e) => {
              e.preventDefault();
              save();
            }}
          >
            <fieldset disabled={busy}>
              {tab === 1 && (
                <>
                  <button
                    type="button"
                    className="soft"
                    onClick={() => view(!preview)}
                  >
                    {preview ? "Edit article" : "Preview article"}
                  </button>
                  {preview ? (
                    <div className="proof">
                      <h3>{r[1]}</h3>
                      <img src={img(r[3])} />
                      <p>{r[4]}</p>
                    </div>
                  ) : (
                    <>
                      {field(1, "Title")}
                      {field(2, "Category")}
                      {photo(r[3], (v) => change(3, v))}
                      {field(4, "Article body", true)}
                      {topic(r[0], (v) => change(0, v))}
                      <label>
                        <input
                          type="checkbox"
                          checked={!r[7]}
                          onChange={() => change(7, !r[7])}
                        />{" "}
                        Include challenge and solution text
                      </label>
                      <label>
                        <input
                          type="checkbox"
                          checked={r[5]}
                          onChange={() => change(5, !r[5])}
                        />{" "}
                        Published
                      </label>
                    </>
                  )}
                </>
              )}
              {tab === 2 && (
                <>
                  {field(0, "Caption")}
                  {field(2, "Category")}
                  {photo(r[1], (v) => change(1, v))}
                </>
              )}
              {(tab === 3 || tab === 4) && (
                <>
                  {tab === 3 && (
                    <>
                      {field(0, "Landscape")}
                      {photo(r[1], (v) => change(1, v))}
                      {field(6, "Introduction", true)}
                      {field(2, "Challenge")}
                      {photo(r[3], (v) => change(3, v))}
                      {field(7, "Impact", true)}
                    </>
                  )}
                  {(tab === 4 || edit.i === undefined) && (
                    <>
                      {field(4, "Solution")}
                      {photo(r[5], (v) => change(5, v))}
                      {field(8, "Steps", true)}
                      {field(9, "Measure of success", true)}
                    </>
                  )}
                </>
              )}
              {tab === 5 && (
                <>
                  {field("headline", "Headline")}
                  {field("accent", "Second line")}
                  {field("intro", "Introduction", true)}
                  {r.slides.map(([n, t, j], i) => {
                    const update = (k, v) => {
                      const slides = structuredClone(r.slides);
                      slides[i][k] = v;
                      change("slides", slides);
                    };
                    return (
                      <div key={i}>
                        <h3>Slide {i + 1}</h3>
                        {photo(n, (v) => update(0, v))}
                        <label>
                          Caption
                          <input
                            required
                            value={t}
                            onChange={(e) => update(1, e.target.value)}
                          />
                        </label>
                        {topic(j, (v) => update(2, v))}
                      </div>
                    );
                  })}
                  {r.featured.map((n, i) => (
                    <div key={i}>
                      {topic(
                        n,
                        (v) =>
                          change(
                            "featured",
                            r.featured.map((k, j) => (i === j ? v : k)),
                          ),
                        "Featured topic " + (i + 1),
                      )}
                    </div>
                  ))}
                </>
              )}
              {tab === 6 && (
                <>
                  {field("brand", "Website name")}
                  {field("about", "About the website", true)}
                </>
              )}
              <div className="tools">
                <button>{busy ? "Working…" : "Save changes"}</button>
                <button
                  type="button"
                  className="soft"
                  onClick={() => go(tab < 5 ? tab : 0)}
                >
                  Cancel
                </button>
                {edit.i !== undefined &&
                  (tab === 1 || (tab === 2 && d.photos.length > 1)) && (
                    <button
                      className="danger"
                      type="button"
                      onClick={() => save(true)}
                    >
                      Delete
                    </button>
                  )}
              </div>
            </fieldset>
          </form>
        )}
      </div>
    </div>
  );
}

function Analytics({ posts, demo, img }) {
  const [stats, setStats] = useState(null),
    [period, choose] = useState("week"),
    [failed, fail] = useState(false),
    [refresh, reload] = useState(0);
  useEffect(() => {
    let active = true;
    fail(false);
    setStats(null);
    if (demo) {
      setStats({});
      return;
    }
    request("analytics")
      .then(({ results }) => {
        if (active)
          setStats(Object.fromEntries(results.map((r) => [r.post_id, r])));
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [refresh, demo]);
  const rows = posts
    .map((post) => ({ post, count: stats?.[post[6]]?.[period] ?? 0 }))
    .sort((a, b) => b.count - a.count);
  const sum = rows.reduce((v, r) => v + r.count, 0);
  const max = rows[0]?.count || 1;
  return (
    <div className="insights">
      <div className="tools">
        <select
          aria-label="Reporting period"
          value={period}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="today">Today</option>
          <option value="week">Last 7 days</option>
          <option value="month">Last 30 days</option>
          <option value="total">All time</option>
        </select>
        {!demo && <button onClick={() => reload((n) => n + 1)}>Refresh</button>}
      </div>
      <p>
        {demo ? "Demo only. Sign in to see live counts. " : ""}One view per
        opening after five continuous seconds in a visible tab. Dates use UTC.
      </p>
      {failed ? (
        <p role="alert">Couldn’t load analytics. Refresh or sign in again.</p>
      ) : !stats ? (
        <p role="status">Loading views…</p>
      ) : (
        <>
          <div className="summary">
            <div>
              Total views<strong>{sum.toLocaleString()}</strong>
            </div>
            <div>
              Articles viewed
              <strong>
                {rows.filter((r) => r.count).length} / {rows.length}
              </strong>
            </div>
          </div>
          <h3>Views by article</h3>
          {!sum && <p>No views recorded for this period.</p>}
          <div className="records">
            {rows.map(({ post, count }) => (
              <div className="ranking" key={post[6]}>
                <img alt="" src={img(post[3])} />
                <div>
                  {post[5] ? (
                    <a
                      href={"/#blog/" + post[6]}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {post[1]} ↗
                    </a>
                  ) : (
                    post[1] + " · Draft"
                  )}
                  <div className="meter">
                    <div style={{ width: (count / max) * 100 + "%" }} />
                  </div>
                </div>
                <strong>{count.toLocaleString()}</strong>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
