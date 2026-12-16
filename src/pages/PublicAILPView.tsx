import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Loader2, AlertCircle, Lock, ArrowLeft } from 'lucide-react';
import { fetchPublishedAiPage } from '../services/aiLandingFirestore';
import { AiPublishedPage } from '../types/aiLanding';
import { compileFullLandingHtml } from '../utils/aiHtmlCompiler';

export default function PublicAILPView() {
  const { uniqueSlug, uniqueId } = useParams<{
    uniqueSlug?: string;
    uniqueId?: string;
  }>();

  const targetSlug = (uniqueSlug || uniqueId || '').trim();

  const [loading, setLoading] = useState(true);
  const [pageData, setPageData] = useState<AiPublishedPage | null>(null);
  const [errorKind, setErrorKind] = useState<'not-found' | 'unavailable' | null>(
    null
  );

  useEffect(() => {
    let active = true;

    async function load() {
      if (!targetSlug || !/^[a-z0-9][a-z0-9-]{3,110}$/.test(targetSlug)) {
        if (active) {
          setErrorKind('not-found');
          setLoading(false);
        }
        return;
      }

      try {
        const pub = await fetchPublishedAiPage(targetSlug);
        if (!active) return;

        if (!pub) {
          setErrorKind('unavailable');
        } else {
          setPageData(pub);
          if (pub.offerName) {
            document.title = pub.offerName;
          }
        }
      } catch {
        if (active) {
          setErrorKind('unavailable');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [targetSlug]);

  const compiledHtml = useMemo(() => {
    if (!pageData) return '';
    return compileFullLandingHtml({
      title: pageData.offerName,
      html: pageData.html,
      css: pageData.css,
      js: pageData.js,
      images: pageData.images || { attachedImages: [] },
      forPublicView: true,
    });
  }, [pageData]);

  if (loading) {
    return (
      <div className="fixed inset-0 w-full h-full bg-[#0b1326] flex flex-col items-center justify-center z-50">
        <Loader2 className="w-10 h-10 text-pink-400 animate-spin mb-3" />
        <p className="text-xs text-[#c2c6d6] font-mono tracking-widest uppercase">
          Loading Landing Page...
        </p>
      </div>
    );
  }

  if (errorKind || !pageData) {
    const isNotFound = errorKind === 'not-found';
    return (
      <div className="fixed inset-0 w-full h-full bg-[#0b1326] flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full rounded-2xl bg-[#131b2e] border border-white/10 p-8 shadow-2xl flex flex-col items-center">
          {isNotFound ? (
            <AlertCircle className="w-14 h-14 text-rose-400 mb-4 stroke-[1.5]" />
          ) : (
            <Lock className="w-14 h-14 text-amber-400 mb-4 stroke-[1.5]" />
          )}
          <h1 className="text-xl font-bold text-white mb-2">
            {isNotFound ? '404 — Landing Page Not Found' : 'Page Unavailable'}
          </h1>
          <p className="text-sm text-[#c2c6d6]/75 leading-relaxed mb-6">
            {isNotFound
              ? 'This landing page link is invalid or does not exist.'
              : 'This landing page is currently unpublished or has been removed by its owner.'}
          </p>
          <a
            href="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white text-sm font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Go to Home</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <iframe
      title={pageData.offerName}
      sandbox="allow-scripts allow-forms allow-popups allow-top-navigation-by-user-activation"
      srcDoc={compiledHtml}
      className="fixed inset-0 w-full h-full border-0 bg-white"
    />
  );
}
