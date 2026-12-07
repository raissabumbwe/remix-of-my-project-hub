import { describe, expect, it } from "vitest";
import { selectLiveSource, facebookPlayerUrl } from "@/lib/live-playback";

describe("Live playback", () => {
  const live = { id: "live", title: "Direct", facebook_url: "https://www.facebook.com/watch/?v=123", is_active: true };
  it("replaces standby with an active live", () => {
    expect(selectLiveSource([live])).toEqual(live);
  });
  it("returns to standby when the live is deactivated", () => {
    expect(selectLiveSource([{ ...live, is_active: false }], "live")).toBeNull();
  });
  it("does not embed arbitrary external sites", () => {
    expect(facebookPlayerUrl("https://facebook.com.attacker.test/live", true)).toBeNull();
  });
});