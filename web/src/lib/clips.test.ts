import { test } from "node:test";
import assert from "node:assert/strict";
import { timecode } from "./clips.ts";

test("timecode rounds the whole duration, so a second never reads 60", () => {
  assert.equal(timecode(0), "0:00");
  assert.equal(timecode(59.6), "1:00");
  assert.equal(timecode(299.5), "5:00");
  assert.equal(timecode(61), "1:01");
});
