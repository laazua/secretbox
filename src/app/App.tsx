import { useEffect, useMemo, useState } from "react";
import { api } from "../lib/tauri";
import type { PasswordRecord, RecordInput, Space, VaultStatus } from "../types/vault";

const AUTO_LOCK_MS = 5 * 60 * 1000;
const emptyForm = (spaceId: string): RecordInput => ({ spaceId, title: "", username: "", password: "", url: "", notes: "", tags: [] });

function errMsg(e: unknown): string {
  if (typeof e === "string") return e;
  if (e && typeof e === "object" && "message" in e) return String((e as any).message);
  return "操作失败，请重试。";
}

function AuthShell({ title, description, children, footnote }: { title: string; description: React.ReactNode; children: React.ReactNode; footnote: React.ReactNode }) {
  return (
    <div className="auth-bg min-h-screen w-full flex items-center justify-center px-4 py-6 sm:px-6 sm:py-10">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="auth-grid absolute inset-0" />
        <div className="absolute -left-24 -top-28 h-[360px] w-[360px] rounded-full bg-[#0071e3]/15 blur-3xl" />
        <div className="absolute -bottom-36 -right-24 h-[420px] w-[420px] rounded-full bg-[#5856d6]/15 blur-3xl" />
        <div className="absolute left-1/2 top-1/2 h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70" />
        <div className="absolute left-1/2 top-1/2 h-[720px] w-[720px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#0071e3]/10" />
      </div>
      <main className="relative w-full max-w-[460px]">
        <div className="rounded-[30px] border border-white/75 bg-white/80 p-6 sm:p-8 shadow-[0_28px_80px_-32px_rgba(15,35,70,0.35),0_4px_16px_rgba(15,35,70,0.06)] backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0071e3] to-[#5856d6] shadow-[0_8px_20px_-6px_rgba(0,113,227,0.6)]">
              <svg viewBox="0 0 24 24" className="h-6 w-6 text-white" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3z" />
                <path d="M9.5 12.2l1.8 1.8 3.4-3.6" />
              </svg>
            </div>
            <div>
              <div className="text-[15px] font-semibold tracking-tight text-[#1d1d1f]">SecretBox</div>
              <div className="text-[11px] font-medium tracking-[0.16em] text-[#6e6e73]">LOCAL VAULT</div>
            </div>
          </div>
          <div className="mt-6 space-y-2">
            <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-[#1d1d1f]">{title}</h1>
            <p className="text-[14px] leading-6 text-[#6e6e73]">{description}</p>
          </div>
          <div className="mt-6 space-y-4">{children}</div>
          <div className="mt-6 border-t border-[#1d1d1f]/[0.07] pt-5">
            <p className="text-[12px] leading-5 text-[#86868b]">{footnote}</p>
          </div>
        </div>
      </main>
    </div>
  );
}

function AuthFieldIcon({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#86868b]">
      {children}
    </span>
  );
}

function AuthFeedback({ error, notice }: { error: string; notice: string }) {
  return (
    <>
      {error && <div role="alert" className="break-words rounded-xl border border-[#ffd8dd] bg-[#fff2f4] px-3.5 py-2.5 text-[13px] leading-5 text-[#d70015]">{error}</div>}
      {notice && <div role="status" aria-live="polite" className="break-words rounded-xl border border-[#d7f0df] bg-[#f0fbf4] px-3.5 py-2.5 text-[13px] leading-5 text-[#1f7a37]">{notice}</div>}
    </>
  );
}

function Drawer({ title, open, onClose, children, wide = false }: { title: string; open: boolean; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40" aria-modal="true" role="dialog">
      <button aria-label="关闭抽屉遮罩" className="absolute inset-0 bg-black/20 backdrop-blur-[2px]" onClick={onClose} />
      <div className={`absolute right-0 top-0 h-full ${wide ? "w-full max-w-[560px]" : "w-full max-w-[440px]"} bg-[#fbfbfd] border-l border-[#d2d2d7]/70 shadow-2xl flex flex-col`}>
        <div className="px-5 py-4 border-b border-[#e5e5ea] flex items-center justify-between gap-3">
          <h2 className="text-[17px] font-semibold text-[#1d1d1f]">{title}</h2>
          <button className="rounded-lg px-3 py-1.5 text-[13px] font-medium text-[#0071e3] hover:bg-[#eef4ff]" onClick={onClose}>关闭</button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

export default function App() {
  const [status, setStatus] = useState<VaultStatus | null>(null);
  const [master, setMaster] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [spaces, setSpaces] = useState<Space[]>([]);
  const [selectedSpaceId, setSelectedSpaceId] = useState("");
  const [records, setRecords] = useState<PasswordRecord[]>([]);
  const [form, setForm] = useState<RecordInput>(emptyForm(""));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [tagsText, setTagsText] = useState("");
  const [newSpaceName, setNewSpaceName] = useState("");
  const [spacesDrawerOpen, setSpacesDrawerOpen] = useState(false);
  const [recordDrawerOpen, setRecordDrawerOpen] = useState(false);

  async function refreshStatus() { const s = await api.getVaultStatus(); setStatus(s); return s; }

  async function loadSpaces(preferredId?: string) {
    const res = await api.listSpaces();
    setSpaces(res.spaces);
    const current = preferredId || selectedSpaceId;
    const next = res.spaces.find((s) => s.id === current)?.id || res.spaces.find((s) => s.isDefault)?.id || res.spaces[0]?.id || "";
    setSelectedSpaceId(next);
    return { spaces: res.spaces, selectedId: next };
  }

  async function loadRecords(spaceId: string, q?: string) {
    if (!spaceId) { setRecords([]); return; }
    const res = await api.listRecords(spaceId, q ?? query);
    setRecords(res.records);
  }

  useEffect(() => { refreshStatus().catch((e) => setError(errMsg(e))); }, []);

  useEffect(() => {
    if (!status?.unlocked) return;
    (async () => {
      try {
        const { selectedId } = await loadSpaces();
        if (selectedId) await loadRecords(selectedId, "");
      } catch (e) { setError(errMsg(e)); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load on unlock only
  }, [status?.unlocked]);

  function clearSensitiveUi(msg: string) {
    setRecords([]); setSpaces([]); setSelectedSpaceId(""); setRevealed({}); setEditingId(null); setForm(emptyForm("")); setTagsText(""); setQuery("");
    setSpacesDrawerOpen(false); setRecordDrawerOpen(false);
    setNotice(msg);
  }

  useEffect(() => {
    if (!status?.unlocked) return;
    let timer: number;
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(async () => {
        try { await api.lockVault(); } catch { /* ignore */ }
        clearSensitiveUi("已自动锁定（5 分钟无操作）。");
        refreshStatus().catch(() => { /* ignore */ });
      }, AUTO_LOCK_MS);
    };
    const events = ["mousemove", "keydown", "click", "input", "scroll"];
    events.forEach((ev) => window.addEventListener(ev, reset));
    reset();
    return () => { window.clearTimeout(timer); events.forEach((ev) => window.removeEventListener(ev, reset)); };
  }, [status?.unlocked]);

  useEffect(() => {
    if (!status?.unlocked) return;
    const onVis = async () => {
      if (document.visibilityState === "hidden") {
        try { await api.lockVault(); } catch { /* ignore */ }
        clearSensitiveUi("已锁定（窗口隐藏/会话锁定）。");
        refreshStatus().catch(() => { /* ignore */ });
      } else {
        try { const s = await api.getVaultStatus(); setStatus(s); if (!s.unlocked) clearSensitiveUi("密码库已锁定。"); } catch { /* ignore */ }
      }
    };
    const onFocus = async () => { try { const s = await api.getVaultStatus(); setStatus(s); if (!s.unlocked) clearSensitiveUi("密码库已锁定。"); } catch { /* ignore */ } };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onFocus);
    return () => { document.removeEventListener("visibilitychange", onVis); window.removeEventListener("focus", onFocus); };
  }, [status?.unlocked]);

  async function handleCreateVault() {
    if (busy) return;
    setError(""); setNotice("");
    try { setBusy(true); await api.createVault(master, confirm); setMaster(""); setConfirm(""); setNotice("密码库已创建并解锁。"); await refreshStatus(); }
    catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }
  async function handleUnlock() {
    if (busy) return;
    setError(""); setNotice("");
    try { setBusy(true); await api.unlockVault(master); setMaster(""); await refreshStatus(); }
    catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }
  async function handleLock() {
    setError(""); setNotice("");
    try { await api.lockVault(); } catch { /* ignore */ }
    clearSensitiveUi("密码库已锁定。");
    await refreshStatus();
  }

  async function handleSelectSpace(id: string) {
    setSelectedSpaceId(id); setQuery(""); setError(""); setNotice("");
    if (!editingId) setForm(emptyForm(id));
    try { await loadRecords(id, ""); } catch (e) { setError(errMsg(e)); }
  }

  async function handleCreateSpace() {
    const name = newSpaceName.trim();
    if (!name) { setError("空间名称不能为空。"); return; }
    setError(""); setNotice("");
    try {
      const res = await api.createSpace(name);
      setNewSpaceName("");
      const { selectedId } = await loadSpaces(res.space.id);
      setForm(emptyForm(res.space.id));
      if (selectedId) await loadRecords(selectedId, "");
      setNotice("空间已创建。");
    } catch (e) { setError(errMsg(e)); }
  }

  async function handleRenameSpace() {
    const space = spaces.find((s) => s.id === selectedSpaceId);
    if (!space) return;
    const name = window.prompt("重命名空间", space.name);
    if (name == null) return;
    setError(""); setNotice("");
    try { await api.renameSpace(space.id, name); await loadSpaces(space.id); setNotice("空间已重命名。"); }
    catch (e) { setError(errMsg(e)); }
  }

  async function handleDeleteSpace() {
    const space = spaces.find((s) => s.id === selectedSpaceId);
    if (!space) return;
    if (!window.confirm(`确认删除空间“${space.name}”？仅空空间可删除。`)) return;
    setError(""); setNotice("");
    try {
      await api.deleteSpace(space.id);
      const { selectedId } = await loadSpaces();
      if (selectedId) await loadRecords(selectedId, ""); else setRecords([]);
      setNotice("空间已删除。");
    } catch (e) { setError(errMsg(e)); }
  }

  function openNewRecord() {
    setEditingId(null);
    setForm(emptyForm(selectedSpaceId));
    setTagsText("");
    setError(""); setNotice("");
    setRecordDrawerOpen(true);
  }

  async function handleSave() {
    setError(""); setNotice("");
    const targetSpace = form.spaceId || selectedSpaceId;
    if (!targetSpace) { setError("请先选择空间。"); return; }
    const tags = tagsText.split(",").map(s=>s.trim()).filter(Boolean);
    const payload: RecordInput = { ...form, spaceId: targetSpace, tags };
    try {
      setBusy(true);
      if (editingId) await api.updateRecord(editingId, payload);
      else await api.createRecord(payload);
      setForm(emptyForm(selectedSpaceId)); setEditingId(null); setTagsText("");
      await loadSpaces(selectedSpaceId);
      await loadRecords(selectedSpaceId);
      setRecordDrawerOpen(false);
      setNotice("已保存。");
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("确认删除这条记录？")) return;
    setError(""); setNotice("");
    try { await api.deleteRecord(id); await loadSpaces(selectedSpaceId); await loadRecords(selectedSpaceId); setNotice("已删除。"); } catch (e) { setError(errMsg(e)); }
  }

  async function handleCopy(id: string) {
    setError(""); setNotice("");
    try { const r = await api.copyPassword(id); setNotice(`密码已复制，${r.clearAfterSeconds} 秒后自动清除（仅当剪贴板仍为本次复制内容）。`); }
    catch (e) { setError(errMsg(e)); }
  }

  function startEdit(r: PasswordRecord) {
    setEditingId(r.id);
    setForm({ spaceId: r.spaceId, title: r.title, username: r.username, password: r.password, url: r.url, notes: r.notes, tags: r.tags });
    setTagsText(r.tags.join(", "));
    setError(""); setNotice("");
    setRecordDrawerOpen(true);
  }

  const filteredHint = useMemo(() => query.trim() ? `搜索：${query}` : "当前空间记录", [query]);
  const selectedSpace = spaces.find((s) => s.id === selectedSpaceId);
  const inputCls = "mt-1.5 w-full rounded-xl border border-[#d2d2d7] bg-white px-3.5 py-2.5 text-[15px] text-[#1d1d1f] outline-none transition placeholder:text-[#86868b] focus:border-[#0071e3] focus:ring-4 focus:ring-[#0071e3]/10";
  const labelCls = "block text-[13px] font-medium text-[#424245]";
  const primaryBtn = "inline-flex items-center justify-center rounded-xl bg-[#0071e3] px-4 py-2.5 text-[14px] font-medium text-white transition hover:bg-[#0077ed] disabled:opacity-50 disabled:cursor-not-allowed";
  const secondaryBtn = "inline-flex items-center justify-center rounded-xl border border-[#d2d2d7] bg-white px-4 py-2.5 text-[14px] font-medium text-[#1d1d1f] transition hover:bg-[#f5f5f7]";
  const cardCls = "bg-white/90 backdrop-blur rounded-2xl border border-[#d2d2d7]/60 shadow-[0_1px_2px_rgba(0,0,0,0.04)]";

  const authInputCls = "auth-input";
  const authLabelCls = "block text-[13px] font-medium text-[#424245]";
  const authBtnCls = "inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0071e3] px-4 py-3 text-[15px] font-medium text-white shadow-[0_12px_24px_-12px_rgba(0,113,227,0.8)] transition hover:bg-[#0077ed] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#0071e3]/25 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none";
  const lockIcon = (
    <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );

  if (!status) {
    return (
      <AuthShell title="正在打开密码库" description="正在检查本地密码库状态，请稍候。" footnote="本应用离线运行，数据仅保存在本机。">
        <div className="flex items-center gap-3 rounded-2xl border border-[#d2d2d7]/70 bg-white/70 px-4 py-3 text-[13px] text-[#6e6e73]" role="status" aria-live="polite">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#0071e3]/25 border-t-[#0071e3]" aria-hidden="true" />
          加载中...
        </div>
      </AuthShell>
    );
  }

  if (!status.exists) {
    return (
      <AuthShell
        title="创建密码库"
        description={<>首次使用请设置主密码。主密码用于解锁本地密码库，<b className="font-semibold text-[#1d1d1f]">无法找回</b>，请妥善保管。</>}
        footnote="本应用离线运行，数据仅保存在本机。自动锁定：5 分钟无操作（固定）。"
      >
        <label className={authLabelCls} htmlFor="setup-master">主密码（至少 10 位）
          <div className="relative mt-1.5">
            <AuthFieldIcon>{lockIcon}</AuthFieldIcon>
            <input id="setup-master" className={authInputCls} type="password" value={master} onChange={e=>setMaster(e.target.value)} placeholder="输入主密码" disabled={busy} autoComplete="new-password" />
          </div>
        </label>
        <label className={authLabelCls} htmlFor="setup-confirm">确认主密码
          <div className="relative mt-1.5">
            <AuthFieldIcon>
              <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M20 6L9 17l-5-5" />
              </svg>
            </AuthFieldIcon>
            <input id="setup-confirm" className={authInputCls} type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="再次输入主密码" disabled={busy} autoComplete="new-password" />
          </div>
        </label>
        <AuthFeedback error={error} notice={notice} />
        <button disabled={busy} className={authBtnCls} onClick={handleCreateVault}>{busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" aria-hidden="true" />}创建密码库</button>
      </AuthShell>
    );
  }

  if (!status.unlocked) {
    return (
      <AuthShell
        title="解锁 SecretBox"
        description="输入主密码以访问本地密码库。"
        footnote="本地离线运行 · 数据仅保存在本机 · 自动锁定 5 分钟（固定）"
      >
        <label className={authLabelCls} htmlFor="unlock-master">主密码
          <div className="relative mt-1.5">
            <AuthFieldIcon>{lockIcon}</AuthFieldIcon>
            <input id="unlock-master" className={authInputCls} type="password" value={master} onChange={e=>setMaster(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleUnlock()} placeholder="输入主密码" disabled={busy} autoComplete="current-password" />
          </div>
        </label>
        <AuthFeedback error={error} notice={notice} />
        <button disabled={busy} className={authBtnCls} onClick={handleUnlock}>{busy && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" aria-hidden="true" />}解锁</button>
      </AuthShell>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-8 bg-[#f5f5f7]">
      <div className="max-w-5xl mx-auto space-y-5">
        <div className={`${cardCls} px-5 py-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between`}>
          <div>
            <div className="text-[12px] font-medium text-[#6e6e73] tracking-wide">SECRETBOX</div>
            <h1 className="text-[24px] font-semibold tracking-tight text-[#1d1d1f]">密码库</h1>
            <p className="text-[12px] text-[#86868b] mt-0.5">本地离线 · 自动锁定 5 分钟（固定） · {filteredHint}</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button className={secondaryBtn} onClick={() => { setError(""); setSpacesDrawerOpen(true); }}>空间：{selectedSpace?.name || "未选择"}</button>
            <button className={primaryBtn} onClick={openNewRecord}>新增记录</button>
            <button className={secondaryBtn} onClick={handleLock}>锁定</button>
          </div>
        </div>

        <div className={`${cardCls} p-4 flex flex-col gap-3 md:flex-row md:items-center`}>
          <input className="flex-1 rounded-xl border border-[#d2d2d7] bg-white px-3.5 py-2.5 text-[14px] outline-none transition placeholder:text-[#86868b] focus:border-[#0071e3] focus:ring-4 focus:ring-[#0071e3]/10" placeholder="搜索标题/用户名/网址/备注/标签" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&loadRecords(selectedSpaceId, e.currentTarget.value)} />
          <button className={secondaryBtn} onClick={()=>loadRecords(selectedSpaceId)}>搜索</button>
        </div>

        {error && <div className="text-[13px] text-[#d70015] bg-[#fff2f4] border border-[#ffd8dd] rounded-2xl px-4 py-3">{error}</div>}
        {notice && <div className="text-[13px] text-[#1f7a37] bg-[#f0fbf4] border border-[#d7f0df] rounded-2xl px-4 py-3">{notice}</div>}

        <div className={`${cardCls} p-5`}>
          <div className="flex items-center justify-between mb-4 gap-3">
            <div>
              <h2 className="text-[17px] font-semibold text-[#1d1d1f]">记录</h2>
              <p className="text-[12px] text-[#86868b] mt-0.5">{selectedSpace ? `空间：${selectedSpace.name}` : "未选择空间"}</p>
            </div>
            <span className="text-[12px] text-[#86868b]">{records.length} 条</span>
          </div>
          <div className="space-y-3">
            {records.length === 0 && <div className="rounded-xl border border-dashed border-[#d2d2d7] bg-[#fbfbfd] px-4 py-10 text-center text-[14px] text-[#6e6e73]">当前空间暂无记录</div>}
            {records.map((r) => (
              <div key={r.id} className="rounded-xl border border-[#e5e5ea] bg-[#fbfbfd] p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-[15px] text-[#1d1d1f] truncate">{r.title}</div>
                    <div className="text-[12px] text-[#6e6e73] mt-0.5 truncate">{r.username || "（无用户名）"}{r.url ? ` · ${r.url}` : ""}</div>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <button className="text-[12px] font-medium text-[#0071e3] hover:text-[#0077ed]" onClick={()=>startEdit(r)}>编辑</button>
                    <button className="text-[12px] font-medium text-[#d70015] hover:text-[#c00012]" onClick={()=>handleDelete(r.id)}>删除</button>
                  </div>
                </div>
                <div className="text-[13px] text-[#424245] flex items-center gap-2 flex-wrap">
                  <span className="text-[#6e6e73]">密码</span>
                  <span className="font-mono text-[13px] bg-white border border-[#e5e5ea] rounded-md px-2 py-0.5">{revealed[r.id] ? r.password : "••••••••"}</span>
                  <button className="text-[12px] font-medium text-[#0071e3] hover:text-[#0077ed]" onClick={()=>setRevealed({...revealed,[r.id]:!revealed[r.id]})}>{revealed[r.id]?"隐藏":"显示"}</button>
                  <button className="text-[12px] font-medium text-[#0071e3] hover:text-[#0077ed]" onClick={()=>handleCopy(r.id)}>复制</button>
                </div>
                {r.notes && <div className="text-[12px] text-[#6e6e73] leading-5">备注：{r.notes}</div>}
                {r.tags.length > 0 && <div className="flex gap-1.5 flex-wrap">{r.tags.map(t => <span key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-[#eef4ff] text-[#005bb5]">{t}</span>)}</div>}
              </div>
            ))}
          </div>
        </div>
      </div>

      <Drawer title="空间" open={spacesDrawerOpen} onClose={() => setSpacesDrawerOpen(false)}>
        <div className="space-y-4">
          <p className="text-[13px] text-[#6e6e73]">按项目/类型分开存储，记录仅显示在当前空间。</p>
          <div className="flex gap-2">
            <input className="min-w-0 flex-1 rounded-xl border border-[#d2d2d7] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#0071e3]" placeholder="新空间名称" value={newSpaceName} onChange={e=>setNewSpaceName(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleCreateSpace()} />
            <button className={secondaryBtn} onClick={handleCreateSpace}>新建</button>
          </div>
          <div className="space-y-2">
            {spaces.map((s) => (
              <button key={s.id} onClick={()=>handleSelectSpace(s.id)} className={`w-full text-left px-3 py-3 rounded-xl border transition ${s.id===selectedSpaceId ? "bg-[#0071e3] text-white border-[#0071e3]" : "bg-white text-[#1d1d1f] border-[#d2d2d7] hover:bg-[#f5f5f7]"}`}>
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium text-[14px]">{s.name}</span>
                  <span className={`text-[12px] ${s.id===selectedSpaceId?"text-white/80":"text-[#86868b]"}`}>{s.recordCount} 条</span>
                </div>
              </button>
            ))}
            {spaces.length === 0 && <div className="text-[13px] text-[#6e6e73]">暂无空间</div>}
          </div>
          <div className="flex gap-2 flex-wrap pt-2 border-t border-[#e5e5ea]">
            <button className={secondaryBtn} onClick={handleRenameSpace} disabled={!selectedSpace}>重命名当前空间</button>
            <button className={secondaryBtn} onClick={handleDeleteSpace} disabled={!selectedSpace}>删除当前空间</button>
          </div>
        </div>
      </Drawer>

      <Drawer title={editingId ? "编辑记录" : "新增记录"} open={recordDrawerOpen} onClose={() => { setRecordDrawerOpen(false); setEditingId(null); setForm(emptyForm(selectedSpaceId)); setTagsText(""); }} wide>
        <div className="space-y-4">
          <label className={labelCls}>所属空间
            <select className={inputCls} value={form.spaceId || selectedSpaceId} onChange={e=>setForm({...form, spaceId: e.target.value})}>
              {spaces.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </label>
          {(["title","username","password","url"] as const).map((k) => (
            <label key={k} className={labelCls}>
              {k === "title" ? "标题 *" : k === "username" ? "用户名" : k === "password" ? "密码 *" : "网址"}
              <input className={inputCls} type="text" value={(form as any)[k]} onChange={e=>setForm({...form,[k]:e.target.value})} placeholder={k==="url"?"https://":""} />
            </label>
          ))}
          <label className={labelCls}>备注
            <textarea className={`${inputCls} min-h-[96px] resize-y`} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="可选" />
          </label>
          <label className={labelCls}>标签（逗号分隔）
            <input className={inputCls} value={tagsText} onChange={e=>setTagsText(e.target.value)} placeholder="tag1, tag2" />
          </label>
          <div className="flex gap-2 pt-1">
            <button disabled={busy} className={primaryBtn} onClick={handleSave}>保存</button>
            <button className={secondaryBtn} onClick={()=>{ setRecordDrawerOpen(false); setEditingId(null); setForm(emptyForm(selectedSpaceId)); setTagsText(""); }}>取消</button>
          </div>
          <p className="text-[12px] leading-5 text-[#86868b]">密码在列表中默认隐藏；复制后 30 秒自动清除（仅当剪贴板内容未变化）。</p>
        </div>
      </Drawer>
    </div>
  );
}
