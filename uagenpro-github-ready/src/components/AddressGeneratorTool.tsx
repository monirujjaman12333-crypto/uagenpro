import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MapPin,
  Search,
  Copy,
  Check,
  Download,
  Trash2,
  ChevronDown,
  Sparkles,
  ExternalLink,
  Navigation,
  Globe,
  Sliders,
  Building2,
  ArrowLeft,
  Loader2,
  Map,
  Compass,
  CheckCircle2,
  RotateCcw
} from 'lucide-react';
import {
  ALL_WORLD_COUNTRIES,
  CountryPostalConfig,
  GeneratedAddress,
  generateAddresses
} from '../utils/addressGenerator';

// Banner image
import bannerImage from '../assets/images/address_generator_banner_1788537907742.jpg';

// Dedicated Country Flag Image component with crystal clear CDN flags
function CountryFlag({ code, name, className = "w-5 h-3.5" }: { code: string; name?: string; className?: string }) {
  const [imgError, setImgError] = useState(false);
  const lowerCode = (code || 'us').toLowerCase();

  if (imgError) {
    return (
      <span className="text-[10px] font-mono font-bold text-[#c2c6d6] px-1 py-0.5 rounded bg-white/10 inline-flex items-center justify-center">
        {code}
      </span>
    );
  }

  return (
    <img
      src={`https://flagcdn.com/w40/${lowerCode}.png`}
      srcSet={`https://flagcdn.com/w80/${lowerCode}.png 2x`}
      alt={name || code}
      className={`${className} object-cover rounded-[2px] shadow-[0_1px_3px_rgba(0,0,0,0.5)] border border-white/15 shrink-0 inline-block align-middle`}
      onError={() => setImgError(true)}
      loading="lazy"
    />
  );
}

interface AddressGeneratorToolProps {
  currentUser?: { uid?: string } | null;
  onBack: () => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

interface PersistedAddressState {
  countryCode: string;
  customZip: string;
  quantity: number;
  includeUnit: boolean;
  activeTab: 'list' | 'map';
  generatedList: GeneratedAddress[];
  selectedAddressId: string | null;
  markedFieldKeys?: string[];
}

function getAddressStateStorageKey(uid?: string): string {
  return `uagen_address_state_${uid || 'guest'}`;
}

function readSavedAddressState(key: string): PersistedAddressState | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      const matchedCountry =
        ALL_WORLD_COUNTRIES.find((c) => c.code === parsed.countryCode) ||
        ALL_WORLD_COUNTRIES.find((c) => c.code === 'US') ||
        ALL_WORLD_COUNTRIES[0];
      const customZip =
        typeof parsed.customZip === 'string' && parsed.customZip.trim()
          ? parsed.customZip
          : matchedCountry.defaultZip;
      const qty =
        typeof parsed.quantity === 'number' && !Number.isNaN(parsed.quantity)
          ? Math.max(1, Math.min(50, parsed.quantity))
          : 5;
      const includeUnit = typeof parsed.includeUnit === 'boolean' ? parsed.includeUnit : true;
      const activeTab: 'list' | 'map' = parsed.activeTab === 'map' ? 'map' : 'list';
      const list = Array.isArray(parsed.generatedList)
        ? (parsed.generatedList as GeneratedAddress[])
        : [];
      const selectedAddressId =
        typeof parsed.selectedAddressId === 'string' &&
        list.some((a) => a.id === parsed.selectedAddressId)
          ? parsed.selectedAddressId
          : list[0]?.id || null;
      const validIds = new Set(list.map((a) => a.id));
      const isValidFieldKey = (k: unknown): k is string =>
        typeof k === 'string' && Array.from(validIds).some((id) => k.startsWith(`${id}-`));
      const markedFieldKeys = Array.isArray(parsed.markedFieldKeys)
        ? parsed.markedFieldKeys.filter(isValidFieldKey)
        : isValidFieldKey(parsed.markedFieldKey)
        ? [parsed.markedFieldKey]
        : [];
      return {
        countryCode: matchedCountry.code,
        customZip,
        quantity: qty,
        includeUnit,
        activeTab,
        generatedList: list,
        selectedAddressId,
        markedFieldKeys,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return null;
}

export default function AddressGeneratorTool({ currentUser, onBack, onShowToast }: AddressGeneratorToolProps) {
  const storageKey = getAddressStateStorageKey(currentUser?.uid);
  const defaultCountry = ALL_WORLD_COUNTRIES.find((c) => c.code === 'US') || ALL_WORLD_COUNTRIES[0];
  const initialStateRef = useRef<PersistedAddressState | null | undefined>(undefined);
  if (initialStateRef.current === undefined) {
    initialStateRef.current = readSavedAddressState(storageKey);
  }
  const savedInit = initialStateRef.current;

  const [selectedCountry, setSelectedCountry] = useState<CountryPostalConfig>(
    () =>
      (savedInit
        ? ALL_WORLD_COUNTRIES.find((c) => c.code === savedInit.countryCode)
        : undefined) || defaultCountry
  );
  const [customZip, setCustomZip] = useState<string>(savedInit ? savedInit.customZip : defaultCountry.defaultZip);
  const [quantity, setQuantity] = useState<number>(savedInit ? savedInit.quantity : 5);
  const [includeUnit, setIncludeUnit] = useState<boolean>(savedInit ? savedInit.includeUnit : true);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedList, setGeneratedList] = useState<GeneratedAddress[]>(savedInit ? savedInit.generatedList : []);
  const [activeSelectedAddress, setActiveSelectedAddress] = useState<GeneratedAddress | null>(() => {
    if (!savedInit || savedInit.generatedList.length === 0) return null;
    return (
      savedInit.generatedList.find((a) => a.id === savedInit.selectedAddressId) ||
      savedInit.generatedList[0]
    );
  });
  
  // Track which specific field was copied: `${addrId}-${fieldName}`
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [markedFieldKeys, setMarkedFieldKeys] = useState<string[]>(savedInit?.markedFieldKeys || []);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'list' | 'map'>(savedInit ? savedInit.activeTab : 'list');

  // Country Dropdown
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [countrySearch, setCountrySearch] = useState<string>('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const prevStorageKeyRef = useRef<string>(storageKey);
  const skipNextSaveRef = useRef<boolean>(false);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Reload state if active user changes
  useEffect(() => {
    if (prevStorageKeyRef.current !== storageKey) {
      prevStorageKeyRef.current = storageKey;
      skipNextSaveRef.current = true;
      const loaded = readSavedAddressState(storageKey);
      if (loaded) {
        const c = ALL_WORLD_COUNTRIES.find((item) => item.code === loaded.countryCode) || defaultCountry;
        setSelectedCountry(c);
        setCustomZip(loaded.customZip);
        setQuantity(loaded.quantity);
        setIncludeUnit(loaded.includeUnit);
        setActiveTab(loaded.activeTab);
        setGeneratedList(loaded.generatedList);
        setActiveSelectedAddress(
          loaded.generatedList.find((a) => a.id === loaded.selectedAddressId) ||
            loaded.generatedList[0] ||
            null
        );
        setMarkedFieldKeys(loaded.markedFieldKeys || []);
      }
    }
  }, [storageKey, defaultCountry]);

  // Persist selections & generated addresses across navigation and reloads
  useEffect(() => {
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    const payload: PersistedAddressState = {
      countryCode: selectedCountry.code,
      customZip,
      quantity,
      includeUnit,
      activeTab,
      generatedList,
      selectedAddressId: activeSelectedAddress?.id || null,
      markedFieldKeys,
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    storageKey,
    selectedCountry,
    customZip,
    quantity,
    includeUnit,
    activeTab,
    generatedList,
    activeSelectedAddress,
    markedFieldKeys,
  ]);

  // Update default zip when country changes
  const handleSelectCountry = (country: CountryPostalConfig) => {
    setSelectedCountry(country);
    setCustomZip(country.defaultZip);
    setIsDropdownOpen(false);
    setCountrySearch('');
  };

  // Initial generation on mount only when no saved addresses exist yet
  useEffect(() => {
    if (savedInit && savedInit.generatedList.length > 0) return;
    const init = async () => {
      setIsGenerating(true);
      const initial = await generateAddresses({
        countryCode: selectedCountry.code,
        zipCode: customZip || selectedCountry.defaultZip,
        quantity,
        includeUnit,
      });
      setGeneratedList(initial);
      if (initial.length > 0) {
        setActiveSelectedAddress(initial[0]);
      }
      setIsGenerating(false);
    };
    init();
  }, []);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const results = await generateAddresses({
        countryCode: selectedCountry.code,
        zipCode: customZip,
        quantity,
        includeUnit
      });
      setGeneratedList(results);
      setMarkedFieldKeys([]);
      if (results.length > 0) {
        setActiveSelectedAddress(results[0]);
      }
      onShowToast(`Generated ${results.length} verified addresses for ${selectedCountry.name}!`, 'success');
    } catch {
      onShowToast('Failed to generate addresses', 'error');
    } finally {
      setIsGenerating(false);
    }
  };

  const copyText = (text: string, label: string, fieldKey: string, e?: React.MouseEvent, addr?: GeneratedAddress) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedField(fieldKey);
    setMarkedFieldKeys((prev) => (prev.includes(fieldKey) ? prev : [...prev, fieldKey]));
    if (addr) {
      setActiveSelectedAddress(addr);
    }
    onShowToast(`Copied ${label}!`, 'success');
    setTimeout(() => {
      setCopiedField((prev) => (prev === fieldKey ? null : prev));
    }, 2000);
  };

  const handleCopyAll = () => {
    if (generatedList.length === 0) return;
    const allText = generatedList
      .map((addr, idx) => `#${idx + 1} | ${addr.fullAddress}`)
      .join('\n\n');
    navigator.clipboard.writeText(allText);
    setCopiedAll(true);
    onShowToast(`Copied all ${generatedList.length} addresses!`, 'success');
    setTimeout(() => setCopiedAll(false), 2000);
  };

  const handleExportTXT = () => {
    if (generatedList.length === 0) return;
    const textContent = generatedList
      .map(
        (addr, idx) =>
          `Address #${idx + 1} [${addr.type} - Google Maps Verified]
Landmark / Building: ${addr.landmark || 'N/A'}
Street Address:      ${addr.streetAddress}${addr.unitOrApt ? `, ${addr.unitOrApt}` : ''}
City:                ${addr.city}
District / County:   ${addr.districtOrCounty}
State / Province:    ${addr.state} (${addr.stateCode})
Postal Code:         ${addr.postalCode}
Country:             ${addr.country} (${addr.countryCode})
Local Phone:         ${addr.localPhone}
Coordinates:         Lat: ${addr.latitude}, Lng: ${addr.longitude}
Full Formatted:      ${addr.fullAddress}
Google Maps URL:     ${addr.googleMapsUrl}
------------------------------------------------------------`
      )
      .join('\n\n');

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `addresses_${selectedCountry.code.toLowerCase()}_${customZip.replace(/[\s-]/g, '')}_${Date.now()}.txt`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onShowToast('Exported TXT file successfully!', 'success');
  };

  const handleExportCSV = () => {
    if (generatedList.length === 0) return;
    const headers = [
      'Index',
      'Type',
      'Landmark',
      'Street Address',
      'Unit/Apt',
      'City',
      'District_County',
      'State_Province',
      'State_Code',
      'Postal_Code',
      'Country',
      'Country_Code',
      'Local_Phone',
      'Latitude',
      'Longitude',
      'Full_Address',
      'Google_Maps_URL'
    ];

    const rows = generatedList.map((addr, idx) => [
      idx + 1,
      `"${addr.type}"`,
      `"${addr.landmark || ''}"`,
      `"${addr.streetAddress}"`,
      `"${addr.unitOrApt || ''}"`,
      `"${addr.city}"`,
      `"${addr.districtOrCounty}"`,
      `"${addr.state}"`,
      `"${addr.stateCode}"`,
      `"${addr.postalCode}"`,
      `"${addr.country}"`,
      `"${addr.countryCode}"`,
      `"${addr.localPhone}"`,
      addr.latitude,
      addr.longitude,
      `"${addr.fullAddress.replace(/"/g, '""')}"`,
      `"${addr.googleMapsUrl}"`
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `addresses_${selectedCountry.code.toLowerCase()}_${customZip.replace(/[\s-]/g, '')}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onShowToast('Exported CSV file successfully!', 'success');
  };

  const filteredCountries = ALL_WORLD_COUNTRIES.filter((c) =>
    c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
    c.code.toLowerCase().includes(countrySearch.toLowerCase()) ||
    c.dialCode.toLowerCase().includes(countrySearch.toLowerCase()) ||
    c.defaultZip.toLowerCase().includes(countrySearch.toLowerCase())
  );

  const handleReset = async () => {
    setSelectedCountry(defaultCountry);
    setCustomZip(defaultCountry.defaultZip);
    setQuantity(5);
    setIncludeUnit(true);
    setActiveTab('list');
    setMarkedFieldKeys([]);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
    setIsGenerating(true);
    try {
      const fresh = await generateAddresses({
        countryCode: defaultCountry.code,
        zipCode: defaultCountry.defaultZip,
        quantity: 5,
        includeUnit: true,
      });
      setGeneratedList(fresh);
      setActiveSelectedAddress(fresh[0] || null);
      onShowToast('Address Generator reset to default', 'info');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 animate-fade-in pb-16 px-3 sm:px-4 md:px-6">
      {/* Top Navigation Row */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          onClick={onBack}
          type="button"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0b1326] border border-white/10 hover:border-cyan-400/50 text-[#c2c6d6] hover:text-white transition-all text-xs font-mono font-semibold group shadow-md"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1 text-cyan-400" />
          <span>Back to Tools</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            disabled={isGenerating}
            title="Reset Address Generator selections to default"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-rose-500/15 border border-white/10 hover:border-rose-400/40 text-xs font-mono font-semibold text-[#c2c6d6] hover:text-rose-300 transition-all disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-mono font-medium">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span>
            GOOGLE MAPS VERIFIED ENGINE
          </div>
        </div>
      </div>

      {/* Main Grid: Left Config Panel, Right Results / Map View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Generator Controls */}
        <div className="lg:col-span-4 min-w-0 space-y-6">
          {/* Futuristic Hero Banner Box */}
          <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#0b1326] shadow-2xl group">
            <div className="relative h-40 sm:h-44 w-full overflow-hidden">
              <img
                src={bannerImage}
                alt="Real Address Generator with Google Maps"
                className="w-full h-full object-cover object-center transform group-hover:scale-105 transition-transform duration-700 brightness-95 contrast-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b1326] via-[#0b1326]/40 to-transparent"></div>
              
              <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md border border-cyan-400/30 text-[10px] font-mono text-cyan-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Compass className="w-3 h-3 text-cyan-400 animate-spin" style={{ animationDuration: '8s' }} />
                Real Geo Coordinates
              </div>
            </div>

            {/* Banner Header Info */}
            <div className="p-5 pt-0 relative z-10 -mt-8">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-3 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-xl shadow-lg border border-cyan-400/40 text-white shrink-0">
                  <MapPin className="w-6 h-6" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                    ADDRESS GENERATOR
                  </h1>
                  <p className="text-xs text-cyan-300/80 font-mono">
                    Google Maps Geolocation & Postal Code Engine
                  </p>
                </div>
              </div>
              <p className="text-xs text-[#c2c6d6]/70 leading-relaxed mt-2">
                Generate 100% real verified physical addresses worldwide with live coordinates, landmarks, and phone numbers.
              </p>
            </div>
          </div>

          {/* Form Configuration Card */}
          <div className="rounded-2xl border border-white/10 bg-[#0b1326]/90 p-5 sm:p-6 space-y-5 shadow-xl backdrop-blur-md">
            {/* Country Selector with All 200+ Countries */}
            <div className="space-y-2" ref={dropdownRef}>
              <label className="text-xs font-bold font-mono tracking-wider text-[#c2c6d6] uppercase flex items-center justify-between">
                <span>Select Country</span>
                <span className="text-[10px] text-cyan-400 font-mono">
                  {ALL_WORLD_COUNTRIES.length} Countries Available
                </span>
              </label>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#060e20] border border-white/10 hover:border-cyan-500/50 text-white transition-all shadow-inner focus:outline-none focus:ring-1 focus:ring-cyan-400"
                >
                  <div className="flex items-center gap-3 overflow-hidden">
                    <CountryFlag code={selectedCountry.code} name={selectedCountry.name} className="w-6 h-4" />
                    <span className="text-sm font-semibold truncate text-white">{selectedCountry.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-mono text-cyan-400 font-bold bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                      {selectedCountry.dialCode}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-[#c2c6d6]/60 transition-transform duration-200 ${isDropdownOpen ? 'rotate-180 text-cyan-400' : ''}`} />
                  </div>
                </button>

                {/* Country Search Dropdown */}
                <AnimatePresence>
                  {isDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -6, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -6, scale: 0.98 }}
                      transition={{ duration: 0.15 }}
                      className="absolute left-0 right-0 top-full mt-2 bg-[#060e20] border border-cyan-500/30 rounded-2xl shadow-2xl z-50 overflow-hidden backdrop-blur-xl max-h-80 flex flex-col"
                    >
                      {/* Search Bar inside dropdown */}
                      <div className="p-3 border-b border-white/10 bg-[#0b1326]/95 sticky top-0 z-10">
                        <div className="relative flex items-center">
                          <Search className="w-4 h-4 absolute left-3 text-[#c2c6d6]/50" />
                          <input
                            type="text"
                            placeholder="Search any country (e.g. USA, Australia, Germany, Bangladesh)..."
                            value={countrySearch}
                            onChange={(e) => setCountrySearch(e.target.value)}
                            autoFocus
                            className="w-full bg-[#131b2e] border border-white/10 rounded-xl py-2 pl-9 pr-3 text-xs text-white placeholder:text-[#c2c6d6]/40 focus:outline-none focus:border-cyan-400 transition-colors"
                          />
                        </div>
                      </div>

                      {/* Dropdown Items List */}
                      <div className="overflow-y-auto max-h-64 p-1.5 space-y-1">
                        {filteredCountries.length === 0 ? (
                          <div className="py-6 text-center text-xs text-[#c2c6d6]/50 font-mono">
                            No country found for "{countrySearch}"
                          </div>
                        ) : (
                          filteredCountries.map((country) => (
                            <button
                              key={country.code}
                              type="button"
                              onClick={() => handleSelectCountry(country)}
                              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl transition-all text-left ${
                                selectedCountry.code === country.code
                                  ? 'bg-cyan-500/20 text-cyan-300 font-bold border border-cyan-500/30'
                                  : 'text-white/80 hover:bg-white/5 hover:text-white border border-transparent'
                              }`}
                            >
                              <div className="flex items-center gap-3 truncate">
                                <CountryFlag code={country.code} name={country.name} className="w-5 h-3.5" />
                                <span className="text-xs truncate">{country.name}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0 ml-2">
                                <span className="text-[11px] font-mono text-[#c2c6d6]/50">
                                  {country.dialCode}
                                </span>
                                <span className="text-xs font-mono font-bold text-cyan-400/80 bg-white/5 px-1.5 py-0.5 rounded">
                                  {country.code}
                                </span>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {/* ZIP / Postal Code Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold font-mono tracking-wider text-[#c2c6d6] uppercase flex items-center gap-1.5">
                  <Navigation className="w-3.5 h-3.5 text-cyan-400" />
                  {selectedCountry.postalLabel}
                </label>
                <span className="text-[11px] text-[#c2c6d6]/60 font-mono">
                  Any City or Postal Code
                </span>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={customZip}
                  onChange={(e) => setCustomZip(e.target.value)}
                  placeholder={selectedCountry.postalPlaceholder}
                  className="w-full bg-[#060e20] border border-white/10 rounded-xl px-4 py-3 text-sm font-mono text-white placeholder:text-[#c2c6d6]/30 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition-all uppercase tracking-wider"
                />
                <button
                  type="button"
                  onClick={() => setCustomZip(selectedCountry.defaultZip)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono bg-white/5 hover:bg-cyan-500/20 text-cyan-300 px-2 py-1 rounded-lg border border-white/10 transition-colors"
                  title="Reset to default ZIP"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Quantity Slider */}
            <div className="space-y-3 pt-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold font-mono tracking-wider text-[#c2c6d6] uppercase flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  Quantity to Generate
                </label>
                <span className="text-sm font-bold font-mono text-cyan-400 bg-cyan-500/10 px-2.5 py-0.5 rounded-lg border border-cyan-500/20">
                  {quantity}
                </span>
              </div>

              <input
                type="range"
                min="1"
                max="50"
                step="1"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value))}
                className="w-full h-2 bg-[#060e20] rounded-lg appearance-none cursor-pointer accent-cyan-400"
              />

              {/* Quick preset buttons */}
              <div className="grid grid-cols-4 gap-2">
                {[3, 5, 10, 20].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setQuantity(num)}
                    className={`py-1.5 text-xs font-mono font-bold rounded-lg border transition-all ${
                      quantity === num
                        ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                        : 'bg-[#060e20] border-white/5 text-[#c2c6d6]/60 hover:border-white/20 hover:text-white'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {/* Include Unit / Apt Toggle */}
            <div className="pt-2 flex items-center justify-between p-3 rounded-xl bg-[#060e20] border border-white/5">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-cyan-400" />
                <div>
                  <div className="text-xs font-semibold text-white">Include Suite / Apt #</div>
                  <div className="text-[10px] text-[#c2c6d6]/50">Adds unit numbers and floor levels</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIncludeUnit(!includeUnit)}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  includeUnit ? 'bg-cyan-500' : 'bg-white/10'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    includeUnit ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Submit Button */}
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-cyan-500 via-teal-500 to-emerald-500 hover:from-cyan-400 hover:to-emerald-400 text-black font-black text-sm tracking-wide uppercase shadow-[0_0_25px_rgba(34,211,238,0.4)] hover:shadow-[0_0_35px_rgba(34,211,238,0.6)] transition-all flex items-center justify-center gap-2 group cursor-pointer disabled:opacity-50"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-black" />
                  <span>Geocoding & Generating...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 text-black group-hover:rotate-12 transition-transform" />
                  <span>Generate Real Addresses</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Right Column: Output List with Exact Requested Card Structure */}
        <div className="lg:col-span-8 min-w-0 space-y-4">
          {/* Header Action Bar */}
          <div className="rounded-2xl border border-white/10 bg-[#0b1326]/90 p-4 shadow-xl backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold font-mono uppercase tracking-wider text-white">
                  Verified Addresses
                </span>
                <span className="text-xs font-mono font-bold text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                  ({generatedList.length})
                </span>
              </div>

              {/* View Switcher: List vs Map */}
              <div className="flex items-center bg-[#060e20] p-1 rounded-xl border border-white/5 ml-2">
                <button
                  type="button"
                  onClick={() => setActiveTab('list')}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold transition-all flex items-center gap-1.5 ${
                    activeTab === 'list'
                      ? 'bg-cyan-500/20 text-cyan-300 shadow-sm border border-cyan-500/30'
                      : 'text-[#c2c6d6]/60 hover:text-white'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5" />
                  Cards
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('map')}
                  className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold transition-all flex items-center gap-1.5 ${
                    activeTab === 'map'
                      ? 'bg-cyan-500/20 text-cyan-300 shadow-sm border border-cyan-500/30'
                      : 'text-[#c2c6d6]/60 hover:text-white'
                  }`}
                >
                  <Map className="w-3.5 h-3.5" />
                  Live Map View
                </button>
              </div>
            </div>

            {/* Utility Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyAll}
                disabled={generatedList.length === 0}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono transition-all border disabled:opacity-40 ${
                  copiedAll
                    ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-300 shadow-[0_0_14px_rgba(34,211,238,0.18)]'
                    : 'bg-white/5 hover:bg-white/10 text-white border-white/10'
                }`}
              >
                {copiedAll ? <Check className="w-3.5 h-3.5 text-cyan-300" /> : <Copy className="w-3.5 h-3.5 text-cyan-400" />}
                <span>{copiedAll ? 'Copied All!' : 'Copy All'}</span>
              </button>

              <button
                type="button"
                onClick={handleExportCSV}
                disabled={generatedList.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-mono transition-all border border-white/10 disabled:opacity-40"
                title="Export as CSV"
              >
                <Download className="w-3.5 h-3.5 text-teal-400" />
                <span>CSV</span>
              </button>

              <button
                type="button"
                onClick={handleExportTXT}
                disabled={generatedList.length === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-white text-xs font-mono transition-all border border-white/10 disabled:opacity-40"
                title="Export as TXT"
              >
                <Download className="w-3.5 h-3.5 text-cyan-400" />
                <span>TXT</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setGeneratedList([]);
                  setActiveSelectedAddress(null);
                  setMarkedFieldKeys([]);
                  onShowToast('Cleared address list', 'info');
                }}
                disabled={generatedList.length === 0}
                className="p-1.5 rounded-xl bg-white/5 hover:bg-red-500/20 text-[#c2c6d6]/60 hover:text-red-400 transition-all border border-white/10 disabled:opacity-40"
                title="Clear all"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive Google Map View Tab */}
          {activeTab === 'map' && activeSelectedAddress && (
            <div className="rounded-2xl border border-cyan-500/30 bg-[#0b1326] p-4 shadow-2xl relative overflow-hidden space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CountryFlag code={activeSelectedAddress.countryCode} name={activeSelectedAddress.country} className="w-6 h-4" />
                  <span className="text-sm font-bold text-white truncate">{activeSelectedAddress.fullAddress}</span>
                </div>
                <a
                  href={activeSelectedAddress.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-xs font-mono font-bold flex items-center gap-1.5 border border-cyan-500/30 shrink-0"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open in Google Maps
                </a>
              </div>
              <div className="rounded-xl overflow-hidden border border-white/10 h-96 w-full relative bg-[#060e20]">
                <iframe
                  title="Google Maps Location"
                  width="100%"
                  height="100%"
                  frameBorder="0"
                  scrolling="no"
                  marginHeight={0}
                  marginWidth={0}
                  src={`https://maps.google.com/maps?q=${activeSelectedAddress.latitude},${activeSelectedAddress.longitude}&z=16&output=embed`}
                  className="w-full h-full"
                />
              </div>
            </div>
          )}

          {/* Address Cards List matching the requested screenshot format */}
          {generatedList.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-[#0b1326]/60 p-12 text-center">
              <MapPin className="w-12 h-12 text-[#c2c6d6]/30 mx-auto mb-3" />
              <p className="text-sm text-white/70 font-mono">No addresses generated yet.</p>
              <p className="text-xs text-[#c2c6d6]/40 mt-1">Select a country, enter a ZIP code, and click Generate.</p>
            </div>
          ) : (
            <div className="space-y-4 max-h-[850px] overflow-y-auto pr-1">
              {generatedList.map((addr) => {
                const isSelected = activeSelectedAddress?.id === addr.id;
                const fullKey = `${addr.id}-full`;
                const isFullCopied = copiedField === fullKey;
                const isFullMarked = markedFieldKeys.includes(fullKey);
                const streetKey = `${addr.id}-street`;
                const cityKey = `${addr.id}-city`;
                const districtKey = `${addr.id}-district`;
                const stateKey = `${addr.id}-state`;
                const zipKey = `${addr.id}-zip`;
                const codeKey = `${addr.id}-code`;
                const fullBarKey = `${addr.id}-full-bar`;
                const isStreetMarked = markedFieldKeys.includes(streetKey);
                const isCityMarked = markedFieldKeys.includes(cityKey);
                const isDistrictMarked = markedFieldKeys.includes(districtKey);
                const isStateMarked = markedFieldKeys.includes(stateKey);
                const isZipMarked = markedFieldKeys.includes(zipKey);
                const isCodeMarked = markedFieldKeys.includes(codeKey);
                const isFullBarMarked = markedFieldKeys.includes(fullBarKey);

                return (
                  <div
                    key={addr.id}
                    onClick={() => setActiveSelectedAddress(addr)}
                    className={`rounded-2xl border transition-all duration-200 p-4 sm:p-5 relative overflow-hidden backdrop-blur-md cursor-pointer ${
                      isSelected
                        ? 'bg-[#0c1730] border-cyan-400/50 shadow-[0_0_25px_rgba(6,182,212,0.15)]'
                        : 'bg-[#0b1326]/90 border-white/10 hover:border-cyan-500/30'
                    }`}
                  >
                    {/* Top Header Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3 pb-3 border-b border-white/10">
                      {/* Left Header Badges */}
                      <div className="flex items-center flex-wrap gap-2">
                        {/* Index Number */}
                        <span className="text-sm font-bold font-mono text-cyan-400">
                          #{addr.index}
                        </span>

                        {/* Country Flag */}
                        <CountryFlag code={addr.countryCode} name={addr.country} className="w-6 h-4" />

                        {/* Category Badge: COMMERCIAL / RESIDENTIAL */}
                        <span
                          className={`text-[11px] font-bold tracking-wider uppercase px-2.5 py-0.5 rounded-full border ${
                            addr.type === 'COMMERCIAL'
                              ? 'bg-purple-900/40 text-purple-300 border-purple-500/40 shadow-sm'
                              : 'bg-blue-900/40 text-blue-300 border-blue-500/40 shadow-sm'
                          }`}
                        >
                          {addr.type}
                        </span>

                        {/* Google Maps Verified Badge */}
                        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-950/40 text-emerald-400 border border-emerald-500/40 flex items-center gap-1.5 shadow-sm">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Google Maps Verified</span>
                        </span>
                      </div>

                      {/* Right Header Buttons */}
                      <div className="flex items-center gap-2">
                        <a
                          href={addr.googleMapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-2 rounded-xl bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 hover:text-cyan-300 border border-cyan-500/30 transition-all flex items-center justify-center"
                          title="Open address in Google Maps"
                        >
                          <MapPin className="w-4 h-4" />
                        </a>

                        <button
                          type="button"
                          onClick={(e) => copyText(addr.fullAddress, 'Full Address', fullKey, e, addr)}
                          className={`p-2 rounded-xl border transition-all ${
                            isFullCopied || isFullMarked
                              ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.22)]'
                              : 'bg-white/5 hover:bg-cyan-500/20 border-white/10 text-[#c2c6d6] hover:text-white'
                          }`}
                          title="Copy Full Address"
                        >
                          {isFullCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* Main Structured Fields Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {/* 1. Street Address Box */}
                      <button
                        type="button"
                        onClick={(e) =>
                          copyText(
                            `${addr.streetAddress}${addr.unitOrApt ? `, ${addr.unitOrApt}` : ''}`,
                            'Street Address',
                            streetKey,
                            e,
                            addr
                          )
                        }
                        title="Click to copy Street Address"
                        className={`text-left rounded-xl p-2.5 flex flex-col justify-between transition-all cursor-pointer active:scale-[0.99] border ${
                          isStreetMarked
                            ? 'bg-cyan-500/15 border-cyan-400/70 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                            : 'bg-[#060e20] border-white/5 hover:border-cyan-500/40 hover:bg-[#081228]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1 w-full">
                          <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isStreetMarked ? 'text-cyan-300' : 'text-cyan-400'}`}>
                            Street Address
                          </span>
                          <span
                            className={`text-[11px] font-mono font-semibold ${
                              isStreetMarked ? 'text-cyan-300' : 'text-cyan-400'
                            }`}
                          >
                            {copiedField === streetKey ? 'Copied!' : isStreetMarked ? 'Copied' : 'Copy'}
                          </span>
                        </div>
                        <div className={`text-xs sm:text-sm font-bold truncate w-full ${isStreetMarked ? 'text-cyan-200' : 'text-white'}`}>
                          {addr.streetAddress}{addr.unitOrApt ? `, ${addr.unitOrApt}` : ''}
                        </div>
                      </button>

                      {/* 2. City Box */}
                      <button
                        type="button"
                        onClick={(e) => copyText(addr.city, 'City', cityKey, e, addr)}
                        title="Click to copy City"
                        className={`text-left rounded-xl p-2.5 flex flex-col justify-between transition-all cursor-pointer active:scale-[0.99] border ${
                          isCityMarked
                            ? 'bg-cyan-500/15 border-cyan-400/70 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                            : 'bg-[#060e20] border-white/5 hover:border-cyan-500/40 hover:bg-[#081228]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1 w-full">
                          <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isCityMarked ? 'text-cyan-300' : 'text-cyan-400'}`}>
                            City
                          </span>
                          <span
                            className={`text-[11px] font-mono font-semibold ${
                              isCityMarked ? 'text-cyan-300' : 'text-cyan-400'
                            }`}
                          >
                            {copiedField === cityKey ? 'Copied!' : isCityMarked ? 'Copied' : 'Copy'}
                          </span>
                        </div>
                        <div className={`text-xs sm:text-sm font-bold truncate w-full ${isCityMarked ? 'text-cyan-200' : 'text-white'}`}>
                          {addr.city}
                        </div>
                      </button>

                      {/* 3. District / County Box */}
                      <button
                        type="button"
                        onClick={(e) =>
                          copyText(addr.districtOrCounty, 'District / County', districtKey, e, addr)
                        }
                        title="Click to copy District / County"
                        className={`text-left rounded-xl p-2.5 flex flex-col justify-between transition-all cursor-pointer active:scale-[0.99] border ${
                          isDistrictMarked
                            ? 'bg-cyan-500/15 border-cyan-400/70 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                            : 'bg-[#060e20] border-white/5 hover:border-cyan-500/40 hover:bg-[#081228]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1 w-full">
                          <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isDistrictMarked ? 'text-cyan-300' : 'text-cyan-400'}`}>
                            District / County
                          </span>
                          <span
                            className={`text-[11px] font-mono font-semibold ${
                              isDistrictMarked ? 'text-cyan-300' : 'text-cyan-400'
                            }`}
                          >
                            {copiedField === districtKey ? 'Copied!' : isDistrictMarked ? 'Copied' : 'Copy'}
                          </span>
                        </div>
                        <div className={`text-xs sm:text-sm font-bold truncate w-full ${isDistrictMarked ? 'text-cyan-200' : 'text-white'}`}>
                          {addr.districtOrCounty}
                        </div>
                      </button>

                      {/* 4. State / Province Box */}
                      <button
                        type="button"
                        onClick={(e) => copyText(addr.state, 'State / Province', stateKey, e, addr)}
                        title="Click to copy State / Province"
                        className={`text-left rounded-xl p-2.5 flex flex-col justify-between transition-all cursor-pointer active:scale-[0.99] border ${
                          isStateMarked
                            ? 'bg-cyan-500/15 border-cyan-400/70 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                            : 'bg-[#060e20] border-white/5 hover:border-cyan-500/40 hover:bg-[#081228]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1 w-full">
                          <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isStateMarked ? 'text-cyan-300' : 'text-cyan-400'}`}>
                            State / Province
                          </span>
                          <span
                            className={`text-[11px] font-mono font-semibold ${
                              isStateMarked ? 'text-cyan-300' : 'text-cyan-400'
                            }`}
                          >
                            {copiedField === stateKey ? 'Copied!' : isStateMarked ? 'Copied' : 'Copy'}
                          </span>
                        </div>
                        <div className={`text-xs sm:text-sm font-bold truncate w-full ${isStateMarked ? 'text-cyan-200' : 'text-white'}`}>
                          {addr.state} <span className={`font-mono text-xs ${isStateMarked ? 'text-cyan-300/80' : 'text-[#c2c6d6]/60'}`}>({addr.stateCode})</span>
                        </div>
                      </button>

                      {/* 5. Postal Code Box */}
                      <button
                        type="button"
                        onClick={(e) => copyText(addr.postalCode, 'Postal Code', zipKey, e, addr)}
                        title="Click to copy Postal Code"
                        className={`text-left rounded-xl p-2.5 flex flex-col justify-between transition-all cursor-pointer active:scale-[0.99] border ${
                          isZipMarked
                            ? 'bg-cyan-500/15 border-cyan-400/70 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                            : 'bg-[#060e20] border-white/5 hover:border-cyan-500/40 hover:bg-[#081228]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1 w-full">
                          <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isZipMarked ? 'text-cyan-300' : 'text-cyan-400'}`}>
                            Postal Code
                          </span>
                          <span
                            className={`text-[11px] font-mono font-semibold ${
                              isZipMarked ? 'text-cyan-300' : 'text-cyan-400'
                            }`}
                          >
                            {copiedField === zipKey ? 'Copied!' : isZipMarked ? 'Copied' : 'Copy'}
                          </span>
                        </div>
                        <div className={`text-xs sm:text-sm font-bold font-mono truncate w-full ${isZipMarked ? 'text-cyan-200' : 'text-cyan-300'}`}>
                          {addr.postalCode}
                        </div>
                      </button>

                      {/* 6. Country Code Box */}
                      <button
                        type="button"
                        onClick={(e) => copyText(addr.countryCode, 'Country Code', codeKey, e, addr)}
                        title="Click to copy Country Code"
                        className={`text-left rounded-xl p-2.5 flex flex-col justify-between transition-all cursor-pointer active:scale-[0.99] border ${
                          isCodeMarked
                            ? 'bg-cyan-500/15 border-cyan-400/70 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                            : 'bg-[#060e20] border-white/5 hover:border-cyan-500/40 hover:bg-[#081228]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1 w-full">
                          <span className={`text-[10px] font-mono font-bold uppercase tracking-wider ${isCodeMarked ? 'text-cyan-300' : 'text-cyan-400'}`}>
                            Country Code
                          </span>
                          <span
                            className={`text-[11px] font-mono font-semibold ${
                              isCodeMarked ? 'text-cyan-300' : 'text-cyan-400'
                            }`}
                          >
                            {copiedField === codeKey ? 'Copied!' : isCodeMarked ? 'Copied' : 'Copy'}
                          </span>
                        </div>
                        <div className={`text-xs sm:text-sm font-bold font-mono truncate w-full ${isCodeMarked ? 'text-cyan-200' : 'text-white'}`}>
                          {addr.countryCode} <span className={`font-mono text-xs ${isCodeMarked ? 'text-cyan-300/80' : 'text-cyan-400'}`}>({addr.dialCode})</span>
                        </div>
                      </button>
                    </div>

                    {/* Bottom Full Address Bar */}
                    <button
                      type="button"
                      onClick={(e) => copyText(addr.fullAddress, 'Full Address', fullBarKey, e, addr)}
                      title="Click to copy Full Address"
                      className={`w-full text-left mt-3 border rounded-xl px-3.5 py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono transition-all cursor-pointer ${
                        isFullBarMarked
                          ? 'bg-cyan-500/15 border-cyan-400/70 shadow-[0_0_18px_rgba(34,211,238,0.2)]'
                          : 'bg-[#060e20]/90 border-white/5 hover:border-cyan-500/35'
                      }`}
                    >
                      <div className={`truncate pr-2 ${isFullBarMarked ? 'text-cyan-200' : 'text-[#c2c6d6]/80'}`}>
                        {addr.fullAddress}
                      </div>
                      <div className={`font-bold shrink-0 flex items-center gap-2 ${isFullBarMarked ? 'text-cyan-300' : 'text-cyan-400'}`}>
                        <span>{copiedField === fullBarKey ? 'Copied!' : isFullBarMarked ? 'Copied' : addr.country}</span>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
