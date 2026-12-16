import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Send,
  Paperclip,
  X,
  Loader2,
  Monitor,
  Tablet,
  Smartphone,
  Globe,
  Copy,
  Check,
  ExternalLink,
  Download,
  Save,
  Plus,
  Link2,
  AlertTriangle,
  MessageSquare,
  Eye,
  RefreshCw,
} from 'lucide-react';
import { motion } from 'motion/react';
import { AiDailyLimitInfo, AiLandingProject } from '../../types/aiLanding';
import {
  applyCtaUrlToHtml,
  compileFullLandingHtml,
  detectPlaceholderCta,
  sanitizeCtaUrl,
} from '../../utils/aiHtmlCompiler';
import { buildPreviewOriginAiUrl } from '../../utils/aiLandingId';
import { optimizeImageFile } from '../../utils/imageOptimizer';
import { copyTextAsync } from '../../utils/shareLink';

interface LovableLandingWorkspaceProps {
  project: AiLandingProject | null;
  isGenerating: boolean;
  isModifying: boolean;
  isSaving: boolean;
  isPublishing: boolean;
  backendWarning: string | null;
  dailyLimit: AiDailyLimitInfo | null;
  activeProvider: string | null;
  onGenerateFromPrompt: (prompt: string, attachedImages: string[]) => Promise<void>;
  onModifyWithChat: (
    project: AiLandingProject,
    instruction: string,
    attachedImages: string[]
  ) => Promise<void>;
  onUpdateProjectLocal: (project: AiLandingProject) => void;
  onSaveProject: (project: AiLandingProject) => Promise<void>;
  onPublishProject: (project: AiLandingProject, mode: 'republish' | 'new') => Promise<void>;
  onNewChat: () => void;
  onShowToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

type ViewportMode = 'desktop' | 'tablet' | 'mobile';
type MobilePane = 'chat' | 'preview';

const STARTER_EXAMPLES = [
  'Create a professional USA Walmart gift card landing page with a beautiful hero section, attractive CTA button, benefits, FAQ, and mobile responsive design.',
  'Create a professional US job application landing page with a modern design and a clear application CTA.',
  'Create a sleek finance & personal savings newsletter signup landing page with dark purple and orange accents.',
];

const FOLLOWUP_CHIPS = [
  'Make the design more professional.',
  'Change the background color to purple.',
  'Make the CTA button larger.',
  'Add a new FAQ section.',
  'Make the mobile design better.',
];

export default function LovableLandingWorkspace({
  project,
  isGenerating,
  isModifying,
  isSaving,
  isPublishing,
  backendWarning,
  dailyLimit,
  activeProvider,
  onGenerateFromPrompt,
  onModifyWithChat,
  onUpdateProjectLocal,
  onSaveProject,
  onPublishProject,
  onNewChat,
  onShowToast,
}: LovableLandingWorkspaceProps) {
  const [promptInput, setPromptInput] = useState('');
  const [pendingImages, setPendingImages] = useState<string[]>([]);
  const [isOptimizingImg, setIsOptimizingImg] = useState(false);

  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [mobilePane, setMobilePane] = useState<MobilePane>('preview');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [showPublishMenu, setShowPublishMenu] = useState(false);

  // CTA URL editor & pre-publish check modal
  const [ctaUrlDraft, setCtaUrlDraft] = useState('');
  const [showCtaModal, setShowCtaModal] = useState(false);
  const [pendingPublishMode, setPendingPublishMode] = useState<'republish' | 'new'>('new');

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setCtaUrlDraft(project?.ctaUrl || '');
  }, [project?.projectId, project?.ctaUrl]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [project?.aiHistory?.length, isModifying]);

  const compiledHtml = useMemo(() => {
    if (!project) return '';
    return compileFullLandingHtml({
      title: project.offerName,
      html: project.html,
      css: project.css,
      js: project.js,
      images: project.images || { attachedImages: [] },
      forPublicView: false,
    });
  }, [project]);

  const handleAttachFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = Math.max(0, 3 - pendingImages.length);
    if (remaining === 0) {
      onShowToast('Maximum 3 images can be attached per message.', 'info');
      return;
    }
    setIsOptimizingImg(true);
    try {
      const selected = Array.from(files).slice(0, remaining);
      const compressed = await Promise.all(
        selected.map((file) =>
          optimizeImageFile(file, { maxWidth: 1000, maxHeight: 800, quality: 0.76 })
        )
      );
      setPendingImages((prev) => [...prev, ...compressed]);
    } catch (err: any) {
      onShowToast(err?.message || 'Could not process attached image.', 'error');
    } finally {
      setIsOptimizingImg(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleSend = async (e?: React.FormEvent, overrideText?: string) => {
    e?.preventDefault();
    const text = (overrideText ?? promptInput).trim();
    if (!text || isGenerating || isModifying) return;

    const imagesToSend = [...pendingImages];
    if (!overrideText) {
      setPromptInput('');
    }
    setPendingImages([]);

    if (!project) {
      await onGenerateFromPrompt(text, imagesToSend);
    } else {
      await onModifyWithChat(project, text, imagesToSend);
    }
  };

  const handleApplyCtaUrl = (customUrl?: string): AiLandingProject | null => {
    if (!project) return null;
    const rawUrl = (customUrl ?? ctaUrlDraft).trim();
    const safeUrl = sanitizeCtaUrl(rawUrl);
    if (safeUrl === '#cta-placeholder') {
      onShowToast('Please enter a valid http:// or https:// destination URL.', 'error');
      return null;
    }
    const updatedHtml = applyCtaUrlToHtml(project.html, safeUrl);
    const updated: AiLandingProject = {
      ...project,
      html: updatedHtml,
      ctaUrl: safeUrl,
      hasPlaceholderCta: detectPlaceholderCta(updatedHtml),
    };
    onUpdateProjectLocal(updated);
    onShowToast('CTA destination URL applied.', 'success');
    return updated;
  };

  const handlePublishClick = async (mode: 'republish' | 'new') => {
    if (!project) return;
    setShowPublishMenu(false);

    // Check if CTA link is still a placeholder and user hasn't supplied an affiliate URL yet
    if ((project.hasPlaceholderCta || !project.ctaUrl) && !ctaUrlDraft.trim()) {
      setPendingPublishMode(mode);
      setShowCtaModal(true);
      return;
    }

    let projectToPublish = project;
    if (ctaUrlDraft.trim() && ctaUrlDraft.trim() !== project.ctaUrl) {
      const updated = handleApplyCtaUrl(ctaUrlDraft);
      if (!updated) return;
      projectToPublish = updated;
    }

    await onPublishProject(projectToPublish, mode);
  };

  const handleDownloadHtml = () => {
    if (!project) return;
    const blob = new Blob([compiledHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (project.offerName || project.projectId)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.download = `${safeName || 'landing-page'}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    onShowToast('HTML file downloaded.', 'success');
  };

  const handleCopyPublishedUrl = async () => {
    if (!project?.publishedUrl) return;
    await copyTextAsync(Promise.resolve(project.publishedUrl));
    setCopiedUrl(true);
    onShowToast(`Copied URL: ${project.publishedUrl}`, 'success');
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  // =========================================================================
  // VIEW 1: LOVABLE-STYLE INITIAL CENTERED PROMPT CANVAS (NO PROJECT YET)
  // =========================================================================
  if (!project) {
    return (
      <div className="relative rounded-3xl bg-[#0b1326]/90 border border-white/[0.08] overflow-hidden min-h-[580px] flex flex-col items-center justify-center px-4 py-12 sm:px-8">
        {/* Ambient Purple / Pink / Orange Glows */}
        <div className="absolute top-[-20%] left-[10%] w-[420px] h-[420px] rounded-full bg-purple-600/20 blur-[130px] pointer-events-none" />
        <div className="absolute bottom-[-20%] right-[10%] w-[420px] h-[420px] rounded-full bg-orange-500/15 blur-[130px] pointer-events-none" />
        <div className="absolute top-[20%] right-[25%] w-[300px] h-[300px] rounded-full bg-pink-500/15 blur-[120px] pointer-events-none" />

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="relative z-10 w-full max-w-3xl mx-auto text-center space-y-6"
        >
          {backendWarning && (
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-left flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-100/90 leading-relaxed">{backendWarning}</p>
            </div>
          )}

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Create Your Landing Page with{' '}
              <span className="bg-gradient-to-r from-[#a855f7] via-[#ec4899] to-[#f97316] bg-clip-text text-transparent">
                AI
              </span>
            </h1>
            <p className="text-sm sm:text-base text-[#c2c6d6]/75 max-w-xl mx-auto leading-relaxed">
              Describe your idea, and AI will turn it into a professional, responsive landing page.
            </p>
          </div>

          {/* Centered Lovable-Style Chat Input Box */}
          <form
            onSubmit={(e) => handleSend(e)}
            className="rounded-2xl bg-[#131b2e]/95 border border-white/15 shadow-[0_20px_60px_rgba(0,0,0,0.45)] p-3 sm:p-4 text-left transition-all focus-within:border-pink-400/50"
          >
            {pendingImages.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3 pb-3 border-b border-white/[0.08]">
                {pendingImages.map((img, idx) => (
                  <div
                    key={idx}
                    className="relative w-16 h-14 rounded-xl overflow-hidden border border-white/15 bg-[#0b1326]"
                  >
                    <img
                      src={img}
                      alt={`Attachment ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setPendingImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="absolute top-1 right-1 p-0.5 rounded-full bg-black/75 text-white hover:bg-rose-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <textarea
              rows={3}
              value={promptInput}
              onChange={(e) => setPromptInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Describe the landing page you want to create..."
              disabled={isGenerating}
              className="w-full bg-transparent text-sm sm:text-base text-white placeholder-[#c2c6d6]/45 focus:outline-none resize-none leading-relaxed"
            />

            <div className="flex items-center justify-between gap-3 pt-3 mt-2 border-t border-white/[0.06]">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => handleAttachFiles(e.target.files)}
                />
                <button
                  type="button"
                  disabled={isGenerating || isOptimizingImg}
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-xs font-medium text-[#c2c6d6] hover:text-white transition-colors"
                >
                  {isOptimizingImg ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Paperclip className="w-3.5 h-3.5 text-pink-400" />
                  )}
                  <span>Attach Image</span>
                </button>
                {dailyLimit && (
                  <span className="text-[11px] font-mono text-[#c2c6d6]/55 tabular-nums pl-1">
                    {dailyLimit.remaining}/{dailyLimit.limit} today
                    {activeProvider ? ` · ${activeProvider === 'gemini' ? 'Gemini' : 'Workers AI'}` : ''}
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={isGenerating || !promptInput.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] hover:brightness-110 text-xs sm:text-sm font-bold text-white shadow-[0_8px_24px_rgba(236,72,153,0.35)] transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Generating...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Generate</span>
                  </>
                )}
              </button>
            </div>
          </form>

          {/* Example Prompts */}
          <div className="space-y-2 pt-2">
            <p className="text-[11px] font-medium text-[#c2c6d6]/50">
              Try an example prompt
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              {STARTER_EXAMPLES.map((example, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={isGenerating}
                  onClick={() => setPromptInput(example)}
                  className="text-left text-xs px-3.5 py-2 rounded-xl bg-[#131b2e]/80 hover:bg-[#1a2440] border border-white/[0.08] hover:border-pink-400/35 text-[#c2c6d6]/85 hover:text-white transition-all max-w-xs truncate"
                  title={example}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // =========================================================================
  // VIEW 2: SPLIT-SCREEN CHAT + SANDBOXED LIVE PREVIEW WORKSPACE
  // =========================================================================
  const previewWidthClass =
    viewport === 'mobile'
      ? 'w-[375px]'
      : viewport === 'tablet'
      ? 'w-[768px]'
      : 'w-full';

  return (
    <div className="space-y-3.5">
      {/* Top Preview & Publish Action Bar */}
      <div className="rounded-2xl bg-[#131b2e]/95 border border-white/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#0b1326] hover:bg-white/[0.07] border border-white/10 text-xs font-semibold text-white transition-colors shrink-0"
          >
            <Plus className="w-3.5 h-3.5 text-pink-400" />
            <span>New Page</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate max-w-[180px] sm:max-w-[280px]">
                {project.offerName}
              </h2>
              <span className="text-[11px] font-mono text-orange-300 tabular-nums shrink-0">
                {project.projectId}
              </span>
            </div>
            <p className="text-[11px] text-[#c2c6d6]/55 tabular-nums">
              {project.status === 'published' ? 'Published' : 'Draft'}
              {project.hasPlaceholderCta ? ' · CTA needs destination URL' : ''}
              {dailyLimit ? ` · ${dailyLimit.remaining}/${dailyLimit.limit} left today` : ''}
            </p>
          </div>
        </div>

        {/* Viewport Device Switcher */}
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[#0b1326] p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setViewport('desktop')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewport === 'desktop'
                  ? 'bg-white/10 text-white'
                  : 'text-[#c2c6d6]/55 hover:text-white'
              }`}
              title="Desktop Preview"
            >
              <Monitor className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewport('tablet')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewport === 'tablet'
                  ? 'bg-white/10 text-white'
                  : 'text-[#c2c6d6]/55 hover:text-white'
              }`}
              title="Tablet Preview"
            >
              <Tablet className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewport('mobile')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewport === 'mobile'
                  ? 'bg-white/10 text-white'
                  : 'text-[#c2c6d6]/55 hover:text-white'
              }`}
              title="Mobile Preview"
            >
              <Smartphone className="w-4 h-4" />
            </button>
          </div>

          {/* Mobile Chat/Preview Switcher */}
          <div className="flex lg:hidden items-center bg-[#0b1326] p-1 rounded-xl border border-white/10">
            <button
              type="button"
              onClick={() => setMobilePane('chat')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                mobilePane === 'chat'
                  ? 'bg-purple-500/25 text-purple-200'
                  : 'text-[#c2c6d6]/60'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Chat</span>
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('preview')}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
                mobilePane === 'preview'
                  ? 'bg-orange-500/25 text-orange-200'
                  : 'text-[#c2c6d6]/60'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Preview</span>
            </button>
          </div>
        </div>

        {/* Save, Download, Publish */}
        <div className="flex flex-wrap items-center gap-2 relative">
          <button
            type="button"
            disabled={isSaving}
            onClick={() => onSaveProject(project)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b1326] hover:bg-white/[0.08] border border-white/15 text-xs font-semibold text-white transition-all disabled:opacity-50 whitespace-nowrap"
          >
            {isSaving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Save className="w-3.5 h-3.5 text-cyan-400" />
            )}
            <span>Save</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadHtml}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0b1326] hover:bg-white/[0.08] border border-white/15 text-xs font-semibold text-white transition-all whitespace-nowrap"
            title="Download HTML"
          >
            <Download className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">HTML</span>
          </button>

          {project.status === 'published' && project.publicSlug ? (
            <div className="relative">
              <button
                type="button"
                disabled={isPublishing}
                onClick={() => setShowPublishMenu((v) => !v)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] hover:brightness-110 text-xs font-bold text-white shadow-lg transition-all disabled:opacity-50 whitespace-nowrap"
              >
                {isPublishing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Republish</span>
              </button>

              {showPublishMenu && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-[#0b1326] border border-white/15 shadow-2xl p-1.5 z-40 space-y-1">
                  <button
                    type="button"
                    onClick={() => handlePublishClick('republish')}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-white hover:bg-white/10 transition-colors"
                  >
                    Update Existing Public URL
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePublishClick('new')}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-semibold text-orange-300 hover:bg-white/10 transition-colors"
                  >
                    Publish as New Page
                  </button>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              disabled={isPublishing}
              onClick={() => handlePublishClick('new')}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] hover:brightness-110 text-xs font-bold text-white shadow-lg transition-all disabled:opacity-50 whitespace-nowrap"
            >
              {isPublishing ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Globe className="w-3.5 h-3.5" />
              )}
              <span>Publish</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact Affiliate / CTA Destination Bar + Published URL Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div
          className={`${
            project.publishedUrl ? 'lg:col-span-6' : 'lg:col-span-12'
          } rounded-xl bg-[#131b2e]/85 border ${
            project.hasPlaceholderCta
              ? 'border-amber-500/35'
              : 'border-white/[0.08]'
          } px-3.5 py-2 flex items-center gap-2`}
        >
          <Link2
            className={`w-4 h-4 shrink-0 ${
              project.hasPlaceholderCta ? 'text-amber-400' : 'text-cyan-400'
            }`}
          />
          <input
            type="url"
            value={ctaUrlDraft}
            onChange={(e) => setCtaUrlDraft(e.target.value)}
            placeholder="Paste affiliate or CTA destination URL (e.g. https://...)"
            className="flex-1 bg-transparent text-xs text-white placeholder-[#c2c6d6]/45 focus:outline-none min-w-0"
          />
          <button
            type="button"
            onClick={() => handleApplyCtaUrl()}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white shrink-0 transition-colors"
          >
            Set Link
          </button>
        </div>

        {project.status === 'published' && project.publishedUrl && (
          <div className="lg:col-span-6 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3.5 py-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0 text-xs">
              <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="font-mono text-emerald-200 truncate">
                {project.publishedUrl}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyPublishedUrl}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 text-xs font-semibold"
              >
                {copiedUrl ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedUrl ? 'Copied' : 'Copy'}</span>
              </button>
              {project.publicSlug && (
                <a
                  href={buildPreviewOriginAiUrl(project.publicSlug)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-white text-xs font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Open</span>
                </a>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Split-Screen Chat (Left) + Sandboxed Live Preview (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* LEFT: AI CONVERSATION PANEL */}
        <div
          className={`lg:col-span-4 rounded-2xl bg-[#131b2e]/95 border border-white/10 flex flex-col h-[700px] overflow-hidden ${
            mobilePane === 'chat' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="px-4 py-3 border-b border-white/[0.08] bg-[#0b1326]/70 flex items-center justify-between">
            <span className="text-xs font-bold text-white">AI Chat Assistant</span>
            <span className="text-[11px] text-[#c2c6d6]/55 tabular-nums">
              {project.aiHistory.length} messages
            </span>
          </div>

          {/* Conversation Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {project.aiHistory.map((msg, idx) => (
              <div
                key={idx}
                className={`flex flex-col ${
                  msg.role === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-gradient-to-r from-[#8b5cf6]/30 to-[#ec4899]/30 border border-pink-400/30 text-white'
                      : 'bg-[#0b1326] border border-white/[0.08] text-[#dae2fd]'
                  }`}
                >
                  {msg.content}
                  {msg.imageCount && msg.imageCount > 0 ? (
                    <span className="block mt-1 text-[10px] text-pink-300">
                      Attached {msg.imageCount} image(s)
                    </span>
                  ) : null}
                </div>
              </div>
            ))}

            {isModifying && (
              <div className="flex items-start">
                <div className="rounded-2xl px-3.5 py-2.5 bg-[#0b1326] border border-white/[0.08] text-xs text-[#c2c6d6] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-pink-400" />
                  <span>Updating landing page...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Follow-Up Suggestions */}
          <div className="px-3 py-2 border-t border-white/[0.06] bg-[#0b1326]/40 flex gap-1.5 overflow-x-auto scrollbar-none">
            {FOLLOWUP_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={isModifying}
                onClick={() => handleSend(undefined, chip)}
                className="px-2.5 py-1 rounded-lg bg-[#131b2e] hover:bg-white/10 border border-white/10 text-[11px] text-[#c2c6d6] hover:text-white whitespace-nowrap shrink-0 transition-colors disabled:opacity-50"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Chat Input */}
          <form
            onSubmit={(e) => handleSend(e)}
            className="p-3 border-t border-white/[0.08] bg-[#0b1326]/80 space-y-2"
          >
            {pendingImages.length > 0 && (
              <div className="flex gap-1.5 flex-wrap">
                {pendingImages.map((img, i) => (
                  <div
                    key={i}
                    className="relative w-11 h-10 rounded-lg overflow-hidden border border-white/15"
                  >
                    <img src={img} alt={`Attach ${i + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() =>
                        setPendingImages((prev) => prev.filter((_, idx) => idx !== i))
                      }
                      className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/75 text-white"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-end gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => handleAttachFiles(e.target.files)}
              />
              <button
                type="button"
                disabled={isModifying || isOptimizingImg}
                onClick={() => fileInputRef.current?.click()}
                className="p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[#c2c6d6] hover:text-white shrink-0"
                title="Attach reference or hero image"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <textarea
                rows={2}
                value={promptInput}
                onChange={(e) => setPromptInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Tell AI what to change..."
                disabled={isModifying}
                className="flex-1 rounded-xl bg-[#131b2e] border border-white/10 px-3 py-2 text-xs text-white placeholder-[#c2c6d6]/45 focus:outline-none focus:border-pink-400/50 resize-none"
              />

              <button
                type="submit"
                disabled={isModifying || !promptInput.trim()}
                className="p-2.5 rounded-xl bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] text-white disabled:opacity-50 shrink-0"
                title="Send instruction"
              >
                {isModifying ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT: SANDBOXED LIVE PREVIEW PANEL */}
        <div
          className={`lg:col-span-8 rounded-2xl bg-[#060b18] border border-white/10 overflow-hidden flex flex-col h-[700px] ${
            mobilePane === 'preview' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          <div className="flex-1 flex items-center justify-center p-2 sm:p-4 overflow-auto">
            <div
              className={`${previewWidthClass} max-w-full h-full bg-white rounded-xl overflow-hidden border border-white/10 shadow-2xl transition-all duration-200`}
            >
              <iframe
                title={`Live Preview - ${project.offerName}`}
                sandbox="allow-scripts allow-forms allow-popups"
                srcDoc={compiledHtml}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Pre-Publish Destination URL Prompt Modal */}
      {showCtaModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-[#131b2e] border border-white/15 p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  Add Destination / Affiliate URL
                </h3>
                <p className="text-xs text-[#c2c6d6]/70 mt-1 leading-relaxed">
                  Your landing page CTA button currently uses a placeholder link. Paste your affiliate or destination URL before publishing.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCtaModal(false)}
                className="p-1 rounded-lg hover:bg-white/10 text-[#c2c6d6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <input
              type="url"
              value={ctaUrlDraft}
              onChange={(e) => setCtaUrlDraft(e.target.value)}
              placeholder="https://your-affiliate-or-offer-url.com"
              className="w-full rounded-xl bg-[#0b1326] border border-white/15 px-3.5 py-2.5 text-sm text-white placeholder-[#c2c6d6]/40 focus:outline-none focus:border-pink-400/60"
            />

            <div className="flex flex-col sm:flex-row gap-2 pt-2">
              <button
                type="button"
                onClick={async () => {
                  const updated = handleApplyCtaUrl(ctaUrlDraft);
                  if (!updated) return;
                  setShowCtaModal(false);
                  await onPublishProject(updated, pendingPublishMode);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] text-xs font-bold text-white"
              >
                Apply URL & Publish
              </button>
              <button
                type="button"
                onClick={async () => {
                  setShowCtaModal(false);
                  await onPublishProject(project, pendingPublishMode);
                }}
                className="py-2.5 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-[#c2c6d6] hover:text-white"
              >
                Publish as Placeholder
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
