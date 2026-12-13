import { test } from "node:test";
import assert from "node:assert/strict";
import { parseJsonc, stripJsonc } from "./jsonc.mjs";

test("strips line and block comments", () => {
  assert.equal(stripJsonc('{ // c\n "a": 1 /* b */ }').replace(/\s+/g, ""), '{"a":1}');
});

test("keeps // inside a string literal", () => {
  const src = '{ "description": "see https://opencode.ai/docs" }';
  assert.equal(JSON.parse(stripJsonc(src)).description, "see https://opencode.ai/docs");
});

test("keeps braces inside a string literal", () => {
  const src = '{ "note": "a } b { c" }';
  assert.equal(JSON.parse(stripJsonc(src)).note, "a } b { c");
});

test("removes trailing commas before } and ]", () => {
  assert.deepEqual(parseJsonc('{ "a": [1, 2, ], }'), { a: [1, 2] });
});

test("throws on genuinely invalid json", () => {
  assert.throws(() => parseJsonc("{ nope "), SyntaxError);
});
