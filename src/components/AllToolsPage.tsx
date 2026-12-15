import type { CSSProperties } from 'react';
import { ArrowRight } from 'lucide-react';
import { AppUser } from '../types';
import { DASHBOARD_TOOLS, DashboardToolItem } from '../config/dashboardTools';

interface AllToolsPageProps {
  onSelectTool: (tool: DashboardToolItem['id']) => void;
  currentUser:
    | AppUser
    | {
        name: string;
        email: string;
        role: string;
        expiryDate?: string;
        durationDays?: number | string;
        approvedAt?: string;
      }
    | null;
}

export default function AllToolsPage({
  onSelectTool,
  currentUser,
}: AllToolsPageProps) {
  return (
    <div className="w-full min-w-0 max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Welcome Card */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-white/[0.05] via-white/[0.02] to-transparent border border-white/10 p-5 sm:p-6 shadow-xl">
        <div className="absolute top-0 right-0 w-[30%] h-full bg-gradient-to-l from-[#22d3ee]/10 to-transparent filter blur-2xl rounded-full pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] bg-[#22d3ee]/10 text-[#22d3ee] px-2.5 py-0.5 rounded-full border border-[#22d3ee]/20 font-mono tracking-widest uppercase font-bold">
                System
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Welcome back,{' '}
              <span className="bg-gradient-to-r from-[#22d3ee] to-[#a78bfa] bg-clip-text text-transparent font-extrabold">
                {currentUser?.name || 'User'}
              </span>
              !
            </h2>
            <p className="text-xs sm:text-sm text-[#c2c6d6]/70 leading-relaxed max-w-2xl">
              Select a tool below or use the sidebar menu to switch utilities. All operations execute locally in your browser.
            </p>
          </div>
        </div>
      </div>

      {/* Responsive Grid of Tool Cards: 3 cols desktop, 2 cols tablet, 1 col mobile */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 w-full min-w-0">
        {DASHBOARD_TOOLS.map((tool) => {
          const IconComponent = tool.icon;
          return (
            <div
              key={tool.id}
              onClick={() => onSelectTool(tool.id)}
              id={`tool-card-${tool.id}`}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl bg-[#0b1326]/60 border border-white/[0.07] p-5 cursor-pointer transition-all duration-200 hover:border-white/[0.15] hover:-translate-y-0.5 shadow-[0_4px_24px_rgba(0,0,0,0.3)] hover:shadow-[0_12px_32px_rgba(0,0,0,0.5)] min-w-0"
            >
              {/* Card Glow Effect */}
              <div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"
                style={{
                  background: `radial-gradient(circle 160px at 100% 0%, ${tool.glowColor}, transparent 100%)`,
                }}
              />

              <div className="relative z-10">
                {/* Header Row: Icon & Tag */}
                <div className="flex items-start justify-between gap-4">
                  <div
                    className={`flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br ${tool.gradient} shadow-[0_6px_16px_-4px_rgba(0,0,0,0.4)] transition-transform duration-200 group-hover:scale-105 shrink-0`}
                  >
                    <IconComponent className="w-6 h-6 text-white" />
                  </div>

                  <span
                    className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-md border border-white/[0.08] bg-white/[0.03] shrink-0"
                    style={{ color: tool.accent }}
                  >
                    {tool.tag}
                  </span>
                </div>

                {/* Title & Description */}
                <h3 className="text-lg font-bold text-white transition-colors mt-4 truncate">
                  {tool.name}
                </h3>
                <p className="text-xs text-[#c2c6d6]/65 mt-1.5 leading-relaxed line-clamp-2 min-h-[38px]">
                  {tool.description}
                </p>
              </div>

              {/* Bottom Row */}
              <div className="relative z-10 mt-5 border-t border-white/[0.06] pt-3.5 flex items-center justify-between gap-2">
                <span className="text-[10px] text-[#c2c6d6]/40 font-bold font-mono tracking-wider truncate">
                  {tool.category}
                </span>

                <span
                  className="flex items-center gap-1.5 text-xs font-bold font-mono text-[#c2c6d6]/55 group-hover:text-[var(--tool-accent)] transition-colors duration-200 shrink-0"
                  style={{ '--tool-accent': tool.accent } as CSSProperties}
                >
                  Open Tool
                  <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
