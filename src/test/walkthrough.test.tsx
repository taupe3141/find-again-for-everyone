import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Walkthrough } from "@/components/okaeri/Walkthrough";

const { navigate, updateSettings } = vi.hoisted(() => ({
  navigate: vi.fn(),
  updateSettings: vi.fn(),
}));

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));
vi.mock("@/lib/app-state", () => ({
  useApp: () => ({
    hydrated: true,
    settings: { guideSeen: false },
    updateSettings,
    ts: (key: string) => key,
  }),
  Tx: ({ k }: { k: string }) => k,
}));
vi.mock("@/components/okaeri/DisplayControls", () => ({
  LangPicker: () => null,
  SizePicker: () => null,
  FuriganaToggle: () => null,
}));

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("Guide exit navigation", () => {
  it("returns to home on completion and records the guide as seen", () => {
    render(<Walkthrough />);
    for (let step = 0; step < 3; step++) {
      fireEvent.click(screen.getByRole("button", { name: "wt_next" }));
      expect(navigate).not.toHaveBeenCalled();
    }
    fireEvent.click(screen.getByRole("button", { name: "wt_start" }));
    expect(updateSettings).toHaveBeenCalledWith({ guideSeen: true });
    expect(navigate).toHaveBeenCalledExactlyOnceWith({ to: "/" });
  });

  it("returns to home when skipped", () => {
    render(<Walkthrough />);
    fireEvent.click(screen.getByRole("button", { name: "wt_skip" }));
    expect(updateSettings).toHaveBeenCalledWith({ guideSeen: true });
    expect(navigate).toHaveBeenCalledExactlyOnceWith({ to: "/" });
  });
});