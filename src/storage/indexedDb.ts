export interface StoredDatasetRecord {
  key: 'active_upload';
  fileName: string;
  rawJson: string;
  companyName: string;
  recordCount: number;
  uploadedAt: string;
}

const DB_NAME = 'filings_story_db';
const DB_VERSION = 1;
const STORE_NAME = 'datasets';
const ACTIVE_KEY: StoredDatasetRecord['key'] = 'active_upload';

function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== 'undefined' && indexedDB !== null;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      reject(new Error('IndexedDB is not supported in this browser environment.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error('Failed to open local IndexedDB storage.'));
  });
}

/**
 * Persists an uploaded JSON dataset to IndexedDB so it survives page reloads and crashes.
 */
export async function saveUploadedDataset(
  payload: Omit<StoredDatasetRecord, 'key'>
): Promise<{ ok: boolean; error: string | null }> {
  let db: IDBDatabase | null = null;
  try {
    db = await openDatabase();
    const record: StoredDatasetRecord = { key: ACTIVE_KEY, ...payload };

    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(record);
      req.onerror = () => reject(req.error ?? new Error('Failed to write dataset to IndexedDB.'));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed.'));
      tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted.'));
    });

    return { ok: true, error: null };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to persist uploaded JSON locally.',
    };
  } finally {
    db?.close();
  }
}

/**
 * Loads the persisted uploaded dataset from IndexedDB, if one exists.
 */
export async function loadUploadedDataset(): Promise<StoredDatasetRecord | null> {
  let db: IDBDatabase | null = null;
  try {
    db = await openDatabase();
    return await new Promise<StoredDatasetRecord | null>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(ACTIVE_KEY);
      req.onsuccess = () => {
        const result = req.result as StoredDatasetRecord | undefined;
        resolve(result ?? null);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read from IndexedDB.'));
    });
  } catch {
    return null;
  } finally {
    db?.close();
  }
}

/**
 * Clears the persisted uploaded dataset so the app falls back to bundled sample filings.
 */
export async function clearUploadedDataset(): Promise<{ ok: boolean; error: string | null }> {
  let db: IDBDatabase | null = null;
  try {
    db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db!.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(ACTIVE_KEY);
      req.onerror = () => reject(req.error ?? new Error('Failed to clear IndexedDB dataset.'));
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB clear transaction failed.'));
    });
    return { ok: true, error: null };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to clear stored JSON dataset.',
    };
  } finally {
    db?.close();
  }
}
