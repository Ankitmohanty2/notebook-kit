import { describe, expect, it } from "vitest";
import { flatten, formatJson, jsonStats, jsonToTypescript, minifyJson, parseJson, sortJsonKeys, unflatten } from "./json";

describe("json-formatter, json-validator, json-minifier", () => {
  it("formats with the chosen indentation", () => {
    expect(formatJson('{"b":1,"a":[1,2]}', { indent: "2", sortKeys: false, jsonLines: false })).toBe('{\n  "b": 1,\n  "a": [\n    1,\n    2\n  ]\n}');
    expect(formatJson('{"a":1}', { indent: "tab", sortKeys: false, jsonLines: false })).toBe('{\n\t"a": 1\n}');
  });
  it("sorts keys deeply when asked", () => {
    expect(formatJson('{"b":{"d":1,"c":2},"a":0}', { indent: "2", sortKeys: true, jsonLines: false }).replace(/\s/g, "")).toBe(
      '{"a":0,"b":{"c":2,"d":1}}',
    );
  });
  it("reports errors with line and column", () => {
    expect(() => parseJson('{\n  "a": 1,\n  "b": }')).toThrow("Line 3, column 8: Unexpected “}”");
    expect(() => parseJson('{"a": 1')).toThrow("Line 1, column 8: Expected “,” or “}”; unexpected end of input");
    expect(() => parseJson('{"a": 1,}')).toThrow(/Trailing comma/);
    expect(() => parseJson("{'a': 1}")).toThrow(/quoted/);
    expect(() => parseJson('["a" "b"]')).toThrow("Line 1, column 6: Expected “,” or “]”");
    expect(() => parseJson('{"a": 1} x')).toThrow(/after the end/);
    expect(() => parseJson("  ")).toThrow(/empty/);
  });
  it("handles JSON Lines", () => {
    expect(minifyJson('{ "a": 1 }\n\n[ 1, 2 ]', { jsonLines: true })).toBe('{"a":1}\n[1,2]');
    expect(() => minifyJson('{"a":1}\n{bad}', { jsonLines: true })).toThrow(/Line 2/);
  });
  it("minifies", () => {
    expect(minifyJson('{\n  "a" : [ 1 , 2 ]\n}')).toBe('{"a":[1,2]}');
  });
  it("reports structure stats", () => {
    expect(jsonStats(parseJson('{"a":{"b":[1,2]},"c":null}'))).toEqual({ type: "object", keys: 3, depth: 3, values: 6 });
  });
});

describe("json-sort-keys", () => {
  it("sorts nested objects but keeps array order", () => {
    expect(sortJsonKeys('{"z":[{"b":1,"a":2}],"y":1}', { indent: "2" }).replace(/\s/g, "")).toBe('{"y":1,"z":[{"a":2,"b":1}]}');
  });
});

describe("json-flatten and json-unflatten", () => {
  const nested = parseJson('{"user":{"name":"Ann","tags":["a","b"],"meta":{}},"ok":true}');
  it("flattens with dot or bracket array paths", () => {
    expect(flatten(nested, { separator: ".", arrayStyle: "dot" })).toEqual({
      "user.name": "Ann",
      "user.tags.0": "a",
      "user.tags.1": "b",
      "user.meta": {},
      ok: true,
    });
    expect(Object.keys(flatten(nested, { separator: ".", arrayStyle: "bracket" }))).toContain("user.tags[1]");
  });
  it("round-trips", () => {
    expect(unflatten(flatten(nested, { separator: ".", arrayStyle: "dot" }), { separator: "." })).toEqual(nested);
    expect(unflatten(flatten(nested, { separator: "/", arrayStyle: "bracket" }), { separator: "/" })).toEqual(nested);
  });
  it("rejects non-objects", () => {
    expect(() => unflatten([1], { separator: "." })).toThrow(/object/);
  });
});

describe("json-to-typescript", () => {
  it("infers nested interfaces, optional keys, unions and arrays", () => {
    const ts = jsonToTypescript(
      '{"id":1,"name":"Ann","email":null,"tags":["x"],"posts":[{"title":"A","draft":true},{"title":"B"}],"my-key":0}',
      { rootName: "user", useType: false, readonly: false },
    );
    expect(ts).toContain("export interface Post {\n  title: string;\n  draft?: boolean;\n}");
    expect(ts).toContain("export interface User {");
    expect(ts).toContain("  email: null;");
    expect(ts).toContain("  tags: string[];");
    expect(ts).toContain("  posts: Post[];");
    expect(ts).toContain('  "my-key": number;');
  });
  it("handles root arrays and mixed values", () => {
    const ts = jsonToTypescript('[1,"a",null]', { rootName: "Values", useType: true, readonly: true });
    expect(ts).toBe("export type Values = (number | string | null)[];");
  });
});
