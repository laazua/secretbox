import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

const secret = "S3cret!value_J";
const master = "master-password-123";

const { invoke } = vi.hoisted(() => ({ invoke: vi.fn() }));
vi.mock("@tauri-apps/api/core", () => ({ invoke }));

import App from "../src/app/App";

describe("frontend storage safety", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    invoke.mockReset();
    invoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_vault_status") return { exists: true, unlocked: true, autoLockTimeoutSeconds: 300 };
      if (cmd === "list_spaces") return { spaces: [{ id: "s1", name: "默认空间", isDefault: true, createdAt: 0, updatedAt: 0, recordCount: 1 }] };
      if (cmd === "list_password_records") return { records: [{ id: "1", spaceId: "s1", title: "GitHub", username: "alice", password: secret, url: "https://github.com", notes: "n", tags: ["dev"], createdAt: 0, updatedAt: 0 }] };
      if (cmd === "copy_password_to_clipboard") return { copied: true, clearAfterSeconds: 30 };
      if (cmd === "lock_vault") return { locked: true };
      throw new Error("unexpected " + cmd);
    });
  });

  it("does not persist secrets to web storages during list/reveal/copy flows", async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());
    fireEvent.click(screen.getByText("显示"));
    await waitFor(() => expect(screen.getByText(secret)).toBeInTheDocument());
    fireEvent.click(screen.getByText("复制"));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("copy_password_to_clipboard", { input: { recordId: "1" } }));

    const dumps = [JSON.stringify(localStorage), JSON.stringify(sessionStorage)];
    for (const d of dumps) {
      expect(d).not.toContain(secret);
      expect(d).not.toContain(master);
    }
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
    const idb = (globalThis as any).indexedDB;
    if (idb?.databases) {
      const dbs = await idb.databases();
      expect(dbs.length).toBe(0);
    }
  });
});
