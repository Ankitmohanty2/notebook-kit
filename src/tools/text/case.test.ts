import { describe, expect, it } from "vitest";
import { CASES, splitWords, toCamel, toConstant, toDot, toKebab, toPascal, toPath, toSentence, toSnake, toTitle } from "./case";

describe("splitWords", () => {
  it("splits camelCase, acronyms, digits and separators", () => {
    expect(splitWords("parseHTTPResponse2xx")).toEqual(["parse", "HTTP", "Response2xx"]);
    expect(splitWords("hello_world-foo.bar/baz qux")).toEqual(["hello", "world", "foo", "bar", "baz", "qux"]);
    expect(splitWords("  ")).toEqual([]);
  });
  it("keeps non-ASCII letters", () => {
    expect(splitWords("crème brûlée")).toEqual(["crème", "brûlée"]);
  });
});

describe("identifier cases (camel-case, pascal-case, snake-case, kebab-case, constant-case, dot-case, path-case)", () => {
  const input = "Hello world, XML parser v2";
  it("converts", () => {
    expect(toCamel(input)).toBe("helloWorldXmlParserV2");
    expect(toPascal(input)).toBe("HelloWorldXmlParserV2");
    expect(toSnake(input)).toBe("hello_world_xml_parser_v2");
    expect(toKebab(input)).toBe("hello-world-xml-parser-v2");
    expect(toConstant(input)).toBe("HELLO_WORLD_XML_PARSER_V2");
    expect(toDot(input)).toBe("hello.world.xml.parser.v2");
    expect(toPath(input)).toBe("hello/world/xml/parser/v2");
  });
  it("round-trips between identifier styles", () => {
    expect(toSnake(toCamel("user account id"))).toBe("user_account_id");
    expect(toKebab("someHTTPServer")).toBe("some-http-server");
  });
  it("works line by line", () => {
    expect(toSnake("first line\nSecond Line")).toBe("first_line\nsecond_line");
  });
});

describe("title-case", () => {
  it("capitalises words but keeps minor words lowercase in the middle", () => {
    expect(toTitle("the lord of the rings")).toBe("The Lord of the Rings");
    expect(toTitle("what is it for")).toBe("What Is It For");
  });
  it("keeps punctuation and apostrophes", () => {
    expect(toTitle("it's a dog's life, isn't it?")).toBe("It's a Dog's Life, Isn't It?");
  });
});

describe("sentence-case", () => {
  it("capitalises sentence starts and the pronoun I", () => {
    expect(toSentence("HELLO THERE. i THINK so! yes? ok")).toBe("Hello there. I think so! Yes? Ok");
  });
});

describe("case-converter, uppercase, lowercase", () => {
  it("exposes every case", () => {
    expect(Object.keys(CASES)).toHaveLength(11);
    expect(CASES.upper.fn("abc")).toBe("ABC");
    expect(CASES.lower.fn("ÀBC")).toBe("àbc");
  });
});
