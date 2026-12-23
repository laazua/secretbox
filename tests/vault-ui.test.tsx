import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

const records = [{ id: "1", title: "GitHub", username: "alice", password: "S3cret!value", url: "", notes: "", tags: [], createdAt: 0, updatedAt: 0 }];

vi.mock("@tauri-apps/api/core", () => ({
  invoke: vi.fn(async (cmd: string) => {
    if (cmd === "get_vault_status") return { exists: true, unlocked: true, autoLockTimeoutSeconds: 300 };
    if (cmd === "list_password_records") return { records };
    throw new Error("unexpected");
  }),
}));

import App from "../src/app/App";

describe("vault UI", () => {
  it("masks password by default and reveals on action", async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());
    expect(screen.getByText("••••••••")).toBeInTheDocument();
    expect(screen.queryByText("S3cret!value")).not.toBeInTheDocument();
    screen.getByText("显示").click();
    await waitFor(() => expect(screen.getByText("S3cret!value")).toBeInTheDocument());
  });
});
