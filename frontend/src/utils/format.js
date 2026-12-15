export function formatSize(sizeBytes) {
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    return null;
  }
  const mb = sizeBytes / (1024 * 1024);
  if (mb < 1) {
    return `${Math.max(1, Math.round(sizeBytes / 1024))} KB`;
  }
  return `${mb.toFixed(1)} MB`;
}

export function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export const CATEGORY_DOT = {
  Utilities: "bg-accent-emerald",
  Tools: "bg-accent-sky",
  Productivity: "bg-accent-violet",
  Media: "bg-accent-rose",
  Games: "bg-accent-amber",
  Education: "bg-accent-emerald",
};
