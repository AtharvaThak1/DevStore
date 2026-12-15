import { useEffect, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import client from "../api/client.js";
import { useAuthStore } from "../store/useAuthStore.js";

const CATEGORIES = [
  "Utilities",
  "Tools",
  "Productivity",
  "Media",
  "Games",
  "Education",
];

function slugify(raw) {
  return String(raw || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const inputClass =
  "w-full rounded-lg border border-strong bg-elevated px-3.5 py-2.5 text-sm text-primary placeholder:text-muted focus:border-primary focus:outline-none";

const labelClass = "block text-xs font-medium text-secondary mb-1.5";

export default function Publish() {
  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);
  const navigate = useNavigate();

  const [mode, setMode] = useState("new");

  // Existing app state
  const [myApps, setMyApps] = useState([]);
  const [loadingApps, setLoadingApps] = useState(false);
  const [selectedAppId, setSelectedAppId] = useState("");
  const fetchedMineRef = useRef(false);

  // New app fields
  const [title, setTitle] = useState("");
  const [appSlug, setAppSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [packageName, setPackageName] = useState("");
  const [category, setCategory] = useState("Utilities");
  const [summary, setSummary] = useState("");
  const [description, setDescription] = useState("");
  const [iconUrl, setIconUrl] = useState("");
  const [screenshotsText, setScreenshotsText] = useState("");
  const [status, setStatus] = useState("published");

  // Shared release fields
  const [version, setVersion] = useState("");
  const [minAndroidVersion, setMinAndroidVersion] = useState("8.0");
  const [downloadUrl, setDownloadUrl] = useState("");
  const [sizeMb, setSizeMb] = useState("");
  const [changelog, setChangelog] = useState("");

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (mode !== "existing" || !user || fetchedMineRef.current) return;

    fetchedMineRef.current = true;
    setLoadingApps(true);
    setError("");

    client
      .get("/api/apps/mine")
      .then((res) => {
        const list = res.data.apps || [];
        setMyApps(list);
        if (list.length > 0) {
          setSelectedAppId(list[0]._id);
        }
      })
      .catch((err) => {
        fetchedMineRef.current = false;
        setError(err.message);
      })
      .finally(() => {
        setLoadingApps(false);
      });
  }, [mode, user]);

  if (loading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-12 text-sm text-secondary">
        Checking session...
      </main>
    );
  }

  if (!user) {
    return <Navigate replace to="/login" />;
  }

  const handleTitleChange = (e) => {
    const nextTitle = e.target.value;
    setTitle(nextTitle);
    if (!slugEdited) {
      setAppSlug(slugify(nextTitle));
    }
  };

  const handleSlugChange = (e) => {
    setSlugEdited(true);
    setAppSlug(e.target.value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const trimmedSize = sizeMb.trim();
    let sizeBytes = null;
    if (trimmedSize !== "") {
      const parsedMb = Number(trimmedSize);
      if (!Number.isFinite(parsedMb) || parsedMb <= 0) {
        setError("APK size in MB must be a positive number.");
        return;
      }
      sizeBytes = Math.round(parsedMb * 1024 * 1024);
    }

    const releasePayload = {
      version: version.trim(),
      minAndroidVersion: minAndroidVersion.trim() || "8.0",
      downloadUrl: downloadUrl.trim(),
      sizeBytes,
      changelog: changelog.trim(),
    };

    let payload;
    if (mode === "existing") {
      if (!selectedAppId) {
        setError("Select one of your existing apps first.");
        return;
      }
      payload = {
        appId: selectedAppId,
        ...releasePayload,
      };
    } else {
      const screenshots = screenshotsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      payload = {
        title: title.trim(),
        appSlug: appSlug.trim(),
        packageName: packageName.trim(),
        category,
        summary: summary.trim(),
        description: description.trim(),
        iconUrl: iconUrl.trim(),
        screenshots,
        status,
        ...releasePayload,
      };
    }

    setSubmitting(true);
    try {
      const res = await client.post("/api/apps", payload);
      navigate(`/apps/${res.data.app.appSlug}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-primary">
            Publish APK Release
          </h1>
          <p className="mt-1 text-sm text-secondary">
            Link a direct HTTPS download from GitHub Releases or your own host.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-subtle bg-surface p-1">
          <button
            type="button"
            onClick={() => {
              setMode("new");
              setError("");
            }}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              mode === "new"
                ? "bg-cta text-cta-ink"
                : "text-secondary hover:text-primary"
            }`}
          >
            New App
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("existing");
              setError("");
            }}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
              mode === "existing"
                ? "bg-cta text-cta-ink"
                : "text-secondary hover:text-primary"
            }`}
          >
            Add Version to Existing App
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-6 rounded-xl border border-error-border bg-error-bg px-4 py-3 text-sm text-error"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left column: App details or selector */}
          <section className="space-y-4 rounded-xl border border-subtle bg-surface p-5">
            <h2 className="text-base font-semibold text-primary">
              {mode === "new" ? "App Listing" : "Select App"}
            </h2>

            {mode === "existing" ? (
              <div>
                <label htmlFor="existing-app" className={labelClass}>
                  Your published or draft apps
                </label>
                {loadingApps ? (
                  <p className="text-sm text-secondary">Loading your apps...</p>
                ) : myApps.length === 0 ? (
                  <p className="rounded-lg border border-subtle bg-elevated px-3.5 py-3 text-sm text-secondary">
                    You have not created any apps yet. Switch to New App to
                    publish your first listing.
                  </p>
                ) : (
                  <select
                    id="existing-app"
                    value={selectedAppId}
                    onChange={(e) => setSelectedAppId(e.target.value)}
                    required
                    className={inputClass}
                  >
                    {myApps.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.title} ({item.appSlug})
                      </option>
                    ))}
                  </select>
                )}
              </div>
            ) : (
              <>
                <div>
                  <label htmlFor="title" className={labelClass}>
                    App Title
                  </label>
                  <input
                    id="title"
                    type="text"
                    required
                    value={title}
                    onChange={handleTitleChange}
                    placeholder="Pocket Notes"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="appSlug" className={labelClass}>
                    App Slug
                  </label>
                  <input
                    id="appSlug"
                    type="text"
                    required
                    value={appSlug}
                    onChange={handleSlugChange}
                    placeholder="pocket-notes"
                    className={`${inputClass} font-mono`}
                  />
                </div>

                <div>
                  <label htmlFor="packageName" className={labelClass}>
                    Package Name
                  </label>
                  <input
                    id="packageName"
                    type="text"
                    value={packageName}
                    onChange={(e) => setPackageName(e.target.value)}
                    placeholder="dev.indie.pocketnotes"
                    className={`${inputClass} font-mono`}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="category" className={labelClass}>
                      Category
                    </label>
                    <select
                      id="category"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className={inputClass}
                    >
                      {CATEGORIES.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="status" className={labelClass}>
                      Visibility
                    </label>
                    <select
                      id="status"
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className={inputClass}
                    >
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                    </select>
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label
                      htmlFor="summary"
                      className="text-xs font-medium text-secondary"
                    >
                      Short Summary
                    </label>
                    <span className="font-mono text-xs text-muted">
                      {summary.length} / 160
                    </span>
                  </div>
                  <textarea
                    id="summary"
                    rows={2}
                    maxLength={160}
                    value={summary}
                    onChange={(e) => setSummary(e.target.value)}
                    placeholder="Fast offline markdown notes for Android."
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="description" className={labelClass}>
                    Description
                  </label>
                  <textarea
                    id="description"
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Features, permissions overview, and installation notes."
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="iconUrl" className={labelClass}>
                    Icon URL (optional, https://)
                  </label>
                  <input
                    id="iconUrl"
                    type="url"
                    value={iconUrl}
                    onChange={(e) => setIconUrl(e.target.value)}
                    placeholder="https://raw.githubusercontent.com/user/repo/main/icon.png"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="screenshots" className={labelClass}>
                    Screenshot URLs (optional, one https:// URL per line)
                  </label>
                  <textarea
                    id="screenshots"
                    rows={3}
                    value={screenshotsText}
                    onChange={(e) => setScreenshotsText(e.target.value)}
                    placeholder={
                      "https://raw.githubusercontent.com/user/repo/main/shot-1.png\nhttps://raw.githubusercontent.com/user/repo/main/shot-2.png"
                    }
                    className={`${inputClass} font-mono text-xs`}
                  />
                </div>
              </>
            )}
          </section>

          {/* Right column: Release fields */}
          <section className="space-y-4 rounded-xl border border-subtle bg-surface p-5">
            <h2 className="text-base font-semibold text-primary">
              Release Details
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="version" className={labelClass}>
                  Version
                </label>
                <input
                  id="version"
                  type="text"
                  required
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  placeholder="1.0.0"
                  className={`${inputClass} font-mono`}
                />
              </div>

              <div>
                <label htmlFor="minAndroidVersion" className={labelClass}>
                  Minimum Android Version
                </label>
                <input
                  id="minAndroidVersion"
                  type="text"
                  value={minAndroidVersion}
                  onChange={(e) => setMinAndroidVersion(e.target.value)}
                  placeholder="8.0"
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div>
              <label htmlFor="downloadUrl" className={labelClass}>
                Direct APK Download URL (https://)
              </label>
              <input
                id="downloadUrl"
                type="url"
                required
                value={downloadUrl}
                onChange={(e) => setDownloadUrl(e.target.value)}
                placeholder="https://github.com/username/repo/releases/download/v1.0.0/app.apk"
                className={`${inputClass} font-mono text-xs`}
              />
            </div>

            <div>
              <label htmlFor="sizeMb" className={labelClass}>
                APK Size in MB (optional)
              </label>
              <input
                id="sizeMb"
                type="number"
                step="any"
                min="0.01"
                value={sizeMb}
                onChange={(e) => setSizeMb(e.target.value)}
                placeholder="12.4"
                className={`${inputClass} font-mono`}
              />
            </div>

            <div>
              <label htmlFor="changelog" className={labelClass}>
                Changelog
              </label>
              <textarea
                id="changelog"
                rows={6}
                value={changelog}
                onChange={(e) => setChangelog(e.target.value)}
                placeholder="What changed in this release..."
                className={inputClass}
              />
            </div>
          </section>
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-subtle pt-4">
          <button
            type="submit"
            disabled={
              submitting || (mode === "existing" && myApps.length === 0)
            }
            className="rounded-lg bg-cta px-5 py-2.5 text-sm font-medium text-cta-ink transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Publishing..." : "Publish Release"}
          </button>
        </div>
      </form>
    </main>
  );
}
