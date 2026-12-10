/**
 * Form draft types and interfaces
 */

export interface DraftMetadata {
  savedAt: number;
  expiresAt: number;
  formId: string;
}

export interface Draft<TData> {
  data: TData;
  metadata: DraftMetadata;
}

export interface UseFormDraftOptions {
  /** Unique identifier for this form's drafts */
  formId: string;
  /** Number of days before draft expires (default: 7) */
  expiryDays?: number;
  /** Auto-save interval in milliseconds (default: 10000 = 10s) */
  autoSaveInterval?: number;
  /**
   * When the stored record the form edits was last saved (ms). A draft saved
   * before it is older than the record and is dropped, never restored over it.
   */
  staleBefore?: number;
  /**
   * Fields a restored draft may not change: the page set them from the link
   * that opened the form (the post-workout form's coach and day).
   */
  pinned?: Record<string, unknown>;
}

export interface UseFormDraftReturn {
  /** Whether a draft exists that hasn't been restored yet */
  isDraftAvailable: boolean;
  /** Whether currently saving a draft */
  isAutoSaving: boolean;
  /** Timestamp of last save */
  lastSaved: Date | null;
  /** Manually clear the draft from storage */
  clearDraft: () => void;
}
