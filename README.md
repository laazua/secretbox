# SecretBox（MVP）

本地离线桌面密码管理器（Tauri 2 + React + Rust）。数据仅保存在本机，不依赖云同步/账号/网络服务。数据库 `secretbox.db` 保存在程序同目录（便携模式）。

## 当前状态

已完成核心后端与基础前端骨架（密码库初始化/解锁/锁定、加密记录 CRUD、搜索、复制）。**尚未完成全部任务与完整验收**，请以 `specs/001-local-vault-mvp/tasks.md` 为准。

## 安全说明（MVP）

- 主密码用于解锁密码库，**无法找回**。
- 自动锁定：**5 分钟无操作（固定）**；也可手动锁定；窗口关闭/退出会触发锁定（后端仍以锁定/过期检查兜底）。
- 密码默认隐藏，需主动显示；复制后 30 秒尝试清理剪贴板（仅当剪贴板仍是本次复制内容）。
- 本应用不提供云同步/备份恢复（MVP 延期，见 spec）。
- 若操作系统/设备已被恶意软件或同用户权限攻击者控制，本地应用无法提供绝对保护。

## 开发运行

前置：Node.js + pnpm、Rust stable（MSVC）、Tauri 2 Windows 构建依赖（WebView2）。

```bash
pnpm install
pnpm tauri dev
```

## 测试

```bash
cargo test --manifest-path src-tauri/Cargo.toml
pnpm test
```

## Windows 打包

```bash
pnpm tauri build

# 便携式打包
pnpm tauri build --target x86_64-pc-windows-gnu --no-bundle
```

默认目标：NSIS（见 `src-tauri/tauri.conf.json`）。
