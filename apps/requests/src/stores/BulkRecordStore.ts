type BulkRecordStore<Kept extends { id: string }> = {
  insertAll: (records: readonly Kept[]) => Promise<void>;
  updateAll: (
    updates: readonly { id: string; changes: Partial<Omit<Kept, "id">> }[],
  ) => Promise<void>;
  removeAll: (ids: readonly string[]) => Promise<void>;
};

export type { BulkRecordStore };
