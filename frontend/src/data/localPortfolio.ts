/** Browser-local review prototype. This is not production auth or shared storage. */
export type LocalPortfolioKind = 'website' | 'video' | 'redesign';
export type LocalPortfolioStatus = 'draft' | 'published';
export type LocalPortfolioCredit = 'client-work' | 'studio-concept';

export interface LocalPortfolioEntry {
  id: string;
  title: string;
  summary: string;
  kind: LocalPortfolioKind;
  status: LocalPortfolioStatus;
  credit: LocalPortfolioCredit;
  order: number;
  url?: string;
  media?: Blob;
  thumbnail?: Blob;
  createdAt: number;
  updatedAt: number;
}

export type LocalPortfolioInput = Pick<LocalPortfolioEntry, 'title' | 'summary' | 'kind' | 'credit' | 'url' | 'media' | 'thumbnail'>;
export const portfolioVideoLimit = 200 * 1024 * 1024;
export const portfolioImageLimit = 10 * 1024 * 1024;
const dbName = 'the-fabri-local-portfolio-v1';
const storeName = 'entries';
const changeName = 'fabri:local-portfolio-change';
let connection: Promise<IDBDatabase> | undefined;

export function portfolioLocalEnabled() {
  return import.meta.env.DEV && typeof window !== 'undefined' &&
    ['localhost', '127.0.0.1', '[::1]', '::1'].includes(window.location.hostname) &&
    typeof window.indexedDB !== 'undefined';
}

export function safePortfolioUrl(value?: string): string | undefined {
  const raw = value?.trim();
  if (!raw) return;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && !url.username && !url.password && url.hostname ? url.href : undefined;
  } catch {
    return;
  }
}

export function validatePortfolioInput(input: LocalPortfolioInput, publishing: boolean): string[] {
  const errors: string[] = [];
  if (!input.title.trim()) errors.push('Add a project title.');
  if (input.title.trim().length > 100) errors.push('Keep the title to 100 characters.');
  if (input.summary.trim().length > 600) errors.push('Keep the description to 600 characters.');
  if (input.url?.trim() && !safePortfolioUrl(input.url)) errors.push('Use a valid HTTPS link with no embedded sign-in details.');
  if (input.media) {
    if (input.kind !== 'video' || input.media.type !== 'video/mp4') errors.push('For uploads, use an MP4 video in the AI videos category.');
    if (!input.media.size || input.media.size > portfolioVideoLimit) errors.push('Choose a non-empty MP4 that is 200 MB or smaller.');
  }
  if (input.thumbnail) {
    if (!['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(input.thumbnail.type)) errors.push('Choose a JPG, PNG, WebP, or AVIF thumbnail.');
    if (!input.thumbnail.size || input.thumbnail.size > portfolioImageLimit) errors.push('Choose a non-empty thumbnail that is 10 MB or smaller.');
  }
  if (publishing && !safePortfolioUrl(input.url) && !input.media) {
    errors.push(input.kind === 'video' ? 'Add an MP4 or an HTTPS video link before publishing.' : 'Add an HTTPS website link before publishing.');
  }
  return errors;
}

function openPortfolio(): Promise<IDBDatabase> {
  if (!portfolioLocalEnabled()) return Promise.reject(new Error('This local portfolio is unavailable here.'));
  if (connection) return connection;
  connection = new Promise((resolve, reject) => {
    const request = indexedDB.open(dbName, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(storeName)) request.result.createObjectStore(storeName, { keyPath: 'id' });
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => { db.close(); connection = undefined; };
      resolve(db);
    };
    request.onerror = () => { connection = undefined; reject(request.error ?? new Error('Could not open local portfolio storage.')); };
    request.onblocked = () => reject(new Error('Another Fabri tab is blocking access. Close it and reload.'));
  });
  return connection;
}

const byOrder = (a: LocalPortfolioEntry, b: LocalPortfolioEntry) => a.order - b.order || a.createdAt - b.createdAt || a.id.localeCompare(b.id);

export async function listLocalPortfolio({ publishedOnly = false }: { publishedOnly?: boolean } = {}): Promise<LocalPortfolioEntry[]> {
  if (!portfolioLocalEnabled()) return [];
  const db = await openPortfolio();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const request = tx.objectStore(storeName).getAll();
    request.onsuccess = () => {
      const entries = request.result as LocalPortfolioEntry[];
      resolve(entries.filter((entry) => !publishedOnly || entry.status === 'published').sort(byOrder));
    };
    request.onerror = () => reject(request.error ?? new Error('Could not read local projects.'));
  });
}

function announceChange() {
  window.dispatchEvent(new Event(changeName));
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      const channel = new BroadcastChannel(changeName);
      channel.postMessage('changed');
      channel.close();
    } catch { /* Same-tab notifications still work. */ }
  }
}

export function subscribeLocalPortfolio(listener: () => void): () => void {
  if (!portfolioLocalEnabled()) return () => {};
  window.addEventListener(changeName, listener);
  let channel: BroadcastChannel | undefined;
  if (typeof BroadcastChannel !== 'undefined') {
    try {
      channel = new BroadcastChannel(changeName);
      channel.addEventListener('message', listener);
    } catch { /* Same-tab notifications still work. */ }
  }
  return () => {
    window.removeEventListener(changeName, listener);
    channel?.close();
  };
}

function editPortfolio<T>(db: IDBDatabase, change: (store: IDBObjectStore, entries: LocalPortfolioEntry[]) => T): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const request = store.getAll();
    let result: T;
    let reportedError: unknown;
    request.onsuccess = () => {
      try { result = change(store, request.result as LocalPortfolioEntry[]); }
      catch (error) { reportedError = error; tx.abort(); }
    };
    tx.oncomplete = () => { announceChange(); resolve(result); };
    tx.onabort = () => reject(reportedError ?? tx.error ?? new Error('Could not update the local portfolio.'));
    tx.onerror = () => reject(reportedError ?? tx.error ?? new Error('Could not update the local portfolio.'));
  });
}

export async function saveLocalPortfolio(input: LocalPortfolioInput, status: LocalPortfolioStatus, id?: string): Promise<LocalPortfolioEntry> {
  const errors = validatePortfolioInput(input, status === 'published');
  if (errors.length) throw new Error(errors.join(' '));
  const db = await openPortfolio();
  return editPortfolio(db, (store, entries) => {
    const existing = id ? entries.find((entry) => entry.id === id) : undefined;
    if (id && !existing) throw new Error('This project no longer exists. Reload the list.');
    const now = Date.now();
    const entry: LocalPortfolioEntry = {
      ...input, title: input.title.trim(), summary: input.summary.trim(), url: safePortfolioUrl(input.url),
      id: id ?? crypto.randomUUID(), createdAt: existing?.createdAt ?? now, updatedAt: now, status,
      order: existing?.order ?? entries.reduce((max, item) => Math.max(max, item.order), -1) + 1,
    };
    store.put(entry);
    return entry;
  });
}

export async function reorderLocalPortfolio(id: string, direction: -1 | 1): Promise<void> {
  const db = await openPortfolio();
  return editPortfolio(db, (store, entries) => {
    const ordered = entries.sort(byOrder);
    const from = ordered.findIndex((entry) => entry.id === id);
    const to = from + direction;
    if (from < 0 || to < 0 || to >= ordered.length) return;
    [ordered[from], ordered[to]] = [ordered[to], ordered[from]];
    ordered.forEach((entry, index) => {
      if (entry.order !== index) store.put({ ...entry, order: index });
    });
  });
}

export async function deleteLocalPortfolioDraft(id: string): Promise<void> {
  const db = await openPortfolio();
  return editPortfolio(db, (store, entries) => {
    const entry = entries.find(item => item.id === id);
    if (!entry || entry.status !== 'draft') throw new Error('Choose an unpublished draft first.');
    store.delete(id);
  });
}
