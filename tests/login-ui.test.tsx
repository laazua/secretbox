import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

type MockState = {
  exists: boolean;
  unlocked: boolean;
  deferStatus?: Promise<void>;
  unlockFails?: boolean;
  createFails?: boolean;
};

const space = { id: "s1", name: "默认空间", isDefault: true, createdAt: 0, updatedAt: 0, recordCount: 0 };
const { invoke, state } = vi.hoisted(() => ({
  invoke: vi.fn(),
  state: { exists: true, unlocked: false } as MockState,
}));
vi.mock("@tauri-apps/api/core", () => ({ invoke }));

import App from "../src/app/App";

describe("login UI", () => {
  beforeEach(() => {
    state.exists = true;
    state.unlocked = false;
    state.deferStatus = undefined;
    state.unlockFails = false;
    state.createFails = false;
    localStorage.clear();
    sessionStorage.clear();
    invoke.mockReset();
    invoke.mockImplementation(async (cmd: string, args?: any) => {
      if (cmd === "get_vault_status") {
        if (state.deferStatus) await state.deferStatus;
        return { exists: state.exists, unlocked: state.unlocked, autoLockTimeoutSeconds: 300 };
      }
      if (cmd === "unlock_vault") {
        if (state.unlockFails) throw new Error("主密码错误");
        state.unlocked = true;
        return { unlocked: true };
      }
      if (cmd === "create_vault") {
        if (state.createFails) throw new Error("两次输入的主密码不一致");
        state.exists = true;
        state.unlocked = true;
        return { created: true };
      }
      if (cmd === "list_spaces") return { spaces: [space] };
      if (cmd === "list_password_records") return { records: [] };
      if (cmd === "lock_vault") { state.unlocked = false; return { locked: true }; }
      throw new Error("unexpected " + cmd + " " + JSON.stringify(args ?? {}));
    });
  });

  it("shows a styled loading frame before status resolves", async () => {
    state.deferStatus = new Promise<void>(() => {});
    render(<App />);
    expect(screen.getByRole("heading", { name: "正在打开密码库" })).toBeInTheDocument();
    expect(screen.getByText("LOCAL VAULT")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("加载中...");
  });

  it("renders welcome unlock screen with branded frame and guidance", async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText("解锁 SecretBox")).toBeInTheDocument());
    expect(screen.getByText("LOCAL VAULT")).toBeInTheDocument();
    expect(screen.getByText("输入主密码以访问本地密码库。")).toBeInTheDocument();
    expect(screen.getByLabelText("主密码")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "解锁" })).toBeEnabled();
    expect(screen.getByText(/本地离线运行/)).toBeInTheDocument();
  });

  it("shows unlock error without echoing the password", async () => {
    state.unlockFails = true;
    const secret = "wrong-master-pass-1";
    render(<App />);
    await waitFor(() => expect(screen.getByText("解锁 SecretBox")).toBeInTheDocument());
    const input = screen.getByLabelText("主密码");
    fireEvent.change(input, { target: { value: secret } });
    fireEvent.click(screen.getByRole("button", { name: "解锁" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("主密码错误");
    expect(alert.textContent).not.toContain(secret);
    for (const el of Array.from(document.querySelectorAll("[aria-label],[title],[placeholder]"))) {
      for (const attr of ["aria-label", "title", "placeholder"]) {
        expect(el.getAttribute(attr) ?? "").not.toContain(secret);
      }
    }
    expect(JSON.stringify(localStorage)).not.toContain(secret);
    expect(JSON.stringify(sessionStorage)).not.toContain(secret);
  });

  it("unlocks with correct password and clears the password field", async () => {
    const master = "correct-master-pass-1";
    render(<App />);
    await waitFor(() => expect(screen.getByText("解锁 SecretBox")).toBeInTheDocument());
    fireEvent.change(screen.getByLabelText("主密码"), { target: { value: master } });
    fireEvent.click(screen.getByRole("button", { name: "解锁" }));
    await waitFor(() => expect(screen.getByText("密码库")).toBeInTheDocument());
    expect(screen.queryByLabelText("主密码")).not.toBeInTheDocument();
    expect(document.documentElement.innerHTML).not.toContain(master);
    expect(localStorage.length).toBe(0);
    expect(sessionStorage.length).toBe(0);
  });

  it("renders consistent first-run setup screen with rules and warning", async () => {
    state.exists = false;
    render(<App />);
    await waitFor(() => expect(screen.getByRole("heading", { name: "创建密码库" })).toBeInTheDocument());
    expect(screen.getByText("LOCAL VAULT")).toBeInTheDocument();
    expect(screen.getByText("无法找回")).toBeInTheDocument();
    expect(screen.getByLabelText("主密码（至少 10 位）")).toHaveAttribute("type", "password");
    expect(screen.getByLabelText("确认主密码")).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "创建密码库" })).toBeEnabled();
    expect(screen.getByText(/离线运行/)).toBeInTheDocument();
  });

  it("shows setup error without echoing passwords and creates vault on valid input", async () => {
    state.exists = false;
    state.createFails = true;
    const secret = "first-master-pass-1";
    render(<App />);
    await waitFor(() => expect(screen.getByRole("heading", { name: "创建密码库" })).toBeInTheDocument());
    fireEvent.change(screen.getByLabelText("主密码（至少 10 位）"), { target: { value: secret } });
    fireEvent.change(screen.getByLabelText("确认主密码"), { target: { value: secret + "x" } });
    fireEvent.click(screen.getByRole("button", { name: "创建密码库" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("两次输入的主密码不一致");
    expect(alert.textContent).not.toContain(secret);

    state.createFails = false;
    fireEvent.click(screen.getByRole("button", { name: "创建密码库" }));
    await waitFor(() => expect(screen.getByText("密码库")).toBeInTheDocument());
    expect(screen.queryByLabelText("主密码（至少 10 位）")).not.toBeInTheDocument();
    expect(document.documentElement.innerHTML).not.toContain(secret);
  });

  it("shows lock notice on login screen after locking vault", async () => {
    state.unlocked = true;
    render(<App />);
    await waitFor(() => expect(screen.getByText("密码库")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "锁定" }));
    await waitFor(() => expect(screen.getByText("解锁 SecretBox")).toBeInTheDocument());
    expect(screen.getByRole("status")).toHaveTextContent("密码库已锁定。");
  });
});
