import { useMemo, useState } from 'react';
import {
  Search,
  MessageSquare,
  Eye,
  Copy,
  Download,
  Trash2,
  Globe,
  RefreshCw,
  EyeOff,
  ExternalLink,
  Plus,
  Clock,
  X,
  Loader2,
  FolderOpen,
} from 'lucide-react';
import { AiLandingProject } from '../../types/aiLanding';
import { toMillis } from '../../services/aiLandingFirestore';
import { compileFullLandingHtml } from '../../utils/aiHtmlCompiler';
import { buildPreviewOriginAiUrl } from '../../utils/aiLandingId';
import { buildGeneratedThumbnailSvg } from '../../utils/imageOptimizer';
import { copyTextAsync } from '../../utils/shareLink';

interface AiMyProjectsPanelProps {
  projects: AiLandingProject[];
  loading: boolean;
  busyProjectId: string | null;
  onCreateNew: () => void;
  onOpenProject: (project: AiLandingProject) => void;
  onPublishProject: (project: AiLandingProject, mode: 'republish' | 'new') => Promise<void>;
  onUnpublishProject: (project: AiLandingProject) => Promise<void>;
  onDeleteProject: (project: AiLandingProject) => Promise<void>;
  onShowToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

export default function AiMyProjectsPanel({
  projects,
  loading,
  busyProjectId,
  onCreateNew,
  onOpenProject,
  onPublishProject,
  onUnpublishProject,
  onDeleteProject,
  onShowToast,
}: AiMyProjectsPanelProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [previewProject, setPreviewProject] = useState<AiLandingProject | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects.filter((proj) => {
      if (statusFilter !== 'all' && proj.status !== statusFilter) return false;
      if (q) {
        const hay = `${proj.offerName} ${proj.projectId} ${proj.publicSlug || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [projects, search, statusFilter]);

  const handleDownloadHtml = (proj: AiLandingProject) => {
    const compiled = compileFullLandingHtml({
      title: proj.offerName,
      html: proj.html,
      css: proj.css,
      js: proj.js,
      images: proj.images || { attachedImages: [] },
      forPublicView: true,
    });
    const blob = new Blob([compiled], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = (proj.offerName || proj.projectId)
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

  const handleCopyUrl = async (url: string) => {
    await copyTextAsync(Promise.resolve(url));
    onShowToast(`Copied URL: ${url}`, 'success');
  };

  if (loading) {
    return (
      <div className="rounded-2xl bg-[#131b2e]/85 border border-white/[0.08] p-12 flex flex-col items-center justify-center text-center">
        <Loader2 className="w-8 h-8 text-pink-400 animate-spin mb-3" />
        <p className="text-xs text-[#c2c6d6]/70">Loading your saved landing pages...</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Filter Header */}
      <div className="rounded-2xl bg-[#131b2e]/85 border border-white/[0.08] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white">My Projects</h2>
          <p className="text-xs text-[#c2c6d6]/60 mt-0.5 tabular-nums">
            {filtered.length} of {projects.length} private AI landing pages
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#c2c6d6]/45 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name or ID..."
              className="rounded-xl bg-[#0b1326] border border-white/10 pl-8 pr-3 py-2 text-xs text-white placeholder-[#c2c6d6]/40 focus:outline-none focus:border-pink-400/50"
            />
          </div>

          <div className="flex items-center bg-[#0b1326] p-1 rounded-xl border border-white/10">
            {(['all', 'published', 'draft'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize transition-colors ${
                  statusFilter === status
                    ? 'bg-white/10 text-white'
                    : 'text-[#c2c6d6]/60 hover:text-white'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] text-xs font-bold text-white shadow-lg"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create with AI</span>
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#131b2e]/60 border border-white/[0.08] p-12 flex flex-col items-center justify-center text-center">
          <div className="w-14 h-14 rounded-2xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center mb-4">
            <FolderOpen className="w-7 h-7 text-[#c2c6d6]/45" />
          </div>
          <h3 className="text-base font-bold text-white mb-1">No projects yet</h3>
          <p className="text-xs text-[#c2c6d6]/60 max-w-md mb-5">
            Describe a landing page in the AI Creator tab and it will appear here in your private My Projects library.
          </p>
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] text-xs font-bold text-white"
          >
            <Plus className="w-4 h-4" />
            <span>Start Building with AI</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((proj) => {
            const thumbSrc =
              proj.thumbnail ||
              proj.images?.attachedImages?.[0] ||
              buildGeneratedThumbnailSvg(
                proj.offerName,
                'AI Page',
                '#ec4899',
                '#f97316',
                '#0b1326'
              );
            const createdStr = toMillis(proj.createdAt)
              ? new Date(toMillis(proj.createdAt)).toLocaleDateString()
              : '—';
            const updatedStr = toMillis(proj.updatedAt)
              ? new Date(toMillis(proj.updatedAt)).toLocaleDateString()
              : '—';
            const isBusy = busyProjectId === proj.projectId;
            const isConfirmingDelete = confirmDeleteId === proj.projectId;

            return (
              <div
                key={proj.projectId}
                className="relative rounded-2xl bg-[#131b2e]/90 border border-white/[0.08] overflow-hidden flex flex-col justify-between"
              >
                {isConfirmingDelete && (
                  <div className="absolute inset-0 z-30 bg-[#060b18]/95 backdrop-blur-sm p-5 flex flex-col items-center justify-center text-center">
                    <Trash2 className="w-9 h-9 text-rose-400 mb-2" />
                    <h4 className="text-sm font-bold text-white mb-1">Delete Project?</h4>
                    <p className="text-xs text-[#c2c6d6]/70 mb-4">
                      "{proj.offerName}" ({proj.projectId}) will be permanently deleted.
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={async () => {
                          await onDeleteProject(proj);
                          setConfirmDeleteId(null);
                        }}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white"
                      >
                        {isBusy ? 'Deleting...' : 'Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {/* Thumbnail */}
                <div className="aspect-[16/9] bg-[#0b1326] relative overflow-hidden border-b border-white/[0.06]">
                  <img
                    src={thumbSrc}
                    alt={proj.offerName}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setPreviewProject(proj)}
                    className="absolute inset-0 bg-black/55 opacity-0 hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-xs font-bold text-white"
                  >
                    <Eye className="w-4 h-4" />
                    <span>Preview</span>
                  </button>
                </div>

                {/* Details */}
                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                      <span className="font-mono font-semibold text-orange-300">
                        {proj.projectId}
                      </span>
                      <span
                        className={`font-semibold ${
                          proj.status === 'published'
                            ? 'text-emerald-400'
                            : 'text-amber-300'
                        }`}
                      >
                        {proj.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-white truncate" title={proj.offerName}>
                      {proj.offerName}
                    </h3>

                    <div className="flex items-center gap-2 text-[11px] text-[#c2c6d6]/55 tabular-nums">
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>Created {createdStr}</span>
                      <span aria-hidden="true">·</span>
                      <span>Updated {updatedStr}</span>
                    </div>

                    {proj.publishedUrl && (
                      <div className="pt-1 flex items-center justify-between gap-2 bg-[#0b1326] border border-emerald-500/20 rounded-lg px-2.5 py-1.5">
                        <span className="text-[11px] font-mono text-emerald-300 truncate">
                          {proj.publishedUrl}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopyUrl(proj.publishedUrl!)}
                            className="p-1 text-emerald-300 hover:text-white"
                            title="Copy URL"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          {proj.publicSlug && (
                            <a
                              href={buildPreviewOriginAiUrl(proj.publicSlug)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1 text-cyan-300 hover:text-white"
                              title="Open Live"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="pt-3 border-t border-white/[0.06] space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenProject(proj)}
                        className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-white/[0.07] hover:bg-white/15 text-xs font-semibold text-white transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-pink-400" />
                        <span>Open & Chat</span>
                      </button>

                      {proj.status === 'published' ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onPublishProject(proj, 'republish')}
                          className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/25 text-xs font-semibold text-emerald-300 transition-colors disabled:opacity-50"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          <span>Republish</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onPublishProject(proj, 'new')}
                          className="flex items-center justify-center gap-1.5 py-2 rounded-xl bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] hover:brightness-110 text-xs font-bold text-white transition-all disabled:opacity-50"
                        >
                          <Globe className="w-3.5 h-3.5" />
                          <span>Publish</span>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewProject(proj)}
                        className="p-2 rounded-lg bg-[#0b1326] hover:bg-white/10 text-[#c2c6d6] hover:text-white"
                        title="Preview"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadHtml(proj)}
                        className="p-2 rounded-lg bg-[#0b1326] hover:bg-white/10 text-[#c2c6d6] hover:text-white"
                        title="Download HTML"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                      {proj.status === 'published' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onUnpublishProject(proj)}
                          className="p-2 rounded-lg bg-[#0b1326] hover:bg-amber-500/20 text-amber-300"
                          title="Unpublish"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setConfirmDeleteId(proj.projectId)}
                        className="p-2 rounded-lg bg-[#0b1326] hover:bg-rose-500/20 text-rose-400"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Sandboxed Preview Modal */}
      {previewProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-5xl h-[85vh] rounded-2xl bg-[#0b1326] border border-white/15 overflow-hidden flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#131b2e]">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-white truncate">
                  {previewProject.offerName}
                </h3>
                <p className="text-[11px] font-mono text-orange-300">
                  {previewProject.projectId} · Sandboxed Preview
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = previewProject;
                    setPreviewProject(null);
                    onOpenProject(target);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-pink-500/20 text-pink-200 text-xs font-semibold hover:bg-pink-500/30"
                >
                  Open & Chat
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewProject(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-white">
              <iframe
                title={`Preview ${previewProject.offerName}`}
                sandbox="allow-scripts allow-forms allow-popups"
                srcDoc={compileFullLandingHtml({
                  title: previewProject.offerName,
                  html: previewProject.html,
                  css: previewProject.css,
                  js: previewProject.js,
                  images: previewProject.images || { attachedImages: [] },
                  forPublicView: false,
                })}
                className="w-full h-full border-0"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
