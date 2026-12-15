import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import client from "../api/client.js";
import { CATEGORY_DOT, formatSize } from "../utils/format.js";

const CATEGORIES = [
  "All",
  "Utilities",
  "Tools",
  "Productivity",
  "Media",
  "Games",
  "Education",
];

function AppIcon({ app }) {
  const [broken, setBroken] = useState(false);

  if (app.iconUrl && !broken) {
    return (
      <img
        src={app.iconUrl}
        alt={app.title}
        onError={() => setBroken(true)}
        className="h-12 w-12 shrink-0 rounded-xl border border-subtle bg-elevated object-cover"
      />
    );
  }

  const dotClass = CATEGORY_DOT[app.category] || "bg-accent-sky";
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-subtle bg-elevated text-base font-semibold text-primary">
      <span className={`mr-0.5 h-2 w-2 rounded-full ${dotClass}`} />
      {app.title?.charAt(0)?.toUpperCase() || "A"}
    </div>
  );
}

export default function HomePage() {
  const [apps, setApps] = useState([]);
  const [category, setCategory] = useState("All");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [sort, setSort] = useState("downloads");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    const params = { sort };
    if (category !== "All") params.category = category;
    if (debouncedQuery) params.q = debouncedQuery;

    client
      .get("/api/apps", { params })
      .then((res) => {
        if (active) setApps(res.data.apps || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [category, debouncedQuery, sort]);

  const clearFilters = () => {
    setCategory("All");
    setSearchInput("");
    setDebouncedQuery("");
    setSort("downloads");
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <section className="mb-6 flex flex-col gap-4 rounded-xl border border-subtle bg-surface p-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary">
            Ship Android APKs free, direct to users
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Zero store fees. Every listing links straight to the
            developer&apos;s HTTPS release.
          </p>
        </div>

        <Link
          to="/publish"
          className="inline-flex shrink-0 items-center justify-center rounded-lg border border-strong bg-elevated px-4 py-2 text-xs font-medium text-primary hover:border-primary"
        >
          Publish APK
        </Link>
      </section>

      <section className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search apps, summary, or package name..."
          className="w-full rounded-lg border border-strong bg-elevated px-3.5 py-2 text-sm text-primary placeholder:text-muted focus:border-primary focus:outline-none"
        />

        <select
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          aria-label="Sort apps"
          className="rounded-lg border border-strong bg-elevated px-3 py-2 text-sm text-primary focus:border-primary focus:outline-none sm:w-48"
        >
          <option value="downloads">Most Downloaded</option>
          <option value="newest">Newest</option>
        </select>
      </section>

      <div className="mb-6 flex gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((item) => {
          const selected = category === item;
          return (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                selected
                  ? "border-primary bg-cta text-cta-ink"
                  : "border-subtle bg-surface text-secondary hover:border-strong hover:text-primary"
              }`}
            >
              {item !== "All" && (
                <span
                  className={`h-2 w-2 rounded-full ${CATEGORY_DOT[item] || "bg-accent-sky"}`}
                />
              )}
              {item}
            </button>
          );
        })}
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-error-border bg-error-bg px-4 py-3 text-sm text-error"
        >
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((slot) => (
            <div
              key={slot}
              className="h-44 rounded-xl border border-subtle bg-surface p-4"
            />
          ))}
        </div>
      ) : apps.length === 0 ? (
        <div className="rounded-xl border border-subtle bg-surface p-8 text-center">
          <p className="text-sm font-medium text-primary">
            No apps match your search
          </p>
          <p className="mt-1 text-xs text-secondary">
            Try another keyword or clear your active filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-lg border border-strong bg-elevated px-3.5 py-2 text-xs font-medium text-primary hover:border-primary"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {apps.map((app) => {
            const latest = app.latestReleaseId;
            const formattedSize = formatSize(latest?.sizeBytes);

            return (
              <Link
                key={app._id}
                to={`/apps/${app.appSlug}`}
                className="flex flex-col justify-between rounded-xl border border-subtle bg-surface p-4 transition-colors hover:border-strong"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <AppIcon app={app} />
                    <div className="min-w-0">
                      <h2 className="truncate text-sm font-semibold text-primary">
                        {app.title}
                      </h2>
                      <p className="truncate text-xs text-secondary">
                        @{app.developerId?.username || "developer"}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-secondary">
                    {app.summary || "Direct Android APK release."}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-subtle pt-3 text-xs">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-elevated px-2.5 py-0.5 text-secondary">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${CATEGORY_DOT[app.category] || "bg-accent-sky"}`}
                    />
                    {app.category}
                  </span>

                  <div className="flex items-center gap-2 font-mono text-muted">
                    {latest?.version && <span>v{latest.version}</span>}
                    {formattedSize && <span>{formattedSize}</span>}
                    <span>{app.totalDownloads ?? 0} dl</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
