import {CustomAlarmSound} from '../types/islamic';

const DB_NAME = 'noor_alarm_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'sounds';

interface StoredSoundRecord extends CustomAlarmSound {
  blob: Blob;
}

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, {keyPath: 'id'});
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open audio database'));
  });
}

export async function listCustomAlarmSounds(): Promise<CustomAlarmSound[]> {
  try {
    const db = await openAudioDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const records = (req.result || []) as StoredSoundRecord[];
        resolve(
          records
            .map(({id, name, mimeType, sizeBytes, createdAt}) => ({
              id,
              name,
              mimeType,
              sizeBytes,
              createdAt,
            }))
            .sort((a, b) => b.createdAt - a.createdAt)
        );
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveCustomAlarmSound(file: File): Promise<CustomAlarmSound> {
  const id = `snd-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const cleanName = file.name.replace(/\.[^/.]+$/, '') || 'কাস্টম এলার্ম সাউন্ড';
  const record: StoredSoundRecord = {
    id,
    name: cleanName,
    mimeType: file.type || 'audio/mpeg',
    sizeBytes: file.size,
    createdAt: Date.now(),
    blob: file,
  };

  const db = await openAudioDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to save audio'));
  });

  return {
    id: record.id,
    name: record.name,
    mimeType: record.mimeType,
    sizeBytes: record.sizeBytes,
    createdAt: record.createdAt,
  };
}

export async function getCustomAlarmAudioBlob(id: string): Promise<Blob | null> {
  try {
    const db = await openAudioDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        const rec = req.result as StoredSoundRecord | undefined;
        resolve(rec?.blob || null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteCustomAlarmSound(id: string): Promise<void> {
  const db = await openAudioDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
