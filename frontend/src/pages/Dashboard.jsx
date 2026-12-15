import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import client from "../api/client.js";
import { useAuthStore } from "../store/useAuthStore.js";
import { formatDate, formatSize } from "../utils/format.js";

const STATUS_STYLE = {
  published: "border-accent-emerald/40 bg-ok-bg text-ok",
  draft: "border-strong bg-elevated text-secondary",
  removed: "border-error-border bg-error-bg text-error",
};

export default function Dashboard() {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);

  const [apps, setApps] = useState([]);
  const [fetching, setFetching] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    let active = true;
    setFetching(true);
    setError("");

    client
      .get("/api/apps/mine")
      .then((res) => {
        if (active) setApps(res.data.apps || []);
      })
      .catch((err) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setFetching(false);
      });

    return () => {
      active = false;
    };
  }, [user]);

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-sm text-secondary sm:px-6">
        Checking session...
      </main>
    );
  }

  if (!user) {
    return <Navigate replace to="/login" />;
  }

  const toggleVisibility = async (app) => {
    const nextStatus = app.status === "published" ? "draft" : "published";
    setBusyId(app._id);
    setError("");

    try {
      const res = await client.patch(`/api/apps/${app._id}`, {
        status: nextStatus,
      });
      setApps((prev) =>
        prev.map((item) => (item._id === app._id ? res.data.app : item)),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (app) => {
    if (!window.confirm(`Delete "${app.title}" and all its releases?`)) {
      return;
    }

    setBusyId(app._id);
    setError("");

    try {
      await client.delete(`/api/apps/${app._id}`);
      setApps((prev) => prev.filter((item) => item._id !== app._id));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  const totalDownloads = apps.reduce(
    (sum, item) => sum + (Number(item.totalDownloads) || 0),
    0,
  );

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary">
            Developer Dashboard
          </h1>
          <p className="mt-1 text-xs text-secondary">
            {apps.length} {apps.length === 1 ? "app" : "apps"} &bull;{" "}
            <span className="font-mono">{totalDownloads.toLocaleString()}</span>{" "}
            total downloads
          </p>
        </div>

        <Link
          to="/publish"
          className="inline-flex shrink-0 items-center justify-center rounded-lg bg-cta px-4 py-2 text-xs font-medium text-cta-ink hover:opacity-90"
        >
          Publish APK
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-error-border bg-error-bg px-4 py-3 text-xs text-error"
        >
          {error}
        </div>
      )}

      {fetching ? (
        <div className="rounded-xl border border-subtle bg-surface px-5 py-6 text-sm text-secondary">
          Loading your listings...
        </div>
      ) : apps.length === 0 ? (
        <div className="rounded-xl border border-subtle bg-surface p-8 text-center">
          <p className="text-sm font-medium text-primary">
            No apps published yet
          </p>
          <p className="mt-1 text-xs text-secondary">
            Add your first direct HTTPS APK link from GitHub Releases or your
            own server.
          </p>
          <Link
            to="/publish"
            className="mt-4 inline-block rounded-lg bg-cta px-4 py-2 text-xs font-medium text-cta-ink hover:opacity-90"
          >
            Publish first app
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-subtle overflow-hidden rounded-xl border border-subtle bg-surface">
          {apps.map((app) => {
            const latest = app.latestReleaseId;
            const size = formatSize(latest?.sizeBytes);
            const isBusy = busyId === app._id;

            return (
              <div
                key={app._id}
                className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {app.status === "published" ? (
                      <Link
                        to={`/apps/${app.appSlug}`}
                        className="truncate text-sm font-semibold text-primary hover:underline"
                      >
                        {app.title}
                      </Link>
                    ) : (
                      <span className="truncate text-sm font-semibold text-primary">
                        {app.title}
                      </span>
                    )}

                    <span
                      className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${
                        STATUS_STYLE[app.status] || STATUS_STYLE.draft
                      }`}
                    >
                      {app.status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-muted">
                    <span>/{app.appSlug}</span>
                    {latest?.version && <span>v{latest.version}</span>}
                    {size && <span>{size}</span>}
                    <span>
                      {(Number(app.totalDownloads) || 0).toLocaleString()} dl
                    </span>
                    <span>{formatDate(app.updatedAt || app.createdAt)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {app.status !== "removed" && (
                    <>
                      <Link
                        to={`/publish?appId=${encodeURIComponent(app._id)}`}
                        className="rounded-lg border border-strong bg-elevated px-3 py-1.5 text-xs font-medium text-primary hover:border-primary"
                      >
                        New version
                      </Link>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => toggleVisibility(app)}
                        className="rounded-lg border border-subtle bg-elevated px-3 py-1.5 text-xs text-secondary hover:border-strong hover:text-primary disabled:opacity-50"
                      >
                        {app.status === "published" ? "Unpublish" : "Publish"}
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleDelete(app)}
                    className="rounded-lg border border-error-border bg-error-bg px-3 py-1.5 text-xs text-error hover:opacity-90 disabled:opacity-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
