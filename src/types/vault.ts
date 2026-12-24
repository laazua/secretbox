export type VaultStatus = { exists: boolean; unlocked: boolean; autoLockTimeoutSeconds: number };

export type Space = {
  id: string;
  name: string;
  isDefault: boolean;
  createdAt: number;
  updatedAt: number;
  recordCount: number;
};

export type PasswordRecord = {
  id: string;
  spaceId: string;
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
  spaceId: string;
  title: string;
  username: string;
  password: string;
  url: string;
  notes: string;
  tags: string[];
};
