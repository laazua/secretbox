export type VaultStatus = { exists: boolean; unlocked: boolean; autoLockTimeoutSeconds: number };

export type PasswordRecord = {
  id: string;
  title: string;
  username: string;
  password: string;
  url: string;
  notes: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
};

export type RecordInput = {
  title: string;
  username: string;
  password: string;
  url: string;
  notes: string;
  tags: string[];
};
