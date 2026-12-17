import { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getLandingHostLabel } from '../utils/shareLink';
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react';

export default function PublicLPView() {
  const navigate = useNavigate();
  const location = useLocation();
  const params = useParams<{ userId?: string; offerId?: string; shortId?: string; slug?: string }>();
  const shortId = params.shortId;
  // Admin link: /<page-name> (a slug with no id and no user/offer params)
  const hostLabel = getLandingHostLabel(); // set when opened as <label>.uagenpro.cv
  const adminSlug = !params.shortId && !params.userId && !hostLabel ? params.slug : undefined;
  const [searchParams] = useSearchParams();
  // Preview (back button) shows when opened from inside the app, or via the old ?preview=true link.
  const isPreview =
    searchParams.get('preview') === 'true' || (location.state as any)?.preview === true;

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [formattedHtml, setFormattedHtml] = useState<string>('');

  useEffect(() => {
    let active = true;

    async function fetchLandingPage() {
      if (!shortId && !adminSlug && !hostLabel && (!params.userId || !params.offerId)) {
        if (active) {
          setError('Invalid link parameters. Please check the URL.');
          setLoading(false);
        }
        return;
      }

      const freshLink = shortId || adminSlug || hostLabel;
      const cacheKey = freshLink
        ? `lp_cache_s_${freshLink}`
        : `lp_cache_${params.userId}_${params.offerId}`;
      let hasCache = false;

      // 1. Try to load cached HTML instantly from Local Storage
      try {
        // Short links always load fresh so edits (title / CTA link) show up immediately.
        const cachedHtml = freshLink ? null : localStorage.getItem(cacheKey);
        if (cachedHtml) {
          if (active) {
            setFormattedHtml(cachedHtml);
            setLoading(false); // Stop loading spinner instantly!
            hasCache = true;
          }
        }
      } catch (e) {
        console.warn('Cache read error:', e);
      }

      try {
        // 1b. Resolve short link (/p/<name>/<id>) to the owner + landing page
        let userId = params.userId as string;
        let offerId = params.offerId as string;
        // AI-built page published from the AI builder (published_sites/<id>)
        let siteData: any = null;
        if (hostLabel) {
          const siteIdPart = hostLabel.split('-').pop() || '';
          if (/^[a-z0-9]{10}$/.test(siteIdPart)) {
            try {
              const siteSnap = await getDoc(doc(db, 'published_sites', siteIdPart));
              if (siteSnap.exists()) siteData = siteSnap.data();
            } catch (e) {
              console.warn('published_sites lookup failed:', e);
            }
          }
        }

        if (!siteData && (shortId || adminSlug || hostLabel)) {
          let linkSnap: any;
          if (hostLabel) {
            // <page-name>-<10 char id>  => user link ; otherwise <page-name> => admin link
            const idPart = hostLabel.split('-').pop() || '';
            linkSnap = null;
            if (/^[a-z0-9]{10}$/.test(idPart)) {
              const userSnap = await getDoc(doc(db, 'short_links', idPart));
              if (userSnap.exists()) linkSnap = userSnap;
            }
            if (!linkSnap) {
              linkSnap = await getDoc(doc(db, 'admin_links', hostLabel));
            }
          } else {
            linkSnap = await getDoc(
              doc(db, shortId ? 'short_links' : 'admin_links', (shortId || adminSlug) as string)
            );
          }
          if (!linkSnap.exists()) {
            if (active) {
              if (!hasCache) {
                setError('This link is invalid or no longer exists.');
              }
              setLoading(false);
            }
            return;
          }
          const linkData = linkSnap.data();
          userId = linkData.userId;
          offerId = linkData.offerId;
        }

        let htmlContent = '';
        let customTitle = 'Landing Page';
        let customCtaLink = '';

        if (siteData) {
          // AI-built page: html + title + CTA link are stored together
          htmlContent = siteData.html || '';
          customTitle = siteData.title || customTitle;
          customCtaLink = /^https?:\/\//i.test(siteData.ctaLink || '') ? siteData.ctaLink : '';
        } else {
          // 2. Fetch Global Landing Page
          const offerDocRef = doc(db, 'landing_pages', offerId);
          const offerDocSnap = await getDoc(offerDocRef);

          if (!offerDocSnap.exists()) {
            if (active) {
              if (!hasCache) {
                setError('Landing page not found. It may have been deleted by the admin.');
              }
              setLoading(false);
            }
            return;
          }

          const offerData = offerDocSnap.data();
          htmlContent = offerData.code || '';
          const baseTitle = offerData.title || 'Landing Page';
          customTitle = baseTitle;

          // 3. Fetch User Override Settings (Title, CTA Link)
          const overrideDocId = `${userId}_${offerId}`;
          const overrideDocRef = doc(db, 'user_offers', overrideDocId);
          const overrideDocSnap = await getDoc(overrideDocRef);

          if (overrideDocSnap.exists()) {
            const overrideData = overrideDocSnap.data();
            if (overrideData.customTitle) {
              customTitle = overrideData.customTitle;
            }
            if (overrideData.customCtaLink) {
              customCtaLink = overrideData.customCtaLink;
            }
          }
        }

        // 4. Process and format HTML
        try {
          const parser = new DOMParser();
          const docObj = parser.parseFromString(htmlContent, 'text/html');

          // Update Document Title
          const titleEl = docObj.querySelector('title');
          if (titleEl) {
            titleEl.textContent = customTitle;
          } else {
            const newTitle = docObj.createElement('title');
            newTitle.textContent = customTitle;
            docObj.head.appendChild(newTitle);
          }

          // Force browser to retain and transmit the full landing page path
          const existingReferrer = docObj.querySelector('meta[name="referrer"]');
          if (existingReferrer) {
            existingReferrer.setAttribute('content', 'unsafe-url');
          } else {
            const referrerMeta = docObj.createElement('meta');
            referrerMeta.setAttribute('name', 'referrer');
            referrerMeta.setAttribute('content', 'unsafe-url');
            docObj.head.appendChild(referrerMeta);
          }

          // Inject back button ONLY if in preview mode
          if (isPreview) {
            const backButtonContainer = docObj.createElement('div');
            backButtonContainer.id = 'lp-back-button-container';
            backButtonContainer.setAttribute('style', "position: fixed; top: 16px; left: 16px; z-index: 2147483647; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; pointer-events: auto;");
            backButtonContainer.innerHTML = `
              <button id="lp-back-button-elem" onclick="if(window.opener){window.close();}else if(window.parent && window.parent.opener){window.parent.close();}else if(window.parent && window.parent !== window){window.parent.location.href=window.parent.location.origin+'/tools/offer-directory?tab=offers';}else{window.location.href=window.location.origin+'/tools/offer-directory?tab=offers';}" style="display: flex; align-items: center; justify-content: center; width: 44px; height: 44px; background: rgba(11, 19, 38, 0.9); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 9999px; color: #ffffff; cursor: pointer; box-shadow: 0 4px 20px rgba(0,0,0,0.4); transition: all 0.2s ease; outline: none; margin: 0; box-sizing: border-box; padding: 0;" onmouseover="this.style.background='rgba(23, 31, 51, 0.95)'; this.style.transform='translateY(-1px)'" onmouseout="this.style.background='rgba(11, 19, 38, 0.9)'; this.style.transform='translateY(0)'">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
              </button>
            `;
            docObj.body.appendChild(backButtonContainer);
          }

          // Adjust link targets to open in a new tab
          const allAnchors = Array.from(docObj.querySelectorAll('a'));
          allAnchors.forEach(a => {
            const href = a.getAttribute('href');
            if (customCtaLink && href && !href.startsWith('#')) {
              a.setAttribute('href', customCtaLink);
            }
            a.setAttribute('target', '_blank');
            a.setAttribute('rel', 'noopener');
          });

          // Statically replace onClick handlers of buttons and other common clickable targets
          const allButtons = Array.from(docObj.querySelectorAll('button:not(#lp-back-button-elem), [role="button"]:not(#lp-back-button-elem), .btn, .button, .cta, [id*="cta" i], [class*="cta" i]'));
          allButtons.forEach(btn => {
            if (customCtaLink) {
              if (btn.tagName === 'A') {
                btn.setAttribute('href', customCtaLink);
              } else {
                btn.setAttribute('onclick', `window.open('${customCtaLink}', '_blank')`);
              }
            }
            btn.setAttribute('target', '_blank');
          });

          // Inject fail-safe script to force everything to open in a new tab and intercept other redirects
          const scriptEl = docObj.createElement('script');
          scriptEl.textContent = `
            (function() {
              const overrideUrl = ${customCtaLink ? JSON.stringify(customCtaLink) : 'null'};
              
              function doRedirect(e) {
                if (e.currentTarget.id === 'lp-back-button-elem') return;
                if (e.currentTarget.tagName === 'A') return; // Let <a> tags navigate natively

                const url = overrideUrl || e.currentTarget.getAttribute('href') || e.currentTarget.getAttribute('data-href');
                if (url && !url.startsWith('#')) {
                  e.preventDefault();
                  e.stopPropagation();
                  window.open(url, '_blank');
                }
              }

              function init() {
                // Configure all <a> tags to open natively in a new tab
                document.querySelectorAll('a').forEach(a => {
                  if (a.id === 'lp-back-button-elem') return;
                  const href = a.getAttribute('href');
                  if (overrideUrl && href && !href.startsWith('#')) {
                    a.href = overrideUrl;
                  }
                  a.setAttribute('target', '_blank');
                  a.target = '_blank';
                  a.setAttribute('rel', 'noopener');
                });

                // Configure buttons and non-anchor clickables
                document.querySelectorAll('button:not(#lp-back-button-elem), [role="button"]:not(#lp-back-button-elem), input[type="button"], input[type="submit"], .btn, .button, .cta, [class*="btn"], [class*="button"], [class*="cta"]').forEach(btn => {
                  if (btn.id === 'lp-back-button-elem') return;
                  
                  // If it is an <a> tag matching these classes, treat it as a native link
                  if (btn.tagName === 'A') {
                    if (overrideUrl) {
                      btn.setAttribute('href', overrideUrl);
                    }
                    btn.setAttribute('target', '_blank');
                    btn.setAttribute('rel', 'noopener');
                    return;
                  }

                  btn.removeAttribute('target');
                  btn.setAttribute('target', '_blank');
                  if (overrideUrl) {
                    btn.removeAttribute('onclick');
                    btn.removeEventListener('click', doRedirect);
                    btn.addEventListener('click', doRedirect);
                  }
                });

                document.querySelectorAll('form').forEach(form => {
                  if (overrideUrl) {
                    form.addEventListener('submit', function(e) {
                      e.preventDefault();
                      window.open(overrideUrl, '_blank');
                    });
                  } else {
                    form.setAttribute('target', '_blank');
                  }
                });
              }

              if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', init);
              } else {
                init();
              }
            })();
          `;
          docObj.body.appendChild(scriptEl);

          htmlContent = docObj.documentElement.outerHTML;
        } catch (err) {
          console.error('Error formatting HTML content:', err);
        }

        if (active) {
          setFormattedHtml(htmlContent);
          // Cache the fresh formatted HTML
          try {
            if (!freshLink) localStorage.setItem(cacheKey, htmlContent);
          } catch (e) {
            console.warn('Cache write error:', e);
          }
        }
      } catch (err: any) {
        console.error('Error loading shared landing page:', err);
        if (active && !hasCache) {
          setError(err.message || 'An unexpected error occurred while loading this page.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    fetchLandingPage();
 
     return () => {
       active = false;
     };
   }, [shortId, adminSlug, hostLabel, params.userId, params.offerId, isPreview]);
 
   useEffect(() => {
     if (!loading && formattedHtml && !error) {
       try {
         document.open();
         document.write(formattedHtml);
         document.close();
       } catch (err) {
         console.error('Error writing landing page directly to document:', err);
       }
     }
   }, [loading, formattedHtml, error]);
 
   if (loading) {
     return (
       <div className="fixed inset-0 w-full h-full bg-[#0b1326] flex flex-col items-center justify-center z-50">
         <Loader2 className="w-12 h-12 text-[#f59e0b] animate-spin mb-4" />
         <p className="text-sm text-[#c2c6d6] font-mono tracking-widest uppercase">Loading Secure Landing Page...</p>
       </div>
     );
   }
 
   if (error) {
     return (
       <div className="fixed inset-0 w-full h-full bg-[#0b1326] flex flex-col items-center justify-center p-6 z-50 text-center">
         <div className="max-w-md bg-[#131b2e] border border-white/10 p-8 rounded-2xl shadow-2xl flex flex-col items-center">
           <AlertCircle className="w-16 h-16 text-red-500 mb-4 stroke-[1.5]" />
           <h1 className="text-xl font-bold text-white mb-2">Access Error</h1>
           <p className="text-sm text-[#c2c6d6]/80 leading-relaxed mb-6">{error}</p>
           <button
             onClick={() => window.location.href = '/'}
             className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white font-medium transition-all text-sm"
           >
             <ArrowLeft className="w-4 h-4" />
             <span>Go to Home Page</span>
           </button>
         </div>
       </div>
     );
   }
 
   return (
     <div className="fixed inset-0 w-full h-full bg-[#0b1326] flex flex-col items-center justify-center z-50">
       <Loader2 className="w-12 h-12 text-[#f59e0b] animate-spin mb-4" />
       <p className="text-sm text-[#c2c6d6] font-mono tracking-widest uppercase">Rendering Landing Page...</p>
     </div>
   );
 }
