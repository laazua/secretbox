import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";

type Space = { id: string; name: string; isDefault: boolean; createdAt: number; updatedAt: number; recordCount: number };
type RecordRow = { id: string; spaceId: string; title: string; username: string; password: string; url: string; notes: string; tags: string[]; createdAt: number; updatedAt: number };

const { invoke, state } = vi.hoisted(() => ({
  invoke: vi.fn(),
  state: { unlocked: true, spaces: [] as Space[], records: {} as Record<string, RecordRow[]> },
}));
vi.mock("@tauri-apps/api/core", () => ({ invoke }));

import App from "../src/app/App";

function record(id: string, spaceId: string, title: string): RecordRow {
  return { id, spaceId, title, username: "alice", password: "S3cret!value", url: "", notes: "", tags: [], createdAt: 0, updatedAt: 0 };
}

describe("dashboard space dropdown & polish", () => {
  beforeEach(() => {
    state.unlocked = true;
    state.spaces = [
      { id: "s1", name: "默认空间", isDefault: true, createdAt: 0, updatedAt: 0, recordCount: 2 },
      { id: "s2", name: "工作", isDefault: false, createdAt: 0, updatedAt: 0, recordCount: 1 },
    ];
    state.records = {
      s1: [record("r1", "s1", "GitHub")],
      s2: [record("r2", "s2", "Bank")],
    };
    invoke.mockReset();
    invoke.mockImplementation(async (cmd: string, args?: any) => {
      if (cmd === "get_vault_status") return { exists: true, unlocked: state.unlocked, autoLockTimeoutSeconds: 300 };
      if (cmd === "list_spaces") return { spaces: state.spaces };
      if (cmd === "list_password_records") return { records: state.records[args.input.spaceId] ?? [] };
      if (cmd === "create_space") {
        const name = args.input.name;
        const space: Space = { id: "s3", name, isDefault: false, createdAt: 0, updatedAt: 0, recordCount: 0 };
        state.spaces = [...state.spaces, space];
        state.records.s3 = [];
        return { space };
      }
      if (cmd === "rename_space") {
        const target = state.spaces.find((s) => s.id === args.input.id);
        if (target) target.name = args.input.name;
        return { space: target };
      }
      if (cmd === "delete_space") {
        state.spaces = state.spaces.filter((s) => s.id !== args.input.id);
        return { deleted: true };
      }
      if (cmd === "lock_vault") { state.unlocked = false; return { locked: true }; }
      if (cmd === "unlock_vault") { state.unlocked = true; return { unlocked: true }; }
      if (cmd === "copy_password_to_clipboard") return { copied: true, clearAfterSeconds: 30 };
      throw new Error("unexpected " + cmd);
    });
  });

  it("lists spaces with counts in main-page dropdown and switches active space", async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());
    const select = screen.getByRole("combobox", { name: "选择空间" });
    expect(select).toHaveValue("s1");
    expect(screen.getByRole("option", { name: "默认空间（2 条）" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "工作（1 条）" })).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("搜索标题/用户名/网址/备注/标签"), { target: { value: "abc" } });
    fireEvent.change(select, { target: { value: "s2" } });
    await waitFor(() => expect(screen.getByText("Bank")).toBeInTheDocument());
    expect(screen.queryByText("GitHub")).not.toBeInTheDocument();
    expect(select).toHaveValue("s2");
    expect(screen.getByPlaceholderText("搜索标题/用户名/网址/备注/标签")).toHaveValue("");
    expect(invoke).toHaveBeenCalledWith("list_password_records", { input: { spaceId: "s2", query: "" } });
  });

  it("spaces drawer has no space selection controls", async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "管理空间" }));
    const heading = await screen.findByRole("heading", { name: "空间管理" });
    expect(heading).toBeInTheDocument();
    expect(screen.getByPlaceholderText("新空间名称")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "重命名空间 默认空间" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "删除空间 工作" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^默认空间/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^工作/ })).not.toBeInTheDocument();
  });

  it("creates, renames, and deletes spaces from management drawer updating dropdown", async () => {
    const promptSpy = vi.spyOn(window, "prompt").mockReturnValue("工作改名");
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<App />);
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "管理空间" }));
    await screen.findByRole("heading", { name: "空间管理" });

    fireEvent.change(screen.getByPlaceholderText("新空间名称"), { target: { value: "项目A" } });
    fireEvent.click(screen.getByRole("button", { name: "新建" }));
    await waitFor(() => expect(screen.getByRole("option", { name: "项目A（0 条）" })).toBeInTheDocument());
    fireEvent.change(screen.getByRole("combobox", { name: "选择空间" }), { target: { value: "s1" } });
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "重命名空间 工作" }));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("rename_space", { input: { id: "s2", name: "工作改名" } }));
    await waitFor(() => expect(screen.getByRole("option", { name: "工作改名（1 条）" })).toBeInTheDocument());

    fireEvent.click(screen.getByRole("button", { name: "删除空间 默认空间" }));
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("delete_space", { input: { id: "s1" } }));
    await waitFor(() => expect(screen.getByRole("combobox", { name: "选择空间" })).toHaveValue("s2"));
    await waitFor(() => expect(screen.getByText("Bank")).toBeInTheDocument());
    promptSpy.mockRestore();
    confirmSpy.mockRestore();
  });

  it("clears dropdown state on lock and restores after unlock", async () => {
    render(<App />);
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "锁定" }));
    await waitFor(() => expect(screen.getByText("解锁 SecretBox")).toBeInTheDocument());
    expect(screen.queryByRole("combobox", { name: "选择空间" })).not.toBeInTheDocument();
    expect(screen.queryByText("GitHub")).not.toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("主密码"), { target: { value: "correct-master-pass-1" } });
    fireEvent.click(screen.getByRole("button", { name: "解锁" }));
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());
    expect(screen.getByRole("combobox", { name: "选择空间" })).toHaveValue("s1");
  });

  it("shows polished empty state with add-record action", async () => {
    state.records.s1 = [];
    render(<App />);
    await waitFor(() => expect(screen.getByText("当前空间暂无记录")).toBeInTheDocument());
    const addButtons = screen.getAllByRole("button", { name: "新增记录" });
    expect(addButtons.length).toBe(2);
    fireEvent.click(addButtons[addButtons.length - 1]);
    await waitFor(() => expect(screen.getByRole("button", { name: "保存" })).toBeInTheDocument());
  });

  it("shows error feedback when space deletion fails", async () => {
    const confirmSpy = vi.spyOn(window, "confirm").mockReturnValue(true);
    invoke.mockImplementation(async (cmd: string, args?: any) => {
      if (cmd === "get_vault_status") return { exists: true, unlocked: state.unlocked, autoLockTimeoutSeconds: 300 };
      if (cmd === "list_spaces") return { spaces: state.spaces };
      if (cmd === "list_password_records") return { records: state.records[args.input.spaceId] ?? [] };
      if (cmd === "delete_space") throw new Error("空间非空，无法删除");
      throw new Error("unexpected " + cmd);
    });
    render(<App />);
    await waitFor(() => expect(screen.getByText("GitHub")).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "管理空间" }));
    await screen.findByRole("heading", { name: "空间管理" });
    fireEvent.click(screen.getByRole("button", { name: "删除空间 工作" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("空间非空，无法删除");
    confirmSpy.mockRestore();
  });
});
