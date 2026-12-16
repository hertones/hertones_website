import { expect, test } from "bun:test";
import { nearestLoadedFrame } from "../src/lib/constructionFrames";

test("scrolling uses the closest available frame rather than staying on the initial image", () => {
  expect(nearestLoadedFrame(["start", null, "turn", null, "inside"], 3)).toBe(2);
  expect(nearestLoadedFrame(["start", null, "turn", null, "inside"], 4)).toBe(4);
  expect(nearestLoadedFrame([null, null, "turn"], 0)).toBe(2);
});

test("an animation with no decoded frames waits without drawing an invalid image", () => {
  expect(nearestLoadedFrame([null, null], 1)).toBeNull();
});