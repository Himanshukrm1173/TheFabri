import React, { useEffect, useId, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ArrowUpRight, Eye, Film, ImagePlus, Plus, Save } from 'lucide-react';
import {
  deleteLocalPortfolioDraft, listLocalPortfolio, portfolioLocalEnabled, reorderLocalPortfolio, safePortfolioUrl, saveLocalPortfolio,
  subscribeLocalPortfolio, validatePortfolioInput, type LocalPortfolioEntry, type LocalPortfolioInput,
  type LocalPortfolioKind, type LocalPortfolioStatus,
} from '../data/localPortfolio';

const categories: Record<LocalPortfolioKind, string> = { website: 'Websites', video: 'AI videos', redesign: 'Redesigns' };
const blank: LocalPortfolioInput = { title: '', summary: '', kind: 'website', credit: 'client-work' };
const inputClass = 'mt-2 block w-full rounded-xl border border-black/20 bg-white px-3 py-2.5 text-sm outline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#7B1427]';
const pill = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-current px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-35';
const strong = 'inline-flex min-h-11 items-center gap-2 rounded-full bg-[#7B1427] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40';

function useMediaUrl(blob?: Blob) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    if (!blob) { setUrl(undefined); return; }
    const next = URL.createObjectURL(blob);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [blob]);
  return url;
}

function PreviewCard({ input }: { input: LocalPortfolioInput }) {
  const video = useMediaUrl(input.media);
  const still = useMediaUrl(input.thumbnail);
  const link = safePortfolioUrl(input.url);
  return (
    <section aria-label="Portfolio card preview" className="overflow-hidden rounded-2xl border border-black/10 bg-white">
      {video ? (
        <video key={video} src={video} poster={still} controls playsInline preload="metadata" aria-label={input.title + ' preview video'}
          className="aspect-video w-full bg-[#0D0D0D] object-contain" />
      ) : still ? <img src={still} alt="" className="aspect-video w-full object-cover" /> : null}
      <div className="space-y-2 p-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#7B1427]">{categories[input.kind]} · {input.credit === 'client-work' ? 'Client work' : 'Studio concept'}</p>
        <h3 className="text-2xl font-semibold">{input.title}</h3>
        {input.summary && <p className="whitespace-pre-line text-sm leading-relaxed">{input.summary}</p>}
        {link && (
          <a href={link} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 py-2 text-sm font-semibold text-[#7B1427] underline">
            {input.kind === 'video' ? 'Open hosted video' : 'Visit website'} <ArrowUpRight size={15} aria-hidden="true" />
          </a>
        )}
      </div>
    </section>
  );
}

function PrototypeAdmin() {
  const formTitle = useId();
  const [entries, setEntries] = useState<LocalPortfolioEntry[]>([]);
  const [input, setInput] = useState<LocalPortfolioInput>(blank);
  const [selected, setSelected] = useState<string>();
  const [storageReady, setStorageReady] = useState(false);
  const [working, setWorking] = useState(false);
  const [preview, setPreview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string>();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const record = entries.find((entry) => entry.id === selected);

  async function refresh() {
    try { setEntries(await listLocalPortfolio()); setStorageReady(true); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not open this browser’s portfolio storage.'); }
  }
  useEffect(() => {
    void refresh();
    return subscribeLocalPortfolio(() => { void refresh(); });
  }, []);

  function select(entry?: LocalPortfolioEntry) {
    setSelected(entry?.id);
    setConfirmDelete(undefined);
    setInput(entry ?? blank);
    setPreview(false);
    setError('');
    setNotice('');
  }
  function openPreview() {
    const errors = validatePortfolioInput(input, false);
    if (errors.length) { setError(errors.join(' ')); return; }
    setError('');
    setPreview(true);
  }
  async function save(status: LocalPortfolioStatus, message: string) {
    setWorking(true);
    setError('');
    setNotice('');
    try {
      const next = await saveLocalPortfolio(input, status, selected);
      setSelected(next.id);
      setInput(next);
      await refresh();
      setNotice(message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save. Browser storage may be full.');
    } finally {
      setWorking(false);
    }
  }
  async function move(id: string, direction: -1 | 1) {
    setWorking(true);
    setError('');
    setNotice('');
    try { await reorderLocalPortfolio(id, direction); await refresh(); setNotice('Project order updated.'); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not reorder the projects.'); }
    finally { setWorking(false); }
  }

  async function removeDraft(id: string) {
    if (confirmDelete !== id) { setConfirmDelete(id); return; }
    setWorking(true);
    try { await deleteLocalPortfolioDraft(id); select(); await refresh(); setNotice('Local draft deleted.'); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not delete the draft.'); }
    finally { setWorking(false); }
  }

  return (
    <main className="min-h-screen bg-[#F4F3EF] text-[#0D0D0D]">
      <header className="border-b border-black/10 bg-[#0D0D0D] text-[#F4F3EF]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-9">
          <p className="text-sm font-semibold uppercase tracking-[0.22em]">The Fabri / Studio tools</p>
          <a href="/" className="inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4"><ArrowLeft size={17} aria-hidden="true" /> Back to website</a>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-9 sm:px-9 sm:py-12">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7B1427]">Local preview</p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">Portfolio Admin</h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed">Draft a site or AI video, review the card, then publish it in your local gallery. Files stay in this browser at this address. Nothing is uploaded, shared with other browsers, or sent to the live website. This is a development-only preview, not a signed-in admin.</p>
        {error && <p role="alert" className="mt-5 rounded-xl border border-[#7B1427]/30 bg-white p-3 font-medium text-[#7B1427]">{error}</p>}
        {notice && <p role="status" className="mt-5 rounded-xl border border-black/15 bg-white p-3">{notice}</p>}
        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
          <section className="rounded-3xl border border-black/10 bg-white/60 p-4 sm:p-6" aria-label="Local projects">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-semibold">Projects</h2>
              <button type="button" className={pill} disabled={working} onClick={() => select()}><Plus size={16} aria-hidden="true" /> Add project</button>
            </div>
            {!entries.length ? <p className="mt-5 text-sm">{storageReady ? 'No local projects yet. Add a website, redesign, or AI video.' : 'Opening local portfolio storage…'}</p> : null}
            <ol className="mt-3 divide-y divide-black/10">
              {entries.map((entry, index) => (
                <li className="flex items-center gap-1 py-2" key={entry.id}>
                  <button type="button" aria-pressed={selected === entry.id} disabled={working} onClick={() => select(entry)}
                    className="min-w-0 flex-1 rounded-lg px-2 py-3 text-left hover:bg-black/5 aria-pressed:bg-[#7B1427]/10">
                    <span className="block break-words text-sm font-semibold">{entry.title}</span>
                    <span className="mt-1 block text-xs capitalize">{categories[entry.kind]} · {entry.status}</span>
                  </button>
                  <button type="button" className="grid h-11 w-10 shrink-0 place-items-center rounded-lg hover:bg-black/5 disabled:opacity-25"
                    disabled={working || index === 0} aria-label={'Move ' + entry.title + ' up'} onClick={() => { void move(entry.id, -1); }}><ArrowUp size={17} aria-hidden="true" /></button>
                  <button type="button" className="grid h-11 w-10 shrink-0 place-items-center rounded-lg hover:bg-black/5 disabled:opacity-25"
                    disabled={working || index === entries.length - 1} aria-label={'Move ' + entry.title + ' down'} onClick={() => { void move(entry.id, 1); }}><ArrowDown size={17} aria-hidden="true" /></button>
                </li>
              ))}
            </ol>
          </section>
          <section aria-labelledby={formTitle} className="space-y-5 rounded-3xl border border-black/10 bg-white/60 p-4 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-semibold" id={formTitle}>{record ? 'Edit project' : 'New project'}</h2>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#7B1427]">{record?.status ?? 'Unsaved draft'}</span>
            </div>
            <form onSubmit={(event) => { event.preventDefault(); void save(record?.status ?? 'draft', record?.status === 'published' ? 'Published project updated in this browser.' : 'Draft saved in this browser.'); }}
              className="space-y-4">
              <fieldset disabled={!storageReady || working} className="space-y-4">
                <label className="block text-sm font-semibold">Project title
                  <input className={inputClass} required maxLength={100} autoComplete="off" value={input.title} onChange={(event) => setInput({ ...input, title: event.target.value })} />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">Category
                    <select className={inputClass} value={input.kind} onChange={(event) => {
                      const kind = event.target.value as LocalPortfolioKind;
                      setInput({ ...input, kind, url: '', media: undefined });
                    }}>
                      {Object.entries(categories).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                    </select>
                  </label>
                  <label className="block text-sm font-semibold">Credit label
                    <select className={inputClass} value={input.credit} onChange={(event) => setInput({ ...input, credit: event.target.value as LocalPortfolioInput['credit'] })}>
                      <option value="client-work">Client work</option>
                      <option value="studio-concept">Studio concept</option>
                    </select>
                  </label>
                </div>
                <label className="block text-sm font-semibold">Short description
                  <textarea className={inputClass} maxLength={600} rows={3} value={input.summary} onChange={(event) => setInput({ ...input, summary: event.target.value })} />
                </label>
                <label className="block text-sm font-semibold">{input.kind === 'video' ? 'Hosted HTTPS video link' : 'Live HTTPS website link'}
                  <input type="url" autoComplete="off" className={inputClass} placeholder="https://" value={input.url ?? ''} onChange={(event) => setInput({ ...input, url: event.target.value })} />
                </label>
                {input.kind === 'video' && (
                  <>
                    <label className="block text-sm font-semibold"><Film size={16} aria-hidden="true" className="mr-1 inline" /> Or add a local MP4
                      <input type="file" className={inputClass} accept="video/mp4,.mp4" key={selected ?? 'new-video'} onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) setInput({ ...input, media: file });
                        event.target.value = '';
                      }} />
                    </label>
                    {input.media && <p className="text-sm">MP4 ready · {(input.media.size / 1048576).toFixed(2)} MB <button type="button" className="ml-2 underline" onClick={() => setInput({ ...input, media: undefined })}>Remove MP4</button></p>}
                  </>
                )}
                <label className="block text-sm font-semibold"><ImagePlus size={16} aria-hidden="true" className="mr-1 inline" /> Thumbnail (optional)
                  <input type="file" className={inputClass} accept="image/jpeg,image/png,image/webp,image/avif" key={selected ?? 'new-thumbnail'} onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) setInput({ ...input, thumbnail: file });
                    event.target.value = '';
                  }} />
                </label>
                {input.thumbnail && <p className="text-sm">Thumbnail ready <button type="button" className="ml-1 underline" onClick={() => setInput({ ...input, thumbnail: undefined })}>Remove thumbnail</button></p>}
                <div className="flex flex-wrap gap-2">
                  <button type="submit" className={pill}><Save size={16} aria-hidden="true" /> {record?.status === 'published' ? 'Save changes' : 'Save draft'}</button>
                  <button type="button" className={pill} onClick={openPreview}><Eye size={16} aria-hidden="true" /> Preview card</button>
                  {record?.status === 'draft' && <button type="button" className={pill} onClick={() => { void removeDraft(record.id); }}>{confirmDelete === record.id ? 'Confirm delete draft' : 'Delete draft'}</button>}
                  {confirmDelete === record?.id && confirmDelete && <button type="button" className={pill} onClick={() => setConfirmDelete(undefined)}>Cancel delete</button>}
                  {record?.status === 'published' ? (
                    <button type="button" className={pill} onClick={() => { void save('draft', 'Unpublished in this browser. The draft is still saved.'); }}>Unpublish</button>
                  ) : <button type="button" className={strong} onClick={() => { void save('published', 'Published in this browser’s gallery only.'); }}>Publish locally</button>}
                </div>
              </fieldset>
            </form>
            {preview && <PreviewCard input={input} />}
          </section>
        </div>
      </div>
    </main>
  );
}

export function PortfolioAdmin() {
  if (!portfolioLocalEnabled()) return null;
  return <PrototypeAdmin />;
}
