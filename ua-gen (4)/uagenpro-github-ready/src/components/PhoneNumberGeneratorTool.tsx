import React, { useState, useEffect, useRef } from 'react';
import { 
  Phone, 
  Copy, 
  Check, 
  Download, 
  Trash2, 
  Search, 
  ChevronDown, 
  ArrowLeft,
  Sparkles,
  RotateCcw
} from 'lucide-react';
import { 
  COUNTRIES, 
  CountryInfo, 
  GeneratedPhoneNumber, 
  generatePhoneNumbers 
} from '../utils/phoneGenerator';

// Banner image
import bannerImage from '../assets/images/phone_generator_banner_1788535819326.jpg';

// Dedicated Country Flag Image component with crystal clear CDN flags for all platforms (Windows/Mac/Linux/Mobile)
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

interface PhoneNumberGeneratorToolProps {
  currentUser?: { uid?: string } | null;
  onBack: () => void;
  onShowToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

interface PersistedPhoneState {
  countryCode: string;
  quantity: number;
  generatedList: GeneratedPhoneNumber[];
  selectedItemIds: string[];
}

function getPhoneStateStorageKey(uid?: string): string {
  return `uagen_phone_state_${uid || 'guest'}`;
}

function readSavedPhoneState(key: string): PersistedPhoneState {
  const defaultCountry = COUNTRIES.find((c) => c.code === 'US') || COUNTRIES[0];
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const matchedCountry =
          COUNTRIES.find((c) => c.code === parsed.countryCode) || defaultCountry;
        const qty =
          typeof parsed.quantity === 'number' && !Number.isNaN(parsed.quantity)
            ? Math.max(1, Math.min(50, parsed.quantity))
            : 10;
        const list = Array.isArray(parsed.generatedList)
          ? (parsed.generatedList as GeneratedPhoneNumber[])
          : generatePhoneNumbers(matchedCountry, qty);
        const validIds = new Set(list.map((item) => item.id));
        const selectedItemIds = Array.isArray(parsed.selectedItemIds)
          ? parsed.selectedItemIds.filter((id: unknown): id is string => typeof id === 'string' && validIds.has(id))
          : typeof parsed.selectedItemId === 'string' && validIds.has(parsed.selectedItemId)
          ? [parsed.selectedItemId]
          : [];
        return {
          countryCode: matchedCountry.code,
          quantity: qty,
          generatedList: list,
          selectedItemIds,
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }

  return {
    countryCode: defaultCountry.code,
    quantity: 10,
    generatedList: generatePhoneNumbers(defaultCountry, 10),
    selectedItemIds: [],
  };
}

export default function PhoneNumberGeneratorTool({ currentUser, onBack, onShowToast }: PhoneNumberGeneratorToolProps) {
  const storageKey = getPhoneStateStorageKey(currentUser?.uid);
  const initialStateRef = useRef<PersistedPhoneState | null>(null);
  if (!initialStateRef.current) {
    initialStateRef.current = readSavedPhoneState(storageKey);
  }
  const initState = initialStateRef.current;

  const [selectedCountry, setSelectedCountry] = useState<CountryInfo>(
    () => COUNTRIES.find((c) => c.code === initState.countryCode) || COUNTRIES[0]
  );
  const [quantity, setQuantity] = useState<number>(initState.quantity);
  const [isDropdownOpen, setIsDropdownOpen] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>(initState.selectedItemIds);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  
  // Results list
  const [generatedList, setGeneratedList] = useState<GeneratedPhoneNumber[]>(initState.generatedList);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const prevStorageKeyRef = useRef<string>(storageKey);
  const skipNextSaveRef = useRef<boolean>(false);

  // Reload state if active user changes
  useEffect(() => {
    if (prevStorageKeyRef.current !== storageKey) {
      prevStorageKeyRef.current = storageKey;
      skipNextSaveRef.current = true;
      const loaded = readSavedPhoneState(storageKey);
      setSelectedCountry(COUNTRIES.find((c) => c.code === loaded.countryCode) || COUNTRIES[0]);
      setQuantity(loaded.quantity);
      setGeneratedList(loaded.generatedList);
      setSelectedItemIds(loaded.selectedItemIds);
    }
  }, [storageKey]);

  // Persist country, quantity, generated numbers, and selected items across navigation
  useEffect(() => {
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    const payload: PersistedPhoneState = {
      countryCode: selectedCountry.code,
      quantity,
      generatedList,
      selectedItemIds,
    };
    try {
      localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, selectedCountry, quantity, generatedList, selectedItemIds]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto focus search input when dropdown opens
  useEffect(() => {
    if (isDropdownOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isDropdownOpen]);

  // Filtered countries based on search query
  const filteredCountries = COUNTRIES.filter((c) => {
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.dialCode.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q)
    );
  });

  // Handle generation
  const handleGenerate = () => {
    const newItems = generatePhoneNumbers(selectedCountry, quantity);
    setGeneratedList(newItems);
    setSelectedItemIds([]);
    onShowToast(`Generated ${newItems.length} phone numbers for ${selectedCountry.name}!`, 'success');
  };

  // Toggle row selection on direct click
  const handleToggleSelectItem = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Copy single number (and keep it marked in multi-select)
  const handleCopySingle = (item: GeneratedPhoneNumber, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    navigator.clipboard.writeText(item.formattedNumber);
    setSelectedItemIds((prev) => (prev.includes(item.id) ? prev : [...prev, item.id]));
    setCopiedId(item.id);
    onShowToast(`Copied ${item.formattedNumber}`, 'success');
    setTimeout(() => {
      setCopiedId((prev) => (prev === item.id ? null : prev));
    }, 2000);
  };

  // Copy all generated numbers
  const handleCopyAll = () => {
    if (generatedList.length === 0) return;
    const text = generatedList.map((item) => item.formattedNumber).join('\n');
    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    onShowToast(`Copied all ${generatedList.length} phone numbers!`, 'success');
    setTimeout(() => {
      setCopiedAll(false);
    }, 2000);
  };

  // Export as TXT file
  const handleExportTxt = () => {
    if (generatedList.length === 0) return;
    const text = generatedList.map((item) => item.formattedNumber).join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `phone_numbers_${selectedCountry.code.toLowerCase()}_${Date.now()}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast('Phone numbers exported as TXT file', 'success');
  };

  // Clear list
  const handleClear = () => {
    setGeneratedList([]);
    setSelectedItemIds([]);
    onShowToast('Cleared phone numbers list', 'info');
  };

  // Reset selections to default
  const handleReset = () => {
    const defaultCountry = COUNTRIES.find((c) => c.code === 'US') || COUNTRIES[0];
    setSelectedCountry(defaultCountry);
    setQuantity(10);
    setGeneratedList(generatePhoneNumbers(defaultCountry, 10));
    setSelectedItemIds([]);
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // Ignore storage errors
    }
    onShowToast('Number Generator reset to default', 'info');
  };

  return (
    <div className="w-full max-w-7xl mx-auto space-y-6 animate-fade-in pb-12">
      {/* Top Breadcrumb / Back Bar */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <button
          onClick={onBack}
          id="back-to-tools-btn"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-mono text-[#c2c6d6] hover:text-white transition-all group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          <span>Back to Tools</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            title="Reset Number Generator selections to default"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-rose-500/15 border border-white/10 hover:border-rose-400/40 text-xs font-mono font-semibold text-[#c2c6d6] hover:text-rose-300 transition-all"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#10b981]/10 border border-[#10b981]/20 text-[#10b981] text-[11px] font-mono uppercase tracking-wider font-bold">
            <Sparkles className="w-3.5 h-3.5" /> Live Generator
          </span>
        </div>
      </div>

      {/* Main 2-Column Responsive Workspace Layout matching screenshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Column: Banner + Generator Form Controls (5 cols) */}
        <div className="lg:col-span-5 min-w-0 space-y-5">
          
          {/* Banner Header Card */}
          <div className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-[#0b1326] group">
            {/* Background High Tech Image */}
            <div className="relative h-44 sm:h-52 w-full overflow-hidden">
              <img
                src={bannerImage}
                alt="Phone Number Generator"
                className="w-full h-full object-cover object-center transform transition-transform duration-700 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0b1326] via-[#0b1326]/40 to-transparent"></div>
              <div className="absolute inset-0 bg-gradient-to-r from-[#0b1326]/80 via-transparent to-transparent"></div>
            </div>

            {/* Banner Title Badge */}
            <div className="absolute bottom-4 left-4 right-4 flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-[#0b1326]/80 backdrop-blur-md border border-[#10b981]/40 text-[#10b981] shadow-lg">
                <Phone className="w-5 h-5" />
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-wider uppercase drop-shadow-md">
                PHONE NUMBER GENERATOR
              </h1>
            </div>
          </div>

          {/* Subtitle description */}
          <p className="text-xs sm:text-sm text-[#c2c6d6]/70 leading-relaxed font-normal px-1">
            Generate valid formatted phone numbers for lead test suites.
          </p>

          {/* Generator Form Box */}
          <div className="relative rounded-2xl bg-[#0f172a]/70 border border-white/10 p-5 sm:p-6 space-y-6 shadow-xl backdrop-blur-sm">
            
            {/* Country Selector with Searchable Dropdown */}
            <div className="space-y-2 relative" ref={dropdownRef}>
              <label className="text-xs font-semibold text-[#dae2fd]/80 block">
                Select Country
              </label>

              {/* Trigger Button */}
              <button
                type="button"
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                id="select-country-trigger"
                className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#0b1326] border border-white/10 hover:border-[#10b981]/50 text-white transition-all shadow-inner focus:outline-none focus:ring-1 focus:ring-[#10b981]"
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <CountryFlag code={selectedCountry.code} name={selectedCountry.name} className="w-6 h-4" />
                  <span className="text-sm font-medium truncate text-white">{selectedCountry.name}</span>
                </div>
                <ChevronDown className={`w-4 h-4 text-[#c2c6d6]/60 transition-transform duration-200 shrink-0 ${isDropdownOpen ? 'rotate-180 text-[#10b981]' : ''}`} />
              </button>

              {/* Dropdown Menu (Matches Screenshot 3) */}
              {isDropdownOpen && (
                <div className="absolute top-full left-0 right-0 mt-2 z-50 rounded-xl bg-[#0c1322] border border-[#10b981]/30 shadow-[0_15px_35px_rgba(0,0,0,0.8)] overflow-hidden backdrop-blur-xl">
                  {/* Search Input Box */}
                  <div className="p-2.5 border-b border-white/10 bg-[#080e1a]">
                    <div className="relative flex items-center">
                      <Search className="w-4 h-4 absolute left-3 text-[#c2c6d6]/40 pointer-events-none" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search country..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-[#131b2e] border border-white/10 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-[#c2c6d6]/40 focus:outline-none focus:border-[#10b981] transition-colors"
                      />
                    </div>
                  </div>

                  {/* Countries List */}
                  <div className="max-h-60 overflow-y-auto custom-scrollbar divide-y divide-white/[0.04]">
                    {filteredCountries.length > 0 ? (
                      filteredCountries.map((country) => {
                        const isSelected = country.code === selectedCountry.code;
                        return (
                          <button
                            key={country.code}
                            type="button"
                            onClick={() => {
                              setSelectedCountry(country);
                              setIsDropdownOpen(false);
                              setSearchQuery('');
                            }}
                            className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left transition-colors ${
                              isSelected 
                                ? 'bg-[#10b981]/20 text-[#10b981] font-semibold' 
                                : 'text-[#c2c6d6] hover:bg-white/[0.06] hover:text-white'
                            }`}
                          >
                            <div className="flex items-center gap-3 truncate">
                              <CountryFlag code={country.code} name={country.name} className="w-5 h-3.5" />
                              <span className="text-xs truncate">{country.name}</span>
                            </div>
                            <span className="text-xs font-mono text-[#c2c6d6]/50 shrink-0 ml-2">
                              {country.dialCode}
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <div className="px-4 py-6 text-center text-xs text-[#c2c6d6]/40">
                        No countries found matching "{searchQuery}"
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Quantity Slider */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#dae2fd]/80">
                  Quantity
                </label>
                <span className="text-sm font-mono font-bold text-[#22d3ee]">
                  {quantity}
                </span>
              </div>

              <div className="relative flex items-center">
                <input
                  type="range"
                  min="1"
                  max="50"
                  value={quantity}
                  onChange={(e) => setQuantity(Number(e.target.value))}
                  id="quantity-slider"
                  className="w-full h-2 bg-[#0b1326] rounded-lg appearance-none cursor-pointer accent-[#00df81]"
                  style={{
                    background: `linear-gradient(to right, #00df81 0%, #00df81 ${(quantity / 50) * 100}%, #1e293b ${(quantity / 50) * 100}%, #1e293b 100%)`
                  }}
                />
              </div>

              {/* Quick Select Quantity Buttons */}
              <div className="flex items-center gap-2 pt-1">
                {[5, 10, 20, 50].map((qty) => (
                  <button
                    key={qty}
                    type="button"
                    onClick={() => setQuantity(qty)}
                    className={`flex-1 py-1 rounded-md text-[11px] font-mono transition-all ${
                      quantity === qty
                        ? 'bg-[#22d3ee]/20 text-[#22d3ee] border border-[#22d3ee]/40 font-bold'
                        : 'bg-white/[0.02] text-[#c2c6d6]/60 border border-white/5 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    {qty}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Action Button (Emerald/Neon Green as in Screenshot) */}
            <button
              type="button"
              onClick={handleGenerate}
              id="generate-numbers-button"
              className="w-full py-3.5 px-6 rounded-xl bg-[#00df81] hover:bg-[#00c572] active:scale-[0.99] text-[#0b1326] font-black text-sm tracking-wider uppercase transition-all shadow-[0_0_20px_rgba(0,223,129,0.3)] hover:shadow-[0_0_30px_rgba(0,223,129,0.5)] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Phone className="w-4 h-4" />
              <span>GENERATE NUMBERS</span>
            </button>
          </div>
        </div>

        {/* Right Column: Generated Numbers Panel (7 cols) */}
        <div className="lg:col-span-7 min-w-0">
          <div className="rounded-2xl bg-[#0f172a]/70 border border-white/10 p-5 sm:p-6 shadow-xl backdrop-blur-sm space-y-4">
            
            {/* Header with Title & Action Utilities */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-white/[0.06]">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold uppercase tracking-widest text-[#c2c6d6]/80">
                  GENERATED PHONE NUMBERS
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#00df81]/10 border border-[#00df81]/30 text-[#00df81] text-xs font-mono font-bold">
                  ({generatedList.length})
                </span>
              </div>

              {generatedList.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyAll}
                    id="copy-all-btn"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-mono text-[#c2c6d6] hover:text-white transition-colors"
                    title="Copy all numbers to clipboard"
                  >
                    {copiedAll ? <Check className="w-3.5 h-3.5 text-[#00df81]" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedAll ? 'Copied All' : 'Copy All'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportTxt}
                    id="export-txt-btn"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-[11px] font-mono text-[#c2c6d6] hover:text-white transition-colors"
                    title="Export as TXT file"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Export</span> TXT
                  </button>

                  <button
                    type="button"
                    onClick={handleClear}
                    id="clear-numbers-btn"
                    className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/30 text-[#c2c6d6]/60 hover:text-rose-400 transition-colors"
                    title="Clear list"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Generated Items Grid Container (2 cols on md/lg, matching Screenshot 2) */}
            {generatedList.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[580px] overflow-y-auto custom-scrollbar pr-1 pt-1">
                {generatedList.map((item) => {
                  const isCopied = copiedId === item.id;
                  const isSelected = selectedItemIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      id={`phone-item-${item.index}`}
                      onClick={() => handleToggleSelectItem(item.id)}
                      className={`group relative flex items-center justify-between px-3.5 py-3 rounded-xl border transition-all cursor-pointer shadow-md ${
                        isSelected
                          ? 'bg-[#00df81]/10 border-[#00df81]/60 shadow-[0_0_20px_rgba(0,223,129,0.14)]'
                          : 'bg-[#0b1326]/80 border-white/[0.06] hover:border-[#00df81]/40 hover:bg-[#0b1326]'
                      }`}
                    >
                      {/* Left: Index & Flag & Phone Number */}
                      <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-2">
                        {/* Index number */}
                        <span className={`text-xs font-mono font-bold shrink-0 w-5 ${isSelected ? 'text-[#00df81]' : 'text-[#c2c6d6]/40'}`}>
                          {item.index}.
                        </span>

                        {/* Country Flag Image */}
                        <CountryFlag code={item.countryCode} name={item.countryName} className="w-5 h-3.5" />

                        {/* Formatted Number Text */}
                        <span className={`text-xs sm:text-[13px] font-mono font-bold tracking-wide truncate transition-colors ${isSelected ? 'text-[#00df81]' : 'text-white group-hover:text-[#00df81]'}`}>
                          {item.formattedNumber}
                        </span>
                      </div>

                      {/* Right: Copy Icon */}
                      <div className="flex items-center gap-2 shrink-0">
                        {/* Copy Button */}
                        <button
                          type="button"
                          onClick={(e) => handleCopySingle(item, e)}
                          id={`copy-btn-${item.index}`}
                          className={`p-1.5 rounded-lg border transition-all ${
                            isCopied || isSelected
                              ? 'bg-[#00df81]/20 border-[#00df81]/50 text-[#00df81]'
                              : 'bg-white/[0.04] border-white/5 text-[#c2c6d6]/60 hover:text-white hover:bg-white/[0.08] hover:border-white/20'
                          }`}
                          title="Copy number"
                        >
                          {isCopied ? (
                            <Check className="w-3.5 h-3.5 text-[#00df81]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-16 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-white/[0.03] border border-white/10 flex items-center justify-center mx-auto text-[#c2c6d6]/40">
                  <Phone className="w-6 h-6" />
                </div>
                <p className="text-xs text-[#c2c6d6]/60 font-mono">
                  No numbers generated yet. Select a country and click "GENERATE NUMBERS".
                </p>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
