import React, { useState, useRef, useEffect } from 'react';
import {
  MapPin,
  Search,
  Trash2,
  Loader2,
  Sparkles,
  AlertCircle,
  Upload,
  Image as ImageIcon,
  X,
  HelpCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Layers,
  ChevronDown,
  ChevronRight,
  Bell,
} from 'lucide-react';
import {
  TOKYO_WARDS,
  lookupWardByZip,
  normalizeZipInput,
  formatZipDisplay,
} from './wardLookup';
import { PrivacyTooltip } from './components/PrivacyTooltip';
import { RecentLookups } from './components/RecentLookups';
import { OversizedBookingCard } from './components/OversizedBookingCard';
import { ReminderCard, hasCollectableParts } from './components/ReminderCard';

interface ProcessedImage {
  base64: string;
  mimeType: string;
  previewUrl: string;
  width: number;
  height: number;
  fileName: string;
}

export interface SortingResultPart {
  part: string;
  category:
    | 'burnable'
    | 'non_burnable'
    | 'resource_paper'
    | 'resource_bottles_cans'
    | 'resource_pet'
    | 'resource_other'
    | 'plastic'
    | 'oversized'
    | 'drop_off'
    | 'special_collection'
    | 'not_collected'
    | 'unknown';
  category_ja: string;
  prep_steps: string[];
  kb_reference: string;
  kb_tag: 'HIGH' | 'MED' | 'CHECK' | 'NONE';
  confidence: 'high' | 'medium' | 'low';
}

export interface KbSourcesMeta {
  kb_mode: 'ward-filter' | 'full';
  kb_chars: number;
  kb_total_chars: number;
  kb_sections: string[];
}

export interface SortingResult {
  item_name: string;
  materials: string[];
  parts: SortingResultPart[];
  warnings: string[];
  not_in_kb: boolean;
  follow_up_question: string | null;
  kb_sources?: KbSourcesMeta;
}

export interface CategoryStyle {
  badgeText: string;
  badgeBg: string;
  rowBorder: string;
  accentColor: string;
  lightBg: string;
}

export interface HistoryEntry {
  id: string;
  ward: string;
  item: string;
  result: SortingResult;
}

const RECENT_LOOKUPS_KEY = 'gomilenz_recent_lookups_v1';
const MAX_RECENT_LOOKUPS = 5;

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(RECENT_LOOKUPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (entry): entry is HistoryEntry =>
          Boolean(
            entry &&
              typeof entry.id === 'string' &&
              typeof entry.ward === 'string' &&
              typeof entry.item === 'string' &&
              entry.result &&
              Array.isArray(entry.result.parts)
          )
      )
      .slice(0, MAX_RECENT_LOOKUPS);
  } catch {
    return [];
  }
}

function saveHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(RECENT_LOOKUPS_KEY, JSON.stringify(entries));
  } catch {
    // Ignore storage errors (e.g. private mode / quota exceeded)
  }
}

export default function App() {
  const [selectedWard, setSelectedWard] = useState<string>('Shibuya (渋谷)');
  const [zipCode, setZipCode] = useState<string>('');
  const [zipError, setZipError] = useState<string>('');
  const [zipMatchedInfo, setZipMatchedInfo] = useState<{ zip: string; ward: string } | null>(null);
  const [item, setItem] = useState<string>('');
  const [image, setImage] = useState<ProcessedImage | null>(null);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<SortingResult | null>(null);
  const [lookupKey, setLookupKey] = useState<number>(0);
  const [reminderOpen, setReminderOpen] = useState<boolean>(false);
  const [sourcesExpanded, setSourcesExpanded] = useState<boolean>(false);
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);
  const [error, setError] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const applyZipLookup = (rawValue: string, isExplicitSubmit = false) => {
    const trimmed = rawValue.trim();
    if (!trimmed) {
      setZipMatchedInfo(null);
      setZipError(isExplicitSubmit ? 'Please enter a 7-digit Tokyo zip code (e.g. 150-0001).' : '');
      return;
    }

    const { digits, hasInvalidChars } = normalizeZipInput(trimmed);
    if (hasInvalidChars) {
      setZipMatchedInfo(null);
      setZipError('Please enter numbers only (e.g. 150-0001).');
      return;
    }

    if (digits.length < 7) {
      setZipMatchedInfo(null);
      setZipError(isExplicitSubmit ? 'Please enter a full 7-digit zip code (e.g. 150-0001).' : '');
      return;
    }

    if (digits.length > 7) {
      setZipMatchedInfo(null);
      setZipError('This zip code is not in our database, please try again.');
      return;
    }

    const matchedWard = lookupWardByZip(trimmed);
    if (matchedWard) {
      setSelectedWard(matchedWard);
      setZipMatchedInfo({ zip: formatZipDisplay(digits), ward: matchedWard });
      setZipError('');
    } else {
      setZipMatchedInfo(null);
      setZipError('This zip code is not in our database, please try again.');
    }
  };

  const handleZipChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextValue = e.target.value;
    setZipCode(nextValue);
    applyZipLookup(nextValue, false);
  };

  const handleZipKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      applyZipLookup(zipCode, true);
    }
  };

  const clearZipCode = () => {
    setZipCode('');
    setZipError('');
    setZipMatchedInfo(null);
  };

  // Downscale image to ~1500px on the long side before storing
  const processImageFile = (file: File): Promise<ProcessedImage> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith('image/')) {
        return reject(new Error('Please upload an image file (e.g. JPG, PNG, WebP).'));
      }

      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;
          const maxDimension = 1500;

          if (width > maxDimension || height > maxDimension) {
            if (width >= height) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            } else {
              width = Math.round((width * maxDimension) / height);
              height = maxDimension;
            }
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            return reject(new Error('Failed to obtain canvas context.'));
          }

          ctx.drawImage(img, 0, 0, width, height);
          const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
          const dataUrl = canvas.toDataURL(mimeType, 0.85);
          const base64 = dataUrl.split(',')[1];

          resolve({
            base64,
            mimeType,
            previewUrl: dataUrl,
            width,
            height,
            fileName: file.name || 'uploaded-photo.jpg',
          });
        };
        img.onerror = () => reject(new Error('Failed to load image for processing.'));
        img.src = event.target?.result as string;
      };
      reader.onerror = () => reject(new Error('Failed to read image file.'));
      reader.readAsDataURL(file);
    });
  };

  const handleFileSelection = async (file: File) => {
    try {
      setError('');
      const processed = await processImageFile(file);
      setImage(processed);
    } catch (err: any) {
      setError(err?.message || 'Failed to process selected image.');
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelection(file);
    }
  };

  const removeImage = () => {
    setImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Support paste (Ctrl+V / Cmd+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      if (e.clipboardData?.items) {
        for (const clipboardItem of Array.from(e.clipboardData.items)) {
          if (clipboardItem.type.startsWith('image/')) {
            const file = clipboardItem.getAsFile();
            if (file) {
              handleFileSelection(file);
              break;
            }
          }
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      handleFileSelection(file);
    }
  };

  const handleCheck = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const hasText = Boolean(item.trim());
    const hasImg = Boolean(image);

    if ((!hasText && !hasImg) || loading) return;

    setLoading(true);
    setError('');
    setResult(null);
    setLookupKey((k) => k + 1);
    setReminderOpen(false);
    setSourcesExpanded(false);

    try {
      const fetchPayload = {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          item: item.trim(),
          ward: selectedWard,
          image: image
            ? {
                base64: image.base64,
                mimeType: image.mimeType,
              }
            : null,
        }),
      };

      let res = await fetch('/api/sort', fetchPayload);
      let rawText = await res.text();

      // If proxy returned warmup "Starting Server..." page, wait 2 seconds and retry
      if (rawText.includes('Starting Server...') || rawText.includes('<title>Starting Server...</title>')) {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        res = await fetch('/api/sort', fetchPayload);
        rawText = await res.text();
      }

      let data: any = null;

      try {
        data = JSON.parse(rawText);
      } catch {
        if (rawText.includes('Starting Server...') || rawText.includes('<title>Starting Server...</title>')) {
          throw new Error('The server is warming up. Please wait a few seconds and click Check again.');
        }
        const snippet = rawText.slice(0, 200);
        throw new Error(
          snippet ? `Server error (${res.status}): ${snippet}` : `Server error (${res.status})`
        );
      }

      if (!res.ok) {
        throw new Error(data?.error || `Server error (${res.status})`);
      }

      if (data?.result) {
        const kbSources: KbSourcesMeta | undefined =
          typeof data.kb_chars === 'number' && typeof data.kb_total_chars === 'number'
            ? {
                kb_mode: data.kb_mode === 'full' ? 'full' : 'ward-filter',
                kb_chars: data.kb_chars,
                kb_total_chars: data.kb_total_chars,
                kb_sections: Array.isArray(data.kb_sections) ? data.kb_sections : [],
              }
            : undefined;
        const nextResult: SortingResult = { ...data.result, kb_sources: kbSources };
        setResult(nextResult);

        const entry: HistoryEntry = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          ward: selectedWard,
          item: item.trim() || nextResult.item_name || 'Checked Item',
          result: nextResult,
        };
        setHistory((prev) => {
          const normalizedItem = (nextResult.item_name || entry.item).toLowerCase();
          const filtered = prev.filter(
            (h) =>
              !(
                h.ward === entry.ward &&
                (h.result.item_name || h.item).toLowerCase() === normalizedItem
              )
          );
          const updated = [entry, ...filtered].slice(0, MAX_RECENT_LOOKUPS);
          saveHistory(updated);
          return updated;
        });
      } else {
        throw new Error('Invalid response structure received from assistant.');
      }
    } catch (err: any) {
      setError(err?.message || 'Something went wrong while checking the item.');
    } finally {
      setLoading(false);
    }
  };

  const sampleItems = [
    'plastic hanger',
    'PET bottle with cap and label',
    'broken ceramic mug',
    'aluminum beverage can',
    'cooking oil plastic bottle',
    'mobile battery power bank',
  ];

  const handleSelectHistory = (entry: HistoryEntry) => {
    setResult(entry.result);
    setLookupKey((k) => k + 1);
    setReminderOpen(false);
    setSelectedWard(entry.ward);
    if (zipMatchedInfo && zipMatchedInfo.ward !== entry.ward) {
      setZipMatchedInfo(null);
    }
    setItem(entry.result.item_name || entry.item);
    setError('');
    setSourcesExpanded(false);
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(RECENT_LOOKUPS_KEY);
    } catch {
      // Ignore storage errors
    }
  };

  // Map category to color badges as specified:
  // burnable red, non-burnable blue, resources green, plastic yellow, oversized purple, special collection orange, not collected grey
  const getCategoryStyles = (category: SortingResultPart['category']): CategoryStyle => {
    switch (category) {
      case 'burnable':
        return {
          badgeText: 'Burnable',
          badgeBg: 'bg-red-600 text-white',
          rowBorder: 'border-l-red-600',
          accentColor: 'text-red-700',
          lightBg: 'bg-red-50/50',
        };
      case 'non_burnable':
        return {
          badgeText: 'Non-burnable',
          badgeBg: 'bg-blue-600 text-white',
          rowBorder: 'border-l-blue-600',
          accentColor: 'text-blue-700',
          lightBg: 'bg-blue-50/50',
        };
      case 'resource_paper':
        return {
          badgeText: 'Resources (Paper)',
          badgeBg: 'bg-emerald-600 text-white',
          rowBorder: 'border-l-emerald-600',
          accentColor: 'text-emerald-700',
          lightBg: 'bg-emerald-50/50',
        };
      case 'resource_bottles_cans':
        return {
          badgeText: 'Resources (Bottles/Cans)',
          badgeBg: 'bg-emerald-600 text-white',
          rowBorder: 'border-l-emerald-600',
          accentColor: 'text-emerald-700',
          lightBg: 'bg-emerald-50/50',
        };
      case 'resource_pet':
        return {
          badgeText: 'Resources (PET Bottle)',
          badgeBg: 'bg-emerald-600 text-white',
          rowBorder: 'border-l-emerald-600',
          accentColor: 'text-emerald-700',
          lightBg: 'bg-emerald-50/50',
        };
      case 'resource_other':
        return {
          badgeText: 'Resources (Other)',
          badgeBg: 'bg-emerald-600 text-white',
          rowBorder: 'border-l-emerald-600',
          accentColor: 'text-emerald-700',
          lightBg: 'bg-emerald-50/50',
        };
      case 'plastic':
        return {
          badgeText: 'Plastic Resource',
          badgeBg: 'bg-yellow-500 text-slate-900 font-bold',
          rowBorder: 'border-l-yellow-500',
          accentColor: 'text-yellow-800',
          lightBg: 'bg-yellow-50/60',
        };
      case 'oversized':
        return {
          badgeText: 'Oversized',
          badgeBg: 'bg-purple-600 text-white',
          rowBorder: 'border-l-purple-600',
          accentColor: 'text-purple-700',
          lightBg: 'bg-purple-50/50',
        };
      case 'drop_off':
        return {
          badgeText: 'Drop-off Box',
          badgeBg: 'bg-gray-600 text-white',
          rowBorder: 'border-l-gray-600',
          accentColor: 'text-gray-700',
          lightBg: 'bg-gray-50',
        };
      case 'special_collection':
        return {
          badgeText: 'Special Collection Day',
          badgeBg: 'bg-orange-600 text-white',
          rowBorder: 'border-l-orange-600',
          accentColor: 'text-orange-700',
          lightBg: 'bg-orange-50/50',
        };
      case 'not_collected':
        return {
          badgeText: 'Not Collected',
          badgeBg: 'bg-gray-600 text-white',
          rowBorder: 'border-l-gray-600',
          accentColor: 'text-gray-700',
          lightBg: 'bg-gray-50',
        };
      case 'unknown':
      default:
        return {
          badgeText: 'Unknown',
          badgeBg: 'bg-gray-500 text-white',
          rowBorder: 'border-l-gray-500',
          accentColor: 'text-gray-600',
          lightBg: 'bg-gray-50',
        };
    }
  };

  const getConfidenceStyle = (confidence: 'high' | 'medium' | 'low') => {
    switch (confidence) {
      case 'high':
        return 'bg-[#111318] text-[#FFC531] border-[#111318]';
      case 'medium':
        return 'bg-[#111318] text-[#D1D5DB] border-[#111318]';
      case 'low':
      default:
        return 'bg-[#111318] text-[#FB923C] border-[#111318]';
    }
  };

  return (
    <div className="min-h-screen bg-[#F2F3F5] text-[#111318] flex flex-col font-sans">
      {/* Header */}
      <header className="bg-[#111318] border-b border-[#252932]">
        <div className="max-w-3xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-[10px] bg-[#FFC531] flex items-center justify-center text-[#111318] shrink-0">
              <Trash2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight flex items-center gap-1.5 leading-tight">
                <span>
                  <span className="text-white">GOMI</span>
                  <span className="text-[#FFC531]">LENZ</span>
                </span>
                <span className="text-[#5C6270] font-normal">|</span>
                <span className="text-[#22D3EE] font-bold text-base sm:text-lg">ゴミレンズ</span>
              </h1>
              <p className="text-xs text-[#9CA3AF] truncate">One man&apos;s trash is another man&apos;s treasure</p>
            </div>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 bg-[#1B1F27] text-[#D5D8DE] rounded-full border border-[#2C313C] shrink-0">
            Tokyo 23 Wards
          </span>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-3xl w-full mx-auto px-3 sm:px-4 py-5 sm:py-6">
        <div className="bg-white rounded-[10px] border border-[#D5D8DE] p-4 sm:p-6 space-y-5">
          {/* 1. Zip code auto-lookup + Dropdown of Tokyo's 23 wards */}
          <div className="space-y-3.5">
            {/* Zip Code Lookup */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="zip-input" className="text-xs sm:text-sm font-bold text-[#111318] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[#111318]" />
                  <span>Find Ward by Zip Code (郵便番号)</span>
                </label>
                <PrivacyTooltip placement="bottom" align="right" />
              </div>

              <div className="flex gap-2">
                <div className="relative flex-1">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-[#5C6270] text-sm font-bold">
                    〒
                  </span>
                  <input
                    id="zip-input"
                    type="text"
                    inputMode="numeric"
                    maxLength={12}
                    value={zipCode}
                    onChange={handleZipChange}
                    onKeyDown={handleZipKeyDown}
                    placeholder="e.g. 150-0001"
                    aria-invalid={Boolean(zipError)}
                    className={`w-full bg-white border rounded-[10px] pl-9 pr-9 py-2 text-[#111318] text-sm sm:text-base placeholder:text-slate-400 transition-colors outline-none ${
                      zipError
                        ? 'border-red-500 focus:border-red-600 focus:ring-2 focus:ring-red-100'
                        : 'border-[#D5D8DE] hover:border-slate-400 focus:border-[#FFC531] focus:ring-2 focus:ring-[#FFC531]/40'
                    }`}
                  />
                  {zipCode && (
                    <button
                      type="button"
                      onClick={clearZipCode}
                      aria-label="Clear zip code"
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-[#5C6270] hover:text-[#111318] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => applyZipLookup(zipCode, true)}
                  className="px-4 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#2563EB] text-white font-bold text-sm rounded-[10px] transition-colors shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FFC531] focus:ring-offset-1"
                >
                  Find
                </button>
              </div>

              {zipError && (
                <p role="alert" className="mt-1.5 text-xs text-red-600 flex items-center gap-1.5 font-medium">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{zipError}</span>
                </p>
              )}

              {!zipError && zipMatchedInfo && zipMatchedInfo.ward === selectedWard && (
                <p className="mt-1.5 text-xs text-emerald-700 flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    Matched <strong>{zipMatchedInfo.ward}</strong> from zip code {zipMatchedInfo.zip}.
                  </span>
                </p>
              )}
            </div>

            {/* Ward Dropdown */}
            <div>
              <label htmlFor="ward-select" className="text-xs sm:text-sm font-bold text-[#111318] mb-1.5 flex items-center gap-1.5">
                <span>Select Ward (特別区)</span>
              </label>
              <div className="relative">
                <select
                  id="ward-select"
                  value={selectedWard}
                  onChange={(e) => {
                    const nextWard = e.target.value;
                    setSelectedWard(nextWard);
                    if (zipMatchedInfo && zipMatchedInfo.ward !== nextWard) {
                      setZipMatchedInfo(null);
                    }
                  }}
                  className="w-full bg-white border border-[#D5D8DE] hover:border-slate-400 focus:border-[#FFC531] focus:ring-2 focus:ring-[#FFC531]/40 rounded-[10px] px-3.5 py-2.5 text-[#111318] font-semibold text-sm sm:text-base appearance-none transition-colors outline-none cursor-pointer"
                >
                  {TOKYO_WARDS.map((ward) => (
                    <option key={ward} value={ward}>
                      {ward}
                    </option>
                  ))}
                </select>
                <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3.5 text-[#5C6270]">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
              <p className="mt-1.5 text-xs text-[#5C6270]">
                Enter your zip code above or choose directly — sorting rules and collection days differ across Tokyo&apos;s 23 municipal wards.
              </p>
            </div>
          </div>

          {/* 2. Text box + Upload Trash Photo + Drag & Drop zone */}
          <form onSubmit={handleCheck} className="space-y-3.5">
            <div>
              <label htmlFor="item-input" className="text-xs sm:text-sm font-bold text-[#111318] mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Search className="w-4 h-4 text-[#111318]" />
                  <span>Item to Sort</span>
                </span>
                <span className="text-xs text-[#5C6270] font-normal">Photo or text</span>
              </label>

              {/* Input row: Text box with Upload Trash Photo button next to it */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <input
                    id="item-input"
                    type="text"
                    value={item}
                    onChange={(e) => setItem(e.target.value)}
                    placeholder="Type an item, e.g. 'plastic hanger'"
                    className="w-full bg-white border border-[#D5D8DE] hover:border-slate-400 focus:border-[#FFC531] focus:ring-2 focus:ring-[#FFC531]/40 rounded-[10px] px-3.5 py-2.5 text-[#111318] text-sm sm:text-base placeholder:text-slate-400 transition-colors outline-none"
                  />
                </div>

                {/* Upload Trash Photo button (no capture attribute so desktop opens file dialog) */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileInputChange}
                  className="hidden"
                  id="trash-photo-input"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#15803D] text-white font-bold text-sm rounded-[10px] transition-colors shrink-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FFC531] focus:ring-offset-1"
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload Trash Photo</span>
                </button>
              </div>
            </div>

            {/* Drag & drop zone / paste area */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-[10px] p-3 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-[#FFC531] bg-[#FFC531]/15'
                  : 'border-[#D5D8DE] hover:border-[#111318] bg-[#F2F3F5]/60 hover:bg-[#F2F3F5]'
              }`}
            >
              <div className="flex items-center justify-center gap-2 text-xs text-[#5C6270]">
                <ImageIcon className="w-4 h-4 text-[#111318]" />
                <span>
                  Drag &amp; drop trash photo here, or paste with{' '}
                  <kbd className="px-1.5 py-0.5 text-[10px] bg-white border border-[#D5D8DE] rounded font-mono text-[#111318]">
                    Ctrl
                  </kbd>{' '}
                  +{' '}
                  <kbd className="px-1.5 py-0.5 text-[10px] bg-white border border-[#D5D8DE] rounded font-mono text-[#111318]">
                    V
                  </kbd>
                </span>
              </div>
            </div>

            {/* Thumbnail Preview with Remove Button */}
            {image && (
              <div className="flex items-center gap-3 p-2.5 bg-[#F2F3F5] border border-[#D5D8DE] rounded-[10px]">
                <div className="relative w-14 h-14 rounded-[8px] overflow-hidden bg-white border border-[#D5D8DE] shrink-0">
                  <img
                    src={image.previewUrl}
                    alt="Trash item thumbnail"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-[#111318] truncate">{image.fileName}</p>
                  <p className="text-xs text-[#5C6270] mt-0.5">
                    Ready for analysis &bull; Resized to {image.width}&times;{image.height}px
                  </p>
                </div>
                <button
                  type="button"
                  onClick={removeImage}
                  className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1.5 text-rose-700 hover:text-rose-800 bg-white hover:bg-rose-50 border border-[#D5D8DE] rounded-[8px] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FFC531]"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            )}

            {/* Quick Suggestions */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-xs font-semibold text-[#5C6270] mr-1 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-[#FFC531]" /> Examples:
              </span>
              {sampleItems.map((sample) => (
                <button
                  type="button"
                  key={sample}
                  onClick={() => setItem(sample)}
                  className="text-xs bg-[#F2F3F5] hover:bg-[#FFC531]/25 hover:border-[#FFC531] border border-[#D5D8DE] text-[#111318] font-medium px-2.5 py-1 rounded-[8px] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FFC531]"
                >
                  {sample}
                </button>
              ))}
            </div>

            {/* Check Button */}
            <div>
              <button
                type="submit"
                disabled={loading || (!item.trim() && !image)}
                className="w-full sm:w-auto min-w-[140px] bg-[#FFC531] hover:bg-[#F0B418] active:bg-[#E0A610] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#FFC531] text-[#111318] font-extrabold px-6 py-2.5 rounded-[10px] transition-colors flex items-center justify-center gap-2 cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FFC531] focus:ring-offset-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Checking rules...</span>
                  </>
                ) : (
                  <span>Check</span>
                )}
              </button>
            </div>
          </form>

          {/* Error Message */}
          {error && (
            <div className="p-3.5 rounded-[10px] bg-red-50 border border-red-300 text-red-800 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Notice</p>
                <p className="text-xs mt-0.5 text-red-700">{error}</p>
              </div>
            </div>
          )}

          {/* Follow-up question shown above the result card if set */}
          {result && result.follow_up_question && (
            <div className="p-3.5 rounded-[10px] bg-[#F2F3F5] border border-[#D5D8DE] border-l-[6px] border-l-blue-600 text-[#111318] flex items-start gap-3">
              <HelpCircle className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <div className="text-xs font-extrabold uppercase tracking-wider text-blue-700 mb-0.5">
                  Follow-up Question
                </div>
                <p className="text-sm font-semibold">{result.follow_up_question}</p>
                <p className="text-xs text-[#5C6270] mt-1">
                  You can refine your input in the text box above to confirm sizing or materials.
                </p>
              </div>
            </div>
          )}

          {/* 3. Structured Result Card */}
          {result && (
            <div className="mt-5 pt-5 border-t border-[#D5D8DE] space-y-4">
              {/* Not in KB banner if applicable */}
              {result.not_in_kb && (
                <div className="p-3.5 rounded-[10px] bg-amber-50 border border-amber-300 text-amber-950 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-sm">Not in my sources — check your ward&apos;s official guide</p>
                    <p className="text-xs text-amber-800 mt-0.5">
                      This item or specific ward variation is not detailed in our verified knowledge base. Please verify with your local municipal collection calendar or ward app.
                    </p>
                  </div>
                </div>
              )}

              {/* Result Card Header */}
              <div className="bg-[#F2F3F5] border border-[#D5D8DE] rounded-[10px] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base sm:text-lg font-extrabold text-[#111318] capitalize">
                      {result.item_name || item || 'Checked Item'}
                    </h2>
                    <span className="text-xs bg-[#111318] text-white font-bold px-2 py-0.5 rounded-[6px]">
                      {selectedWard}
                    </span>
                  </div>
                  {result.materials && result.materials.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span className="text-xs text-[#5C6270] font-medium flex items-center gap-1">
                        <Layers className="w-3 h-3" /> Materials:
                      </span>
                      {result.materials.map((mat, idx) => (
                        <span
                          key={idx}
                          className="text-[11px] bg-white border border-[#D5D8DE] text-[#111318] px-2 py-0.5 rounded-[6px] font-semibold"
                        >
                          {mat}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="text-xs font-semibold text-[#5C6270]">
                    {result.parts.length} part{result.parts.length > 1 ? 's' : ''} to sort
                  </span>
                  {hasCollectableParts(result.parts) && (
                    <button
                      type="button"
                      onClick={() => setReminderOpen(true)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-[8px] bg-[#FFC531] hover:bg-[#F0B418] text-[#111318] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#FFC531] focus:ring-offset-1"
                    >
                      <Bell className="w-3.5 h-3.5" />
                      <span>Remind me</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Rows: One row per part */}
              <div className="space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#5C6270]">
                  Sorting Breakdown by Component
                </div>

                {result.parts.map((part, index) => {
                  const styles = getCategoryStyles(part.category);
                  const confidenceClass = getConfidenceStyle(part.confidence);

                  return (
                    <div
                      key={index}
                      className={`p-3.5 sm:p-4 rounded-[10px] border border-[#D5D8DE] border-l-[6px] ${styles.rowBorder} bg-white space-y-2.5`}
                    >
                      {/* Top row: Part name, Category badges, Japanese name, Confidence chip */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {/* Part name */}
                          <span className="text-base font-extrabold text-[#111318] capitalize">
                            {part.part}
                          </span>

                          {/* Coloured bin badge */}
                          <span
                            className={`text-xs px-3 py-1 rounded-[6px] font-bold tracking-tight ${styles.badgeBg}`}
                          >
                            {styles.badgeText}
                          </span>

                          {/* Japanese bin name */}
                          <span className="text-xs font-bold bg-[#F2F3F5] text-[#111318] border border-[#D5D8DE] px-2 py-0.5 rounded-[6px]">
                            {part.category_ja}
                          </span>
                        </div>

                        {/* Confidence chip */}
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border uppercase tracking-wider ${confidenceClass}`}
                          >
                            {part.confidence} confidence
                          </span>
                        </div>
                      </div>

                      {/* Prep steps */}
                      {part.prep_steps && part.prep_steps.length > 0 && (
                        <div className="pt-0.5">
                          <p className="text-xs font-bold text-[#111318] mb-1 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Preparation Steps:</span>
                          </p>
                          <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5 pl-1">
                            {part.prep_steps.map((step, sIdx) => (
                              <li key={sIdx} className="leading-relaxed">
                                {step}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {/* Source reference */}
                      <div className="pt-2 border-t border-[#E6E8EC] flex items-center justify-between text-xs text-[#5C6270]">
                        <span className="flex items-center gap-1">
                          <BookOpen className="w-3.5 h-3.5 text-[#5C6270]" />
                          <span>Source: {part.kb_reference || 'Knowledge Base'}</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Warnings in an orange box */}
              {result.warnings && result.warnings.length > 0 && (
                <div className="p-3.5 rounded-[10px] bg-orange-50 border border-orange-300 text-orange-950 space-y-1.5">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-orange-800">
                    <AlertTriangle className="w-4 h-4 text-orange-600 shrink-0" />
                    <span>Important Warnings &amp; Guidelines</span>
                  </div>
                  <ul className="list-disc list-inside text-xs text-orange-900 space-y-1 pl-1">
                    {result.warnings.map((w, wIdx) => (
                      <li key={wIdx} className="leading-relaxed">
                        {w}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Oversized waste booking card */}
              {result.parts.some((p) => p.category === 'oversized') && (
                <OversizedBookingCard ward={selectedWard} />
              )}

              {/* Reminder modal (kept mounted per lookup so close/reopen preserves input) */}
              <ReminderCard
                key={lookupKey}
                isOpen={reminderOpen}
                onClose={() => setReminderOpen(false)}
                result={result}
                getCategoryStyles={getCategoryStyles}
              />

              {/* Collapsible Sources used panel */}
              {result.kb_sources && (
                <div className="rounded-[10px] border border-[#D5D8DE] bg-[#F2F3F5] overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setSourcesExpanded((prev) => !prev)}
                    aria-expanded={sourcesExpanded}
                    className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold text-[#111318] hover:bg-[#E6E8EC] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-inset focus:ring-[#FFC531]"
                  >
                    <span className="flex items-center gap-2">
                      <BookOpen className="w-3.5 h-3.5 text-[#5C6270]" />
                      <span>Sources used</span>
                      <span className="text-[11px] font-medium text-[#5C6270]">
                        ({result.kb_sources.kb_mode})
                      </span>
                    </span>
                    {sourcesExpanded ? (
                      <ChevronDown className="w-4 h-4 text-[#5C6270]" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[#5C6270]" />
                    )}
                  </button>

                  {sourcesExpanded && (
                    <div className="px-4 pb-3 pt-2 border-t border-[#D5D8DE] bg-white space-y-1.5 text-xs text-slate-700">
                      <p className="font-bold text-[#111318]">
                        Sent {result.kb_sources.kb_chars.toLocaleString()} of{' '}
                        {result.kb_sources.kb_total_chars.toLocaleString()} characters (
                        {result.kb_sources.kb_total_chars > 0
                          ? Math.round(
                              (result.kb_sources.kb_chars / result.kb_sources.kb_total_chars) * 100
                            )
                          : 0}
                        %)
                      </p>
                      {result.kb_sources.kb_sections.length > 0 && (
                        <ul className="list-disc list-inside space-y-0.5 text-[#5C6270] pl-1">
                          {result.kb_sources.kb_sections.map((section, idx) => (
                            <li key={idx}>{section}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <RecentLookups
          entries={history}
          onSelect={handleSelectHistory}
          onClear={handleClearHistory}
          getCategoryStyles={getCategoryStyles}
        />

        {/* Footer info */}
        <footer className="mt-5 text-center text-xs text-[#5C6270] flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
          <span>GOMILENZ / ゴミレンズ &bull; Tokyo 23 Wards Household Waste Guide &bull; Version 1.0</span>
          <span aria-hidden="true">&bull;</span>
          <PrivacyTooltip placement="top" align="center" />
        </footer>
      </main>
    </div>
  );
}
