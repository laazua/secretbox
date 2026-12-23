import { invoke } from "@tauri-apps/api/core";
import type { PasswordRecord, RecordInput, VaultStatus } from "../types/vault";

export const api = {
  getVaultStatus: () => invoke<VaultStatus>("get_vault_status"),
  createVault: (masterPassword: string, masterPasswordConfirm: string) =>
    invoke("create_vault", { input: { masterPassword, masterPasswordConfirm } }),
  unlockVault: (masterPassword: string) => invoke("unlock_vault", { input: { masterPassword } }),
  lockVault: () => invoke("lock_vault"),
  listRecords: (query?: string) => invoke<{ records: PasswordRecord[] }>("list_password_records", { input: { query: query ?? null } }),
  createRecord: (input: RecordInput) => invoke<{ record: PasswordRecord }>("create_password_record", { input }),
  updateRecord: (id: string, input: RecordInput) => invoke<{ record: PasswordRecord }>("update_password_record", { input: { id, ...input } }),
  deleteRecord: (id: string) => invoke("delete_password_record", { input: { id } }),
  copyPassword: (recordId: string) => invoke<{ copied: boolean; clearAfterSeconds: number }>("copy_password_to_clipboard", { input: { recordId } }),
};
