import { describe, it, expect } from "vitest";
import { buildShareUrl, parseSharedQuery, MAX_QUERY_LENGTH } from "../src/share.js";

const ID = "dQw4w9WgXcQ";
const ORIGIN = "https://dibusian.vercel.app";

describe("buildShareUrl", () => {
  it("includes the video and the search", () => {
    expect(buildShareUrl(ORIGIN, ID, "best cars")).toBe(`${ORIGIN}/?yt=${ID}&q=best+cars`);
  });
  it("has only the video when there is no search", () => {
    for (const none of ["", "   ", undefined, null]) expect(buildShareUrl(ORIGIN, ID, none)).toBe(`${ORIGIN}/?yt=${ID}`);
  });
  it("collapses spaces in the search", () => {
    expect(buildShareUrl(ORIGIN, ID, "  best   cars \n")).toBe(`${ORIGIN}/?yt=${ID}&q=best+cars`);
  });
  it("encodes characters that would break a link", () => {
    const link = buildShareUrl(ORIGIN, ID, "a&b=c #1 ü");
    const url = new URL(link);
    expect(url.searchParams.get("q")).toBe("a&b=c #1 ü");
    expect(url.hash).toBe("");
    expect([...url.searchParams.keys()]).toEqual(["yt", "q"]);
  });
  it("leaves out a search that is too long but keeps the video", () => {
    expect(buildShareUrl(ORIGIN, ID, "a".repeat(MAX_QUERY_LENGTH + 1))).toBe(`${ORIGIN}/?yt=${ID}`);
    expect(new URL(buildShareUrl(ORIGIN, ID, "a".repeat(MAX_QUERY_LENGTH))).searchParams.get("q")).toHaveLength(100);
  });
  it("works with an origin that has a trailing slash or a local address", () => {
    expect(buildShareUrl(`${ORIGIN}/`, ID)).toBe(`${ORIGIN}/?yt=${ID}`);
    expect(buildShareUrl("http://localhost:8000", ID, "x")).toBe(`http://localhost:8000/?yt=${ID}&q=x`);
  });
  it("returns null for a bad id or origin", () => {
    for (const bad of ["", "short", "has bad chars!", null, undefined, 12345678901]) expect(buildShareUrl(ORIGIN, bad, "x")).toBeNull();
    expect(buildShareUrl("not a url", ID, "x")).toBeNull();
  });
});

describe("parseSharedQuery", () => {
  it("reads the search words", () => {
    expect(parseSharedQuery("?yt=dQw4w9WgXcQ&q=best+cars")).toBe("best cars");
    expect(parseSharedQuery("?q=best%20cars")).toBe("best cars");
  });
  it("lower-cases and collapses spaces, like the page's own searches", () => {
    expect(parseSharedQuery("?q=%20%20Best+++CARS%20")).toBe("best cars");
  });
  it("returns null when q is missing, empty or blank", () => {
    for (const none of ["", "?yt=dQw4w9WgXcQ", "?q=", "?q=+++", undefined, null]) expect(parseSharedQuery(none)).toBeNull();
  });
  it("returns null for a search longer than the limit", () => {
    expect(parseSharedQuery(`?q=${"a".repeat(101)}`)).toBeNull();
    expect(parseSharedQuery(`?q=${"a".repeat(100)}`)).toHaveLength(100);
  });
  it("round-trips with buildShareUrl", () => {
    const link = new URL(buildShareUrl(ORIGIN, ID, "tom & jerry"));
    expect(parseSharedQuery(link.search)).toBe("tom & jerry");
  });
});
