import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Users,
  Copy,
  Check,
  Download,
  RefreshCw,
  Search,
  ChevronDown,
  ArrowLeft,
  Globe,
  Eye,
  EyeOff,
  Shield,
  Mail,
  KeyRound,
  Info,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  CheckCircle2,
  Pencil,
  Bookmark,
  BookmarkCheck,
  History,
  Link2,
  ExternalLink,
  Trash2,
  X,
  Calendar,
  Save,
  Lock,
  Languages,
  RotateCcw,
  StickyNote,
} from 'lucide-react';
import {
  collection,
  query,
  where,
  onSnapshot,
  doc,
  setDoc,
  deleteDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AppUser } from '../types';
import { NAME_DATASETS } from '../utils/nameDataset';
import {
  NameLanguageMode,
  GenderOption,
  UsernameStyle,
  PasswordOptions,
  GeneratedIdentity,
  SavedIdentityCard,
  generateIdentities,
  formatRowForCopy,
  formatAllForCopy,
  exportIdentitiesToCSV,
  exportIdentitiesToTXT,
  exportIdentitiesToJSON,
  downloadTextFile,
  formatSavedDateTime,
  formatSavedCardForCopy,
  formatAllSavedForCopy,
  exportSavedToCSV,
  exportSavedToTXT,
  exportSavedToJSON,
} from '../utils/nameGenerator';

interface NameGeneratorToolProps {
  currentUser?: AppUser | null;
  onBack: () => void;
  backLabel?: string;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

interface CardEditDraft {
  sourceType: 'generated' | 'history';
  generatedId?: string;
  historyId?: string;
  cardName: string;
  note: string;
  siteUrl: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  gender: 'male' | 'female';
  username: string;
  password: string;
  countryCode: string;
  countryName: string;
  savedAt?: string;
}

function getHistoryStorageKey(uid?: string): string {
  return `uagen_saved_identities_${uid || 'guest'}`;
}

function getNameStateStorageKey(uid?: string): string {
  return `uagen_name_state_${uid || 'guest'}`;
}

interface PersistedNameConfig {
  countryCode: string;
  languageMode: NameLanguageMode;
  gender: GenderOption;
  quantity: number;
  usernameStyle: UsernameStyle;
  passwordOptions: PasswordOptions;
  includeEmail: boolean;
  emailDomain: string;
  showPasswords: boolean;
  viewMode?: 'cards' | 'history';
  markedKeys?: string[];
  identities: GeneratedIdentity[];
}

const DEFAULT_PASSWORD_OPTIONS: PasswordOptions = {
  length: 10,
  uppercase: true,
  lowercase: true,
  numbers: true,
  symbols: true,
  excludeSimilar: true,
};

const DEFAULT_NAME_CONFIG = {
  countryCode: 'RANDOM',
  languageMode: 'english' as NameLanguageMode,
  gender: 'random' as GenderOption,
  quantity: 10,
  usernameStyle: 'name_numbers' as UsernameStyle,
  passwordOptions: DEFAULT_PASSWORD_OPTIONS,
  includeEmail: false,
  emailDomain: 'gmail.com',
  showPasswords: false,
};

function readSavedNameState(key: string): PersistedNameConfig {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const qty =
          typeof parsed.quantity === 'number' && !Number.isNaN(parsed.quantity)
            ? Math.max(1, Math.min(1000, parsed.quantity))
            : DEFAULT_NAME_CONFIG.quantity;
        const pwRaw = parsed.passwordOptions || {};
        const passwordOptions: PasswordOptions = {
          length:
            typeof pwRaw.length === 'number' && !Number.isNaN(pwRaw.length)
              ? Math.max(8, Math.min(32, pwRaw.length))
              : DEFAULT_PASSWORD_OPTIONS.length,
          uppercase: typeof pwRaw.uppercase === 'boolean' ? pwRaw.uppercase : true,
          lowercase: typeof pwRaw.lowercase === 'boolean' ? pwRaw.lowercase : true,
          numbers: typeof pwRaw.numbers === 'boolean' ? pwRaw.numbers : true,
          symbols: typeof pwRaw.symbols === 'boolean' ? pwRaw.symbols : true,
          excludeSimilar: typeof pwRaw.excludeSimilar === 'boolean' ? pwRaw.excludeSimilar : true,
        };
        const countryCode =
          typeof parsed.countryCode === 'string' && parsed.countryCode
            ? parsed.countryCode
            : DEFAULT_NAME_CONFIG.countryCode;
        const languageMode: NameLanguageMode =
          parsed.languageMode === 'native' ? 'native' : 'english';
        const gender: GenderOption =
          parsed.gender === 'male' || parsed.gender === 'female' ? parsed.gender : 'random';
        const usernameStyle: UsernameStyle =
          parsed.usernameStyle === 'name_dot_name' ||
          parsed.usernameStyle === 'name_year' ||
          parsed.usernameStyle === 'random_mix'
            ? parsed.usernameStyle
            : 'name_numbers';
        const includeEmail = Boolean(parsed.includeEmail);
        const emailDomain =
          typeof parsed.emailDomain === 'string' && parsed.emailDomain.trim()
            ? parsed.emailDomain
            : DEFAULT_NAME_CONFIG.emailDomain;
        const showPasswords = Boolean(parsed.showPasswords);
        const identities =
          Array.isArray(parsed.identities) && parsed.identities.length > 0
            ? (parsed.identities as GeneratedIdentity[])
            : generateIdentities({
                countryCode,
                languageMode,
                gender,
                quantity: qty,
                usernameStyle,
                passwordOptions,
                includeEmail,
                emailDomain,
              });

        const markedKeys = Array.isArray(parsed.markedKeys)
          ? parsed.markedKeys.filter((k: unknown): k is string => typeof k === 'string')
          : typeof parsed.markedKey === 'string'
          ? [parsed.markedKey]
          : [];

        return {
          countryCode,
          languageMode,
          gender,
          quantity: qty,
          usernameStyle,
          passwordOptions,
          includeEmail,
          emailDomain,
          showPasswords,
          viewMode: parsed.viewMode === 'history' ? 'history' : 'cards',
          markedKeys,
          identities,
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  return {
    ...DEFAULT_NAME_CONFIG,
    passwordOptions: { ...DEFAULT_PASSWORD_OPTIONS },
    identities: generateIdentities({
      countryCode: DEFAULT_NAME_CONFIG.countryCode,
      languageMode: DEFAULT_NAME_CONFIG.languageMode,
      gender: DEFAULT_NAME_CONFIG.gender,
      quantity: DEFAULT_NAME_CONFIG.quantity,
      usernameStyle: DEFAULT_NAME_CONFIG.usernameStyle,
      passwordOptions: DEFAULT_PASSWORD_OPTIONS,
      includeEmail: DEFAULT_NAME_CONFIG.includeEmail,
      emailDomain: DEFAULT_NAME_CONFIG.emailDomain,
    }),
  };
}

function normalizeSiteHref(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.includes('.')) return `https://${trimmed}`;
  return null;
}

function sanitizeCardId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120);
  return cleaned || `card_${Date.now()}`;
}

/**
 * Crisp country flag image with automatic monospace code fallback.
 */
function CountryFlag({
  code,
  name,
  className = 'w-5 h-3.5',
}: {
  code: string;
  name?: string;
  className?: string;
}) {
  const [imgError, setImgError] = useState(false);

  if (code === 'RANDOM') {
    return <Globe className="w-4 h-4 text-[#10b981] shrink-0" />;
  }

  const lowerCode = (code || 'us').toLowerCase();

  if (imgError) {
    return (
      <span className="text-[10px] font-mono font-bold text-[#c2c6d6] px-1 py-0.5 rounded bg-white/10 inline-flex items-center justify-center shrink-0">
        {code}
      </span>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/w40/${lowerCode}.png`}
      srcSet={`https://flagcdn.com/w80/${lowerCode}.png 2x`}
      alt={name || code}
      referrerPolicy="no-referrer"
      className={`${className} object-cover rounded-[2px] shadow-[0_1px_3px_rgba(0,0,0,0.5)] border border-white/15 shrink-0 inline-block align-middle`}
      onError={() => setImgError(true)}
      loading="lazy"
    />
  );
}

function cleanPreviewFragment(value: string, mode: NameLanguageMode, locale?: string): string {
  if (mode === 'native') {
    let lower = value.normalize('NFC');
    try {
      lower = locale ? lower.toLocaleLowerCase(locale) : lower.toLowerCase();
    } catch {
      lower = lower.toLowerCase();
    }
    const cleaned = lower.replace(/[^\p{L}\p{M}\p{N}]/gu, '');
    if (cleaned.length > 0) return cleaned;
  }
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

const QUICK_QUANTITIES = [10, 25, 50, 100, 500, 1000];
const QUICK_DOMAINS = ['gmail.com', 'outlook.com', 'yahoo.com', 'proton.me'];

export default function NameGeneratorTool({
  currentUser,
  onBack,
  backLabel = 'Back to Tools',
  onShowToast,
}: NameGeneratorToolProps) {
  const nameStateStorageKey = getNameStateStorageKey(currentUser?.uid);
  const initialNameStateRef = useRef<PersistedNameConfig | null>(null);
  if (!initialNameStateRef.current) {
    initialNameStateRef.current = readSavedNameState(nameStateStorageKey);
  }
  const initState = initialNameStateRef.current;

  // Configuration state (persisted until user clicks Reset)
  const [countryCode, setCountryCode] = useState<string>(initState.countryCode);
  const [languageMode, setLanguageMode] = useState<NameLanguageMode>(initState.languageMode);
  const [gender, setGender] = useState<GenderOption>(initState.gender);
  const [quantity, setQuantity] = useState<number>(initState.quantity);
  const [quantityInput, setQuantityInput] = useState<string>(String(initState.quantity));
  const [usernameStyle, setUsernameStyle] = useState<UsernameStyle>(initState.usernameStyle);

  const [passwordOptions, setPasswordOptions] = useState<PasswordOptions>(initState.passwordOptions);

  const [includeEmail, setIncludeEmail] = useState<boolean>(initState.includeEmail);
  const [emailDomain, setEmailDomain] = useState<string>(initState.emailDomain);

  // UI state
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [countrySearch, setCountrySearch] = useState<string>('');
  const [showPasswords, setShowPasswords] = useState<boolean>(initState.showPasswords);
  const [tableFilter, setTableFilter] = useState<string>('');
  const [pageSize, setPageSize] = useState<number>(100);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [markedKeys, setMarkedKeys] = useState<string[]>(initState.markedKeys || []);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'cards' | 'history'>(initState.viewMode || 'cards');

  // Saved History & Card Editor State
  const storageKey = getHistoryStorageKey(currentUser?.uid);
  const [savedHistory, setSavedHistory] = useState<SavedIdentityCard[]>(() => {
    try {
      const raw = localStorage.getItem(getHistoryStorageKey(currentUser?.uid));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [editingDraft, setEditingDraft] = useState<CardEditDraft | null>(null);
  const [modalShowPassword, setModalShowPassword] = useState<boolean>(true);
  const [isSavingCard, setIsSavingCard] = useState<boolean>(false);
  const [renamingCardId, setRenamingCardId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState<string>('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Generated identities (persisted until regenerated or reset)
  const [identities, setIdentities] = useState<GeneratedIdentity[]>(initState.identities);

  // Reload persisted state if user account changes
  const prevNameKeyRef = useRef<string>(nameStateStorageKey);
  const skipNextNameSaveRef = useRef<boolean>(false);
  useEffect(() => {
    if (prevNameKeyRef.current !== nameStateStorageKey) {
      prevNameKeyRef.current = nameStateStorageKey;
      skipNextNameSaveRef.current = true;
      const loaded = readSavedNameState(nameStateStorageKey);
      setCountryCode(loaded.countryCode);
      setLanguageMode(loaded.languageMode);
      setGender(loaded.gender);
      setQuantity(loaded.quantity);
      setQuantityInput(String(loaded.quantity));
      setUsernameStyle(loaded.usernameStyle);
      setPasswordOptions(loaded.passwordOptions);
      setIncludeEmail(loaded.includeEmail);
      setEmailDomain(loaded.emailDomain);
      setShowPasswords(loaded.showPasswords);
      setViewMode(loaded.viewMode || 'cards');
      setMarkedKeys(loaded.markedKeys || []);
      setIdentities(loaded.identities);
    }
  }, [nameStateStorageKey]);

  // Persist Name Generator config + current identities until Reset
  useEffect(() => {
    if (skipNextNameSaveRef.current) {
      skipNextNameSaveRef.current = false;
      return;
    }
    const payload: PersistedNameConfig = {
      countryCode,
      languageMode,
      gender,
      quantity,
      usernameStyle,
      passwordOptions,
      includeEmail,
      emailDomain,
      showPasswords,
      viewMode,
      markedKeys,
      identities,
    };
    try {
      localStorage.setItem(nameStateStorageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    nameStateStorageKey,
    countryCode,
    languageMode,
    gender,
    quantity,
    usernameStyle,
    passwordOptions,
    includeEmail,
    emailDomain,
    showPasswords,
    viewMode,
    markedKeys,
    identities,
  ]);

  const handleResetConfig = () => {
    const defaultPw = { ...DEFAULT_PASSWORD_OPTIONS };
    const freshBatch = generateIdentities({
      countryCode: DEFAULT_NAME_CONFIG.countryCode,
      languageMode: DEFAULT_NAME_CONFIG.languageMode,
      gender: DEFAULT_NAME_CONFIG.gender,
      quantity: DEFAULT_NAME_CONFIG.quantity,
      usernameStyle: DEFAULT_NAME_CONFIG.usernameStyle,
      passwordOptions: defaultPw,
      includeEmail: DEFAULT_NAME_CONFIG.includeEmail,
      emailDomain: DEFAULT_NAME_CONFIG.emailDomain,
    });

    setCountryCode(DEFAULT_NAME_CONFIG.countryCode);
    setLanguageMode(DEFAULT_NAME_CONFIG.languageMode);
    setGender(DEFAULT_NAME_CONFIG.gender);
    setQuantity(DEFAULT_NAME_CONFIG.quantity);
    setQuantityInput(String(DEFAULT_NAME_CONFIG.quantity));
    setUsernameStyle(DEFAULT_NAME_CONFIG.usernameStyle);
    setPasswordOptions(defaultPw);
    setIncludeEmail(DEFAULT_NAME_CONFIG.includeEmail);
    setEmailDomain(DEFAULT_NAME_CONFIG.emailDomain);
    setShowPasswords(DEFAULT_NAME_CONFIG.showPasswords);
    setTableFilter('');
    setCurrentPage(1);
    setMarkedKeys([]);
    setIdentities(freshBatch);

    try {
      localStorage.removeItem(nameStateStorageKey);
    } catch {
      // Ignore storage errors
    }
    onShowToast('Name Generator reset to default', 'info');
  };

  // Track whether the current table has email column active
  const hasEmailColumn = useMemo(
    () => identities.some((item) => Boolean(item.email)),
    [identities]
  );

  // Close country dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto-focus country search when opened
  useEffect(() => {
    if (isDropdownOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isDropdownOpen]);

  // Filtered country list
  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase();
    if (!q) return NAME_DATASETS;
    return NAME_DATASETS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.nativeLanguageName.toLowerCase().includes(q)
    );
  }, [countrySearch]);

  const selectedCountry = useMemo(() => {
    if (countryCode === 'RANDOM') return undefined;
    return NAME_DATASETS.find((c) => c.code === countryCode) || NAME_DATASETS[0];
  }, [countryCode]);

  const selectedCountryLabel = useMemo(() => {
    if (countryCode === 'RANDOM') return 'Random Country';
    return selectedCountry?.name || 'Bangladesh';
  }, [countryCode, selectedCountry]);

  const usernameStyleOptions = useMemo(() => {
    const sampleDataset = selectedCountry || NAME_DATASETS[0];
    const firstEntry = sampleDataset.maleFirst[0] || { en: 'arjun', native: 'arjun' };
    const lastEntry = sampleDataset.lastNames[0] || { en: 'patel', native: 'patel' };
    const rawFirst = languageMode === 'native' ? firstEntry.native : firstEntry.en;
    const rawLast = languageMode === 'native' ? lastEntry.native : lastEntry.en;
    const f = cleanPreviewFragment(rawFirst, languageMode, sampleDataset.nativeLanguageCode) || 'user';
    const l = cleanPreviewFragment(rawLast, languageMode, sampleDataset.nativeLanguageCode) || 'name';

    return [
      { id: 'name_numbers' as UsernameStyle, label: 'name+numbers', example: `${f}4821` },
      { id: 'name_dot_name' as UsernameStyle, label: 'name_dot_name', example: `${f}.${l}` },
      { id: 'name_year' as UsernameStyle, label: 'name+year', example: `${f}1996` },
      {
        id: 'random_mix' as UsernameStyle,
        label: 'random mix',
        example: languageMode === 'native' ? 'native mixed' : 'mixed formats',
      },
    ];
  }, [selectedCountry, languageMode]);

  // Load local saved history whenever user scope changes
  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setSavedHistory(parsed);
          return;
        }
      }
      setSavedHistory([]);
    } catch {
      setSavedHistory([]);
    }
  }, [storageKey]);

  // Sync saved history to localStorage immediately on every update
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(savedHistory));
    } catch {
      // Ignore storage quota errors
    }
  }, [savedHistory, storageKey]);

  // Optional Firestore real-time sync for authenticated users
  useEffect(() => {
    if (!currentUser?.uid) return;
    const q = query(
      collection(db, 'saved_identities'),
      where('userId', '==', currentUser.uid)
    );
    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const remoteCards: SavedIdentityCard[] = [];
        snapshot.forEach((docSnap) => {
          const data = docSnap.data();
          remoteCards.push({
            id: docSnap.id,
            userId: data.userId || currentUser.uid,
            cardName: data.cardName || data.fullName || 'Saved Card',
            note: data.note || '',
            siteUrl: data.siteUrl || '',
            email: data.email || '',
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            fullName: data.fullName || '',
            gender: data.gender === 'female' ? 'female' : 'male',
            username: data.username || '',
            password: data.password || '',
            countryCode: data.countryCode || 'US',
            countryName: data.countryName || '',
            savedAt: data.savedAt || new Date().toISOString(),
            updatedAt: data.updatedAt || data.savedAt || new Date().toISOString(),
          });
        });
        if (remoteCards.length > 0) {
          setSavedHistory((prev) => {
            const merged = new Map<string, SavedIdentityCard>();
            prev.forEach((c) => merged.set(c.id, c));
            remoteCards.forEach((rc) => {
              const existing = merged.get(rc.id);
              if (!existing || rc.updatedAt >= existing.updatedAt) {
                merged.set(rc.id, rc);
              }
            });
            return Array.from(merged.values()).sort((a, b) =>
              b.savedAt.localeCompare(a.savedAt)
            );
          });
        }
      },
      () => {
        // Silently rely on localStorage if Firestore rules haven't deployed saved_identities yet
      }
    );
    return () => unsubscribe();
  }, [currentUser?.uid]);

  // Filtered identities for live table/cards search
  const filteredIdentities = useMemo(() => {
    const q = tableFilter.trim().toLowerCase();
    if (!q) return identities;
    return identities.filter(
      (item) =>
        item.firstName.toLowerCase().includes(q) ||
        item.lastName.toLowerCase().includes(q) ||
        item.fullName.toLowerCase().includes(q) ||
        item.username.toLowerCase().includes(q) ||
        (item.email && item.email.toLowerCase().includes(q)) ||
        (item.cardName && item.cardName.toLowerCase().includes(q)) ||
        (item.note && item.note.toLowerCase().includes(q)) ||
        (item.siteUrl && item.siteUrl.toLowerCase().includes(q)) ||
        item.countryName.toLowerCase().includes(q)
    );
  }, [identities, tableFilter]);

  // Filtered saved history sorted newest first
  const filteredHistory = useMemo(() => {
    const q = tableFilter.trim().toLowerCase();
    const sorted = [...savedHistory].sort((a, b) => b.savedAt.localeCompare(a.savedAt));
    if (!q) return sorted;
    return sorted.filter(
      (card) =>
        card.cardName.toLowerCase().includes(q) ||
        (card.note && card.note.toLowerCase().includes(q)) ||
        card.siteUrl.toLowerCase().includes(q) ||
        card.email.toLowerCase().includes(q) ||
        card.fullName.toLowerCase().includes(q) ||
        card.username.toLowerCase().includes(q) ||
        card.countryName.toLowerCase().includes(q)
    );
  }, [savedHistory, tableFilter]);

  // Pagination calculations
  const activeFilteredCount =
    viewMode === 'history' ? filteredHistory.length : filteredIdentities.length;
  const totalPages =
    pageSize === -1 ? 1 : Math.max(1, Math.ceil(activeFilteredCount / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedIdentities = useMemo(() => {
    if (pageSize === -1) return filteredIdentities;
    const start = (safePage - 1) * pageSize;
    return filteredIdentities.slice(start, start + pageSize);
  }, [filteredIdentities, pageSize, safePage]);
  const paginatedHistory = useMemo(() => {
    if (pageSize === -1) return filteredHistory;
    const start = (safePage - 1) * pageSize;
    return filteredHistory.slice(start, start + pageSize);
  }, [filteredHistory, pageSize, safePage]);

  // Clamp quantity updates cleanly
  const updateQuantity = (nextQty: number) => {
    const clamped = Math.max(1, Math.min(1000, Math.round(nextQty) || 1));
    setQuantity(clamped);
    setQuantityInput(String(clamped));
  };

  const handleQuantityInputChange = (raw: string) => {
    setQuantityInput(raw);
    const parsed = parseInt(raw, 10);
    if (!Number.isNaN(parsed)) {
      setQuantity(Math.max(1, Math.min(1000, parsed)));
    }
  };

  const handleQuantityInputBlur = () => {
    const parsed = parseInt(quantityInput, 10);
    if (Number.isNaN(parsed)) {
      setQuantityInput(String(quantity));
    } else {
      updateQuantity(parsed);
    }
  };

  // Toggle password character sets while keeping at least one active
  const togglePasswordCharset = (
    field: 'uppercase' | 'lowercase' | 'numbers' | 'symbols'
  ) => {
    const next = { ...passwordOptions, [field]: !passwordOptions[field] };
    const activeCount = [
      next.uppercase,
      next.lowercase,
      next.numbers,
      next.symbols,
    ].filter(Boolean).length;

    if (activeCount === 0) {
      onShowToast('At least one character type must remain enabled', 'error');
      return;
    }
    setPasswordOptions(next);
  };

  // Run generation
  const handleGenerate = (silent = false) => {
    const clampedQty = Math.max(1, Math.min(1000, quantity));
    if (includeEmail && !emailDomain.trim()) {
      onShowToast('Enter an email domain or disable email generation', 'error');
      return;
    }

    const batch = generateIdentities({
      countryCode,
      languageMode,
      gender,
      quantity: clampedQty,
      usernameStyle,
      passwordOptions,
      includeEmail,
      emailDomain,
    });

    setIdentities(batch);
    setMarkedKeys((prev) => prev.filter((k) => k.includes('-h-') || k.endsWith('-history-row')));
    setCurrentPage(1);
    if (!silent) {
      const targetLabel =
        countryCode === 'RANDOM' ? 'random countries' : selectedCountryLabel;
      const langLabel =
        languageMode === 'english'
          ? 'English'
          : selectedCountry?.nativeLanguageName || 'Native Language';
      onShowToast(
        `Generated ${batch.length} identities (${targetLabel} · ${langLabel})`,
        'success'
      );
    }
  };

  // Copy helpers
  const copyTextWithToast = async (text: string, key: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setMarkedKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
      onShowToast(`Copied ${label}`, 'success');
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1500);
    } catch {
      onShowToast('Clipboard access failed', 'error');
    }
  };

  const handleCopyAll = async () => {
    if (viewMode === 'history') {
      if (savedHistory.length === 0) return;
      try {
        const payload = formatAllSavedForCopy(savedHistory);
        await navigator.clipboard.writeText(payload);
        setCopiedAll(true);
        onShowToast(`Copied all ${savedHistory.length} saved cards`, 'success');
        setTimeout(() => setCopiedAll(false), 1800);
      } catch {
        onShowToast('Clipboard access failed', 'error');
      }
      return;
    }

    if (identities.length === 0) return;
    try {
      const payload = formatAllForCopy(identities, hasEmailColumn);
      await navigator.clipboard.writeText(payload);
      setCopiedAll(true);
      onShowToast(`Copied all ${identities.length} identities`, 'success');
      setTimeout(() => setCopiedAll(false), 1800);
    } catch {
      onShowToast('Clipboard access failed', 'error');
    }
  };

  // Export handlers
  const handleExport = (format: 'csv' | 'txt' | 'json') => {
    const stamp = new Date().toISOString().slice(0, 10);

    if (viewMode === 'history') {
      if (savedHistory.length === 0) {
        onShowToast('No saved cards to export', 'info');
        return;
      }
      if (format === 'csv') {
        downloadTextFile(
          exportSavedToCSV(savedHistory),
          `saved_cards_${stamp}.csv`,
          'text/csv;charset=utf-8'
        );
      } else if (format === 'txt') {
        downloadTextFile(
          exportSavedToTXT(savedHistory),
          `saved_cards_${stamp}.txt`,
          'text/plain;charset=utf-8'
        );
      } else {
        downloadTextFile(
          exportSavedToJSON(savedHistory),
          `saved_cards_${stamp}.json`,
          'application/json;charset=utf-8'
        );
      }
      onShowToast(`Exported ${savedHistory.length} saved cards`, 'success');
      return;
    }

    if (identities.length === 0) return;
    const slug = countryCode === 'RANDOM' ? 'global' : countryCode.toLowerCase();

    if (format === 'csv') {
      const content = exportIdentitiesToCSV(identities, hasEmailColumn);
      downloadTextFile(content, `names_${slug}_${stamp}.csv`, 'text/csv;charset=utf-8');
      onShowToast(`Exported ${identities.length} rows as CSV`, 'success');
    } else if (format === 'txt') {
      const content = exportIdentitiesToTXT(identities, hasEmailColumn);
      downloadTextFile(content, `names_${slug}_${stamp}.txt`, 'text/plain;charset=utf-8');
      onShowToast(`Exported ${identities.length} rows as TXT`, 'success');
    } else {
      const content = exportIdentitiesToJSON(identities, hasEmailColumn);
      downloadTextFile(
        content,
        `names_${slug}_${stamp}.json`,
        'application/json;charset=utf-8'
      );
      onShowToast(`Exported ${identities.length} rows as JSON`, 'success');
    }
  };

  // Direct quick save to History without opening Edit modal
  const handleQuickSaveGenerated = (item: GeneratedIdentity) => {
    if (item.savedHistoryId) {
      const existing = savedHistory.find((c) => c.id === item.savedHistoryId);
      if (existing) {
        onShowToast(`"${existing.cardName}" is already saved in History`, 'info');
        return;
      }
    }

    const nowIso = new Date().toISOString();
    const cardId = sanitizeCardId(
      item.savedHistoryId || `card_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    );
    const cardName = (item.cardName || item.fullName || 'Saved Card').trim().slice(0, 160);

    const savedCard: SavedIdentityCard = {
      id: cardId,
      userId: currentUser?.uid || 'guest',
      cardName,
      note: (item.note || '').slice(0, 1000),
      siteUrl: (item.siteUrl || '').slice(0, 500),
      email: (item.email || '').slice(0, 200),
      firstName: item.firstName.slice(0, 120),
      lastName: item.lastName.slice(0, 120),
      fullName: item.fullName.slice(0, 240),
      gender: item.gender,
      username: item.username.slice(0, 120),
      password: item.password.slice(0, 128),
      countryCode: item.countryCode,
      countryName: item.countryName,
      savedAt: nowIso,
      updatedAt: nowIso,
    };

    setSavedHistory((prev) => {
      const exists = prev.some((c) => c.id === savedCard.id);
      if (exists) {
        return prev.map((c) => (c.id === savedCard.id ? savedCard : c));
      }
      return [savedCard, ...prev];
    });

    setIdentities((prev) =>
      prev.map((curr) =>
        curr.id === item.id
          ? {
              ...curr,
              cardName: savedCard.cardName,
              savedHistoryId: savedCard.id,
            }
          : curr
      )
    );

    if (currentUser?.uid) {
      setDoc(doc(db, 'saved_identities', savedCard.id), savedCard).catch(() => {});
    }

    onShowToast(`Saved "${savedCard.cardName}" to History`, 'success');
  };

  // Open Edit & Save Modal for a generated identity card
  const openEditForGenerated = (item: GeneratedIdentity) => {
    const existingSaved = item.savedHistoryId
      ? savedHistory.find((c) => c.id === item.savedHistoryId)
      : undefined;

    setModalShowPassword(true);
    setEditingDraft({
      sourceType: 'generated',
      generatedId: item.id,
      historyId: existingSaved?.id || item.savedHistoryId,
      cardName: existingSaved?.cardName || item.cardName || item.fullName,
      note: existingSaved?.note ?? item.note ?? '',
      siteUrl: existingSaved?.siteUrl || item.siteUrl || '',
      email: existingSaved?.email || item.email || '',
      firstName: existingSaved?.firstName || item.firstName,
      lastName: existingSaved?.lastName || item.lastName,
      fullName: existingSaved?.fullName || item.fullName,
      gender: item.gender,
      username: existingSaved?.username || item.username,
      password: existingSaved?.password || item.password,
      countryCode: item.countryCode,
      countryName: item.countryName,
      savedAt: existingSaved?.savedAt,
    });
  };

  // Open Edit Modal for a saved history card
  const openEditForHistory = (card: SavedIdentityCard) => {
    setModalShowPassword(true);
    setEditingDraft({
      sourceType: 'history',
      historyId: card.id,
      cardName: card.cardName,
      note: card.note || '',
      siteUrl: card.siteUrl,
      email: card.email,
      firstName: card.firstName,
      lastName: card.lastName,
      fullName: card.fullName,
      gender: card.gender,
      username: card.username,
      password: card.password,
      countryCode: card.countryCode,
      countryName: card.countryName,
      savedAt: card.savedAt,
    });
  };

  // Save edited card into History & update matching generated card
  const handleSaveEditedCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDraft) return;

    const cleanCardName = editingDraft.cardName.trim() || editingDraft.fullName.trim() || 'Saved Card';
    const cleanNote = editingDraft.note.trim();
    const cleanSiteUrl = editingDraft.siteUrl.trim();
    const cleanEmail = editingDraft.email.trim();

    const nowIso = new Date().toISOString();
    const cardId = sanitizeCardId(
      editingDraft.historyId || `card_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
    );

    const savedCard: SavedIdentityCard = {
      id: cardId,
      userId: currentUser?.uid || 'guest',
      cardName: cleanCardName.slice(0, 160),
      note: cleanNote.slice(0, 1000),
      siteUrl: cleanSiteUrl.slice(0, 500),
      email: cleanEmail.slice(0, 200),
      firstName: editingDraft.firstName.slice(0, 120),
      lastName: editingDraft.lastName.slice(0, 120),
      fullName: editingDraft.fullName.slice(0, 240),
      gender: editingDraft.gender,
      username: editingDraft.username.slice(0, 120),
      password: editingDraft.password.slice(0, 128),
      countryCode: editingDraft.countryCode,
      countryName: editingDraft.countryName,
      savedAt: editingDraft.savedAt || nowIso,
      updatedAt: nowIso,
    };

    setIsSavingCard(true);
    try {
      // Update Saved History list (update existing or prepend new)
      setSavedHistory((prev) => {
        const exists = prev.some((c) => c.id === savedCard.id);
        if (exists) {
          return prev.map((c) => (c.id === savedCard.id ? savedCard : c));
        }
        return [savedCard, ...prev];
      });

      // Reflect updated site link, email, card name, note & saved flag back onto active generated cards
      setIdentities((prev) =>
        prev.map((item) => {
          if (
            (editingDraft.generatedId && item.id === editingDraft.generatedId) ||
            item.savedHistoryId === savedCard.id
          ) {
            return {
              ...item,
              firstName: savedCard.firstName,
              lastName: savedCard.lastName,
              fullName: savedCard.fullName,
              username: savedCard.username,
              password: savedCard.password,
              email: savedCard.email || undefined,
              cardName: savedCard.cardName,
              note: savedCard.note || undefined,
              siteUrl: savedCard.siteUrl || undefined,
              savedHistoryId: savedCard.id,
            };
          }
          return item;
        })
      );

      // Persist to Firestore when signed in (fails gracefully if rules aren't deployed)
      if (currentUser?.uid) {
        setDoc(doc(db, 'saved_identities', savedCard.id), savedCard).catch(() => {});
      }

      onShowToast(
        editingDraft.historyId
          ? `Updated "${savedCard.cardName}" in History`
          : `Saved "${savedCard.cardName}" to History`,
        'success'
      );
      setEditingDraft(null);
    } finally {
      setIsSavingCard(false);
    }
  };

  // Inline rename of a saved history card
  const startRenameCard = (card: SavedIdentityCard) => {
    setRenamingCardId(card.id);
    setRenameValue(card.cardName);
  };

  const commitRenameCard = (cardId: string) => {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      onShowToast('Card name cannot be empty', 'error');
      return;
    }
    const nowIso = new Date().toISOString();
    let updatedCard: SavedIdentityCard | null = null;

    setSavedHistory((prev) =>
      prev.map((c) => {
        if (c.id === cardId) {
          updatedCard = { ...c, cardName: trimmed.slice(0, 160), updatedAt: nowIso };
          return updatedCard;
        }
        return c;
      })
    );

    setIdentities((prev) =>
      prev.map((item) =>
        item.savedHistoryId === cardId ? { ...item, cardName: trimmed.slice(0, 160) } : item
      )
    );

    if (currentUser?.uid && updatedCard) {
      setDoc(doc(db, 'saved_identities', cardId), updatedCard).catch(() => {});
    }

    setRenamingCardId(null);
    onShowToast(`Renamed card to "${trimmed}"`, 'success');
  };

  // Delete a saved card from History
  const handleDeleteSavedCard = (cardId: string) => {
    setSavedHistory((prev) => prev.filter((c) => c.id !== cardId));
    setIdentities((prev) =>
      prev.map((item) =>
        item.savedHistoryId === cardId
          ? {
              ...item,
              savedHistoryId: undefined,
              cardName: undefined,
              note: undefined,
              siteUrl: undefined,
            }
          : item
      )
    );
    setConfirmDeleteId(null);
    setMarkedKeys((prev) =>
      prev.filter((k) => !k.startsWith(`${cardId}-h-`) && k !== `${cardId}-history-row`)
    );
    if (currentUser?.uid) {
      deleteDoc(doc(db, 'saved_identities', cardId)).catch(() => {});
    }
    onShowToast('Removed card from History', 'info');
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          id="back-to-tools-btn"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-mono text-[#c2c6d6] hover:text-white transition-all group whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          <span>{backLabel}</span>
        </button>

        <div className="flex items-center gap-2 text-xs text-[#c2c6d6]/70">
          <Shield className="w-3.5 h-3.5 text-[#10b981]" />
          <span>Client-side only · Crypto-secure passwords</span>
        </div>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Controls */}
        <div className="lg:col-span-4 min-w-0 space-y-5">
          {/* Header Card */}
          <div className="relative rounded-2xl bg-[#0f172a]/70 border border-white/10 p-5 sm:p-6 shadow-xl backdrop-blur-sm overflow-hidden">
            <div className="absolute top-0 right-0 w-36 h-36 bg-[#10b981]/10 blur-[55px] pointer-events-none" />
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-[#10b981]/10 rounded-xl text-[#10b981] border border-[#10b981]/25 shrink-0">
                  <Users className="w-7 h-7" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-white tracking-tight">
                    Name Generator
                  </h1>
                  <p className="text-xs font-mono text-[#10b981] uppercase tracking-wider mt-0.5">
                    Identity Utility
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleResetConfig}
                title="Reset Name Generator selections to default"
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-rose-500/15 border border-white/10 hover:border-rose-400/40 text-xs font-mono font-semibold text-[#c2c6d6] hover:text-rose-300 transition-all active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
            <p className="text-xs text-[#c2c6d6]/70 leading-relaxed mt-4">
              Generate realistic, country-based names, derived usernames, optional emails,
              and cryptographic passwords locally in your browser.
            </p>
          </div>

          {/* Configuration Form */}
          <div className="relative rounded-2xl bg-[#0f172a]/70 border border-white/10 p-5 sm:p-6 space-y-5 shadow-xl backdrop-blur-sm">
            {/* Country Dropdown */}
            <div className="space-y-2 relative" ref={dropdownRef}>
              <label className="text-xs font-semibold text-[#dae2fd]/85 block">
                Country
              </label>
              <button
                type="button"
                onClick={() => setIsDropdownOpen((prev) => !prev)}
                id="name-country-trigger"
                aria-expanded={isDropdownOpen}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl bg-[#0b1326] border border-white/10 hover:border-[#10b981]/50 text-white transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10b981]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CountryFlag
                    code={countryCode}
                    name={selectedCountryLabel}
                    className="w-5 h-3.5"
                  />
                  <span className="text-sm font-medium truncate">
                    {selectedCountryLabel}
                  </span>
                </div>
                <ChevronDown
                  className={`w-4 h-4 text-[#c2c6d6]/60 transition-transform duration-200 shrink-0 ${
                    isDropdownOpen ? 'rotate-180 text-[#10b981]' : ''
                  }`}
                />
              </button>

              {isDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 z-50 rounded-xl bg-[#0c1322] border border-[#10b981]/30 shadow-[0_15px_35px_rgba(0,0,0,0.85)] overflow-hidden backdrop-blur-xl">
                  <div className="p-2.5 border-b border-white/10 bg-[#080e1a]">
                    <div className="relative flex items-center">
                      <Search className="w-4 h-4 absolute left-3 text-[#c2c6d6]/40 pointer-events-none" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search country..."
                        value={countrySearch}
                        onChange={(e) => setCountrySearch(e.target.value)}
                        className="w-full bg-[#131b2e] border border-white/10 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-[#c2c6d6]/40 focus:outline-none focus:border-[#10b981] transition-colors"
                      />
                    </div>
                  </div>

                  <div className="max-h-60 overflow-y-auto divide-y divide-white/[0.04]">
                    {/* Random Country Option */}
                    {(countrySearch.trim() === '' ||
                      'random country'.includes(countrySearch.trim().toLowerCase())) && (
                      <button
                        type="button"
                        onClick={() => {
                          setCountryCode('RANDOM');
                          setIsDropdownOpen(false);
                          setCountrySearch('');
                        }}
                        className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left transition-colors ${
                          countryCode === 'RANDOM'
                            ? 'bg-[#10b981]/20 text-[#10b981] font-semibold'
                            : 'text-[#c2c6d6] hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <div className="flex items-center gap-3 truncate">
                          <Globe className="w-4 h-4 text-[#10b981] shrink-0" />
                          <span className="text-xs">Random Country</span>
                        </div>
                        <span className="text-[10px] font-mono text-[#10b981]/80 shrink-0">
                          ALL {NAME_DATASETS.length}
                        </span>
                      </button>
                    )}

                    {filteredCountries.length > 0 ? (
                      filteredCountries.map((country) => {
                        const isSelected = country.code === countryCode;
                        return (
                          <button
                            key={country.code}
                            type="button"
                            onClick={() => {
                              setCountryCode(country.code);
                              setIsDropdownOpen(false);
                              setCountrySearch('');
                            }}
                            className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left transition-colors ${
                              isSelected
                                ? 'bg-[#10b981]/20 text-[#10b981] font-semibold'
                                : 'text-[#c2c6d6] hover:bg-white/[0.06] hover:text-white'
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <CountryFlag
                                code={country.code}
                                name={country.name}
                                className="w-5 h-3.5"
                              />
                              <div className="flex flex-col min-w-0">
                                <span className="text-xs truncate">{country.name}</span>
                                <span className="text-[10px] text-[#c2c6d6]/50 truncate">
                                  {country.nativeLanguageName}
                                </span>
                              </div>
                            </div>
                            <span className="text-[10px] font-mono text-[#c2c6d6]/50 shrink-0 ml-2">
                              {country.code}
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <div className="px-4 py-5 text-center text-xs text-[#c2c6d6]/50">
                        No countries match "{countrySearch}"
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Language Selector (English vs Country Native Language) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#dae2fd]/85">
                  <Languages className="w-3.5 h-3.5 text-[#10b981]" />
                  <span>Name & Username Language</span>
                </label>
                <span className="text-[10px] font-mono text-[#10b981]/80 truncate max-w-[160px]">
                  {languageMode === 'english'
                    ? 'English'
                    : selectedCountry?.nativeLanguageName || 'Native'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0b1326] border border-white/10">
                <button
                  type="button"
                  onClick={() => setLanguageMode('english')}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all truncate ${
                    languageMode === 'english'
                      ? 'bg-[#10b981] text-[#0b1326] shadow-[0_0_14px_rgba(16,185,129,0.3)]'
                      : 'text-[#c2c6d6]/70 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLanguageMode('native')}
                  title={
                    selectedCountry
                      ? `${selectedCountry.name} native language: ${selectedCountry.nativeLanguageName}`
                      : 'Use each random country’s native language'
                  }
                  className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all truncate ${
                    languageMode === 'native'
                      ? 'bg-[#10b981] text-[#0b1326] shadow-[0_0_14px_rgba(16,185,129,0.3)]'
                      : 'text-[#c2c6d6]/70 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  {selectedCountry
                    ? selectedCountry.nativeLanguageName
                    : 'Country Native'}
                </button>
              </div>
            </div>

            {/* Gender Selector */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#dae2fd]/85 block">
                Gender
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0b1326] border border-white/10">
                {(['male', 'female', 'random'] as GenderOption[]).map((option) => {
                  const active = gender === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setGender(option)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold capitalize transition-all whitespace-nowrap ${
                        active
                          ? 'bg-[#10b981] text-[#0b1326] shadow-[0_0_14px_rgba(16,185,129,0.3)]'
                          : 'text-[#c2c6d6]/70 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      {option}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity (1 to 1000) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="name-quantity-input"
                  className="text-xs font-semibold text-[#dae2fd]/85"
                >
                  Quantity (1–1000)
                </label>
                <input
                  id="name-quantity-input"
                  type="number"
                  min={1}
                  max={1000}
                  value={quantityInput}
                  onChange={(e) => handleQuantityInputChange(e.target.value)}
                  onBlur={handleQuantityInputBlur}
                  className="w-24 px-2.5 py-1 rounded-lg bg-[#0b1326] border border-white/15 text-right text-xs font-mono font-bold text-[#10b981] tabular-nums focus:outline-none focus:border-[#10b981]"
                />
              </div>

              <input
                type="range"
                min={1}
                max={1000}
                value={quantity}
                onChange={(e) => updateQuantity(Number(e.target.value))}
                aria-label="Quantity slider"
                className="w-full h-2 bg-[#0b1326] rounded-lg appearance-none cursor-pointer accent-[#10b981]"
                style={{
                  background: `linear-gradient(to right, #10b981 0%, #10b981 ${
                    (quantity / 1000) * 100
                  }%, #1e293b ${(quantity / 1000) * 100}%, #1e293b 100%)`,
                }}
              />

              <div className="grid grid-cols-6 gap-1.5">
                {QUICK_QUANTITIES.map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => updateQuantity(qty)}
                    className={`py-1.5 rounded-lg text-[11px] font-mono tabular-nums transition-all ${
                      quantity === qty
                        ? 'bg-[#10b981]/20 text-[#10b981] border border-[#10b981]/40 font-bold'
                        : 'bg-white/[0.03] text-[#c2c6d6]/70 border border-white/5 hover:bg-white/[0.07] hover:text-white'
                    }`}
                  >
                    {qty}
                  </button>
                ))}
              </div>
            </div>

            {/* Username Style */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#dae2fd]/85 block">
                Username Style
              </label>
              <div className="grid grid-cols-2 gap-2">
                {usernameStyleOptions.map((style) => {
                  const active = usernameStyle === style.id;
                  return (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setUsernameStyle(style.id)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        active
                          ? 'bg-[#10b981]/15 border-[#10b981]/50 text-white'
                          : 'bg-[#0b1326]/80 border-white/10 text-[#c2c6d6]/80 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-mono font-semibold truncate">
                        {style.label}
                      </div>
                      <div className="text-[10px] font-mono text-[#c2c6d6]/50 truncate mt-0.5">
                        {style.example}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Email Domain (Optional) */}
            <div className="space-y-2.5 pt-2 border-t border-white/[0.06]">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="include-email-toggle"
                  className="flex items-center gap-2 text-xs font-semibold text-[#dae2fd]/85 cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5 text-[#10b981]" />
                  <span>Generate Email</span>
                </label>
                <button
                  id="include-email-toggle"
                  type="button"
                  role="switch"
                  aria-checked={includeEmail}
                  onClick={() => setIncludeEmail((prev) => !prev)}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                    includeEmail ? 'bg-[#10b981]' : 'bg-white/15'
                  }`}
                >
                  <span
                    className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                      includeEmail ? 'translate-x-4.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {includeEmail && (
                <div className="space-y-2">
                  <div className="flex items-center rounded-xl bg-[#0b1326] border border-white/10 focus-within:border-[#10b981] transition-colors overflow-hidden">
                    <span className="px-3 text-xs font-mono text-[#c2c6d6]/50 border-r border-white/10 bg-white/[0.02] py-2.5">
                      @
                    </span>
                    <input
                      type="text"
                      value={emailDomain}
                      onChange={(e) => setEmailDomain(e.target.value)}
                      placeholder="gmail.com"
                      aria-label="Email domain"
                      className="w-full px-3 py-2 text-xs font-mono text-white bg-transparent focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_DOMAINS.map((domain) => (
                      <button
                        key={domain}
                        type="button"
                        onClick={() => setEmailDomain(domain)}
                        className={`px-2 py-1 rounded-md text-[10px] font-mono transition-colors ${
                          emailDomain.trim().toLowerCase() === domain
                            ? 'bg-[#10b981]/20 text-[#10b981] border border-[#10b981]/40'
                            : 'bg-white/[0.03] text-[#c2c6d6]/60 border border-white/5 hover:text-white'
                        }`}
                      >
                        {domain}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Password Options */}
            <div className="space-y-3 pt-2 border-t border-white/[0.06]">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-semibold text-[#dae2fd]/85">
                  <KeyRound className="w-3.5 h-3.5 text-[#10b981]" />
                  <span>Password Length</span>
                </span>
                <span className="text-xs font-mono font-bold text-[#10b981] tabular-nums">
                  {passwordOptions.length} chars
                </span>
              </div>

              <input
                type="range"
                min={8}
                max={32}
                value={passwordOptions.length}
                onChange={(e) =>
                  setPasswordOptions((prev) => ({
                    ...prev,
                    length: Number(e.target.value),
                  }))
                }
                aria-label="Password length slider"
                className="w-full h-2 bg-[#0b1326] rounded-lg appearance-none cursor-pointer accent-[#10b981]"
                style={{
                  background: `linear-gradient(to right, #10b981 0%, #10b981 ${
                    ((passwordOptions.length - 8) / 24) * 100
                  }%, #1e293b ${((passwordOptions.length - 8) / 24) * 100}%, #1e293b 100%)`,
                }}
              />

              <div className="grid grid-cols-2 gap-2 pt-1">
                {(
                  [
                    { key: 'uppercase', label: 'Uppercase (A-Z)' },
                    { key: 'lowercase', label: 'Lowercase (a-z)' },
                    { key: 'numbers', label: 'Numbers (0-9)' },
                    { key: 'symbols', label: 'Symbols (&@$%)' },
                  ] as const
                ).map((item) => {
                  const checked = passwordOptions[item.key];
                  return (
                    <label
                      key={item.key}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#10b981]/10 border-[#10b981]/30 text-white'
                          : 'bg-[#0b1326]/60 border-white/5 text-[#c2c6d6]/60 hover:border-white/15'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => togglePasswordCharset(item.key)}
                        className="accent-[#10b981] rounded cursor-pointer"
                      />
                      <span className="truncate">{item.label}</span>
                    </label>
                  );
                })}
              </div>

              <label
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                  passwordOptions.excludeSimilar
                    ? 'bg-[#10b981]/10 border-[#10b981]/30 text-white'
                    : 'bg-[#0b1326]/60 border-white/5 text-[#c2c6d6]/70 hover:border-white/15'
                }`}
              >
                <span>Exclude similar chars (0, O, l, 1)</span>
                <input
                  type="checkbox"
                  checked={passwordOptions.excludeSimilar}
                  onChange={() =>
                    setPasswordOptions((prev) => ({
                      ...prev,
                      excludeSimilar: !prev.excludeSimilar,
                    }))
                  }
                  className="accent-[#10b981] rounded cursor-pointer shrink-0"
                />
              </label>
            </div>

            {/* Primary Generate Button */}
            <button
              type="button"
              onClick={() => handleGenerate(false)}
              id="generate-names-button"
              className="w-full py-3.5 px-6 rounded-xl bg-[#00df81] hover:bg-[#00c572] active:scale-[0.99] text-[#0b1326] font-extrabold text-sm tracking-wide uppercase transition-all shadow-[0_0_20px_rgba(0,223,129,0.28)] hover:shadow-[0_0_28px_rgba(0,223,129,0.45)] flex items-center justify-center gap-2"
            >
              <Users className="w-4 h-4" />
              <span>Generate Identities</span>
            </button>
          </div>
        </div>

        {/* Right Column: Results Table & Export */}
        <div className="lg:col-span-8 min-w-0 space-y-4">
          <div className="rounded-2xl bg-[#0f172a]/70 border border-white/10 p-4 sm:p-6 shadow-xl backdrop-blur-sm space-y-4">
            {/* Toolbar Header */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-white/[0.06]">
              <div className="flex items-center gap-3 flex-wrap">
                <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white">
                  {viewMode === 'history' ? 'Saved History' : 'Generated Identities'}
                </h2>
                <span className="text-xs font-mono font-bold text-[#10b981] bg-[#10b981]/10 px-2 py-0.5 rounded-full border border-[#10b981]/20 tabular-nums">
                  ({viewMode === 'history' ? savedHistory.length : identities.length})
                </span>

                {/* View Switcher: Cards vs History */}
                <div className="flex items-center bg-[#060e20] p-1 rounded-xl border border-white/5 flex-wrap gap-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('cards');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold transition-all flex items-center gap-1.5 ${
                      viewMode === 'cards'
                        ? 'bg-[#10b981]/20 text-[#10b981] shadow-sm border border-[#10b981]/30'
                        : 'text-[#c2c6d6]/60 hover:text-white'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    Cards
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('history');
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold transition-all flex items-center gap-1.5 ${
                      viewMode === 'history'
                        ? 'bg-[#10b981]/20 text-[#10b981] shadow-sm border border-[#10b981]/30'
                        : 'text-[#c2c6d6]/60 hover:text-white'
                    }`}
                  >
                    <History className="w-3.5 h-3.5" />
                    <span>History</span>
                    <span className="px-1.5 py-0.2 rounded-full bg-white/10 text-[10px] tabular-nums">
                      {savedHistory.length}
                    </span>
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowPasswords((prev) => !prev)}
                  id="toggle-passwords-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs font-mono text-[#c2c6d6] hover:text-white transition-colors whitespace-nowrap"
                >
                  {showPasswords ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-[#10b981]" />
                      <span>Hide Passwords</span>
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5 text-[#10b981]" />
                      <span>Show Passwords</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleGenerate(false)}
                  id="regenerate-names-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#10b981]/15 hover:bg-[#10b981]/25 border border-[#10b981]/35 text-xs font-mono font-semibold text-[#10b981] transition-colors whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Regenerate</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyAll}
                  id="copy-all-names-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs font-mono text-[#c2c6d6] hover:text-white transition-colors whitespace-nowrap"
                >
                  {copiedAll ? (
                    <Check className="w-3.5 h-3.5 text-[#10b981]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedAll ? 'Copied All' : 'Copy All'}</span>
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleExport('csv')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs font-mono text-[#c2c6d6] hover:text-white transition-colors whitespace-nowrap"
                    title="Export as CSV"
                  >
                    <Download className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('txt')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs font-mono text-[#c2c6d6] hover:text-white transition-colors whitespace-nowrap"
                    title="Export as TXT"
                  >
                    <Download className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>TXT</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExport('json')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-xs font-mono text-[#c2c6d6] hover:text-white transition-colors whitespace-nowrap"
                    title="Export as JSON"
                  >
                    <Download className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>JSON</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Filter & Page Size Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#c2c6d6]/40 pointer-events-none" />
                <input
                  type="text"
                  value={tableFilter}
                  onChange={(e) => {
                    setTableFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder={
                    viewMode === 'history'
                      ? 'Search saved cards by card name, site link, email, username...'
                      : 'Filter results by name, username, country...'
                  }
                  className="w-full bg-[#0b1326] border border-white/10 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-[#c2c6d6]/40 focus:outline-none focus:border-[#10b981] transition-colors"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-[#c2c6d6]/70">
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => {
                    setPageSize(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  aria-label="Rows per page"
                  className="bg-[#0b1326] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs font-mono text-white focus:outline-none focus:border-[#10b981]"
                >
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={250}>250</option>
                  <option value={-1}>All ({activeFilteredCount})</option>
                </select>
              </div>
            </div>

            {/* Results: History View vs Cards View vs Table View */}
            {viewMode === 'history' ? (
              paginatedHistory.length > 0 ? (
                <div className="space-y-4 max-h-[820px] overflow-y-auto pr-1">
                  {paginatedHistory.map((card) => {
                    const isCardCopied = copiedKey === `${card.id}-history-row`;
                    const isRenaming = renamingCardId === card.id;
                    const siteHref = normalizeSiteHref(card.siteUrl);

                    return (
                      <div
                        key={card.id}
                        className="rounded-2xl border bg-[#0b1326]/90 border-[#10b981]/25 hover:border-[#10b981]/50 transition-all duration-200 p-4 sm:p-5 relative overflow-hidden backdrop-blur-md"
                      >
                        {/* Top Header Row: Custom Card Name + Rename + Date + Badges + Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3 pb-3 border-b border-white/10">
                          <div className="flex items-center flex-wrap gap-2 min-w-0">
                            <CountryFlag
                              code={card.countryCode}
                              name={card.countryName}
                              className="w-6 h-4"
                            />

                            {isRenaming ? (
                              <form
                                onSubmit={(e) => {
                                  e.preventDefault();
                                  commitRenameCard(card.id);
                                }}
                                className="flex items-center gap-1.5"
                              >
                                <input
                                  type="text"
                                  value={renameValue}
                                  onChange={(e) => setRenameValue(e.target.value)}
                                  autoFocus
                                  maxLength={160}
                                  placeholder="Enter card name..."
                                  className="px-2.5 py-1 rounded-lg bg-[#060e20] border border-[#10b981]/60 text-xs font-bold text-white focus:outline-none w-44 sm:w-56"
                                />
                                <button
                                  type="submit"
                                  className="px-2.5 py-1 rounded-lg bg-[#10b981] text-[#0b1326] text-[11px] font-bold hover:bg-[#00c572] transition-colors"
                                >
                                  Save
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setRenamingCardId(null)}
                                  className="p-1 rounded-lg bg-white/5 text-[#c2c6d6] hover:text-white"
                                  title="Cancel"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </form>
                            ) : (
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-bold text-white truncate max-w-[220px] sm:max-w-[280px]">
                                  {card.cardName}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => startRenameCard(card)}
                                  title="Rename Card"
                                  className="p-1 rounded-lg bg-white/[0.04] hover:bg-[#10b981]/20 text-[#c2c6d6]/70 hover:text-[#10b981] transition-colors"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                              </div>
                            )}

                            <span
                              className={`text-[11px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border ${
                                card.gender === 'female'
                                  ? 'bg-purple-900/40 text-purple-300 border-purple-500/40'
                                  : 'bg-blue-900/40 text-blue-300 border-blue-500/40'
                              }`}
                            >
                              {card.gender}
                            </span>

                            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-emerald-950/40 text-emerald-300 border border-emerald-500/35 inline-flex items-center gap-1.5">
                              <Calendar className="w-3 h-3 text-emerald-400" />
                              <span>{formatSavedDateTime(card.savedAt)}</span>
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditForHistory(card)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/[0.05] hover:bg-[#10b981]/20 border border-white/10 hover:border-[#10b981]/40 text-xs font-mono text-[#c2c6d6] hover:text-[#10b981] transition-all"
                              title="Edit Card Details, Site Link & Email"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                copyTextWithToast(
                                  formatSavedCardForCopy(card),
                                  `${card.id}-history-row`,
                                  card.cardName
                                )
                              }
                              className={`p-2 rounded-xl border transition-all ${
                                isCardCopied || markedKeys.includes(`${card.id}-history-row`)
                                  ? 'bg-[#00df81]/15 border-[#00df81]/60 text-[#00df81] shadow-[0_0_16px_rgba(0,223,129,0.2)]'
                                  : 'bg-white/5 hover:bg-[#10b981]/20 border-white/10 text-[#c2c6d6] hover:text-white'
                              }`}
                              title="Copy Full Saved Card"
                            >
                              {isCardCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            </button>

                            {confirmDeleteId === card.id ? (
                              <button
                                type="button"
                                onClick={() => handleDeleteSavedCard(card.id)}
                                className="px-2.5 py-1.5 rounded-xl bg-rose-500/20 border border-rose-400/50 text-rose-300 text-xs font-mono font-semibold hover:bg-rose-500/30 transition-all"
                              >
                                Delete?
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(card.id)}
                                className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/15 border border-white/10 hover:border-rose-400/40 text-[#c2c6d6]/70 hover:text-rose-300 transition-all"
                                title="Delete Saved Card"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Structured Fields Grid - Full Box Click to Copy */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          <IdentityFieldBox
                            label="Site Link"
                            value={card.siteUrl || 'Not added'}
                            valueClassName={card.siteUrl ? 'text-white font-mono' : 'text-[#c2c6d6]/40'}
                            fieldKey={`${card.id}-h-site`}
                            copiedKey={copiedKey}
                            markedKeys={markedKeys}
                            extraAction={
                              siteHref ? (
                                <a
                                  href={siteHref}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  title="Open site in new tab"
                                  className="text-[#10b981] hover:text-white p-0.5 rounded"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              ) : null
                            }
                            onCopy={() => {
                              if (!card.siteUrl) {
                                openEditForHistory(card);
                                return;
                              }
                              copyTextWithToast(card.siteUrl, `${card.id}-h-site`, 'Site Link');
                            }}
                          />

                          <IdentityFieldBox
                            label="Email Used"
                            value={card.email || 'Not added'}
                            valueClassName={card.email ? 'text-white font-mono' : 'text-[#c2c6d6]/40'}
                            fieldKey={`${card.id}-h-email`}
                            copiedKey={copiedKey}
                            markedKeys={markedKeys}
                            onCopy={() => {
                              if (!card.email) {
                                openEditForHistory(card);
                                return;
                              }
                              copyTextWithToast(card.email, `${card.id}-h-email`, 'Email');
                            }}
                          />

                          <IdentityFieldBox
                            label="Full Name"
                            value={card.fullName}
                            fieldKey={`${card.id}-h-full`}
                            copiedKey={copiedKey}
                            markedKeys={markedKeys}
                            onCopy={() =>
                              copyTextWithToast(card.fullName, `${card.id}-h-full`, 'Full Name')
                            }
                          />

                          <IdentityFieldBox
                            label="Username"
                            value={card.username}
                            valueClassName="text-white font-mono"
                            fieldKey={`${card.id}-h-user`}
                            copiedKey={copiedKey}
                            markedKeys={markedKeys}
                            onCopy={() =>
                              copyTextWithToast(card.username, `${card.id}-h-user`, 'Username')
                            }
                          />

                          <IdentityFieldBox
                            label="Password"
                            value={
                              showPasswords
                                ? card.password
                                : '•'.repeat(Math.min(14, card.password.length))
                            }
                            valueClassName="text-white font-mono"
                            fieldKey={`${card.id}-h-pass`}
                            copiedKey={copiedKey}
                            markedKeys={markedKeys}
                            onCopy={() =>
                              copyTextWithToast(card.password, `${card.id}-h-pass`, 'Password')
                            }
                          />

                          <IdentityFieldBox
                            label="Country"
                            value={`${card.countryName} (${card.countryCode})`}
                            fieldKey={`${card.id}-h-country`}
                            copiedKey={copiedKey}
                            markedKeys={markedKeys}
                            onCopy={() =>
                              copyTextWithToast(card.countryName, `${card.id}-h-country`, 'Country')
                            }
                          />

                          <IdentityFieldBox
                            label="Extra Note"
                            value={card.note || 'Not added'}
                            valueClassName={card.note ? 'text-white' : 'text-[#c2c6d6]/40'}
                            fieldKey={`${card.id}-h-note`}
                            copiedKey={copiedKey}
                            markedKeys={markedKeys}
                            onCopy={() => {
                              if (!card.note) {
                                openEditForHistory(card);
                                return;
                              }
                              copyTextWithToast(card.note, `${card.id}-h-note`, 'Extra Note');
                            }}
                          />
                        </div>

                        {/* Bottom Summary Bar */}
                        <button
                          type="button"
                          onClick={() =>
                            copyTextWithToast(
                              formatSavedCardForCopy(card),
                              `${card.id}-h-summary`,
                              card.cardName
                            )
                          }
                          title="Click to copy full saved card"
                          className={`w-full text-left mt-3 border rounded-xl px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono transition-all cursor-pointer ${
                            markedKeys.includes(`${card.id}-h-summary`)
                              ? 'bg-[#00df81]/10 border-[#00df81]/60 shadow-[0_0_18px_rgba(0,223,129,0.14)]'
                              : 'bg-[#060e20]/90 border-white/5 hover:border-[#10b981]/35'
                          }`}
                        >
                          <div className={`truncate pr-2 ${markedKeys.includes(`${card.id}-h-summary`) ? 'text-[#00df81]' : 'text-[#c2c6d6]/80'}`}>
                            {card.cardName}
                            {card.note ? ` · 📝 ${card.note}` : ''}
                            {card.siteUrl ? ` · ${card.siteUrl}` : ''}
                            {card.email ? ` · ${card.email}` : ` · @${card.username}`}
                          </div>
                          <div className="text-[#00df81] font-bold shrink-0">
                            {copiedKey === `${card.id}-h-summary`
                              ? 'Copied!'
                              : markedKeys.includes(`${card.id}-h-summary`)
                              ? 'Copied'
                              : formatSavedDateTime(card.savedAt)}
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-[#0b1326]/60 p-12 text-center">
                  <History className="w-12 h-12 text-[#10b981]/30 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-white mb-1">
                    {tableFilter ? 'No matching saved cards' : 'No Saved Cards Yet'}
                  </p>
                  <p className="text-xs font-mono text-[#c2c6d6]/55 max-w-md mx-auto">
                    {tableFilter
                      ? `Nothing matched "${tableFilter}".`
                      : 'Click the Edit button on any generated card to add a site link, email, custom card name, and save it to your history.'}
                  </p>
                </div>
              )
            ) : (
              paginatedIdentities.length > 0 ? (
                <div className="space-y-4 max-h-[820px] overflow-y-auto pr-1">
                  {paginatedIdentities.map((item) => {
                    const isRowCopied = copiedKey === `${item.id}-row`;
                    const isSaved = Boolean(item.savedHistoryId);
                    const siteHref = item.siteUrl ? normalizeSiteHref(item.siteUrl) : null;
                    return (
                      <div
                        key={item.id}
                        className={`rounded-2xl border bg-[#0b1326]/90 transition-all duration-200 p-4 sm:p-5 relative overflow-hidden backdrop-blur-md ${
                          isSaved
                            ? 'border-[#10b981]/45 shadow-[0_0_20px_rgba(16,185,129,0.08)]'
                            : 'border-white/10 hover:border-[#10b981]/35'
                        }`}
                      >
                        {/* Top Header Row */}
                        <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3 pb-3 border-b border-white/10">
                          <div className="flex items-center flex-wrap gap-2">
                            <span className="text-sm font-bold font-mono text-[#10b981]">
                              #{item.index}
                            </span>

                            <CountryFlag
                              code={item.countryCode}
                              name={item.countryName}
                              className="w-6 h-4"
                            />

                            {item.cardName && (
                              <span className="text-xs font-bold text-white bg-white/10 px-2.5 py-0.5 rounded-full border border-white/15 truncate max-w-[200px]">
                                {item.cardName}
                              </span>
                            )}

                            <span
                              className={`text-[11px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full border ${
                                item.gender === 'female'
                                  ? 'bg-purple-900/40 text-purple-300 border-purple-500/40 shadow-sm'
                                  : 'bg-blue-900/40 text-blue-300 border-blue-500/40 shadow-sm'
                              }`}
                            >
                              {item.gender}
                            </span>

                            <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-950/40 text-emerald-400 border border-emerald-500/40 flex items-center gap-1.5 shadow-sm">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                              <span>{item.countryName}</span>
                            </span>

                            {item.languageLabel && (
                              <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-cyan-950/40 text-cyan-300 border border-cyan-500/35 truncate max-w-[180px]">
                                {item.languageLabel}
                              </span>
                            )}

                            {isSaved && (
                              <span className="text-[11px] font-mono font-semibold px-2.5 py-0.5 rounded-full bg-[#10b981]/15 text-[#10b981] border border-[#10b981]/40 inline-flex items-center gap-1">
                                <BookmarkCheck className="w-3 h-3" />
                                <span>Saved</span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleQuickSaveGenerated(item)}
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-mono font-semibold transition-all ${
                                isSaved
                                  ? 'bg-[#10b981]/20 border-[#10b981]/50 text-[#10b981]'
                                  : 'bg-[#10b981]/10 hover:bg-[#10b981]/25 border-[#10b981]/30 text-[#10b981] hover:text-white'
                              }`}
                              title={isSaved ? 'Saved in History' : 'Save directly to History'}
                            >
                              {isSaved ? (
                                <BookmarkCheck className="w-3.5 h-3.5" />
                              ) : (
                                <Bookmark className="w-3.5 h-3.5" />
                              )}
                              <span>{isSaved ? 'Saved' : 'Save'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditForGenerated(item)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-mono font-semibold transition-all bg-white/5 hover:bg-[#10b981]/20 border-white/10 hover:border-[#10b981]/40 text-[#c2c6d6] hover:text-[#10b981]"
                              title="Edit card name, add site link & email, and save to History"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                copyTextWithToast(
                                  formatRowForCopy(item),
                                  `${item.id}-row`,
                                  `identity #${item.index}`
                                )
                              }
                              className={`p-2 rounded-xl border transition-all ${
                                isRowCopied || markedKeys.includes(`${item.id}-row`)
                                  ? 'bg-[#00df81]/15 border-[#00df81]/60 text-[#00df81] shadow-[0_0_16px_rgba(0,223,129,0.2)]'
                                  : 'bg-white/5 hover:bg-[#10b981]/20 border-white/10 text-[#c2c6d6] hover:text-white'
                              }`}
                              title="Copy Full Identity"
                            >
                              {isRowCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            </button>
                          </div>
                        </div>

                        {/* Structured Fields Grid - Full Box Click to Copy */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                          <IdentityFieldBox
                            label="First Name"
                            value={item.firstName}
                            fieldKey={`${item.id}-first`}
                            copiedKey={copiedKey}
                            markedKeys={markedKeys}
                            onCopy={() =>
                              copyTextWithToast(item.firstName, `${item.id}-first`, 'First Name')
                            }
                          />

                          <IdentityFieldBox
                            label="Last Name"
                            value={item.lastName}
                            fieldKey={`${item.id}-last`}
                            copiedKey={copiedKey}
                            markedKeys={markedKeys}
                            onCopy={() =>
                              copyTextWithToast(item.lastName, `${item.id}-last`, 'Last Name')
                            }
                          />

                          <IdentityFieldBox
                            label="Full Name"
                            value={item.fullName}
                            fieldKey={`${item.id}-full`}
                            copiedKey={copiedKey}
                            markedKeys={markedKeys}
                            onCopy={() =>
                              copyTextWithToast(item.fullName, `${item.id}-full`, 'Full Name')
                            }
                          />

                          <IdentityFieldBox
                            label="Username"
                            value={item.username}
                            valueClassName="text-white font-mono"
                            fieldKey={`${item.id}-user`}
                            copiedKey={copiedKey}
                            markedKeys={markedKeys}
                            onCopy={() =>
                              copyTextWithToast(item.username, `${item.id}-user`, 'Username')
                            }
                          />

                          {item.email ? (
                            <IdentityFieldBox
                              label="Email Address"
                              value={item.email}
                              valueClassName="text-white font-mono"
                              fieldKey={`${item.id}-email`}
                              copiedKey={copiedKey}
                              markedKeys={markedKeys}
                              onCopy={() =>
                                copyTextWithToast(item.email || '', `${item.id}-email`, 'Email')
                              }
                            />
                          ) : (
                            <IdentityFieldBox
                              label="Country"
                              value={`${item.countryName} (${item.countryCode})`}
                              fieldKey={`${item.id}-country`}
                              copiedKey={copiedKey}
                              markedKeys={markedKeys}
                              onCopy={() =>
                                copyTextWithToast(item.countryName, `${item.id}-country`, 'Country')
                              }
                            />
                          )}

                          <IdentityFieldBox
                            label="Password"
                            value={
                              showPasswords
                                ? item.password
                                : '•'.repeat(Math.min(14, item.password.length))
                            }
                            valueClassName="text-white font-mono"
                            fieldKey={`${item.id}-pass`}
                            copiedKey={copiedKey}
                            markedKeys={markedKeys}
                            onCopy={() =>
                              copyTextWithToast(item.password, `${item.id}-pass`, 'Password')
                            }
                          />

                          {item.siteUrl && (
                            <IdentityFieldBox
                              label="Site Link"
                              value={item.siteUrl}
                              valueClassName="text-white font-mono"
                              fieldKey={`${item.id}-site`}
                              copiedKey={copiedKey}
                              markedKeys={markedKeys}
                              extraAction={
                                siteHref ? (
                                  <a
                                    href={siteHref}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    title="Open site in new tab"
                                    className="text-[#10b981] hover:text-white p-0.5 rounded"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                  </a>
                                ) : null
                              }
                              onCopy={() =>
                                copyTextWithToast(item.siteUrl || '', `${item.id}-site`, 'Site Link')
                              }
                            />
                          )}

                          {item.note && (
                            <IdentityFieldBox
                              label="Extra Note"
                              value={item.note}
                              valueClassName="text-white"
                              fieldKey={`${item.id}-note`}
                              copiedKey={copiedKey}
                              markedKeys={markedKeys}
                              onCopy={() =>
                                copyTextWithToast(item.note || '', `${item.id}-note`, 'Extra Note')
                              }
                            />
                          )}
                        </div>

                        {/* Bottom Summary Bar */}
                        <button
                          type="button"
                          onClick={() =>
                            copyTextWithToast(
                              formatRowForCopy(item),
                              `${item.id}-summary`,
                              `identity #${item.index}`
                            )
                          }
                          title="Click to copy full identity"
                          className={`w-full text-left mt-3 border rounded-xl px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono transition-all cursor-pointer ${
                            markedKeys.includes(`${item.id}-summary`)
                              ? 'bg-[#00df81]/10 border-[#00df81]/60 shadow-[0_0_18px_rgba(0,223,129,0.14)]'
                              : 'bg-[#060e20]/90 border-white/5 hover:border-[#10b981]/35'
                          }`}
                        >
                          <div className={`truncate pr-2 ${markedKeys.includes(`${item.id}-summary`) ? 'text-[#00df81]' : 'text-[#c2c6d6]/80'}`}>
                            {item.fullName} · @{item.username}
                            {item.email ? ` · ${item.email}` : ''}
                            {item.siteUrl ? ` · ${item.siteUrl}` : ''}
                            {item.note ? ` · 📝 ${item.note}` : ''}
                          </div>
                          <div className="text-[#00df81] font-bold shrink-0">
                            {copiedKey === `${item.id}-summary`
                              ? 'Copied!'
                              : markedKeys.includes(`${item.id}-summary`)
                              ? 'Copied'
                              : item.countryName}
                          </div>
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-2xl border border-white/10 bg-[#0b1326]/60 p-12 text-center">
                  <Users className="w-12 h-12 text-[#c2c6d6]/30 mx-auto mb-3" />
                  <p className="text-xs font-mono text-[#c2c6d6]/50">
                    No matching identities found for "{tableFilter}".
                  </p>
                </div>
              )
            )}

            {/* Pagination Footer */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between gap-4 pt-1 text-xs text-[#c2c6d6]/70 font-mono">
                <span className="tabular-nums">
                  Page {safePage} of {totalPages} ({activeFilteredCount} total)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg bg-white/[0.04] border border-white/10 disabled:opacity-30 hover:bg-white/[0.08] text-white transition-colors"
                    aria-label="Previous page"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg bg-white/[0.04] border border-white/10 disabled:opacity-30 hover:bg-white/[0.08] text-white transition-colors"
                    aria-label="Next page"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Required Disclaimer Note */}
            <div className="flex items-center gap-2 pt-2 text-xs text-[#c2c6d6]/60 border-t border-white/[0.06]">
              <Info className="w-3.5 h-3.5 text-[#10b981] shrink-0" />
              <span>
                Generated data is random and for testing/development purposes only.
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Edit & Save Card Modal */}
      {editingDraft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
          onClick={() => setEditingDraft(null)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-[#0b1326] border border-[#10b981]/35 shadow-[0_25px_70px_rgba(0,0,0,0.85)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#080e1d]">
              <div className="flex items-center gap-3 min-w-0">
                <CountryFlag
                  code={editingDraft.countryCode}
                  name={editingDraft.countryName}
                  className="w-6 h-4"
                />
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-white truncate">
                    {editingDraft.historyId ? 'Edit Saved Card' : 'Edit & Save Card to History'}
                  </h3>
                  <p className="text-[11px] font-mono text-[#10b981]">
                    {editingDraft.savedAt
                      ? `Saved: ${formatSavedDateTime(editingDraft.savedAt)}`
                      : `Saving with date: ${formatSavedDateTime(new Date().toISOString())}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingDraft(null)}
                className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[#c2c6d6] hover:text-white transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveEditedCard} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Custom Card Name & Extra Note side-by-side */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#dae2fd] flex items-center gap-1.5">
                    <Pencil className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>Card Name (Custom Name)</span>
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={editingDraft.cardName}
                    onChange={(e) =>
                      setEditingDraft((prev) => (prev ? { ...prev, cardName: e.target.value } : null))
                    }
                    placeholder="e.g. Facebook Offer #1 / Amazon Account"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060e20] border border-white/15 focus:border-[#10b981] text-sm font-semibold text-white placeholder-[#c2c6d6]/35 focus:outline-none transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#dae2fd] flex items-center gap-1.5">
                    <StickyNote className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>Extra Note</span>
                  </label>
                  <textarea
                    rows={1}
                    maxLength={1000}
                    value={editingDraft.note}
                    onChange={(e) =>
                      setEditingDraft((prev) => (prev ? { ...prev, note: e.target.value } : null))
                    }
                    placeholder="Write any note here..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060e20] border border-white/15 focus:border-[#10b981] text-sm text-white placeholder-[#c2c6d6]/35 focus:outline-none transition-colors resize-y min-h-[42px]"
                  />
                </div>
              </div>

              {/* Site Link & Email Used */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#dae2fd] flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>Site Link (URL)</span>
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    value={editingDraft.siteUrl}
                    onChange={(e) =>
                      setEditingDraft((prev) => (prev ? { ...prev, siteUrl: e.target.value } : null))
                    }
                    placeholder="https://example.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060e20] border border-white/15 focus:border-[#10b981] text-xs font-mono text-white placeholder-[#c2c6d6]/35 focus:outline-none transition-colors"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-[#dae2fd] flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#10b981]" />
                    <span>Email Used</span>
                  </label>
                  <input
                    type="text"
                    maxLength={200}
                    value={editingDraft.email}
                    onChange={(e) =>
                      setEditingDraft((prev) => (prev ? { ...prev, email: e.target.value } : null))
                    }
                    placeholder="used-mail@gmail.com"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#060e20] border border-white/15 focus:border-[#10b981] text-xs font-mono text-white placeholder-[#c2c6d6]/35 focus:outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Identity Credentials (Fixed / Locked - Non-editable) */}
              <div className="pt-2 border-t border-white/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-mono uppercase tracking-wider text-[#10b981] flex items-center gap-1.5">
                    <Lock className="w-3 h-3" />
                    <span>Identity Credentials</span>
                  </p>
                  <span className="text-[10px] font-mono text-[#c2c6d6]/55 bg-white/[0.04] border border-white/10 px-2 py-0.5 rounded-full">
                    Fixed (Non-editable)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#dae2fd]/75 flex items-center gap-1.5">
                      <Lock className="w-3 h-3 text-[#c2c6d6]/50" />
                      <span>Full Name</span>
                    </label>
                    <div className="w-full px-3.5 py-2.5 rounded-xl bg-[#060e20]/60 border border-white/10 text-xs font-semibold text-[#dae2fd]/90 select-all cursor-not-allowed">
                      {editingDraft.fullName}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-[#dae2fd]/75 flex items-center gap-1.5">
                      <Lock className="w-3 h-3 text-[#c2c6d6]/50" />
                      <span>Username</span>
                    </label>
                    <div className="w-full px-3.5 py-2.5 rounded-xl bg-[#060e20]/60 border border-white/10 text-xs font-mono text-white/90 select-all cursor-not-allowed">
                      {editingDraft.username}
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-[#dae2fd]/75 flex items-center gap-1.5">
                      <Lock className="w-3 h-3 text-[#c2c6d6]/50" />
                      <span>Password</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => setModalShowPassword((prev) => !prev)}
                      className="text-[11px] font-mono text-[#10b981] hover:underline flex items-center gap-1"
                    >
                      {modalShowPassword ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      <span>{modalShowPassword ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>
                  <div className="w-full px-3.5 py-2.5 rounded-xl bg-[#060e20]/60 border border-white/10 text-xs font-mono text-white/90 select-all cursor-not-allowed">
                    {modalShowPassword
                      ? editingDraft.password
                      : '•'.repeat(Math.min(16, editingDraft.password.length))}
                  </div>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setEditingDraft(null)}
                  className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono text-[#c2c6d6] hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSavingCard}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-[#00df81] hover:bg-[#00c572] text-[#0b1326] text-xs font-extrabold uppercase tracking-wide transition-all shadow-[0_0_20px_rgba(0,223,129,0.28)]"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{editingDraft.historyId ? 'Update Saved Card' : 'Save Card to History'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Full-box click-to-copy field card matching Address Generator style.
 */
function IdentityFieldBox({
  label,
  value,
  fieldKey,
  copiedKey,
  markedKeys,
  onCopy,
  valueClassName = 'text-white',
  extraAction,
}: {
  label: string;
  value: string;
  fieldKey: string;
  copiedKey: string | null;
  markedKeys?: string[];
  onCopy: () => void;
  valueClassName?: string;
  extraAction?: React.ReactNode;
}) {
  const isCopied = copiedKey === fieldKey;
  const isMarked = Boolean(markedKeys?.includes(fieldKey));

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onCopy}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onCopy();
        }
      }}
      title={`Click to copy ${label}`}
      className={`text-left rounded-xl p-2.5 flex flex-col justify-between transition-all cursor-pointer active:scale-[0.99] border focus:outline-none focus-visible:ring-2 focus-visible:ring-[#10b981] ${
        isCopied || isMarked
          ? 'bg-[#00df81]/10 border-[#00df81]/60 shadow-[0_0_18px_rgba(0,223,129,0.14)]'
          : 'bg-[#060e20] border-white/5 hover:border-[#10b981]/40 hover:bg-[#081228]'
      }`}
    >
      <div className="flex items-center justify-between gap-1 mb-1 w-full">
        <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isCopied || isMarked ? 'text-[#00df81]' : 'text-[#10b981]'}`}>
          {label}
        </span>
        <span className="inline-flex items-center gap-1.5">
          {extraAction}
          <span
            className={`text-[11px] font-mono font-semibold ${
              isCopied || isMarked ? 'text-[#00df81]' : 'text-[#10b981]'
            }`}
          >
            {isCopied ? 'Copied!' : isMarked ? 'Copied' : 'Copy'}
          </span>
        </span>
      </div>
      <div className={`text-xs sm:text-sm font-bold truncate w-full ${isCopied || isMarked ? 'text-[#00df81]' : valueClassName}`}>
        {value}
      </div>
    </div>
  );
}
