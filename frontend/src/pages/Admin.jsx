import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import client from "../api/client.js";
import { useAuthStore } from "../store/useAuthStore.js";
import { formatDate } from "../utils/format.js";

export default function Admin() {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);

  const [reports, setReports] = useState([]);
  const [statusFilter, setStatusFilter] = useState("open");
  const [fetching, setFetching] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    let active = true;
    setFetching(true);
    setError("");

    const params = statusFilter === "all" ? {} : { status: statusFilter };

    client
      .get("/api/reports", { params })
      .then((res) => {
        if (active) setReports(res.data.reports || []);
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
  }, [user, statusFilter]);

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

  const runAction = async (reportId, action) => {
    setBusyId(reportId);
    setError("");

    try {
      const res = await client.patch(`/api/reports/${reportId}`, { action });
      const updated = res.data.report;
      setReports((prev) =>
        prev
          .map((item) => (item._id === reportId ? updated : item))
          .filter((item) =>
            statusFilter === "all" ? true : item.status === statusFilter,
          ),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary">
            Report Moderation
          </h1>
          <p className="mt-1 text-xs text-secondary">
            Review flagged listings and pull broken or unsafe APKs from the
            catalog.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-subtle bg-surface p-1 text-xs">
          {["open", "resolved", "dismissed", "all"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-3 py-1.5 font-medium capitalize ${
                statusFilter === tab
                  ? "bg-cta text-cta-ink"
                  : "text-secondary hover:text-primary"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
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
          Loading reports...
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-subtle bg-surface px-5 py-8 text-center text-xs text-secondary">
          No {statusFilter === "all" ? "" : `${statusFilter} `}reports right
          now.
        </div>
      ) : (
        <div className="divide-y divide-subtle overflow-hidden rounded-xl border border-subtle bg-surface">
          {reports.map((report) => {
            const target = report.appId;
            const isBusy = busyId === report._id;

            return (
              <div
                key={report._id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-start sm:justify-between"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-primary">
                      {target?.title || "Deleted app"}
                    </span>
                    {target?.appSlug && (
                      <Link
                        to={`/apps/${target.appSlug}`}
                        className="font-mono text-muted hover:text-primary"
                      >
                        /{target.appSlug}
                      </Link>
                    )}
                    <span className="rounded bg-elevated px-2 py-0.5 font-mono text-[10px] text-secondary">
                      {report.reason}
                    </span>
                    <span className="font-mono text-[10px] text-muted">
                      {formatDate(report.createdAt)}
                    </span>
                  </div>

                  {report.details && (
                    <p className="text-xs leading-relaxed text-secondary">
                      {report.details}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => runAction(report._id, "dismiss")}
                    className="rounded-lg border border-subtle bg-elevated px-3 py-1.5 text-xs text-secondary hover:border-strong hover:text-primary disabled:opacity-50"
                  >
                    Dismiss
                  </button>

                  {target?.status === "removed" ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => runAction(report._id, "restore_app")}
                      className="rounded-lg border border-accent-emerald/40 bg-ok-bg px-3 py-1.5 text-xs text-ok hover:opacity-90 disabled:opacity-50"
                    >
                      Restore app
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => runAction(report._id, "remove_app")}
                      className="rounded-lg border border-error-border bg-error-bg px-3 py-1.5 text-xs text-error hover:opacity-90 disabled:opacity-50"
                    >
                      Remove app
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
