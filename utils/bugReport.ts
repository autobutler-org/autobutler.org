export type BugReport = {
  readonly title: string;
  readonly component: readonly string[];
  readonly whatHappened: string;
  readonly browsers: readonly string[];
  readonly url: string;
  readonly version: string;
  readonly logs: string;
};

const NEW_ISSUE_URL = "https://github.com/autobutler-org/quark/issues/new";

// These match the option names in quark's .github/ISSUE_TEMPLATE/bug.yaml.
export const COMPONENT_OPTIONS = [
  "N/A",
  "Photos",
  "Docs",
  "Books",
  "Files (Drive)",
  "General UI",
  "Backend",
] as const;

export const BROWSER_OPTIONS = [
  "Firefox",
  "Chrome",
  "Safari",
  "Microsoft Edge",
  "Other",
] as const;

// GitHub does not reliably pre-select issue form dropdowns from the URL, so the
// checkbox choices are also written into the description.
const describe = ({ whatHappened, component, browsers }: BugReport): string =>
  [
    whatHappened,
    component.length > 0 ? `Component: ${component.join(", ")}` : "",
    browsers.length > 0 ? `Browser: ${browsers.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

export const bugReportUrl = (report: BugReport): string => {
  const fields = {
    template: "bug.yaml",
    title: `[Bug] ${report.title}`,
    component: report.component.join(","),
    "what-happened": describe(report),
    browsers: report.browsers.join(","),
    url: report.url,
    version: report.version,
    logs: report.logs,
  };
  const params = new URLSearchParams(
    Object.entries(fields).filter(([, value]) => value !== ""),
  );
  return `${NEW_ISSUE_URL}?${params}`;
};
