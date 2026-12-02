import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Search,
  Camera,
  CheckCircle2,
  Recycle,
  Trash2,
  ChevronRight,
  ShieldCheck,
  Clock,
  ShieldAlert,
  Download,
  Plus,
  Calendar,
  List,
  Pencil,
  AlertTriangle,
  X,
} from 'lucide-react';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '../utils/motionPresets';
import { AnimatedNumber } from './AnimatedNumber';
import type { FoodDateType, PantryItem, StorageCondition, StorageZone } from '../types/bioveritas';
import {
  TRANSLATIONS,
  localizeItemForView,
  translateStorageLabel,
  type SupportedLanguage,
} from '../i18n/translations';
import { FreshnessRing } from './FreshnessRing';
import { ProduceImage } from './ProduceImage';
import { formatRelativeTime } from '../utils/imageHelpers';
import { ADMIN_STRINGS } from '../i18n/adminStrings';
import { V2_STRINGS } from '../i18n/v2Strings';
import { APP20_STRINGS } from '../i18n/app20Strings';
import { SignInGateCard } from './SignInGateCard';
import { buildDegradationCurve } from '../services/edgeAiAnalyzer';
import { estimateItemWeightAndValue } from '../data/samples';
import {
  computeDaysRemainingInTimezone,
  getLocalDateYmd,
  resolveReminderTimezone,
} from '../../shared/expiryReminders';
import pantryJarsImg from '../assets/images/pantry_preservation_jars_1796216904480.jpg';

interface PantryViewProps {
  items: PantryItem[];
  onInspectItem: (item: PantryItem) => void;
  onUpdateStatus: (id: string, status: 'consumed' | 'composted' | 'discarded' | 'active') => void;
  onDeleteItem?: (id: string) => void;
  onSaveCustomItem: (item: PantryItem) => void;
  onQuickPhotoSelected: (file: File) => void;
  isSignedIn: boolean;
  onRequireSignIn: () => void;
  onGuestSignIn?: () => void;
  language: SupportedLanguage;
  timezone?: string;
  initialViewMode?: 'list' | 'calendar';
}

type PantryFilter = 'all' | 'prime' | 'soon' | 'expiring' | 'spoiled';

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function zoneToStorageCondition(zone: StorageZone): StorageCondition {
  if (zone === 'crisper') return 'Crisper Drawer (2°C)';
  if (zone === 'counter' || zone === 'pantry') return 'Countertop (21°C)';
  return 'Refrigerated (4°C)';
}

export const PantryView: React.FC<PantryViewProps> = ({
  items,
  onInspectItem,
  onUpdateStatus,
  onDeleteItem,
  onSaveCustomItem,
  onQuickPhotoSelected,
  isSignedIn,
  onRequireSignIn,
  onGuestSignIn,
  language,
  timezone,
  initialViewMode = 'list',
}) => {
  const resolvedTz = resolveReminderTimezone(timezone);
  const t = TRANSLATIONS[language];
  const gateStr = ADMIN_STRINGS[language].gates;
  const p2 = V2_STRINGS[language].pantry2;
  const safety = V2_STRINGS[language].safety;
  const app20 = APP20_STRINGS[language];

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filter, setFilter] = useState<PantryFilter>('all');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>(initialViewMode);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    setViewMode(initialViewMode);
  }, [initialViewMode]);

  const quickFileInputRef = useRef<HTMLInputElement | null>(null);

  // Add/Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<PantryItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formCategory, setFormCategory] = useState('Produce');
  const [formBrand, setFormBrand] = useState('');
  const [formPurchaseDate, setFormPurchaseDate] = useState(() => getLocalDateYmd(resolvedTz));
  const [formExpiryDate, setFormExpiryDate] = useState(() =>
    getLocalDateYmd(resolvedTz, Date.now() + 5 * 24 * 60 * 60 * 1000)
  );
  const [formDateType, setFormDateType] = useState<FoodDateType>('best_before');
  const [formDateConfirmed, setFormDateConfirmed] = useState<boolean>(true);
  const [formQuantity, setFormQuantity] = useState(1);
  const [formUnit, setFormUnit] = useState('pack');
  const [formZone, setFormZone] = useState<StorageZone>('fridge');
  const [formNotes, setFormNotes] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 100);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const openAddModal = () => {
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    setEditingItem(null);
    setFormName('');
    setFormCategory('Produce');
    setFormBrand('');
    setFormPurchaseDate(getLocalDateYmd(resolvedTz));
    setFormExpiryDate(getLocalDateYmd(resolvedTz, Date.now() + 5 * 24 * 60 * 60 * 1000));
    setFormDateType('best_before');
    setFormDateConfirmed(true);
    setFormQuantity(1);
    setFormUnit('pack');
    setFormZone('fridge');
    setFormNotes('');
    setModalOpen(true);
  };

  const openEditModal = (item: PantryItem) => {
    if (!isSignedIn) {
      onRequireSignIn();
      return;
    }
    setEditingItem(item);
    setFormName(item.diagnostic.itemName);
    setFormCategory(item.diagnostic.category);
    setFormBrand(item.brand || '');
    setFormPurchaseDate(item.purchaseDate || item.scannedAt.slice(0, 10));
    setFormExpiryDate(item.expiryDate || '');
    setFormDateType(item.dateType || 'best_before');
    setFormDateConfirmed(item.dateConfirmed ?? true);
    setFormQuantity(item.quantity ?? 1);
    setFormUnit(item.unit || 'pack');
    setFormZone(
      item.storageZone ||
        (item.storageCondition.includes('Crisper')
          ? 'crisper'
          : item.storageCondition.includes('Countertop')
            ? 'counter'
            : 'fridge')
    );
    setFormNotes(item.notes || '');
    setModalOpen(true);
  };

  const handleSaveModal = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = formName.trim();
    if (!cleanName) return;

    const storageCond = zoneToStorageCondition(formZone);
    const nowIso = new Date().toISOString();
    const dateTypeLabel = app20.dateTypes[formDateType];

    if (editingItem) {
      const updated: PantryItem = {
        ...editingItem,
        storageCondition: storageCond,
        purchaseDate: formPurchaseDate || undefined,
        expiryDate: formExpiryDate || undefined,
        dateType: formDateType,
        dateConfirmed: Boolean(formExpiryDate && formDateConfirmed),
        quantity: Math.max(0.1, Number(formQuantity) || 1),
        unit: formUnit.trim() || 'pack',
        storageZone: formZone,
        brand: formBrand.trim() || undefined,
        notes: formNotes.trim() || undefined,
        diagnostic: {
          ...editingItem.diagnostic,
          itemName: cleanName,
          category: formCategory.trim() || editingItem.diagnostic.category,
          shelfLifeEstimate: formExpiryDate
            ? `${dateTypeLabel}: ${formExpiryDate}`
            : editingItem.diagnostic.shelfLifeEstimate,
        },
      };
      onSaveCustomItem(updated);
    } else {
      const { weightKg, valueUsd } = estimateItemWeightAndValue(formCategory);
      const newItem: PantryItem = {
        id: `manual-${Date.now()}`,
        imageUrl: '/src/assets/images/sample_crisp_greens_1795155816225.jpg',
        scannedAt: nowIso,
        storageCondition: storageCond,
        status: 'active',
        isLiveAiScan: false,
        estimatedWeightKg: weightKg,
        estimatedValueUsd: valueUsd,
        purchaseDate: formPurchaseDate || undefined,
        expiryDate: formExpiryDate || undefined,
        dateType: formDateType,
        dateConfirmed: Boolean(formExpiryDate && formDateConfirmed),
        quantity: Math.max(0.1, Number(formQuantity) || 1),
        unit: formUnit.trim() || 'pack',
        storageZone: formZone,
        brand: formBrand.trim() || undefined,
        notes: formNotes.trim() || undefined,
        checkIns: [
          {
            timestamp: nowIso,
            freshnessScore: 90,
            note: `Added to pantry (${formQuantity} ${formUnit})`,
          },
        ],
        diagnostic: {
          itemName: cleanName,
          category: formCategory.trim() || 'Produce',
          freshnessScore: 90,
          verdict: 'Peak Freshness',
          verdictAction: 'Tracked in Pantry',
          confidence: 90,
          visualDisclaimer: safety.expirySafetyNotice,
          shelfLifeEstimate: formExpiryDate ? `${dateTypeLabel}: ${formExpiryDate}` : 'Check freshness before use',
          nutritionalRetention: 'Tracked item',
          microbialRisk: 'Low',
          microbialSummary: safety.expirySafetyNotice,
          surfaceTextureScore: 90,
          surfaceTextureNote: 'Manual pantry entry — check before eating.',
          browningIndexScore: 90,
          browningIndexNote: 'Verify visual appearance before cooking.',
          moistureLevelScore: 90,
          moistureLevelNote: p2.zones[formZone],
          spoilageFlags: [],
          storageRecommendation: `Store in ${p2.zones[formZone]}. ${safety.expirySafetyNotice}`,
          degradationCurve: buildDegradationCurve(90, storageCond),
        },
      };
      onSaveCustomItem(newItem);
    }
    setModalOpen(false);
  };

  const stats = useMemo(() => {
    const active = items.filter((i) => i.status === 'active');
    const primeCount = active.filter((i) => i.diagnostic.freshnessScore >= 85).length;
    const consumeSoonCount = active.filter((i) => {
      const days = computeDaysRemainingInTimezone(i.expiryDate, resolvedTz);
      return (
        (i.diagnostic.freshnessScore >= 50 && i.diagnostic.freshnessScore < 85) ||
        (days !== null && days <= 3)
      );
    }).length;
    const resolvedCount = items.filter((i) => i.status !== 'active').length;
    return {
      activeCount: active.length,
      primeCount,
      consumeSoonCount,
      resolvedCount,
    };
  }, [items, resolvedTz]);

  const filteredItems = useMemo(() => {
    return items.filter((rawItem) => {
      const viewItem = localizeItemForView(rawItem, language);
      const q = debouncedQuery.trim().toLowerCase();
      const storageLabel = translateStorageLabel(rawItem.storageCondition, language).toLowerCase();
      const zoneLabel = rawItem.storageZone ? p2.zones[rawItem.storageZone].toLowerCase() : '';
      const freshnessLabel =
        rawItem.diagnostic.freshnessScore >= 85
          ? t.pantry.statusPrime
          : rawItem.diagnostic.freshnessScore >= 50
            ? t.pantry.statusSoon
            : t.pantry.statusSpoiled;
      const matchesSearch =
        !q ||
        viewItem.diagnostic.itemName.toLowerCase().includes(q) ||
        viewItem.diagnostic.category.toLowerCase().includes(q) ||
        rawItem.diagnostic.itemName.toLowerCase().includes(q) ||
        (rawItem.brand || '').toLowerCase().includes(q) ||
        (rawItem.notes || '').toLowerCase().includes(q) ||
        rawItem.diagnostic.verdict.toLowerCase().includes(q) ||
        freshnessLabel.toLowerCase().includes(q) ||
        rawItem.storageCondition.toLowerCase().includes(q) ||
        storageLabel.includes(q) ||
        zoneLabel.includes(q);
      if (!matchesSearch) return false;

      if (filter === 'prime') {
        return rawItem.status === 'active' && rawItem.diagnostic.freshnessScore >= 85;
      }
      if (filter === 'soon') {
        return (
          rawItem.status === 'active' &&
          rawItem.diagnostic.freshnessScore >= 50 &&
          rawItem.diagnostic.freshnessScore < 85
        );
      }
      if (filter === 'expiring') {
        const d = computeDaysRemainingInTimezone(rawItem.expiryDate, resolvedTz);
        return rawItem.status === 'active' && d !== null && d <= 3;
      }
      if (filter === 'spoiled') {
        return rawItem.status !== 'active' || rawItem.diagnostic.freshnessScore < 50;
      }
      return true;
    });
  }, [items, debouncedQuery, filter, language, resolvedTz, p2.zones, t.pantry.statusPrime, t.pantry.statusSoon, t.pantry.statusSpoiled]);

  const calendarGroups = useMemo(() => {
    const dated = filteredItems
      .filter((i) => i.expiryDate)
      .sort((a, b) => String(a.expiryDate).localeCompare(String(b.expiryDate)));
    const undated = filteredItems.filter((i) => !i.expiryDate);

    const groups: Array<{ dateKey: string; items: PantryItem[] }> = [];
    const map = new Map<string, PantryItem[]>();
    for (const item of dated) {
      const k = item.expiryDate!;
      const arr = map.get(k) || [];
      arr.push(item);
      map.set(k, arr);
    }
    for (const [dateKey, grpItems] of map.entries()) {
      groups.push({ dateKey, items: grpItems });
    }
    if (undated.length > 0) {
      groups.push({ dateKey: 'NO_DATE', items: undated });
    }
    return groups;
  }, [filteredItems]);

  const handleExportCsv = () => {
    const headers = [
      'Food Name',
      'Brand',
      'Category',
      'Quantity',
      'Unit',
      'Expiry Date',
      'Freshness Score (%)',
      'Verdict',
      'Status',
      'Storage Zone',
      'How Long It Stays Good',
      'Weight (kg)',
      'Value (USD)',
      'Checked At',
    ];
    const rows = items.map((rawItem) => {
      const item = localizeItemForView(rawItem, language);
      return [
        item.diagnostic.itemName,
        rawItem.brand || '',
        item.diagnostic.category,
        rawItem.quantity ?? 1,
        rawItem.unit || 'pack',
        rawItem.expiryDate || '',
        item.diagnostic.freshnessScore,
        item.diagnostic.verdict,
        item.status,
        rawItem.storageZone ? p2.zones[rawItem.storageZone] : translateStorageLabel(item.storageCondition, language),
        item.diagnostic.shelfLifeEstimate,
        item.estimatedWeightKg.toFixed(2),
        item.estimatedValueUsd.toFixed(2),
        item.scannedAt,
      ];
    });
    const csv = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `food-quality-smart-pantry-${getLocalDateYmd(resolvedTz)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const renderExpiryBadge = (expiryDate?: string) => {
    const days = computeDaysRemainingInTimezone(expiryDate, resolvedTz);
    if (days === null) return null;
    if (days < 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/70 text-[#BA1A1A] dark:text-rose-300 font-mono text-[10px] font-bold">
          {p2.expiredBadge} ({Math.abs(days)}{p2.daysAgo})
        </span>
      );
    }
    if (days <= 3) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/70 text-[#9A4600] dark:text-amber-300 font-mono text-[10px] font-bold">
          {p2.expiringSoonBadge} ({days}{p2.daysLeft})
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#EEF3EE] dark:bg-[#1A2620] text-[#15803D] dark:text-[#34D399] font-mono text-[10px] font-semibold">
        {expiryDate} ({days}{p2.daysLeft})
      </span>
    );
  };

  const renderVerdictLabel = (item: PantryItem) => {
    if (item.status === 'consumed') {
      return <span className="text-xs font-semibold text-[#15803D] dark:text-[#34D399]">{t.pantry.statusConsumed}</span>;
    }
    if (item.status === 'composted') {
      return <span className="text-xs font-semibold text-[#15803D] dark:text-[#34D399]">{t.pantry.statusComposted}</span>;
    }
    if (item.status === 'discarded') {
      return <span className="text-xs font-semibold text-[#565E59] dark:text-[#9CA8A1]">{t.pantry.statusDiscarded}</span>;
    }
    if (item.diagnostic.freshnessScore >= 85) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#15803D] dark:text-[#34D399]">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>{t.pantry.statusPrime}</span>
        </span>
      );
    }
    if (item.diagnostic.freshnessScore >= 50) {
      return (
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A4600] dark:text-amber-300">
          <Clock className="w-3.5 h-3.5" />
          <span>{t.pantry.statusSoon}</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#BA1A1A] dark:text-rose-400">
        <ShieldAlert className="w-3.5 h-3.5" />
        <span>{t.pantry.statusSpoiled}</span>
      </span>
    );
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
      <div className="fqi-card overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-medium uppercase tracking-wider text-[#14532D] dark:text-[#34D399]">
              Household Inventory &amp; Expiry
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#18201B] dark:text-[#F2F5F2] mt-1">
              {t.pantry.title}
            </h1>
            <p className="text-sm text-[#526056] dark:text-[#9CAE9E] mt-1">{t.pantry.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-64 flex items-center">
              <Search className="w-4 h-4 text-[#526056] absolute left-3.5 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.pantry.searchPlaceholder}
                aria-label={t.pantry.searchPlaceholder}
                className="w-full min-h-[40px] pl-10 pr-11 py-1.5 rounded-[10px] bg-[#F7F8F5] dark:bg-[#0B110E] border border-[#DCE2D8] dark:border-[#26352D] text-xs sm:text-sm text-[#18201B] dark:text-[#F2F5F2] placeholder:text-[#526056] focus:outline-none focus:border-[#14532D] dark:focus:border-[#34D399]"
              />
              <button
                type="button"
                onClick={() => quickFileInputRef.current?.click()}
                aria-label={t.pantry.quickPhotoLabel}
                className="absolute right-1.5 min-h-[32px] min-w-[32px] rounded-[8px] bg-[#E8F3EC] dark:bg-[#34D399]/15 text-[#14532D] dark:text-[#34D399] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
              <input
                ref={quickFileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = '';
                  if (f) onQuickPhotoSelected(f);
                }}
                className="hidden"
                aria-label={t.pantry.quickPhotoLabel}
              />
            </div>

            <button
              type="button"
              onClick={openAddModal}
              className="min-h-[40px] px-4 py-2 rounded-[10px] bg-[#14532D] hover:bg-[#0F3F22] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{p2.addItemBtn}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[40px] px-4 py-2 rounded-[10px] bg-white dark:bg-[#121B16] hover:bg-[#EFF2EC] dark:hover:bg-[#1A2620] border border-[#DCE2D8] dark:border-[#26352D] text-xs font-semibold text-[#18201B] dark:text-[#F2F5F2] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#14532D] dark:text-[#34D399]" />
              <span>{t.pantry.downloadList}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-4 min-h-[160px] bg-[#121B16]">
          <img
            src={pantryJarsImg}
            alt="Airtight pantry storage jars filled with grains, fresh greens, and berries"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Mandatory Expiry Safety Reminder */}
      <div className="rounded-[12px] bg-amber-50/80 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-500/30 px-4 py-2.5 text-xs text-[#78350F] dark:text-amber-200 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] shrink-0 mt-0.5" />
        <span>{safety.expirySafetyNotice}</span>
      </div>

      {!isSignedIn && (
        <SignInGateCard
          title={gateStr.pantryBannerTitle}
          description={gateStr.pantryBannerDesc}
          language={language}
          onSignIn={onRequireSignIn}
          onGuestSignIn={onGuestSignIn}
        />
      )}

      {/* 4-Column Summary KPI Strip */}
      <div className="fqi-card grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E8EDE5] dark:divide-[#1C2922]">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{t.pantry.kpiActive}</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#18201B] dark:text-[#F2F5F2] mt-1">
            <AnimatedNumber value={stats.activeCount} />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{t.pantry.kpiFresh}</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#14532D] dark:text-[#34D399] mt-1">
            <AnimatedNumber value={stats.primeCount} />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{t.pantry.kpiSoon}</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#B45309] dark:text-[#FBBF24] mt-1">
            <AnimatedNumber value={stats.consumeSoonCount} />
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#526056] dark:text-[#9CAE9E]">{t.pantry.kpiDone}</p>
          <p className="font-mono text-2xl font-semibold tabular-nums text-[#18201B] dark:text-[#F2F5F2] mt-1">
            <AnimatedNumber value={stats.resolvedCount} />
          </p>
        </div>
      </div>

      {/* Filters + List / Expiry Calendar Switch */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#EEF3EE] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] rounded-xl w-fit overflow-x-auto max-w-full">
          {(
            [
              { id: 'all', label: t.pantry.filterAll },
              { id: 'expiring', label: p2.filterExpiring },
              { id: 'prime', label: t.pantry.filterFresh },
              { id: 'soon', label: t.pantry.filterSoon },
              { id: 'spoiled', label: t.pantry.filterBadDone },
            ] as { id: PantryFilter; label: string }[]
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`relative min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#12382A] dark:text-[#34D399]'
                    : 'text-[#565E59] dark:text-[#9CAE9E] hover:text-[#1B1E1C] dark:hover:text-[#F2F5F2]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="pantryFilterPill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-[#121B16] shadow-xs -z-0"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#EEF3EE] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] rounded-xl">
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={`relative min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === 'list'
                ? 'text-[#12382A] dark:text-[#34D399]'
                : 'text-[#565E59] dark:text-[#9CAE9E]'
            }`}
          >
            {viewMode === 'list' && (
              <motion.span
                layoutId="pantryViewModePill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-lg bg-white dark:bg-[#121B16] shadow-xs -z-0"
                aria-hidden="true"
              />
            )}
            <List className="relative z-10 w-3.5 h-3.5" />
            <span className="relative z-10">{p2.listViewBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('calendar')}
            className={`relative min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              viewMode === 'calendar'
                ? 'text-[#12382A] dark:text-[#34D399]'
                : 'text-[#565E59] dark:text-[#9CAE9E]'
            }`}
          >
            {viewMode === 'calendar' && (
              <motion.span
                layoutId="pantryViewModePill"
                transition={SPRING_SNAPPY}
                className="absolute inset-0 rounded-lg bg-white dark:bg-[#121B16] shadow-xs -z-0"
                aria-hidden="true"
              />
            )}
            <Calendar className="relative z-10 w-3.5 h-3.5" />
            <span className="relative z-10">{p2.calendarViewBtn}</span>
          </button>
        </div>
      </div>

      {/* View Mode: Calendar or List */}
      <AnimatePresence mode="wait">
      {viewMode === 'calendar' ? (
        <motion.div
          key="pantry-calendar"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          className="space-y-4"
        >
          {calendarGroups.length === 0 ? (
            <div className="fqi-card rounded-2xl p-10 text-center">
              <p className="text-sm font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">{p2.calendarEmpty}</p>
            </div>
          ) : (
            calendarGroups.map((grp) => (
              <div key={grp.dateKey} className="fqi-card rounded-2xl overflow-hidden">
                <div className="px-5 py-3 bg-[#FAF8F4] dark:bg-[#1A2620] border-b border-[#E3E6DF] dark:border-[#26352D] flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#12382A] dark:text-[#34D399]" />
                    <span className="font-mono text-xs font-bold text-[#1B1E1C] dark:text-[#F2F5F2]">
                      {grp.dateKey === 'NO_DATE' ? p2.calendarNoDate : grp.dateKey}
                    </span>
                  </div>
                  {grp.dateKey !== 'NO_DATE' && renderExpiryBadge(grp.dateKey)}
                </div>
                <div className="divide-y divide-[#E3E6DF] dark:divide-[#26352D]">
                  {grp.items.map((rawItem) => {
                    const item = localizeItemForView(rawItem, language);
                    return (
                      <div
                        key={rawItem.id}
                        className="p-4 flex items-center justify-between gap-3 hover:bg-[#FAF8F4] dark:hover:bg-[#1A2620]/60 transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => onInspectItem(rawItem)}
                          className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <div className="w-12 h-10 rounded-lg overflow-hidden bg-[#EEF3EE] dark:bg-[#1A2620] shrink-0">
                            <ProduceImage
                              src={item.imageUrl}
                              alt={item.diagnostic.itemName}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-[#1B1E1C] dark:text-[#F2F5F2] truncate">
                              {item.diagnostic.itemName}
                            </p>
                            <p className="text-xs text-[#565E59] dark:text-[#9CAE9E]">
                              {rawItem.quantity ? `${rawItem.quantity} ${rawItem.unit || 'pack'} · ` : ''}
                              {rawItem.storageZone
                                ? p2.zones[rawItem.storageZone]
                                : translateStorageLabel(rawItem.storageCondition, language)}
                            </p>
                          </div>
                        </button>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(rawItem)}
                            className="min-h-[34px] px-2.5 rounded-lg bg-[#EEF3EE] dark:bg-[#1A2620] text-xs font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>{p2.editBtn}</span>
                          </button>
                          {onDeleteItem && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!isSignedIn) {
                                  onRequireSignIn();
                                  return;
                                }
                                if (confirmDeleteId === rawItem.id) {
                                  setConfirmDeleteId(null);
                                  onDeleteItem(rawItem.id);
                                } else {
                                  setConfirmDeleteId(rawItem.id);
                                }
                              }}
                              onBlur={() => {
                                if (confirmDeleteId === rawItem.id) {
                                  setConfirmDeleteId(null);
                                }
                              }}
                              aria-label={
                                confirmDeleteId === rawItem.id
                                  ? `${p2.deleteConfirmBtn}? ${item.diagnostic.itemName}`
                                  : `${p2.deleteConfirmBtn} ${item.diagnostic.itemName}`
                              }
                              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                                confirmDeleteId === rawItem.id
                                  ? 'bg-[#B91C1C] text-white'
                                  : 'bg-rose-50 dark:bg-rose-950/50 text-[#B91C1C] dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/60'
                              }`}
                            >
                              <Trash2 className="w-3 h-3" />
                              {confirmDeleteId === rawItem.id && <span>{p2.deleteConfirmBtn}?</span>}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </motion.div>
      ) : (
        <motion.div
          key="pantry-list"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
          className="fqi-card rounded-2xl divide-y divide-[#E3E6DF] dark:divide-[#26352D] overflow-hidden"
        >
          {filteredItems.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">{t.pantry.emptyTitle}</p>
              <p className="text-xs text-[#565E59] dark:text-[#9CAE9E] mt-1">{t.pantry.emptyHint}</p>
            </div>
          ) : (
            filteredItems.map((rawItem) => {
              const item = localizeItemForView(rawItem, language);
              const isResolved = item.status !== 'active';
              return (
                <div
                  key={rawItem.id}
                  className={`p-4 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-[#FAF8F4] dark:hover:bg-[#1A2620]/60 ${
                    isResolved ? 'opacity-75' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onInspectItem(rawItem)}
                    className="flex items-center gap-4 text-left min-w-0 flex-1 cursor-pointer group"
                  >
                    <div className="w-16 h-14 rounded-xl overflow-hidden bg-[#EEF3EE] dark:bg-[#1A2620] shrink-0">
                      <ProduceImage
                        src={item.imageUrl}
                        alt={item.diagnostic.itemName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="text-sm sm:text-base font-bold text-[#1B1E1C] dark:text-[#F2F5F2] group-hover:text-[#12382A] dark:group-hover:text-[#34D399] transition-colors truncate">
                          {item.diagnostic.itemName}
                        </h2>
                        {renderVerdictLabel(item)}
                        {renderExpiryBadge(rawItem.expiryDate)}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[#565E59] dark:text-[#9CAE9E] mt-1 flex-wrap">
                        <span>{item.diagnostic.category}</span>
                        {rawItem.quantity && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">
                              {rawItem.quantity} {rawItem.unit || 'pack'}
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span>
                          {rawItem.storageZone
                            ? p2.zones[rawItem.storageZone]
                            : translateStorageLabel(item.storageCondition, language)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{formatRelativeTime(item.scannedAt, language)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#1B1E1C] dark:text-[#F2F5F2] font-medium">
                          {item.diagnostic.shelfLifeEstimate}
                        </span>
                      </div>
                    </div>
                  </button>

                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0 flex-wrap">
                    <FreshnessRing
                      score={item.diagnostic.freshnessScore}
                      size={48}
                      strokeWidth={5}
                      showLabel={false}
                    />

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openEditModal(rawItem)}
                        title={p2.editBtn}
                        className="min-h-[40px] px-2.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-[#1B1E1C] dark:text-[#F2F5F2] text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span className="hidden md:inline">{p2.editBtn}</span>
                      </button>

                      {item.status === 'active' ? (
                        <>
                          {item.diagnostic.freshnessScore >= 50 && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!isSignedIn) {
                                  onRequireSignIn();
                                  return;
                                }
                                onUpdateStatus(rawItem.id, 'consumed');
                              }}
                              title={t.pantry.btnAteIt}
                              className="min-h-[40px] px-3 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#34D399]/15 hover:bg-[#E3E6DF] dark:hover:bg-[#34D399]/25 text-[#12382A] dark:text-[#34D399] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{t.pantry.btnAteIt}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              if (!isSignedIn) {
                                onRequireSignIn();
                                return;
                              }
                              onUpdateStatus(rawItem.id, 'composted');
                            }}
                            title={t.pantry.btnCompost}
                            className="min-h-[40px] px-3 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-[#1B1E1C] dark:text-[#F2F5F2] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Recycle className="w-3.5 h-3.5 text-[#12382A] dark:text-[#34D399]" />
                            <span>{t.pantry.btnCompost}</span>
                          </button>
                          {item.diagnostic.freshnessScore < 50 && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!isSignedIn) {
                                  onRequireSignIn();
                                  return;
                                }
                                onUpdateStatus(rawItem.id, 'discarded');
                              }}
                              title={t.pantry.btnThrowAway}
                              className="min-h-[40px] px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-[#B91C1C] dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>{t.pantry.btnThrowAway}</span>
                            </button>
                          )}
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            if (!isSignedIn) {
                              onRequireSignIn();
                              return;
                            }
                            onUpdateStatus(rawItem.id, 'active');
                          }}
                          className="min-h-[40px] px-3 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] text-[#1B1E1C] dark:text-[#F2F5F2] text-xs font-semibold transition-colors cursor-pointer"
                        >
                          {t.pantry.btnBringBack}
                        </button>
                      )}

                      {onDeleteItem && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!isSignedIn) {
                              onRequireSignIn();
                              return;
                            }
                            if (confirmDeleteId === rawItem.id) {
                              setConfirmDeleteId(null);
                              onDeleteItem(rawItem.id);
                            } else {
                              setConfirmDeleteId(rawItem.id);
                            }
                          }}
                          onBlur={() => {
                            if (confirmDeleteId === rawItem.id) {
                              setConfirmDeleteId(null);
                            }
                          }}
                          title={p2.deleteConfirmBtn}
                          aria-label={
                            confirmDeleteId === rawItem.id
                              ? `${p2.deleteConfirmBtn}? ${item.diagnostic.itemName}`
                              : `${p2.deleteConfirmBtn} ${item.diagnostic.itemName}`
                          }
                          className={`min-h-[40px] px-2.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                            confirmDeleteId === rawItem.id
                              ? 'bg-[#B91C1C] text-white'
                              : 'bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-[#B91C1C] dark:text-rose-300'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className={confirmDeleteId === rawItem.id ? 'inline' : 'hidden md:inline'}>
                            {confirmDeleteId === rawItem.id ? `${p2.deleteConfirmBtn}?` : p2.deleteConfirmBtn}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onInspectItem(rawItem)}
                        aria-label={item.diagnostic.itemName}
                        className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-[#EEF3EE] dark:hover:bg-[#1A2620] text-[#565E59] dark:text-[#9CAE9E] flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </motion.div>
      )}
      </AnimatePresence>

      {/* Add / Edit Pantry Item Modal */}
      <AnimatePresence>
      {modalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          className="fixed inset-0 z-50 bg-[#0B110E]/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingItem ? p2.modalEditTitle : p2.modalAddTitle}
        >
          <motion.form
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={SPRING_SNAPPY}
            onSubmit={handleSaveModal}
            className="fqi-card w-full max-w-lg rounded-2xl p-5 sm:p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E3E6DF] dark:border-[#26352D]">
              <h2 className="font-serif text-base sm:text-lg font-bold text-[#1B1E1C] dark:text-[#F2F5F2]">
                {editingItem ? p2.modalEditTitle : p2.modalAddTitle}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="min-h-[34px] min-w-[34px] rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] flex items-center justify-center text-[#565E59] dark:text-[#9CAE9E] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label htmlFor="pantry-modal-name" className="block text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E] mb-1">
                  {p2.foodNameLabel} *
                </label>
                <input
                  id="pantry-modal-name"
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                />
              </div>

              <div>
                <label htmlFor="pantry-modal-category" className="block text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E] mb-1">
                  {p2.categoryLabel}
                </label>
                <input
                  id="pantry-modal-category"
                  type="text"
                  value={formCategory}
                  onChange={(e) => setFormCategory(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                />
              </div>

              <div>
                <label htmlFor="pantry-modal-brand" className="block text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E] mb-1">
                  {p2.brandLabel}
                </label>
                <input
                  id="pantry-modal-brand"
                  type="text"
                  value={formBrand}
                  onChange={(e) => setFormBrand(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                />
              </div>

              <div>
                <label htmlFor="pantry-modal-purchase-date" className="block text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E] mb-1">
                  {p2.purchaseDateLabel}
                </label>
                <input
                  id="pantry-modal-purchase-date"
                  type="date"
                  value={formPurchaseDate}
                  onChange={(e) => setFormPurchaseDate(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                />
              </div>

              <div>
                <label htmlFor="pantry-modal-expiry-date" className="block text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E] mb-1">
                  {p2.expiryDateLabel}
                </label>
                <input
                  id="pantry-modal-expiry-date"
                  type="date"
                  value={formExpiryDate}
                  onChange={(e) => setFormExpiryDate(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                />
              </div>

              <div>
                <label htmlFor="pantry-modal-date-type" className="block text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E] mb-1">
                  {app20.barcodeConfirm.dateTypeLabel}
                </label>
                <select
                  id="pantry-modal-date-type"
                  value={formDateType}
                  onChange={(e) => setFormDateType(e.target.value as FoodDateType)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                >
                  <option value="best_before">{app20.dateTypes.best_before}</option>
                  <option value="expiry">{app20.dateTypes.expiry}</option>
                  <option value="use_by">{app20.dateTypes.use_by}</option>
                </select>
              </div>

              <div className="flex items-end pb-1">
                <label htmlFor="pantry-modal-date-confirmed" className="flex items-center gap-2 text-xs font-medium text-[#1B1E1C] dark:text-[#F2F5F2] cursor-pointer">
                  <input
                    id="pantry-modal-date-confirmed"
                    type="checkbox"
                    checked={formDateConfirmed}
                    onChange={(e) => setFormDateConfirmed(e.target.checked)}
                    className="w-4 h-4 accent-[#12382A]"
                  />
                  <span>{app20.barcodeConfirm.confirmedTag}</span>
                </label>
              </div>

              <div>
                <label htmlFor="pantry-modal-quantity" className="block text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E] mb-1">
                  {p2.quantityLabel}
                </label>
                <input
                  id="pantry-modal-quantity"
                  type="number"
                  step="0.1"
                  min="0.1"
                  value={formQuantity}
                  onChange={(e) => setFormQuantity(Number(e.target.value) || 1)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                />
              </div>

              <div>
                <label htmlFor="pantry-modal-unit" className="block text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E] mb-1">
                  {p2.unitLabel}
                </label>
                <input
                  id="pantry-modal-unit"
                  type="text"
                  value={formUnit}
                  onChange={(e) => setFormUnit(e.target.value)}
                  placeholder="kg, pack, pcs"
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pantry-modal-zone" className="block text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E] mb-1">
                  {p2.zoneLabel}
                </label>
                <select
                  id="pantry-modal-zone"
                  value={formZone}
                  onChange={(e) => setFormZone(e.target.value as StorageZone)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                >
                  {(Object.keys(p2.zones) as StorageZone[]).map((z) => (
                    <option key={z} value={z}>
                      {p2.zones[z]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="pantry-modal-notes" className="block text-xs font-semibold text-[#565E59] dark:text-[#9CAE9E] mb-1">
                  {p2.notesLabel}
                </label>
                <input
                  id="pantry-modal-notes"
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  className="w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#0B110E] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E3E6DF] dark:border-[#26352D]">
              {editingItem && onDeleteItem ? (
                <button
                  type="button"
                  onClick={() => {
                    const targetId = editingItem.id;
                    setModalOpen(false);
                    onDeleteItem(targetId);
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-[#B91C1C] dark:text-rose-300 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{p2.deleteConfirmBtn}</span>
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] text-xs font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] cursor-pointer"
                >
                  {p2.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] text-white text-xs font-semibold cursor-pointer"
                >
                  {p2.saveItemBtn}
                </button>
              </div>
            </div>
          </motion.form>
        </motion.div>
      )}
      </AnimatePresence>
    </section>
  );
};
