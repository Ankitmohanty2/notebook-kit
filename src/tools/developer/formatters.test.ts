import { describe, expect, it } from "vitest";
import {
  convertYamlJson,
  formatSql,
  formatXml,
  formatYaml,
  minifyCss,
  minifyHtml,
  minifySql,
  minifyXml,
  validateXml,
} from "./formatters";
import { prettierFormat } from "./prettier";

describe("sql-formatter", () => {
  it("formats and uppercases keywords", async () => {
    const out = await formatSql("select id, name from users where id = 1 order by name", {
      dialect: "sql",
      indent: 2,
      keywordCase: "upper",
    });
    expect(out).toBe("SELECT\n  id,\n  name\nFROM\n  users\nWHERE\n  id = 1\nORDER BY\n  name");
  });
});

describe("sql-minifier", () => {
  it("strips comments and whitespace but keeps strings", () => {
    const sql = "SELECT  a , 'two  spaces -- not a comment'\n-- comment\nFROM t /* block */ WHERE x >= 1;";
    expect(minifySql(sql)).toBe("SELECT a,'two  spaces -- not a comment' FROM t WHERE x>=1;");
  });
});

describe("yaml-formatter and yaml-json", () => {
  it("reformats YAML with sorted keys", () => {
    expect(formatYaml("b:   1\na:\n    - x\n    - y", { indent: 2, sortKeys: true })).toBe("a:\n  - x\n  - 'y'\nb: 1\n");
  });
  it("converts both ways, detecting the direction", () => {
    expect(convertYamlJson("name: Ann\ntags: [a, b]", { direction: "auto", indent: 2 })).toBe('{\n  "name": "Ann",\n  "tags": [\n    "a",\n    "b"\n  ]\n}');
    expect(convertYamlJson('{"name":"Ann","count":1}', { direction: "auto", indent: 2 })).toBe("name: Ann\ncount: 1\n");
    // "n" is a boolean in YAML 1.1, so it must stay quoted to round-trip.
    expect(convertYamlJson('{"n":1}', { direction: "json-to-yaml", indent: 2 })).toBe("'n': 1\n");
  });
  it("reports YAML errors with a position", () => {
    expect(() => formatYaml("a: [1, 2\nb: 3", { indent: 2, sortKeys: false })).toThrow(/Line \d+, column \d+/);
  });
});

describe("xml-formatter, xml-validator", () => {
  const xml = '<?xml version="1.0"?><root><item id="1">One</item><empty></empty><!-- note --><list><a/><b>x &amp; y</b></list></root>';
  it("indents nested elements", () => {
    expect(formatXml(xml, { indent: "  ", collapseEmpty: true })).toBe(
      [
        '<?xml version="1.0"?>',
        "<root>",
        '  <item id="1">One</item>',
        "  <empty/>",
        "  <!-- note -->",
        "  <list>",
        "    <a/>",
        "    <b>x &amp; y</b>",
        "  </list>",
        "</root>",
      ].join("\n"),
    );
  });
  it("minifies and drops comments", () => {
    expect(minifyXml("<a>\n  <b> hi </b>\n  <!-- x -->\n</a>")).toBe("<a><b>hi</b></a>");
  });
  it("validates structure", () => {
    expect(validateXml(xml)).toEqual({ elements: 6, depth: 3, root: "root" });
    expect(() => validateXml("<a><b></a>")).toThrow("Line 1, column 7: Expected </b> but found </a>");
    expect(() => validateXml("<a></a><b/>")).toThrow(/one root/);
    expect(() => validateXml("<a>")).toThrow(/never closed/);
    expect(() => validateXml('<a x="1" x="2"/>')).toThrow(/Duplicate attribute/);
    expect(() => validateXml("<a>fish & chips</a>")).toThrow(/Unescaped/);
    expect(() => validateXml("<a b=1/>")).toThrow(/Malformed attribute/);
  });
});

describe("css-minifier", () => {
  it("minifies without touching strings", () => {
    const css = `/* c */\n.a  >  .b ,\n.c {\n  color : red ;\n  margin: 0px 0.5em;\n  content: "  a ; b  ";\n}\n/*! keep */`;
    expect(minifyCss(css)).toBe('.a>.b,.c{color:red;margin:0 .5em;content:"  a ; b  "}/*! keep */');
  });
  it("keeps selectors with pseudo-classes intact", () => {
    expect(minifyCss("a:hover , a:focus-visible { color: blue }")).toBe("a:hover,a:focus-visible{color:blue}");
  });
});

describe("html-minifier", () => {
  it("collapses whitespace outside preformatted blocks", () => {
    const html = "<div>\n  <p>  Hello   <b>world</b> </p>\n  <!-- c -->\n  <pre>  keep\n   this </pre>\n</div>";
    expect(minifyHtml(html, { removeComments: true })).toBe("<div><p> Hello <b>world</b></p><pre>  keep\n   this </pre></div>");
  });
});

describe("css-formatter and html-formatter (prettier)", () => {
  it("formats CSS", async () => {
    expect(await prettierFormat("a{color:red;margin:0}", "css", { tabWidth: 2 })).toBe("a {\n  color: red;\n  margin: 0;\n}\n");
  });
  it("formats HTML", async () => {
    const out = await prettierFormat("<div><p>Hi</p></div>", "html", { tabWidth: 2 });
    expect(out).toBe("<div><p>Hi</p></div>\n");
  });
  it("reports syntax errors", async () => {
    await expect(prettierFormat("a { color: red", "css", { tabWidth: 2 })).rejects.toThrow(/CssSyntaxError|Unclosed/);
  });
});
