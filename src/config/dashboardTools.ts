/**
 * Centralized tool configuration for the Dashboard Sidebar and Overview Grid.
 * To add a new tool, append a single entry to DASHBOARD_TOOLS.
 */

import {
  Layers,
  Image as ImageIcon,
  Briefcase,
  Users,
  Phone,
  MapPin,
  LucideIcon,
} from 'lucide-react';

export interface DashboardToolItem {
  id:
    | 'ua-gen'
    | 'photo-resize'
    | 'offer-directory'
    | 'name-generator'
    | 'phone-generator'
    | 'address-generator';
  path: string;
  name: string;
  description: string;
  tag: string;
  category: string;
  icon: LucideIcon;
  accent: string;
  gradient: string;
  glowColor: string;
  requiresAuth: boolean;
}

export const DASHBOARD_TOOLS: DashboardToolItem[] = [
  {
    id: 'ua-gen',
    path: '/tools/ua-generator',
    name: 'UA Generator',
    description:
      'Generate bulk, realistic, randomized User Agent strings across browsers, devices, and OS with advanced customization.',
    tag: 'UA',
    category: 'GENERATOR',
    icon: Layers,
    accent: '#22d3ee',
    gradient: 'from-[#22d3ee] via-[#3b82f6] to-[#8b5cf6]',
    glowColor: 'rgba(34, 211, 238, 0.25)',
    requiresAuth: true,
  },
  {
    id: 'name-generator',
    path: '/tools/name-generator',
    name: 'Name Generator',
    description:
      'Generate realistic, country-based random first names, last names, usernames and secure passwords in bulk. Fast & private, runs locally in your browser.',
    tag: 'ID',
    category: 'IDENTITY UTILITY',
    icon: Users,
    accent: '#10b981',
    gradient: 'from-[#10b981] via-[#059669] to-[#14b8a6]',
    glowColor: 'rgba(16, 185, 129, 0.25)',
    requiresAuth: false,
  },
  {
    id: 'photo-resize',
    path: '/tools/photo-resize',
    name: 'Photo Resize & Convert',
    description:
      'Quickly resize, convert, and compress JPG, PNG, WebP, GIF, or HEIC files locally in your browser. Fast & secure.',
    tag: 'MEDIA',
    category: 'UTILITY',
    icon: ImageIcon,
    accent: '#a78bfa',
    gradient: 'from-[#d946ef] via-[#8b5cf6] to-[#3b82f6]',
    glowColor: 'rgba(167, 139, 250, 0.25)',
    requiresAuth: true,
  },
  {
    id: 'address-generator',
    path: '/tools/address-generator',
    name: 'Address Generator',
    description:
      'Generate real, verified street addresses from any ZIP / Postal code with live Google Maps coordinate navigation.',
    tag: 'GEO',
    category: 'GENERATOR',
    icon: MapPin,
    accent: '#06b6d4',
    gradient: 'from-[#06b6d4] via-[#3b82f6] to-[#6366f1]',
    glowColor: 'rgba(6, 182, 212, 0.25)',
    requiresAuth: true,
  },
  {
    id: 'phone-generator',
    path: '/tools/phone-generator',
    name: 'Number Generator',
    description:
      'Generate valid, realistic formatted phone numbers for all countries in bulk. Fast & customizable.',
    tag: 'TEL',
    category: 'GENERATOR',
    icon: Phone,
    accent: '#00df81',
    gradient: 'from-[#00df81] via-[#10b981] to-[#06b6d4]',
    glowColor: 'rgba(0, 223, 129, 0.25)',
    requiresAuth: true,
  },
  {
    id: 'offer-directory',
    path: '/tools/offer-directory',
    name: 'Landing Page',
    description:
      'Manage and preview CPA/affiliate landing pages. Store HTML codes, categorize, and preview directly in your browser.',
    tag: 'LP',
    category: 'LANDING PAGE',
    icon: Briefcase,
    accent: '#f59e0b',
    gradient: 'from-[#f59e0b] via-[#ef4444] to-[#ec4899]',
    glowColor: 'rgba(245, 158, 11, 0.25)',
    requiresAuth: true,
  },
];

/**
 * Returns the matching tool metadata for a given pathname, or undefined on /tools overview.
 */
export function findDashboardToolByPath(pathname: string): DashboardToolItem | undefined {
  // The AI landing page builder belongs to the "Landing Page" tool
  const effectivePath = pathname.startsWith('/tools/ai-landing') ? '/tools/offer-directory' : pathname;
  return DASHBOARD_TOOLS.find(
    (tool) => effectivePath === tool.path || effectivePath.startsWith(`${tool.path}/`)
  );
}
