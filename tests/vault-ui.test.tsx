import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

const space = { id: "s1", name: "默认空间", isDefault: true, createdAt: 0, updatedAt: 0, recordCount: 1 };
const records = [{ id: "1", spaceId: "s1", title: "GitHub", username: "alice", password: "S3cret!value", url: "", notes: "", tags: [], createdAt: 0, updatedAt: 0 }];
const { invoke, state } = vi.hoisted(() => ({ invoke: vi.fn(), state: { unlocked: true } }));
vi.mock("@tauri-apps/api/core", () => ({ invoke }));

import App from "../src/app/App";

describe("vault UI", () => {
  beforeEach(() => {
    state.unlocked = true;
    invoke.mockReset();
    invoke.mockImplementation(async (cmd: string) => {
      if (cmd === "get_vault_status") return { exists: true, unlocked: state.unlocked, autoLockTimeoutSeconds: 300 };
      if (cmd === "list_spaces") return { spaces: [space] };
      if (cmd === "list_password_records") return { records };
      if (cmd === "lock_vault") { state.unlocked = false; return { locked: true }; }
      throw new Error("unexpected " + cmd);
    });
  });

  it("masks password by default and reveals on action", async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());
    expect(screen.getByText("••••••••")).toBeInTheDocument();
    expect(screen.queryByText("S3cret!value")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("显示"));
    await waitFor(() => expect(screen.getByText("S3cret!value")).toBeInTheDocument());
  });

  it("clears sensitive UI on manual lock", async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());
    fireEvent.click(screen.getByText("显示"));
    await waitFor(() => expect(screen.getByText("S3cret!value")).toBeInTheDocument());
    fireEvent.click(screen.getByText("锁定"));
    await waitFor(() => expect(screen.getByText("解锁 SecretBox")).toBeInTheDocument());
    expect(screen.queryByText("GitHub")).not.toBeInTheDocument();
    expect(screen.queryByText("S3cret!value")).not.toBeInTheDocument();
    expect(screen.queryByText("alice")).not.toBeInTheDocument();
  });

  it("opens spaces management drawer from trigger", async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());
    expect(screen.queryByPlaceholderText("新空间名称")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "选择空间" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "管理空间" }));
    await waitFor(() => expect(screen.getByPlaceholderText("新空间名称")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "重命名空间 默认空间" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "删除空间 默认空间" })).toBeInTheDocument();
  });

  it("opens record drawer for new and edit", async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "新增记录" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "保存" })).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "取消" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "保存" })).not.toBeInTheDocument());

    fireEvent.click(screen.getByText("编辑"));
    await waitFor(() => expect(screen.getByDisplayValue("GitHub")).toBeInTheDocument());
    expect(screen.getByRole("button", { name: "保存" })).toBeInTheDocument();
  });
});
