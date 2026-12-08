import { cleanup, fireEvent, render, screen as ui, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import LiveTVPage from "@/components/LiveTVPage";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          order: async () => ({ data: [], error: null }),
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
    }),
  },
}));

const originalFullscreen = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "requestFullscreen");
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (originalFullscreen) Object.defineProperty(HTMLElement.prototype, "requestFullscreen", originalFullscreen);
  else Reflect.deleteProperty(HTMLElement.prototype, "requestFullscreen");
});

describe("Live landscape controls", () => {
  it("requests native landscape after fullscreen and releases orientation on exit", async () => {
    const requestFullscreen = vi.fn().mockResolvedValue(undefined);
    const lock = vi.fn().mockResolvedValue(undefined);
    const unlock = vi.fn();
    vi.stubGlobal("screen", { orientation: { lock, unlock } });
    Object.defineProperty(HTMLElement.prototype, "requestFullscreen", { configurable: true, value: requestFullscreen });
    render(<LiveTVPage />);
    fireEvent.click(await ui.findByRole("button", { name: "Mode paysage" }));
    await waitFor(() => expect(lock).toHaveBeenCalledWith("landscape"));
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
    fireEvent.click(ui.getByRole("button", { name: "Quitter le mode paysage" }));
    expect(unlock).toHaveBeenCalled();
    expect(ui.getByRole("button", { name: "Mode paysage" })).toBeEnabled();
  });

  it("keeps landscape and exit controls usable when native fullscreen is rejected", async () => {
    vi.stubGlobal("screen", { orientation: undefined });
    Object.defineProperty(HTMLElement.prototype, "requestFullscreen", { configurable: true, value: vi.fn().mockRejectedValue(new Error("Unsupported")) });
    render(<LiveTVPage />);
    fireEvent.click(await ui.findByRole("button", { name: "Mode paysage" }));
    fireEvent.click(await ui.findByRole("button", { name: "Quitter le plein écran" }));
    expect(ui.getByRole("button", { name: "Mode paysage" })).toBeEnabled();
  });
});