import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import client from "../api/client.js";
import { formatDate, formatSize } from "../utils/format.js";

const CATEGORY_PILL = {
  Utilities: "bg-accent-emerald text-cta-ink",
  Tools: "bg-accent-sky text-cta-ink",
  Productivity: "bg-accent-amber text-cta-ink",
  Media: "bg-accent-rose text-cta-ink",
  Games: "bg-accent-violet text-cta-ink",
  Education: "bg-accent-sky text-cta-ink",
};

const ICON_FALLBACK_BG = {
  Utilities: "bg-accent-emerald text-cta-ink",
  Tools: "bg-accent-sky text-cta-ink",
  Productivity: "bg-accent-amber text-cta-ink",
  Media: "bg-accent-rose text-cta-ink",
  Games: "bg-accent-violet text-cta-ink",
  Education: "bg-accent-sky text-cta-ink",
};

const REPORT_REASONS = [
  { value: "malware", label: "Malware or suspicious behavior" },
  { value: "broken_link", label: "Broken download link" },
  { value: "copyright", label: "Copyright or impersonation" },
  { value: "other", label: "Other issue" },
];

function formatCompactDownloads(count) {
  const num = Number(count) || 0;
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return num.toLocaleString();
}

function getInitials(name) {
  const parts = String(name || "D")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const DownloadIcon = ({ className = "h-4 w-4" }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 3v12" />
    <path d="m7 10 5 5 5-5" />
    <path d="M5 20h14" />
  </svg>
);

const PhoneIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-3.5 w-3.5 text-accent-emerald"
    aria-hidden="true"
  >
    <rect x="6" y="2" width="12" height="20" rx="2.5" />
    <path d="M11 18h2" />
  </svg>
);

const FlagIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-3.5 w-3.5"
    aria-hidden="true"
  >
    <path d="M5 21V4" />
    <path d="M5 4h11l-1.5 4L16 12H5" />
  </svg>
);

const FileFallbackIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-7 w-7"
    aria-hidden="true"
  >
    <path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7Z" />
    <path d="M14 2v5h5" />
  </svg>
);

export default function AppDetail() {
  const { appSlug } = useParams();
  const [app, setApp] = useState(null);
  const [releases, setReleases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [iconBroken, setIconBroken] = useState(false);
  const [avatarBroken, setAvatarBroken] = useState(false);

  // Report modal state
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("malware");
  const [reportDetails, setReportDetails] = useState("");
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportFeedback, setReportFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setIconBroken(false);
    setAvatarBroken(false);

    client
      .get(`/api/apps/${encodeURIComponent(appSlug)}`)
      .then((res) => {
        if (!active) return;
        setApp(res.data.app);
        setReleases(res.data.releases || []);
      })
      .catch((err) => {
        if (!active) return;
        setApp(null);
        setReleases([]);
        setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appSlug]);

  const trackDownload = (releaseId) => {
    if (!app) return;
    client
      .post(
        `/api/apps/${encodeURIComponent(app.appSlug)}/releases/${releaseId}/download`,
      )
      .then((res) => {
        setApp((prev) =>
          prev ? { ...prev, totalDownloads: res.data.totalDownloads } : prev,
        );
        setReleases((prev) =>
          prev.map((item) =>
            item._id === releaseId
              ? { ...item, downloadCount: res.data.downloadCount }
              : item,
          ),
        );
      })
      .catch(() => {});
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!app) return;

    setReportSubmitting(true);
    setReportFeedback({ type: "", text: "" });

    try {
      await client.post("/api/reports", {
        appId: app._id,
        reason: reportReason,
        details: reportDetails.trim(),
      });
      setReportFeedback({
        type: "ok",
        text: "Report submitted. Thank you for flagging this listing.",
      });
      setReportDetails("");
    } catch (err) {
      setReportFeedback({ type: "error", text: err.message });
    } finally {
      setReportSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-sm text-secondary sm:px-6">
        Loading app...
      </main>
    );
  }

  if (error || !app) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
        <div className="rounded-xl border border-subtle bg-surface p-8 text-center">
          <p className="font-mono text-xs text-muted">404</p>
          <h1 className="mt-1 text-lg font-semibold text-primary">
            {error || "App not found"}
          </h1>
          <Link
            to="/"
            className="mt-4 inline-block rounded-lg bg-cta px-4 py-2 text-xs font-medium text-cta-ink hover:opacity-90"
          >
            Back to Catalog
          </Link>
        </div>
      </main>
    );
  }

  const latestRelease =
    releases.find((item) => String(item._id) === String(app.latestReleaseId)) ||
    releases[0] ||
    null;
  const latestSize = formatSize(latestRelease?.sizeBytes);
  const categoryPillClass =
    CATEGORY_PILL[app.category] || "bg-accent-amber text-cta-ink";
  const fallbackIconClass =
    ICON_FALLBACK_BG[app.category] || "bg-accent-amber text-cta-ink";
  const devName = app.developerId?.displayName || "Developer";
  const devUsername = app.developerId?.username || "developer";

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Header block directly on canvas */}
      <section>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          {app.iconUrl && !iconBroken ? (
            <img
              src={app.iconUrl}
              alt={app.title}
              onError={() => setIconBroken(true)}
              className="h-[72px] w-[72px] shrink-0 rounded-[18px] border border-subtle bg-surface object-cover"
            />
          ) : (
            <div
              className={`flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-[18px] ${fallbackIconClass}`}
            >
              <FileFallbackIcon />
            </div>
          )}

          <div className="min-w-0 space-y-1">
            <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-primary">
              {app.title}
            </h1>

            {app.packageName && (
              <p className="truncate font-mono text-xs text-muted">
                {app.packageName}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface px-2 py-0.5">
                {app.developerId?.avatarUrl && !avatarBroken ? (
                  <img
                    src={app.developerId.avatarUrl}
                    alt={devName}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarBroken(true)}
                    className="h-4 w-4 rounded-full object-cover"
                  />
                ) : (
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-accent-violet text-[9px] font-semibold text-cta-ink">
                    {getInitials(devName)}
                  </span>
                )}
                <span className="font-medium text-primary">{devName}</span>
                <span className="font-mono text-muted">@{devUsername}</span>
                {app.developerId?.provider && (
                  <span className="rounded-full border border-subtle bg-elevated px-1.5 py-0.2 font-mono text-[10px] text-secondary">
                    {app.developerId.provider}
                  </span>
                )}
              </span>

              <span
                className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs font-medium ${categoryPillClass}`}
              >
                {app.category}
              </span>

              <span className="inline-flex items-center gap-1 text-xs text-secondary">
                <DownloadIcon className="h-3.5 w-3.5 text-muted" />
                {formatCompactDownloads(app.totalDownloads)} downloads
              </span>
            </div>
          </div>
        </div>

        {/* Action row */}
        <div className="mt-6 flex flex-wrap items-center gap-2.5">
          {latestRelease && (
            <a
              href={latestRelease.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackDownload(latestRelease._id)}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-cta px-4 py-2 text-xs font-medium text-cta-ink transition-opacity hover:opacity-90 sm:text-sm"
            >
              <DownloadIcon className="h-4 w-4" />
              <span>
                Download APK (v{latestRelease.version}
                {latestSize ? ` • ${latestSize}` : ""})
              </span>
            </a>
          )}

          <span className="inline-flex items-center gap-1.5 rounded-lg border border-subtle bg-surface px-3 py-2 text-xs text-secondary">
            <PhoneIcon />
            Android {latestRelease?.minAndroidVersion || "8.0"}+
          </span>

          <button
            type="button"
            onClick={() => {
              setReportFeedback({ type: "", text: "" });
              setReportOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-subtle bg-surface px-3 py-2 text-xs text-secondary transition-colors hover:border-strong hover:text-primary"
          >
            <FlagIcon />
            Report app
          </button>
        </div>

        <p className="mt-2.5 text-xs text-muted">
          Android installs signed APKs directly. You may need to allow installs
          from your browser once.
        </p>
      </section>

      {/* Screenshots strip */}
      {app.screenshots?.length > 0 && (
        <section className="mt-8">
          <h2 className="mb-3.5 text-base font-semibold text-primary">
            Screenshots
          </h2>
          <div className="flex gap-3.5 overflow-x-auto pb-2">
            {app.screenshots.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                className="h-[340px] w-[172px] shrink-0 overflow-hidden rounded-2xl border border-subtle bg-surface p-2"
              >
                <img
                  src={url}
                  alt={`${app.title} screenshot ${idx + 1}`}
                  className="h-full w-full rounded-xl object-cover"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* About this app */}
      {(app.summary || app.description) && (
        <section className="mt-8 max-w-2xl">
          <h2 className="mb-2.5 text-base font-semibold text-primary">
            About this app
          </h2>
          <div className="space-y-3 text-sm leading-relaxed text-secondary">
            {app.summary && <p>{app.summary}</p>}
            {app.description && (
              <p className="whitespace-pre-line">{app.description}</p>
            )}
          </div>
        </section>
      )}

      {/* Version history */}
      <section className="mt-9">
        <h2 className="mb-3 text-base font-semibold text-primary">
          Version history
        </h2>

        {releases.length === 0 ? (
          <div className="rounded-xl border border-subtle bg-surface px-5 py-4 text-sm text-secondary">
            No releases published yet.
          </div>
        ) : (
          <div className="divide-y divide-subtle overflow-hidden rounded-xl border border-subtle bg-surface">
            {releases.map((release) => {
              const releaseSize = formatSize(release.sizeBytes);
              const isLatest =
                latestRelease &&
                String(release._id) === String(latestRelease._id);

              return (
                <div
                  key={release._id}
                  className="flex items-start justify-between gap-4 px-5 py-4"
                >
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-medium text-primary">
                        v{release.version}
                      </span>
                      {isLatest && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-accent-emerald/40 bg-ok-bg px-2 py-0.5 font-mono text-[10px] text-ok">
                          <span className="h-1.5 w-1.5 rounded-full bg-accent-emerald" />
                          latest
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted">
                      <span>{formatDate(release.createdAt)}</span>
                      <span className="font-mono">
                        Android {release.minAndroidVersion || "8.0"}+
                      </span>
                      {releaseSize && (
                        <span className="font-mono">{releaseSize}</span>
                      )}
                      <span className="inline-flex items-center gap-1 font-mono">
                        <DownloadIcon className="h-3 w-3" />
                        {(Number(release.downloadCount) || 0).toLocaleString()}
                      </span>
                    </div>

                    {release.changelog && (
                      <p className="whitespace-pre-line pt-0.5 text-xs leading-relaxed text-secondary">
                        {release.changelog}
                      </p>
                    )}
                  </div>

                  <a
                    href={release.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackDownload(release._id)}
                    aria-label={`Download v${release.version}`}
                    title={`Download v${release.version}`}
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-subtle bg-elevated text-secondary transition-colors hover:border-strong hover:text-primary"
                  >
                    <DownloadIcon className="h-3.5 w-3.5" />
                  </a>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Report App Modal / Bottom Sheet */}
      {reportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4"
          onClick={() => setReportOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-dialog-title"
            className="w-full max-w-md rounded-t-2xl border border-subtle bg-surface p-5 sm:rounded-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="report-dialog-title"
              className="text-base font-semibold text-primary"
            >
              Report {app.title}
            </h2>
            <p className="mt-1 text-xs text-secondary">
              Flag broken links, impersonation, or unsafe APKs for review.
            </p>

            {reportFeedback.text && (
              <p
                className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
                  reportFeedback.type === "ok"
                    ? "border-accent-emerald/40 bg-ok-bg text-ok"
                    : "border-error-border bg-error-bg text-error"
                }`}
              >
                {reportFeedback.text}
              </p>
            )}

            <form onSubmit={handleReportSubmit} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="report-reason"
                  className="mb-1 block text-xs font-medium text-secondary"
                >
                  Reason
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full rounded-lg border border-strong bg-elevated px-3 py-2 text-xs text-primary focus:border-primary focus:outline-none"
                >
                  {REPORT_REASONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="report-details"
                  className="mb-1 block text-xs font-medium text-secondary"
                >
                  Details (optional)
                </label>
                <textarea
                  id="report-details"
                  rows={3}
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  placeholder="Add context or the failing URL behavior..."
                  className="w-full rounded-lg border border-strong bg-elevated px-3 py-2 text-xs text-primary placeholder:text-muted focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="rounded-lg border border-strong bg-elevated px-3.5 py-2 text-xs font-medium text-secondary hover:text-primary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reportSubmitting}
                  className="rounded-lg bg-cta px-3.5 py-2 text-xs font-medium text-cta-ink hover:opacity-90 disabled:opacity-60"
                >
                  {reportSubmitting ? "Submitting..." : "Submit Report"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
