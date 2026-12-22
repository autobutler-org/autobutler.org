import assert from "node:assert/strict";
import { test } from "node:test";

import { bugReportUrl, COMPONENT_OPTIONS } from "../utils/bugReport.ts";

const report = {
  title: "Upload stalls",
  component: ["Photos", "Files (Drive)"],
  whatHappened: "It stopped at 50%.",
  browsers: ["Firefox", "Safari"],
  url: "http://quark.local",
  version: "0.56.2",
  logs: "timeout",
};

const paramsOf = (value) => new URL(bugReportUrl(value)).searchParams;

test("every field on the support form reaches the quark bug form", () => {
  const params = paramsOf(report);
  assert.equal(params.get("template"), "bug.yaml");
  assert.equal(params.get("title"), "[Bug] Upload stalls");
  assert.equal(params.get("component"), "Photos,Files (Drive)");
  assert.equal(params.get("browsers"), "Firefox,Safari");
  assert.equal(params.get("url"), "http://quark.local");
  assert.equal(params.get("version"), "0.56.2");
  assert.equal(params.get("logs"), "timeout");
});

test("the description repeats the choices in case GitHub drops them", () => {
  assert.equal(
    paramsOf(report).get("what-happened"),
    "It stopped at 50%.\n\nComponent: Photos, Files (Drive)\n\nBrowser: Firefox, Safari",
  );
});

test("empty fields are left out of the URL", () => {
  const params = paramsOf({
    ...report,
    component: [],
    browsers: [],
    url: "",
    logs: "",
  });
  assert.deepEqual(
    [...params.keys()],
    ["template", "title", "what-happened", "version"],
  );
  assert.equal(params.get("what-happened"), "It stopped at 50%.");
});

test("the component list uses the quark bug form's names", () => {
  assert.deepEqual(COMPONENT_OPTIONS, [
    "N/A",
    "Photos",
    "Docs",
    "Books",
    "Files (Drive)",
    "General UI",
    "Backend",
  ]);
});
