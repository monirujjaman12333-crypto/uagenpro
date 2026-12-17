import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  collection,
  doc,
  onSnapshot,
  query,
  where,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  Paperclip,
  Search,
  FolderOpen,
  X,
  FolderKanban,
  Layers,
  Sparkles,
  Loader2,
  Plus,
  Trash2,
  Globe,
  Copy,
  ExternalLink,
  Monitor,
  Smartphone,
  Code2,
  Eye,
  Save,
  Square,
  AlertTriangle,
  Send,
} from 'lucide-react';
import { db } from '../lib/firebase';
import { buildSiteUrl, generateShortId } from '../utils/shareLink';
import {
  AiApiError,
  AiQuota,
  applyCtaForPreview,
  extractHtml,
  fetchQuota,
  isValidCtaUrl,
  streamLandingPage,
  titleFromHtml,
  fileToReferenceImage,
} from '../utils/aiLanding';
import ProjectCard from '../components/ProjectCard';
import OfferDirectory from '../components/OfferDirectory';

interface SiteDoc {
  id: string;
  ownerId: string;
  title: string;
  html: string;
  ctaLink: string;
  lastPrompt: string;
  published: boolean;
  createdAt: number;
  updatedAt: number;
  publishedAt: number;
}

interface AILandingPageProps {
  currentUser: any;
  onShowToast: (message: string, type: 'success' | 'info' | 'error') => void;
}

const EXAMPLES = [
  'Create a gift card giveaway landing page with a blue and white theme, 3 benefits and an FAQ',
  'Create a professional job application landing page with a clear step by step guide',
  'Create a sleek finance and personal savings newsletter signup page',
];

type MainTab = 'generate' | 'projects' | 'offers';

export default function AILandingPage({ currentUser, onShowToast }: AILandingPageProps) {
  const navigate = useNavigate();
  const uid: string | undefined = currentUser?.uid;

  const [sites, setSites] = useState<SiteDoc[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [html, setHtml] = useState('');
  const [ctaLink, setCtaLink] = useState('');
  const [lastPrompt, setLastPrompt] = useState('');

  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const mainTab: MainTab = requested === 'projects' || requested === 'offers' ? requested : 'generate';
  const setMainTab = (t: MainTab) => setParams(t === 'generate' ? {} : { tab: t }, { replace: true });
  const [projectSearch, setProjectSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [editing, setEditing] = useState<{ id: string; title: string; ctaLink: string } | null>(null);
  const [image, setImage] = useState('');
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [prompt, setPrompt] = useState('');
  const [editMode, setEditMode] = useState(true); // true = edit current page, false = new page
  const [tab, setTab] = useState<'preview' | 'code'>('preview');
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');

  const [generating, setGenerating] = useState(false);
  const [streamText, setStreamText] = useState('');
  const [busy, setBusy] = useState<null | 'saving' | 'publishing'>(null);
  const [quota, setQuota] = useState<AiQuota | null>(null);
  const [apiProblem, setApiProblem] = useState('');

  const abortRef = useRef<AbortController | null>(null);
  const streamBoxRef = useRef<HTMLPreElement | null>(null);

  useEffect(() => {
    if (!currentUser) navigate('/login', { replace: true });
  }, [currentUser, navigate]);

  // ---- my pages (history) ----
  useEffect(() => {
    if (!uid) return;
    const q = query(collection(db, 'user_sites'), where('ownerId', '==', uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list: SiteDoc[] = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<SiteDoc, 'id'>) }));
        list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
        setSites(list);
      },
      (err) => {
        console.error('Failed to load AI pages:', err);
        onShowToast(
          err.code === 'permission-denied'
            ? 'Permission denied. Publish the latest firestore.rules in Firebase Console.'
            : 'Could not load your pages.',
          'error'
        );
      }
    );
    return () => unsub();
  }, [uid]);

  // ---- today's AI usage ----
  useEffect(() => {
    if (!uid) return;
    fetchQuota()
      .then((q) => {
        setQuota(q);
        setApiProblem('');
      })
      .catch((err) => {
        console.error('Quota check failed:', err);
        setApiProblem(
          err instanceof AiApiError && err.status !== 0
            ? err.message
            : 'AI backend server is unreachable.'
        );
      });
  }, [uid]);

  // keep the live code box scrolled to the newest text
  useEffect(() => {
    if (generating && streamBoxRef.current) {
      streamBoxRef.current.scrollTop = streamBoxRef.current.scrollHeight;
    }
  }, [streamText, generating]);

  const saved = useMemo(() => sites.find((s) => s.id === activeId) || null, [sites, activeId]);
  const isDirty = !!html && (!saved || saved.html !== html || saved.title !== title || saved.ctaLink !== ctaLink);
  const hasUnpublishedChanges = !!saved && saved.published && (isDirty || saved.updatedAt > saved.publishedAt);
  const liveUrl = activeId && saved?.published ? buildSiteUrl(activeId, saved.title || title) : '';
  const previewHtml = useMemo(() => applyCtaForPreview(html, ctaLink.trim()), [html, ctaLink]);

  // ---- helpers ----
  const confirmDiscard = () =>
    !isDirty || window.confirm('You have unsaved changes. Discard them?');

  const openSite = (site: SiteDoc) => {
    if (generating) return;
    if (site.id !== activeId && !confirmDiscard()) return;
    setActiveId(site.id);
    setTitle(site.title);
    setHtml(site.html);
    setCtaLink(site.ctaLink);
    setLastPrompt(site.lastPrompt);
    setEditMode(true);
    setTab('preview');
    setImage('');
    setMainTab('generate');
  };

  const newSite = () => {
    if (generating || !confirmDiscard()) return;
    setActiveId(null);
    setTitle('');
    setHtml('');
    setCtaLink('');
    setLastPrompt('');
    setPrompt('');
    setEditMode(false);
    setTab('preview');
    setImage('');
    setMainTab('generate');
  };

  const buildDraft = (id: string, fields: { title: string; html: string; ctaLink: string; lastPrompt: string }) => {
    const existing = sites.find((s) => s.id === id);
    const now = Date.now();
    return {
      ownerId: uid as string,
      title: fields.title.trim().slice(0, 200) || 'Untitled page',
      html: fields.html,
      ctaLink: fields.ctaLink.trim(),
      lastPrompt: fields.lastPrompt.slice(0, 3000),
      published: existing?.published ?? false,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
      publishedAt: existing?.publishedAt ?? 0,
    };
  };

  const tooLarge = (value: string) => new Blob([value]).size > 800_000;

  // ---- save draft ----
  const saveDraft = async (
    fields = { title, html, ctaLink, lastPrompt },
    silent = false
  ): Promise<string | null> => {
    if (!uid || !fields.html) return null;
    if (tooLarge(fields.html)) {
      onShowToast('This page is too large to save (limit about 800 KB).', 'error');
      return null;
    }
    const id = activeId || generateShortId();
    try {
      if (!silent) setBusy('saving');
      await setDoc(doc(db, 'user_sites', id), buildDraft(id, fields));
      setActiveId(id);
      if (!silent) onShowToast('Draft saved.', 'success');
      return id;
    } catch (err: any) {
      console.error('Save failed:', err);
      onShowToast(
        err?.code === 'permission-denied'
          ? 'Permission denied. Publish the latest firestore.rules in Firebase Console.'
          : `Save failed: ${err?.message || err}`,
        'error'
      );
      return null;
    } finally {
      if (!silent) setBusy(null);
    }
  };

  // ---- AI generate / edit ----
  const generate = async () => {
    const text = prompt.trim();
    if (text.length < 3) {
      onShowToast('Describe the page you want first.', 'info');
      return;
    }
    if (quota && quota.used >= quota.limit) {
      onShowToast(`Daily AI limit reached (${quota.limit}). It resets at 00:00 UTC.`, 'error');
      return;
    }
    const editing = editMode && !!html;
    const controller = new AbortController();
    abortRef.current = controller;
    setGenerating(true);
    setStreamText('');
    try {
      const { raw, quota: q } = await streamLandingPage({
        prompt: text,
        currentHtml: editing ? html : undefined,
        image: image || undefined,
        signal: controller.signal,
        onText: setStreamText,
      });
      if (q) setQuota(q);

      const { html: result, complete } = extractHtml(raw);
      if (!result) {
        onShowToast('The AI did not return a valid page. Please try again with a clearer request.', 'error');
        return;
      }
      if (!complete) {
        onShowToast('The AI output was cut off. Ask for a shorter or simpler page if something is missing.', 'info');
      }
      const nextTitle = editing && title ? title : titleFromHtml(result) || title || 'Untitled page';
      const nextPromptLog = text;
      setHtml(result);
      setTitle(nextTitle);
      setLastPrompt(nextPromptLog);
      setPrompt('');
      setImage('');
      setEditMode(true);
      setTab('preview');
      await saveDraft({ title: nextTitle, html: result, ctaLink, lastPrompt: nextPromptLog }, true);
      onShowToast(editing ? 'Page updated. Review the preview.' : 'Page created. Review the preview.', 'success');
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        onShowToast('Generation stopped.', 'info');
      } else if (err instanceof AiApiError) {
        if (err.quota) setQuota(err.quota);
        onShowToast(err.message, 'error');
      } else {
        console.error('Generation failed:', err);
        onShowToast(
          'Could not reach the AI service. Check your internet connection or the Worker setup.',
          'error'
        );
      }
    } finally {
      setGenerating(false);
      setStreamText('');
      abortRef.current = null;
    }
  };

  const attachImage = async (file?: File) => {
    if (!file) return;
    try {
      setImage(await fileToReferenceImage(file));
    } catch {
      onShowToast('Could not read that image. Try a PNG, JPG or WebP file.', 'error');
    }
  };

  const stopGenerating = () => abortRef.current?.abort();

  // ---- publish / unpublish / delete ----
  const publish = async () => {
    if (!uid || !html) return;
    const cta = ctaLink.trim();
    if (!isValidCtaUrl(cta)) {
      onShowToast('Add your CTA link first (it must start with https://).', 'error');
      return;
    }
    if (tooLarge(html)) {
      onShowToast('This page is too large to publish (limit about 800 KB).', 'error');
      return;
    }
    const id = activeId || generateShortId();
    const draft = buildDraft(id, { title, html, ctaLink: cta, lastPrompt });
    const now = Date.now();
    setBusy('publishing');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'published_sites', id), {
        ownerId: uid,
        title: draft.title,
        html: draft.html,
        ctaLink: draft.ctaLink,
        publishedAt: now,
      });
      batch.set(doc(db, 'user_sites', id), { ...draft, published: true, updatedAt: now, publishedAt: now });
      await batch.commit();
      setActiveId(id);
      setTitle(draft.title);
      setCtaLink(draft.ctaLink);
      onShowToast('Published! The live page can take up to a minute to refresh.', 'success');
    } catch (err: any) {
      console.error('Publish failed:', err);
      onShowToast(
        err?.code === 'permission-denied'
          ? 'Permission denied. Your account may be inactive, or the latest firestore.rules are not published.'
          : `Publish failed: ${err?.message || err}`,
        'error'
      );
    } finally {
      setBusy(null);
    }
  };

  const unpublish = async () => {
    if (!uid || !activeId || !saved) return;
    if (!window.confirm('Take this page offline? Its link will stop working.')) return;
    setBusy('publishing');
    try {
      const batch = writeBatch(db);
      batch.delete(doc(db, 'published_sites', activeId));
      batch.set(doc(db, 'user_sites', activeId), {
        ...buildDraft(activeId, { title, html, ctaLink, lastPrompt }),
        published: false,
        publishedAt: 0,
      });
      await batch.commit();
      onShowToast('Page is now offline.', 'info');
    } catch (err: any) {
      console.error('Unpublish failed:', err);
      onShowToast(`Could not take the page offline: ${err?.message || err}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  const removeSite = async (site: SiteDoc) => {
    if (!window.confirm(`Delete "${site.title}"? This cannot be undone.`)) return;
    try {
      const batch = writeBatch(db);
      if (site.published) batch.delete(doc(db, 'published_sites', site.id));
      batch.delete(doc(db, 'user_sites', site.id));
      await batch.commit();
      if (site.id === activeId) {
        setActiveId(null);
        setTitle('');
        setHtml('');
        setCtaLink('');
        setLastPrompt('');
        setEditMode(false);
      }
      onShowToast('Page deleted.', 'info');
    } catch (err: any) {
      console.error('Delete failed:', err);
      onShowToast(`Delete failed: ${err?.message || err}`, 'error');
    }
  };

  const copyLink = async () => {
    if (!liveUrl) return;
    try {
      await navigator.clipboard.writeText(liveUrl);
      onShowToast('Link copied!', 'success');
    } catch {
      window.prompt('Copy this link:', liveUrl);
    }
  };

  // ---- card actions (My Projects) ----
  const shareSite = async (site: SiteDoc) => {
    if (!site.published) {
      setEditing({ id: site.id, title: site.title, ctaLink: site.ctaLink });
      onShowToast('Publish this page first to get its link.', 'info');
      return;
    }
    const url = buildSiteUrl(site.id, site.title);
    try {
      await navigator.clipboard.writeText(url);
      onShowToast('Link copied!', 'success');
    } catch {
      window.prompt('Copy this link:', url);
    }
  };

  const republish = async () => {
    const site = sites.find((s) => s.id === editing?.id);
    if (!uid || !editing || !site) return;
    const newTitle = editing.title.trim().slice(0, 200);
    const cta = editing.ctaLink.trim();
    if (!newTitle) {
      onShowToast('Add a page title.', 'error');
      return;
    }
    if (!isValidCtaUrl(cta)) {
      onShowToast('Add your CTA link first (it must start with https://).', 'error');
      return;
    }
    const { id, ...data } = site;
    const now = Date.now();
    setBusy('publishing');
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'published_sites', id), {
        ownerId: uid,
        title: newTitle,
        html: site.html,
        ctaLink: cta,
        publishedAt: now,
      });
      batch.set(doc(db, 'user_sites', id), {
        ...data,
        title: newTitle,
        ctaLink: cta,
        published: true,
        updatedAt: now,
        publishedAt: now,
      });
      await batch.commit();
      if (id === activeId) {
        setTitle(newTitle);
        setCtaLink(cta);
      }
      setEditing(null);
      onShowToast('Published! The live page can take up to a minute to refresh.', 'success');
    } catch (err: any) {
      console.error('Republish failed:', err);
      onShowToast(`Publish failed: ${err?.message || err}`, 'error');
    } finally {
      setBusy(null);
    }
  };

  if (!currentUser) return null;

  const limitReached = !!quota && quota.used >= quota.limit;
  const statusOf = (s: SiteDoc) =>
    s.published ? (s.updatedAt > s.publishedAt ? 'Live · changes pending' : 'Live') : 'Draft';

  const showHero = !html && !generating;
  const needle = projectSearch.trim().toLowerCase();
  const shownSites = sites.filter(
    (s) =>
      (projectFilter === 'all' || s.published === (projectFilter === 'published')) &&
      (!needle || s.title.toLowerCase().includes(needle) || s.id.toLowerCase().includes(needle))
  );
  const gradient = 'bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] text-white';
  const TABS = [
    { id: 'generate' as const, label: 'Generate with AI', icon: Sparkles },
    { id: 'projects' as const, label: 'My Projects', icon: FolderKanban },
    { id: 'offers' as const, label: 'Offer Directory', icon: Layers },
  ];

  const composer = (
    <div className="w-full rounded-3xl border border-white/10 bg-[#131b2e]/90 p-4 sm:p-5 shadow-2xl text-left focus-within:border-[#8b5cf6]/60">
      <textarea
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && !generating && !limitReached && !apiProblem) generate();
        }}
        disabled={generating}
        maxLength={2000}
        rows={showHero ? 4 : 3}
        aria-label="Describe your landing page"
        placeholder={html && editMode ? 'Describe what to change...' : 'Describe the landing page you want to create...'}
        className="w-full bg-transparent text-base text-white placeholder-[#c2c6d6]/40 focus:outline-none resize-none"
      />
      {image && (
        <div className="relative inline-block mb-3">
          <img src={image} alt="Attached reference" className="h-16 rounded-lg border border-white/10" />
          <button
            onClick={() => setImage('')}
            aria-label="Remove image"
            className="absolute -top-2 -right-2 p-1 rounded-full bg-[#0b1326] border border-white/20 text-white"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
      <div className="flex items-center justify-between gap-3 pt-3 border-t border-white/10">
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            attachImage(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={generating}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm font-semibold text-[#c2c6d6] hover:text-white"
        >
          <Paperclip className="w-4 h-4 text-[#ec4899]" />
          Attach Image
        </button>
        {generating ? (
          <button
            onClick={stopGenerating}
            className="flex items-center gap-2 px-6 py-3 rounded-xl bg-red-500/20 border border-red-500/40 text-red-300 font-bold text-sm"
          >
            <Square className="w-4 h-4" /> Stop
          </button>
        ) : (
          <button
            onClick={generate}
            disabled={limitReached || !!apiProblem || prompt.trim().length < 3}
            className="flex items-center gap-2 px-8 py-3 rounded-xl bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] text-white font-bold text-sm disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
            {html && editMode ? 'Update' : 'Generate'}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex-grow animate-fade-in flex flex-col gap-6 pb-12">
      <nav className="self-start flex flex-wrap gap-2 p-2 rounded-2xl bg-[#131b2e]/60 border border-white/10">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setMainTab(id)}
            aria-current={mainTab === id ? 'page' : undefined}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-sm font-bold transition-colors ${
              mainTab !== id
                ? 'border-transparent text-[#c2c6d6]/70 hover:text-white'
                : id === 'generate'
                  ? `border-transparent ${gradient}`
                  : 'border-white/15 bg-white/10 text-white'
            }`}
          >
            <Icon className={`w-4 h-4 ${id === 'offers' ? 'text-[#f59e0b]' : id === 'projects' ? 'text-[#ec4899]' : ''}`} />
            {label}
            {id === 'projects' && <span className="text-xs px-2 py-0.5 rounded-md bg-black/30">{sites.length}</span>}
          </button>
        ))}
      </nav>

      {mainTab === 'offers' && (
        <OfferDirectory onShowToast={onShowToast} currentUser={currentUser} onBack={() => navigate('/tools')} embedded />
      )}

      {mainTab === 'projects' && (
        <div className="flex flex-col gap-5">
          <section className="rounded-2xl border border-white/10 bg-[#131b2e]/50 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-white">My Projects</h2>
              <p className="text-xs text-[#c2c6d6]/60 mt-1">
                {shownSites.length} of {sites.length} private AI landing pages
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <label className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#c2c6d6]/50" />
                <input
                  value={projectSearch}
                  onChange={(e) => setProjectSearch(e.target.value)}
                  placeholder="Search name or ID..."
                  aria-label="Search projects by name or ID"
                  className="w-full sm:w-52 rounded-xl bg-[#0b1326] border border-white/10 py-2 pl-9 pr-3 text-xs text-white placeholder-[#c2c6d6]/40 focus:outline-none focus:border-[#8b5cf6]/60"
                />
              </label>
              <div className="flex p-1 rounded-xl bg-[#0b1326] border border-white/10">
                {(['all', 'published', 'draft'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setProjectFilter(f)}
                    aria-pressed={projectFilter === f}
                    className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-bold capitalize ${
                      projectFilter === f ? 'bg-white/10 text-white' : 'text-[#c2c6d6]/60 hover:text-white'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <button
                onClick={newSite}
                disabled={generating}
                className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold ${gradient}`}
              >
                <Plus className="w-4 h-4" /> Create with AI
              </button>
            </div>
          </section>

          {sites.length === 0 ? (
            <section className="rounded-2xl border border-white/10 bg-[#131b2e]/50 px-5 py-12 flex flex-col items-center text-center">
              <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-[#c2c6d6]/50">
                <FolderOpen className="w-7 h-7" />
              </div>
              <h3 className="mt-5 text-base font-bold text-white">No projects yet</h3>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-[#c2c6d6]/60">
                Describe a landing page in the AI Creator tab and it will appear here in your private My Projects library.
              </p>
              <button
                onClick={newSite}
                disabled={generating}
                className={`mt-5 flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold ${gradient}`}
              >
                <Plus className="w-4 h-4" /> Start Building with AI
              </button>
            </section>
          ) : shownSites.length === 0 ? (
            <p className="rounded-2xl border border-white/10 bg-[#131b2e]/50 py-12 text-center text-xs text-[#c2c6d6]/60">
              No projects match this search or filter.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {shownSites.map((s) => (
                <ProjectCard
                  key={s.id}
                  title={s.title}
                  html={s.html}
                  status={statusOf(s)}
                  live={s.published}
                  url={s.published ? buildSiteUrl(s.id, s.title) : ''}
                  updatedAt={s.updatedAt}
                  disabled={generating || busy !== null}
                  onOpen={() => openSite(s)}
                  onShare={() => shareSite(s)}
                  onEdit={() => setEditing({ id: s.id, title: s.title, ctaLink: s.ctaLink })}
                  onDelete={() => removeSite(s)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {editing && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/70"
          onKeyDown={(e) => e.key === 'Escape' && setEditing(null)}
        >
          <div role="dialog" aria-modal="true" aria-label="Edit page" className="w-full max-w-md rounded-2xl border border-white/10 bg-[#131b2e] p-5 flex flex-col gap-4">
            <h2 className="text-lg font-bold text-white">Edit page</h2>
            <label className="flex flex-col gap-1 text-xs text-[#c2c6d6]/70">
              Page title
              <input
                autoFocus
                value={editing.title}
                maxLength={120}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="rounded-lg bg-[#0b1326] border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#8b5cf6]/60"
              />
            </label>
            <label className="flex flex-col gap-1 text-xs text-[#c2c6d6]/70">
              CTA link
              <input
                value={editing.ctaLink}
                placeholder="https://your-offer-link.com"
                onChange={(e) => setEditing({ ...editing, ctaLink: e.target.value })}
                className="rounded-lg bg-[#0b1326] border border-white/10 px-3 py-2 text-sm text-white focus:outline-none focus:border-[#8b5cf6]/60"
              />
            </label>
            <button
              onClick={() => {
                const site = sites.find((s) => s.id === editing.id);
                setEditing(null);
                if (site) openSite(site);
              }}
              className="self-start text-xs font-bold text-[#ec4899] hover:underline"
            >
              Change the design in the builder
            </button>
            <div className="flex justify-end gap-2">
              <button onClick={() => setEditing(null)} className="px-4 py-2 rounded-lg text-sm font-bold text-[#c2c6d6] hover:bg-white/5">
                Cancel
              </button>
              <button onClick={republish} disabled={busy !== null} className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold disabled:opacity-40 ${gradient}`}>
                {busy === 'publishing' && <Loader2 className="w-4 h-4 animate-spin" />}
                {sites.find((s) => s.id === editing.id)?.published ? 'Republish' : 'Publish'}
              </button>
            </div>
          </div>
        </div>
      )}

      {mainTab === 'generate' && (
        <section className="rounded-3xl border border-white/5 bg-[#0b1326]/60 bg-[radial-gradient(ellipse_at_30%_0%,rgba(139,92,246,0.16),transparent_55%),radial-gradient(ellipse_at_80%_90%,rgba(236,72,153,0.10),transparent_55%)] p-4 sm:p-8 flex flex-col gap-5">
          {apiProblem && (
            <div className="w-full max-w-3xl mx-auto flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <span>{apiProblem}</span>
            </div>
          )}

          <div className={`w-full max-w-3xl mx-auto flex flex-col items-center gap-5 ${showHero ? 'py-6 text-center' : ''}`}>
            {showHero ? (
              <>
                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-white tracking-tight">
                  Create Your Landing Page with{' '}
                  <span className="bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] bg-clip-text text-transparent">AI</span>
                </h2>
                <p className="max-w-xl text-sm sm:text-base text-[#c2c6d6]/70">
                  Describe your idea, and AI will turn it into a professional, responsive landing page.
                </p>
              </>
            ) : (
              <div className="w-full flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2 text-sm font-bold">
                  <button onClick={() => setEditMode(true)} disabled={generating} className={`px-3 py-1.5 rounded-lg ${editMode ? 'bg-white/10 text-white' : 'text-[#c2c6d6]/60'}`}>Edit current</button>
                  <button onClick={newSite} disabled={generating} className="px-3 py-1.5 rounded-lg text-[#c2c6d6]/60 hover:text-white">New page</button>
                </div>
              </div>
            )}

            {composer}

            <span className="text-xs text-[#c2c6d6]/50">
              {limitReached
                ? 'Daily AI limit reached. It resets at 00:00 UTC.'
                : quota
                  ? `${quota.used} of ${quota.limit} AI requests used today`
                  : ''}
            </span>

            {showHero && (
              <div className="flex flex-col items-center gap-3">
                <span className="text-sm text-[#c2c6d6]/50">Try an example prompt</span>
                <div className="flex flex-wrap justify-center gap-2">
                  {EXAMPLES.map((ex) => (
                    <button
                      key={ex}
                      onClick={() => setPrompt(ex)}
                      title={ex}
                      className="max-w-full sm:max-w-sm truncate px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-sm text-[#c2c6d6]/80 hover:text-white"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

            {/* Settings + actions */}
            {(html || generating) && (
              <div className="rounded-xl border border-white/10 bg-[#131b2e] p-4 flex flex-col gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#c2c6d6]/50">Page title</span>
                    <input
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      maxLength={120}
                      className="bg-[#0b1326] border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-[#f59e0b]/50"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#c2c6d6]/50">
                      Your CTA link (all buttons go here)
                    </span>
                    <input
                      value={ctaLink}
                      onChange={(e) => setCtaLink(e.target.value)}
                      placeholder="https://your-offer-link.com/?sub=123"
                      className="bg-[#0b1326] border border-white/10 rounded-lg px-3 py-2 text-sm text-white placeholder-[#c2c6d6]/30 focus:outline-none focus:border-[#f59e0b]/50"
                    />
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => saveDraft()}
                    disabled={!html || !isDirty || busy !== null || generating}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0b1326] border border-white/10 text-sm font-bold text-white hover:bg-white/5 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {busy === 'saving' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>Save draft</span>
                  </button>
                  <button
                    onClick={publish}
                    disabled={!html || busy !== null || generating || (!!saved?.published && !hasUnpublishedChanges)}
                    className="flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-sm font-bold text-emerald-300 hover:bg-emerald-500/30 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {busy === 'publishing' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Globe className="w-4 h-4" />}
                    <span>{saved?.published ? 'Update live page' : 'Publish'}</span>
                  </button>
                  {saved?.published && (
                    <button
                      onClick={unpublish}
                      disabled={busy !== null || generating}
                      className="px-4 py-2 rounded-lg bg-[#0b1326] border border-white/10 text-sm font-bold text-[#c2c6d6] hover:text-white hover:bg-white/5 disabled:opacity-40"
                    >
                      Take offline
                    </button>
                  )}
                  {hasUnpublishedChanges && (
                    <span className="text-xs text-amber-300">Changes are not live yet.</span>
                  )}
                </div>
                {liveUrl && (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg bg-[#0b1326] border border-emerald-500/20 px-3 py-2">
                    <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="text-sm text-emerald-300 font-mono truncate min-w-0 flex-1">{liveUrl}</span>
                    <button onClick={copyLink} className="p-1.5 rounded-md hover:bg-white/10 text-[#c2c6d6]" title="Copy link">
                      <Copy className="w-4 h-4" />
                    </button>
                    <a
                      href={liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-1.5 rounded-md hover:bg-white/10 text-[#c2c6d6]"
                      title="Open live page"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Preview / code */}
            {(html || generating) && (
              <div className="rounded-xl border border-white/10 bg-[#131b2e] overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/5">
                  <div className="flex gap-1">
                    <button
                      onClick={() => setTab('preview')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${tab === 'preview' ? 'bg-white/10 text-white' : 'text-[#c2c6d6]/60 hover:text-white'}`}
                    >
                      <Eye className="w-4 h-4" /> Preview
                    </button>
                    <button
                      onClick={() => setTab('code')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${tab === 'code' ? 'bg-white/10 text-white' : 'text-[#c2c6d6]/60 hover:text-white'}`}
                    >
                      <Code2 className="w-4 h-4" /> HTML code
                    </button>
                  </div>
                  {tab === 'preview' && !generating && (
                    <div className="flex gap-1">
                      <button
                        onClick={() => setDevice('desktop')}
                        className={`p-1.5 rounded-lg ${device === 'desktop' ? 'bg-white/10 text-white' : 'text-[#c2c6d6]/60 hover:text-white'}`}
                        title="Desktop"
                      >
                        <Monitor className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => setDevice('mobile')}
                        className={`p-1.5 rounded-lg ${device === 'mobile' ? 'bg-white/10 text-white' : 'text-[#c2c6d6]/60 hover:text-white'}`}
                        title="Mobile"
                      >
                        <Smartphone className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {generating ? (
                  <div className="p-4">
                    <div className="flex items-center gap-2 text-sm text-[#f59e0b] mb-3">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>AI is writing your page… this can take up to a minute.</span>
                    </div>
                    <pre
                      ref={streamBoxRef}
                      className="h-[360px] overflow-auto bg-[#0b1326] rounded-lg p-3 text-[11px] leading-relaxed text-[#c2c6d6]/70 font-mono whitespace-pre-wrap break-all"
                    >
                      {streamText || 'Waiting for the AI…'}
                    </pre>
                  </div>
                ) : tab === 'preview' ? (
                  <div className="bg-[#0b1326] p-3 flex justify-center">
                    <iframe
                      title="Landing page preview"
                      sandbox="allow-scripts allow-popups"
                      srcDoc={previewHtml}
                      className="bg-white rounded-lg h-[640px] max-w-full"
                      style={{ width: device === 'mobile' ? 390 : '100%' }}
                    />
                  </div>
                ) : (
                  <textarea
                    value={html}
                    onChange={(e) => setHtml(e.target.value)}
                    spellCheck={false}
                    className="w-full h-[640px] bg-[#0b1326] p-3 text-xs text-[#c2c6d6] font-mono focus:outline-none resize-none"
                  />
                )}
              </div>
            )}
        </section>
      )}
    </div>
  );
}
