import React, { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, FolderKanban, Layers } from 'lucide-react';
import OfferDirectory from '../components/OfferDirectory';
import LovableLandingWorkspace from '../components/ai-builder/LovableLandingWorkspace';
import AiMyProjectsPanel from '../components/ai-builder/AiMyProjectsPanel';
import { AiChatMessage, AiDailyLimitInfo, AiLandingProject } from '../types/aiLanding';
import {
  AIBackendUnavailableError,
  checkAiBackendHealth,
  defaultAiProvider,
  fetchAiDailyQuota,
} from '../services/aiLandingService';
import {
  createAiProject,
  deleteAiProject,
  fetchUserAiProjects,
  publishAiProject,
  saveAiProject,
  unpublishAiProject,
} from '../services/aiLandingFirestore';
import { detectPlaceholderCta } from '../utils/aiHtmlCompiler';
import { buildGeneratedThumbnailSvg } from '../utils/imageOptimizer';

interface OfferDirectoryPageProps {
  currentUser: any;
  onShowToast: (message: string, type: 'success' | 'info' | 'error') => void;
}

type LandingWorkspaceTab = 'creator' | 'projects' | 'directory';

export default function OfferDirectoryPage({
  currentUser,
  onShowToast,
}: OfferDirectoryPageProps) {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<LandingWorkspaceTab>('creator');
  const [projects, setProjects] = useState<AiLandingProject[]>([]);
  const [loadingProjects, setLoadingProjects] = useState<boolean>(true);
  const [activeProject, setActiveProject] = useState<AiLandingProject | null>(null);

  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isModifying, setIsModifying] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [busyProjectId, setBusyProjectId] = useState<string | null>(null);
  const [backendWarning, setBackendWarning] = useState<string | null>(null);
  const [dailyLimit, setDailyLimit] = useState<AiDailyLimitInfo | null>(null);
  const [activeProvider, setActiveProvider] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login', { replace: true });
    }
  }, [currentUser, navigate]);

  const loadProjects = useCallback(async () => {
    if (!currentUser?.uid) return;
    setLoadingProjects(true);
    try {
      const list = await fetchUserAiProjects();
      setProjects(list);
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to load your AI landing page projects.', 'error');
    } finally {
      setLoadingProjects(false);
    }
  }, [currentUser?.uid, onShowToast]);

  useEffect(() => {
    if (!currentUser?.uid) return;
    loadProjects();
    checkAiBackendHealth().then((health) => {
      if (health.provider) setActiveProvider(health.provider);
      if (!health.available || !health.configured) {
        setBackendWarning(health.message || null);
      } else {
        setBackendWarning(null);
      }
    });
    fetchAiDailyQuota().then((quota) => {
      if (quota) setDailyLimit(quota);
    });
  }, [currentUser?.uid, loadProjects]);

  const handleGenerateFromPrompt = async (
    prompt: string,
    attachedImages: string[]
  ) => {
    if (!currentUser?.uid) return;
    setIsGenerating(true);
    try {
      const result = await defaultAiProvider.generateFromPrompt(
        prompt,
        attachedImages,
        ''
      );

      const nowIso = new Date().toISOString();
      const history: AiChatMessage[] = [
        {
          role: 'user',
          content: prompt,
          timestamp: nowIso,
          imageCount: attachedImages.length || undefined,
        },
        {
          role: 'assistant',
          content:
            result.assistantMessage ||
            'Landing page created. Ask me to adjust colors, copy, layout, or sections anytime.',
          timestamp: nowIso,
        },
      ];

      const thumbnail = buildGeneratedThumbnailSvg(
        result.offerName,
        'AI Page',
        '#ec4899',
        '#f97316',
        '#0b1326'
      );

      const created = await createAiProject({
        offerName: result.offerName,
        html: result.html,
        css: result.css,
        js: result.js,
        ctaUrl: '',
        hasPlaceholderCta:
          result.hasPlaceholderCta || detectPlaceholderCta(result.html),
        images: { attachedImages },
        aiHistory: history,
        status: 'draft',
        publicSlug: null,
        publishedUrl: null,
        thumbnail,
      });

      if (result.dailyLimit) setDailyLimit(result.dailyLimit);
      if (result.provider) setActiveProvider(result.provider);

      setProjects((prev) => [created, ...prev]);
      setActiveProject(created);
      setBackendWarning(null);
      onShowToast('Landing page generated and saved to My Projects.', 'success');
    } catch (err: any) {
      if (err instanceof AIBackendUnavailableError) {
        setBackendWarning(err.message);
      }
      onShowToast(err?.message || 'Could not generate landing page.', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleModifyWithChat = async (
    project: AiLandingProject,
    instruction: string,
    attachedImages: string[]
  ) => {
    setIsModifying(true);
    try {
      const mergedImages =
        attachedImages.length > 0
          ? [...attachedImages, ...(project.images?.attachedImages || [])].slice(0, 3)
          : project.images?.attachedImages || [];

      const result = await defaultAiProvider.modifyWithChat({
        instruction,
        offerName: project.offerName,
        currentHtml: project.html,
        currentCss: project.css,
        currentJs: project.js,
        conversationHistory: project.aiHistory,
        attachedImages,
        ctaUrl: project.ctaUrl,
      });

      const nowIso = new Date().toISOString();
      const nextHistory: AiChatMessage[] = [
        ...project.aiHistory,
        {
          role: 'user',
          content: instruction,
          timestamp: nowIso,
          imageCount: attachedImages.length || undefined,
        },
        {
          role: 'assistant',
          content: result.assistantMessage || 'Updated your landing page.',
          timestamp: nowIso,
        },
      ];

      const updatedLocal: AiLandingProject = {
        ...project,
        offerName: result.offerName || project.offerName,
        html: result.html,
        css: result.css,
        js: result.js,
        hasPlaceholderCta: project.ctaUrl
          ? false
          : result.hasPlaceholderCta || detectPlaceholderCta(result.html),
        images: { attachedImages: mergedImages },
        aiHistory: nextHistory.slice(-40),
      };

      if (result.dailyLimit) setDailyLimit(result.dailyLimit);
      if (result.provider) setActiveProvider(result.provider);

      const saved = await saveAiProject(updatedLocal);
      setActiveProject(saved);
      setProjects((prev) =>
        prev.map((p) => (p.projectId === saved.projectId ? saved : p))
      );
      onShowToast('Landing page updated.', 'success');
    } catch (err: any) {
      if (err instanceof AIBackendUnavailableError) {
        setBackendWarning(err.message);
      }
      onShowToast(err?.message || 'Failed to modify landing page.', 'error');
    } finally {
      setIsModifying(false);
    }
  };

  const handleSaveProject = async (project: AiLandingProject) => {
    setIsSaving(true);
    try {
      const saved = await saveAiProject(project);
      setActiveProject((curr) =>
        curr?.projectId === saved.projectId ? saved : curr
      );
      setProjects((prev) =>
        prev.map((p) => (p.projectId === saved.projectId ? saved : p))
      );
      onShowToast('Project changes saved.', 'success');
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to save project.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handlePublishProject = async (
    project: AiLandingProject,
    mode: 'republish' | 'new'
  ) => {
    setIsPublishing(true);
    setBusyProjectId(project.projectId);
    try {
      const published = await publishAiProject(project, mode);
      setActiveProject((curr) =>
        curr?.projectId === published.projectId ? published : curr
      );
      setProjects((prev) =>
        prev.map((p) => (p.projectId === published.projectId ? published : p))
      );
      onShowToast(
        published.publishedUrl
          ? `Published! Live URL: ${published.publishedUrl}`
          : 'Landing page published.',
        'success'
      );
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to publish landing page.', 'error');
    } finally {
      setIsPublishing(false);
      setBusyProjectId(null);
    }
  };

  const handleUnpublishProject = async (project: AiLandingProject) => {
    setBusyProjectId(project.projectId);
    try {
      const updated = await unpublishAiProject(project);
      setActiveProject((curr) =>
        curr?.projectId === updated.projectId ? updated : curr
      );
      setProjects((prev) =>
        prev.map((p) => (p.projectId === updated.projectId ? updated : p))
      );
      onShowToast('Landing page unpublished.', 'info');
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to unpublish landing page.', 'error');
    } finally {
      setBusyProjectId(null);
    }
  };

  const handleDeleteProject = async (project: AiLandingProject) => {
    setBusyProjectId(project.projectId);
    try {
      await deleteAiProject(project);
      setProjects((prev) =>
        prev.filter((p) => p.projectId !== project.projectId)
      );
      setActiveProject((curr) =>
        curr?.projectId === project.projectId ? null : curr
      );
      onShowToast('Project deleted.', 'info');
    } catch (err: any) {
      onShowToast(err?.message || 'Failed to delete project.', 'error');
    } finally {
      setBusyProjectId(null);
    }
  };

  if (!currentUser) return null;

  return (
    <div className="flex-grow animate-fade-in flex flex-col gap-5 pb-12">
      {/* Integrated Landing Page Workspace Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Landing Page workspace views"
          className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-[#131b2e]/90 border border-white/10"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'creator'}
            onClick={() => setActiveTab('creator')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'creator'
                ? 'bg-gradient-to-r from-[#8b5cf6] via-[#ec4899] to-[#f97316] text-white shadow-lg'
                : 'text-[#c2c6d6]/75 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate with AI</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'projects'}
            onClick={() => setActiveTab('projects')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'projects'
                ? 'bg-white/10 text-white border border-white/15'
                : 'text-[#c2c6d6]/75 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <FolderKanban className="w-4 h-4 text-pink-400" />
            <span>My Projects</span>
            <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-[11px] font-mono tabular-nums text-[#c2c6d6]">
              {projects.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'directory'}
            onClick={() => setActiveTab('directory')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
              activeTab === 'directory'
                ? 'bg-white/10 text-white border border-white/15'
                : 'text-[#c2c6d6]/75 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Layers className="w-4 h-4 text-amber-400" />
            <span>Offer Directory</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'creator' && (
        <LovableLandingWorkspace
          project={activeProject}
          isGenerating={isGenerating}
          isModifying={isModifying}
          isSaving={isSaving}
          isPublishing={isPublishing}
          backendWarning={backendWarning}
          dailyLimit={dailyLimit}
          activeProvider={activeProvider}
          onGenerateFromPrompt={handleGenerateFromPrompt}
          onModifyWithChat={handleModifyWithChat}
          onUpdateProjectLocal={(updated) => {
            setActiveProject(updated);
            setProjects((prev) =>
              prev.map((p) => (p.projectId === updated.projectId ? updated : p))
            );
          }}
          onSaveProject={handleSaveProject}
          onPublishProject={handlePublishProject}
          onNewChat={() => setActiveProject(null)}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === 'projects' && (
        <AiMyProjectsPanel
          projects={projects}
          loading={loadingProjects}
          busyProjectId={busyProjectId}
          onCreateNew={() => {
            setActiveProject(null);
            setActiveTab('creator');
          }}
          onOpenProject={(proj) => {
            setActiveProject(proj);
            setActiveTab('creator');
          }}
          onPublishProject={handlePublishProject}
          onUnpublishProject={handleUnpublishProject}
          onDeleteProject={handleDeleteProject}
          onShowToast={onShowToast}
        />
      )}

      {activeTab === 'directory' && (
        <OfferDirectory
          onShowToast={onShowToast}
          onBack={() => navigate('/tools')}
          currentUser={currentUser}
        />
      )}
    </div>
  );
}
