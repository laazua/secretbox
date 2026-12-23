import { useEffect, useMemo, useState } from "react";
import { api } from "../lib/tauri";
import type { PasswordRecord, RecordInput, VaultStatus } from "../types/vault";

const emptyForm: RecordInput = { title: "", username: "", password: "", url: "", notes: "", tags: [] };
const AUTO_LOCK_MS = 5 * 60 * 1000;

function errMsg(e: unknown): string {
  if (typeof e === "string") return e;
  if (e && typeof e === "object" && "message" in e) return String((e as any).message);
  return "操作失败，请重试。";
}

export default function App() {
  const [status, setStatus] = useState<VaultStatus | null>(null);
  const [master, setMaster] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [records, setRecords] = useState<PasswordRecord[]>([]);
  const [form, setForm] = useState<RecordInput>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [tagsText, setTagsText] = useState("");

  async function refreshStatus() {
    const s = await api.getVaultStatus();
    setStatus(s);
    return s;
  }
  async function loadRecords(q?: string) {
    const res = await api.listRecords(q ?? query);
    setRecords(res.records);
  }

  useEffect(() => { refreshStatus().catch((e) => setError(errMsg(e))); }, []);

  useEffect(() => {
    if (!status?.unlocked) return;
    api.listRecords(query).then((res) => setRecords(res.records)).catch((e) => setError(errMsg(e)));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- load on unlock only; search is explicit
  }, [status?.unlocked]);

  // auto-lock timer (frontend UX); backend is authoritative
  useEffect(() => {
    if (!status?.unlocked) return;
    let timer: number;
    const reset = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(async () => {
        try { await api.lockVault(); } catch { /* ignore */ }
        setRecords([]); setRevealed({}); setEditingId(null); setForm(emptyForm); setTagsText("");
        setNotice("已自动锁定（5 分钟无操作）。");
        refreshStatus().catch(() => { /* ignore */ });
      }, AUTO_LOCK_MS);
    };
    const events = ["mousemove", "keydown", "click", "input", "scroll"];
    events.forEach((ev) => window.addEventListener(ev, reset));
    reset();
    return () => { window.clearTimeout(timer); events.forEach((ev) => window.removeEventListener(ev, reset)); };
  }, [status?.unlocked]);

  // Lock when window/tab is hidden (covers OS session lock/sleep in WebView) and resync on resume.
  useEffect(() => {
    if (!status?.unlocked) return;
    const clearUi = (msg: string) => { setRecords([]); setRevealed({}); setEditingId(null); setForm(emptyForm); setTagsText(""); setNotice(msg); };
    const onVis = async () => {
      if (document.visibilityState === "hidden") {
        try { await api.lockVault(); } catch { /* ignore */ }
        clearUi("已锁定（窗口隐藏/会话锁定）。");
        refreshStatus().catch(() => { /* ignore */ });
      } else {
        try {
          const s = await api.getVaultStatus();
          setStatus(s);
          if (!s.unlocked) clearUi("密码库已锁定。");
        } catch { /* ignore */ }
      }
    };
    const onFocus = async () => {
      try {
        const s = await api.getVaultStatus();
        setStatus(s);
        if (!s.unlocked) clearUi("密码库已锁定。");
      } catch { /* ignore */ }
    };
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("focus", onFocus);
    return () => { document.removeEventListener("visibilitychange", onVis); window.removeEventListener("focus", onFocus); };
  }, [status?.unlocked]);

  async function handleCreateVault() {
    setError(""); setNotice("");
    try {
      setBusy(true);
      await api.createVault(master, confirm);
      setMaster(""); setConfirm("");
      setNotice("密码库已创建并解锁。");
      await refreshStatus();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }

  async function handleUnlock() {
    setError(""); setNotice("");
    try {
      setBusy(true);
      await api.unlockVault(master);
      setMaster("");
      await refreshStatus();
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }

  async function handleLock() {
    setError(""); setNotice("");
    try { await api.lockVault(); } catch { /* ignore */ }
    setRecords([]); setRevealed({}); setEditingId(null); setForm(emptyForm); setTagsText(""); setQuery("");
    await refreshStatus();
    setNotice("密码库已锁定。");
  }

  async function handleSave() {
    setError(""); setNotice("");
    const tags = tagsText.split(",").map(s=>s.trim()).filter(Boolean);
    const payload: RecordInput = { ...form, tags };
    try {
      setBusy(true);
      if (editingId) await api.updateRecord(editingId, payload);
      else await api.createRecord(payload);
      setForm(emptyForm); setEditingId(null); setTagsText("");
      await loadRecords();
      setNotice("已保存。");
    } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("确认删除这条记录？")) return;
    setError(""); setNotice("");
    try { await api.deleteRecord(id); await loadRecords(); setNotice("已删除。"); } catch (e) { setError(errMsg(e)); }
  }

  async function handleCopy(id: string) {
    setError(""); setNotice("");
    try {
      const r = await api.copyPassword(id);
      setNotice(`密码已复制，${r.clearAfterSeconds} 秒后自动清除（仅当剪贴板仍为本次复制内容）。`);
    } catch (e) { setError(errMsg(e)); }
  }

  function startEdit(r: PasswordRecord) {
    setEditingId(r.id);
    setForm({ title: r.title, username: r.username, password: r.password, url: r.url, notes: r.notes, tags: r.tags });
    setTagsText(r.tags.join(", "));
  }

  const filteredHint = useMemo(() => query.trim() ? `搜索：${query}` : "全部记录", [query]);

  if (!status) return <div className="p-8 text-gray-600">加载中...</div>;

  if (!status.exists) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-lg bg-white rounded-xl shadow p-6 space-y-4">
          <h1 className="text-2xl font-semibold">SecretBox</h1>
          <p className="text-sm text-gray-600">首次使用请创建本地密码库。主密码用于解锁密码库，<b>无法找回</b>，请妥善保管。</p>
          <label className="block text-sm">主密码（至少 10 位）
            <input className="mt-1 w-full border rounded px-3 py-2" type="password" value={master} onChange={e=>setMaster(e.target.value)} />
          </label>
          <label className="block text-sm">确认主密码
            <input className="mt-1 w-full border rounded px-3 py-2" type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} />
          </label>
          {error && <div className="text-sm text-red-600">{error}</div>}
          {notice && <div className="text-sm text-green-700">{notice}</div>}
          <button disabled={busy} className="w-full bg-gray-900 text-white rounded px-4 py-2" onClick={handleCreateVault}>创建密码库</button>
          <p className="text-xs text-gray-500">本应用离线运行，数据仅保存在本机。自动锁定：5 分钟无操作（固定）。</p>
        </div>
      </div>
    );
  }

  if (!status.unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-xl shadow p-6 space-y-4">
          <h1 className="text-2xl font-semibold">解锁 SecretBox</h1>
          <p className="text-sm text-gray-600">输入主密码解锁本地密码库。</p>
          <label className="block text-sm">主密码
            <input className="mt-1 w-full border rounded px-3 py-2" type="password" value={master} onChange={e=>setMaster(e.target.value)} onKeyDown={e=>e.key==='Enter'&&handleUnlock()} />
          </label>
          {error && <div className="text-sm text-red-600">{error}</div>}
          {notice && <div className="text-sm text-green-700">{notice}</div>}
          <button disabled={busy} className="w-full bg-gray-900 text-white rounded px-4 py-2" onClick={handleUnlock}>解锁</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="flex items-center justify-between bg-white rounded-xl shadow p-4">
          <div>
            <h1 className="text-xl font-semibold">SecretBox</h1>
            <p className="text-xs text-gray-500">本地离线 · 自动锁定 5 分钟（固定） · {filteredHint}</p>
          </div>
          <div className="flex gap-2">
            <input className="border rounded px-3 py-2 text-sm" placeholder="搜索标题/用户名/网址/备注/标签" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>e.key==='Enter'&&loadRecords(e.currentTarget.value)} />
            <button className="border rounded px-3 py-2 text-sm" onClick={()=>loadRecords()}>搜索</button>
            <button className="border rounded px-3 py-2 text-sm" onClick={handleLock}>锁定</button>
          </div>
        </div>

        {error && <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded p-3">{error}</div>}
        {notice && <div className="text-sm text-green-700 bg-green-50 border border-green-100 rounded p-3">{notice}</div>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-xl shadow p-4 space-y-3">
            <h2 className="font-medium">{editingId ? "编辑记录" : "新增记录"}</h2>
            {(["title","username","password","url"] as const).map((k) => (
              <label key={k} className="block text-sm">
                {k === "title" ? "标题*" : k === "username" ? "用户名" : k === "password" ? "密码*" : "网址"}
                <input className="mt-1 w-full border rounded px-3 py-2" type={k==="password"?"text":"text"} value={(form as any)[k]} onChange={e=>setForm({...form,[k]:e.target.value})} />
              </label>
            ))}
            <label className="block text-sm">备注
              <textarea className="mt-1 w-full border rounded px-3 py-2" value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} />
            </label>
            <label className="block text-sm">标签（逗号分隔）
              <input className="mt-1 w-full border rounded px-3 py-2" value={tagsText} onChange={e=>setTagsText(e.target.value)} placeholder="tag1, tag2" />
            </label>
            <div className="flex gap-2">
              <button disabled={busy} className="bg-gray-900 text-white rounded px-4 py-2 text-sm" onClick={handleSave}>保存</button>
              {editingId && <button className="border rounded px-4 py-2 text-sm" onClick={()=>{setEditingId(null); setForm(emptyForm); setTagsText("");}}>取消</button>}
            </div>
            <p className="text-xs text-gray-500">密码在列表中默认隐藏；复制后 30 秒自动清除（仅当剪贴板内容未变化）。</p>
          </div>

          <div className="bg-white rounded-xl shadow p-4">
            <h2 className="font-medium mb-3">记录</h2>
            <div className="space-y-3">
              {records.length === 0 && <div className="text-sm text-gray-500">暂无记录。</div>}
              {records.map((r) => (
                <div key={r.id} className="border rounded p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-medium">{r.title}</div>
                      <div className="text-xs text-gray-500">{r.username || "（无用户名）"} {r.url ? `· ${r.url}` : ""}</div>
                    </div>
                    <div className="flex gap-2">
                      <button className="text-sm border rounded px-2 py-1" onClick={()=>startEdit(r)}>编辑</button>
                      <button className="text-sm border rounded px-2 py-1" onClick={()=>handleDelete(r.id)}>删除</button>
                    </div>
                  </div>
                  <div className="text-sm">
                    密码：<span className="font-mono">{revealed[r.id] ? r.password : "••••••••"}</span>
                    <button className="ml-2 text-xs underline" onClick={()=>setRevealed({...revealed,[r.id]:!revealed[r.id]})}>{revealed[r.id]?"隐藏":"显示"}</button>
                    <button className="ml-2 text-xs underline" onClick={()=>handleCopy(r.id)}>复制</button>
                  </div>
                  {r.notes && <div className="text-xs text-gray-600">备注：{r.notes}</div>}
                  {r.tags.length > 0 && <div className="text-xs text-gray-500">标签：{r.tags.join(", ")}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
