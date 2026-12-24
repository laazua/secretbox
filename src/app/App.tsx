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

function CollapseToggle({ open, onClick, controls }: { open: boolean; onClick: () => void; controls: string }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={controls}
      onClick={onClick}
      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#0071e3] hover:bg-[#eef4ff]"
    >
      {open ? "收起" : "展开"}
      <span aria-hidden="true">{open ? "▴" : "▾"}</span>
    </button>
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
  const [spacesOpen, setSpacesOpen] = useState(true);
  const [editorOpen, setEditorOpen] = useState(true);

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
    setSpacesOpen(true); setEditorOpen(true);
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
    setError(""); setNotice("");
    try { setBusy(true); await api.createVault(master, confirm); setMaster(""); setConfirm(""); setNotice("密码库已创建并解锁。"); await refreshStatus(); }
    catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }
  async function handleUnlock() {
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
    setEditorOpen(true);
    setForm({ spaceId: r.spaceId, title: r.title, username: r.username, password: r.password, url: r.url, notes: r.notes, tags: r.tags });
    setTagsText(r.tags.join(", "));
  }

  const filteredHint = useMemo(() => query.trim() ? `搜索：${query}` : "当前空间记录", [query]);
  const selectedSpace = spaces.find((s) => s.id === selectedSpaceId);
  const inputCls = "mt-1.5 w-full rounded-xl border border-[#d2d2d7] bg-white px-3.5 py-2.5 text-[15px] text-[#1d1d1f] outline-none transition placeholder:text-[#86868b] focus:border-[#0071e3] focus:ring-4 focus:ring-[#0071e3]/10";
  const labelCls = "block text-[13px] font-medium text-[#424245]";
  const primaryBtn = "inline-flex items-center justify-center rounded-xl bg-[#0071e3] px-4 py-2.5 text-[14px] font-medium text-white transition hover:bg-[#0077ed] disabled:opacity-50 disabled:cursor-not-allowed";
  const secondaryBtn = "inline-flex items-center justify-center rounded-xl border border-[#d2d2d7] bg-white px-4 py-2.5 text-[14px] font-medium text-[#1d1d1f] transition hover:bg-[#f5f5f7]";
  const cardCls = "bg-white/90 backdrop-blur rounded-2xl border border-[#d2d2d7]/60 shadow-[0_1px_2px_rgba(0,0,0,0.04)]";

  if (!status) return <div className="min-h-screen flex items-center justify-center text-[#6e6e73] text-[15px]">加载中...</div>;

  if (!status.exists) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#f5f5f7]">
        <div className={`w-full max-w-[480px] ${cardCls} p-8 space-y-5`}>
          <div className="space-y-1.5">
            <div className="text-[13px] font-medium text-[#6e6e73]">SecretBox</div>
            <h1 className="text-[28px] font-semibold tracking-tight text-[#1d1d1f]">创建密码库</h1>
            <p className="text-[14px] leading-6 text-[#6e6e73]">首次使用请设置主密码。主密码用于解锁本地密码库，<b className="text-[#1d1d1f]">无法找回</b>，请妥善保管。</p>
          </div>
          <label className={labelCls}>主密码（至少 10 位）
            <input className={inputCls} type="password" value={master} onChange={e=>setMaster(e.target.value)} placeholder="输入主密码" />
          </label>
          <label className={labelCls}>确认主密码
            <input className={inputCls} type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="再次输入主密码" />
          </label>
          {error && <div className="text-[13px] text-[#d70015] bg-[#fff2f4] border border-[#ffd8dd] rounded-xl px-3.5 py-2.5">{error}</div>}
          {notice && <div className="text-[13px] text-[#1f7a37] bg-[#f0fbf4] border border-[#d7f0df] rounded-xl px-3.5 py-2.5">{notice}</div>}
          <button disabled={busy} className={`${primaryBtn} w-full`} onClick={handleCreateVault}>创建密码库</button>
          <p className="text-[12px] leading-5 text-[#86868b] text-center">本应用离线运行，数据仅保存在本机。自动锁定：5 分钟无操作（固定）。</p>
        </div>
      </div>
    );
  }

  if (!status.unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#f5f5f7]">
        <div className={`w-full max-w-[420px] ${cardCls} p-8 space-y-5`}>
          <div className="space-y-1.5">
            <div className="text-[13px] font-medium text-[#6e6e73]">SecretBox</div>
            <h1 className="text-[28px] font-semibold tracking-tight text-[#1d1d1f]">解锁 SecretBox</h1>
            <p className="text-[14px] leading-6 text-[#6e6e73]">输入主密码以访问本地密码库。</p>
          </div>
          <label className={labelCls}>主密码
            <input className={inputCls} type="password" value={master} onChange={e=>setMaster(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleUnlock()} placeholder="输入主密码" />
          </label>
          {error && <div className="text-[13px] text-[#d70015] bg-[#fff2f4] border border-[#ffd8dd] rounded-xl px-3.5 py-2.5">{error}</div>}
          {notice && <div className="text-[13px] text-[#1f7a37] bg-[#f0fbf4] border border-[#d7f0df] rounded-xl px-3.5 py-2.5">{notice}</div>}
          <button disabled={busy} className={`${primaryBtn} w-full`} onClick={handleUnlock}>解锁</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6 md:p-8 bg-[#f5f5f7]">
      <div className="max-w-7xl mx-auto space-y-5">
        <div className={`${cardCls} px-5 py-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between`}>
          <div>
            <div className="text-[12px] font-medium text-[#6e6e73] tracking-wide">SECRETBOX</div>
            <h1 className="text-[24px] font-semibold tracking-tight text-[#1d1d1f]">密码库</h1>
            <p className="text-[12px] text-[#86868b] mt-0.5">本地离线 · 自动锁定 5 分钟（固定） · {filteredHint}</p>
          </div>
          <div className="flex gap-2 flex-wrap md:flex-nowrap">
            <input className="min-w-[220px] flex-1 rounded-xl border border-[#d2d2d7] bg-white px-3.5 py-2.5 text-[14px] outline-none transition placeholder:text-[#86868b] focus:border-[#0071e3] focus:ring-4 focus:ring-[#0071e3]/10" placeholder="搜索标题/用户名/网址/备注/标签" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&loadRecords(selectedSpaceId, e.currentTarget.value)} />
            <button className={secondaryBtn} onClick={()=>loadRecords(selectedSpaceId)}>搜索</button>
            <button className={secondaryBtn} onClick={handleLock}>锁定</button>
          </div>
        </div>

        {error && <div className="text-[13px] text-[#d70015] bg-[#fff2f4] border border-[#ffd8dd] rounded-2xl px-4 py-3">{error}</div>}
        {notice && <div className="text-[13px] text-[#1f7a37] bg-[#f0fbf4] border border-[#d7f0df] rounded-2xl px-4 py-3">{notice}</div>}

        <div className="grid grid-cols-1 xl:grid-cols-[380px_minmax(0,1fr)] gap-5 items-start">
          <div className="space-y-5">
            <div className={cardCls}>
              <div className="px-5 py-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#1d1d1f]">空间</h2>
                  <p className="text-[12px] text-[#86868b] mt-0.5">{selectedSpace ? `当前：${selectedSpace.name}` : "按项目/类型分开存储"}</p>
                </div>
                <CollapseToggle open={spacesOpen} onClick={() => setSpacesOpen(v => !v)} controls="spaces-panel" />
              </div>
              {spacesOpen && (
                <div id="spaces-panel" className="px-5 pb-5 space-y-4 border-t border-[#ececf0]">
                  <div className="pt-4 flex gap-2 flex-wrap">
                    <input className="min-w-0 flex-1 rounded-xl border border-[#d2d2d7] bg-white px-3 py-2 text-[13px] outline-none focus:border-[#0071e3]" placeholder="新空间名称" value={newSpaceName} onChange={e=>setNewSpaceName(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleCreateSpace()} />
                    <button className={secondaryBtn} onClick={handleCreateSpace}>新建</button>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    {spaces.map((s) => (
                      <button key={s.id} onClick={()=>handleSelectSpace(s.id)} className={`px-3 py-2 rounded-xl text-[13px] border transition ${s.id===selectedSpaceId ? "bg-[#0071e3] text-white border-[#0071e3]" : "bg-white text-[#1d1d1f] border-[#d2d2d7] hover:bg-[#f5f5f7]"}`}>
                        {s.name} <span className={s.id===selectedSpaceId?"text-white/80":"text-[#86868b]"}>({s.recordCount})</span>
                      </button>
                    ))}
                    {spaces.length === 0 && <div className="text-[13px] text-[#6e6e73]">暂无空间</div>}
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <button className={secondaryBtn} onClick={handleRenameSpace} disabled={!selectedSpace}>重命名</button>
                    <button className={secondaryBtn} onClick={handleDeleteSpace} disabled={!selectedSpace}>删除空间</button>
                  </div>
                </div>
              )}
            </div>

            <div className={cardCls}>
              <div className="px-5 py-4 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-[15px] font-semibold text-[#1d1d1f]">{editingId ? "编辑记录" : "新增记录"}</h2>
                  <p className="text-[12px] text-[#86868b] mt-0.5">{editingId ? "正在编辑所选记录" : "保存到当前空间"}</p>
                </div>
                <CollapseToggle open={editorOpen} onClick={() => setEditorOpen(v => !v)} controls="editor-panel" />
              </div>
              {editorOpen && (
                <div id="editor-panel" className="px-5 pb-5 space-y-4 border-t border-[#ececf0]">
                  <div className="pt-4">
                    <label className={labelCls}>所属空间
                      <select className={inputCls} value={form.spaceId || selectedSpaceId} onChange={e=>setForm({...form, spaceId: e.target.value})}>
                        {spaces.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </label>
                  </div>
                  {(["title","username","password","url"] as const).map((k) => (
                    <label key={k} className={labelCls}>
                      {k === "title" ? "标题 *" : k === "username" ? "用户名" : k === "password" ? "密码 *" : "网址"}
                      <input className={inputCls} type="text" value={(form as any)[k]} onChange={e=>setForm({...form,[k]:e.target.value})} placeholder={k==="url"?"https://":""} />
                    </label>
                  ))}
                  <label className={labelCls}>备注
                    <textarea className={`${inputCls} min-h-[88px] resize-y`} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="可选" />
                  </label>
                  <label className={labelCls}>标签（逗号分隔）
                    <input className={inputCls} value={tagsText} onChange={e=>setTagsText(e.target.value)} placeholder="tag1, tag2" />
                  </label>
                  <div className="flex gap-2 pt-1">
                    <button disabled={busy} className={primaryBtn} onClick={handleSave}>保存</button>
                    {editingId && <button className={secondaryBtn} onClick={()=>{setEditingId(null); setForm(emptyForm(selectedSpaceId)); setTagsText("");}}>取消</button>}
                  </div>
                  <p className="text-[12px] leading-5 text-[#86868b]">密码在列表中默认隐藏；复制后 30 秒自动清除（仅当剪贴板内容未变化）。</p>
                </div>
              )}
            </div>
          </div>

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
      </div>
    </div>
  );
}
