import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(async (cmd: string) => {
    if (cmd === "get_vault_status") return { exists: false, unlocked: false, autoLockTimeoutSeconds: 300 };
    throw new Error("unexpected");
  }),
}));

import App from "../src/app/App";

describe("frontend storage safety", () => {
  it("does not persist secrets to web storages on initial render", async () => {
    localStorage.clear();
    sessionStorage.clear();
    render(<App />);
    await waitFor(() => expect(screen.getByText("SecretBox")).toBeInTheDocument());
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });
});
