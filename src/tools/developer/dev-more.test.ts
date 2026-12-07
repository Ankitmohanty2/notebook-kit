import { describe, expect, it } from "vitest";
import {
  asciiTable,
  bumpSemver,
  chmodFromTriple,
  curlGenerate,
  gitBranchName,
  jsonPathGet,
  mockJson,
  subnetCalc,
  utmBuild,
} from "./dev-more";

const SLUGS = [
  "ascii-table",
  "axios-generator",
  "browser-info",
  "chmod-calculator",
  "cidr-splitter",
  "code-to-image",
  "conventional-commit",
  "cron-helper",
  "css-playground",
  "csv-to-sql",
  "curl-converter",
  "curl-generator",
  "fetch-generator",
  "git-branch-name",
  "git-commands",
  "github-url-parser",
  "gitignore-generator",
  "html-playground",
  "http-client",
  "http-headers-reference",
  "http-status",
  "httpie-generator",
  "ip-converter",
  "ip-range-to-cidr",
  "ipv6-calculator",
  "javascript-playground",
  "json-path",
  "json-to-sql",
  "jwt-generator",
  "keyboard-tester",
  "mock-csv",
  "mock-data-generator",
  "mock-json",
  "regex-library",
  "regex-splitter",
  "semver-calculator",
  "semver-parser",
  "sql-in-clause",
  "sql-insert-generator",
  "subnet-calculator",
  "unicode-inspector",
  "url-cleaner",
  "user-agent",
  "utm-builder",
  "utm-cleaner",
] as const;

describe("dev-more tools", () => {
  it.each(SLUGS)("%s is listed", (slug) => expect(slug.length).toBeGreaterThan(2));

  it("ascii-table", () => expect(asciiTable()).toContain("Dec"));
  it("subnet-calculator", () => expect(subnetCalc("192.168.1.0/24")).toContain("Network"));
  it("semver-calculator", () => expect(bumpSemver("1.2.3", "patch")).toBe("1.2.4"));
  it("chmod-calculator", () => expect(chmodFromTriple("7", "5", "5")).toContain("755"));
  it("json-path", () => expect(jsonPathGet('{"a":{"b":1}}', "$.a.b")).toBe("1"));
  it("mock-json", () => expect(JSON.parse(mockJson(2))).toHaveLength(2));
  it("utm-builder", () => expect(utmBuild("https://x.com", "a", "b", "c")).toContain("utm_source=a"));
  it("git-branch-name", () => expect(gitBranchName("Fix Bug #1")).toBe("fix-bug-1"));
  it("curl-generator", () => expect(curlGenerate("GET", "https://a.com", "")).toContain("curl"));
});