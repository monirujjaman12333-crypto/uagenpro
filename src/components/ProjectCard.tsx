import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Edit, Share2, Trash2 } from 'lucide-react';

interface ProjectCardProps {
  key?: string;
  title: string;
  html: string;
  status: string;
  live: boolean;
  updatedAt: number;
  disabled: boolean;
  /** Public link of a published page. Empty for drafts. */
  url: string;
  onOpen: () => void;
  onShare: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** A saved AI page shown like an Offer Directory card, with a scaled-down preview of the page. */
export default function ProjectCard(p: ProjectCardProps) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => setScale(entry.contentRect.width / 1280));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  const overlay = 'absolute inset-0 flex items-center justify-center text-white bg-black/0 hover:bg-black/40 focus-visible:bg-black/40';
  const openIcon = <ExternalLink className="w-8 h-8 opacity-0 group-hover:opacity-100" />;
  const iconButton = 'p-2 rounded-lg text-white shadow-lg';

  return (
    <article className="group rounded-2xl overflow-hidden border border-white/10 bg-[#171f33] hover:border-[#f59e0b]/50 transition-colors">
      <div ref={boxRef} className="relative aspect-[4/3] overflow-hidden bg-white">
        <iframe
          title={`Preview of ${p.title}`}
          srcDoc={p.html}
          sandbox=""
          loading="lazy"
          tabIndex={-1}
          aria-hidden="true"
          className="absolute top-0 left-0 w-[1280px] h-[960px] origin-top-left pointer-events-none"
          style={{ transform: `scale(${scale})` }}
        />
        {p.url ? (
          <a href={p.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${p.title} in a new tab`} className={overlay}>
            {openIcon}
          </a>
        ) : (
          <button onClick={p.onOpen} disabled={p.disabled} aria-label={`Open ${p.title} in the builder`} className={overlay}>
            {openIcon}
          </button>
        )}
        <span className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/80 text-xs font-bold ${p.live ? 'text-emerald-400' : 'text-white'}`}>
          {p.status}
        </span>
        <div className="absolute top-3 right-3 flex gap-2">
          <button onClick={p.onShare} aria-label="Copy page link" title="Copy link" className={`${iconButton} bg-emerald-600`}>
            <Share2 className="w-4 h-4" />
          </button>
          <button onClick={p.onEdit} disabled={p.disabled} aria-label="Edit title and link" title="Edit" className={`${iconButton} bg-blue-600`}>
            <Edit className="w-4 h-4" />
          </button>
          <button onClick={p.onDelete} disabled={p.disabled} aria-label="Delete page" title="Delete" className={`${iconButton} bg-red-600`}>
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
      <div className="p-4">
        <h3 className="text-base font-bold text-white truncate">{p.title}</h3>
        <div className="flex items-center justify-between gap-2 mt-2">
          <span className="text-xs text-[#c2c6d6]/60">{new Date(p.updatedAt).toLocaleDateString()}</span>
          <button onClick={p.onShare} className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 text-xs font-bold text-emerald-400">
            <Share2 className="w-3.5 h-3.5" /> Share
          </button>
        </div>
      </div>
    </article>
  );
}
