import { STORES } from './core/backup.js';

let opening;
const open = () => opening ??= new Promise((resolve, reject) => {
  const req = indexedDB.open('francais-copie', 1);
  req.onupgradeneeded = () => STORES.forEach(s => req.result.createObjectStore(s, { keyPath: 'id' }));
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

async function run(stores, mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    const req = work(tx);
    tx.oncomplete = () => resolve(req?.result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export const get = (store, id) => run(store, 'readonly', tx => tx.objectStore(store).get(id));
export const all = store => run(store, 'readonly', tx => tx.objectStore(store).getAll());
export const put = (store, value) => run(store, 'readwrite', tx => tx.objectStore(store).put(value));
export const del = (store, id) => run(store, 'readwrite', tx => tx.objectStore(store).delete(id));
export const restore = data => run(STORES, 'readwrite', tx => {
  for (const name of STORES) for (const item of data[name]) tx.objectStore(name).put(item);
});
