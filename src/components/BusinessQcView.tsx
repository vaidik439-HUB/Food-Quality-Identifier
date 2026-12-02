import React, { useEffect, useMemo, useState } from 'react';
import {
  ClipboardCheck,
  Download,
  FileText,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { BusinessQcRecord, QcDecision } from '../types/bioveritas';
import type { SupportedLanguage } from '../i18n/translations';
import { V2_STRINGS } from '../i18n/v2Strings';
import {
  deleteQcRecordFromDb,
  loadQcRecordsFromDb,
  saveQcRecordToDb,
} from '../services/localDb';
import { exportBusinessQcPdf } from '../utils/pdfReport';

interface BusinessQcViewProps {
  language: SupportedLanguage;
}

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export const BusinessQcView: React.FC<BusinessQcViewProps> = ({ language }) => {
  const v2 = V2_STRINGS[language];
  const qc = v2.businessQc;

  const [records, setRecords] = useState<BusinessQcRecord[]>([]);
  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState('Fresh Produce');
  const [supplier, setSupplier] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [receivedTempC, setReceivedTempC] = useState('4');
  const [quantityKg, setQuantityKg] = useState('10');
  const [decision, setDecision] = useState<QcDecision>('Pass');
  const [inspectorNote, setInspectorNote] = useState('');
  const [checklist, setChecklist] = useState({
    noVisibleMold: true,
    noSevereBruising: true,
    packagingIntact: true,
    temperatureInRange: true,
    noOffOdor: true,
  });

  useEffect(() => {
    let active = true;
    void loadQcRecordsFromDb().then((loaded) => {
      if (active) setRecords(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  const kpis = useMemo(() => {
    const total = records.length;
    const passed = records.filter((r) => r.decision === 'Pass').length;
    const hold = records.filter((r) => r.decision === 'Hold').length;
    const reject = records.filter((r) => r.decision === 'Reject').length;
    const passRate = total > 0 ? Math.round((passed / total) * 100) : 0;
    return { total, passRate, hold, reject };
  }, [records]);

  const handleSaveRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = itemName.trim();
    if (!cleanName) return;

    const nextRecord: BusinessQcRecord = {
      id: `qc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date().toISOString(),
      itemName: cleanName,
      category: category.trim() || 'Fresh Produce',
      supplier: supplier.trim(),
      batchCode: batchCode.trim(),
      receivedTempC: Number.isFinite(Number(receivedTempC)) ? Number(receivedTempC) : 4,
      quantityKg: Math.max(0, Number(quantityKg) || 0),
      checklist: { ...checklist },
      decision,
      inspectorNote: inspectorNote.trim(),
    };

    await saveQcRecordToDb(nextRecord);
    setRecords((prev) => [nextRecord, ...prev]);

    setItemName('');
    setSupplier('');
    setBatchCode('');
    setInspectorNote('');
    setDecision('Pass');
    setChecklist({
      noVisibleMold: true,
      noSevereBruising: true,
      packagingIntact: true,
      temperatureInRange: true,
      noOffOdor: true,
    });
  };

  const handleDeleteRecord = async (id: string) => {
    await deleteQcRecordFromDb(id);
    setRecords((prev) => prev.filter((r) => r.id !== id));
  };

  const handleExportCsv = () => {
    if (records.length === 0) return;
    const headers = [
      'Date',
      'BatchCode',
      'ItemName',
      'Category',
      'Supplier',
      'ReceivedTempC',
      'QuantityKg',
      'Decision',
      'NoVisibleMold',
      'NoSevereBruising',
      'PackagingIntact',
      'TemperatureInRange',
      'NoOffOdor',
      'InspectorNote',
    ];
    const rows = records.map((r) =>
      [
        r.createdAt,
        r.batchCode,
        r.itemName,
        r.category,
        r.supplier,
        r.receivedTempC,
        r.quantityKg,
        r.decision,
        r.checklist.noVisibleMold,
        r.checklist.noSevereBruising,
        r.checklist.packagingIntact,
        r.checklist.temperatureInRange,
        r.checklist.noOffOdor,
        r.inspectorNote,
      ]
        .map(escapeCsvCell)
        .join(',')
    );

    const csv = `\uFEFF${headers.join(',')}\n${rows.join('\n')}`;
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `food-quality-qc-log-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const checklistItems: { key: keyof BusinessQcRecord['checklist']; label: string }[] = [
    { key: 'noVisibleMold', label: qc.checkNoMold },
    { key: 'noSevereBruising', label: qc.checkNoBruising },
    { key: 'packagingIntact', label: qc.checkPackaging },
    { key: 'temperatureInRange', label: qc.checkTemp },
    { key: 'noOffOdor', label: qc.checkNoOdor },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6">
      <div className="fqi-card rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#15803D] dark:text-[#34D399] mb-1">
            <ClipboardCheck className="w-4 h-4" />
            <span>{v2.nav.businessMode}</span>
          </div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#1B1E1C] dark:text-[#F2F5F2]">
            {qc.title}
          </h1>
          <p className="text-sm text-[#565E59] dark:text-[#9CA8A1] mt-1">{qc.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={records.length === 0}
            onClick={handleExportCsv}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#EEF3EE] dark:bg-[#1A2620] hover:bg-[#E3E6DF] dark:hover:bg-[#26352D] disabled:opacity-50 border border-[#E3E6DF] dark:border-[#26352D] text-xs font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#15803D] dark:text-[#34D399]" />
            <span>{qc.exportCsvBtn}</span>
          </button>

          <button
            type="button"
            disabled={records.length === 0}
            onClick={() => exportBusinessQcPdf(records)}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] dark:hover:bg-[#166534] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{qc.exportPdfBtn}</span>
          </button>
        </div>
      </div>

      {/* Visual Screening Disclaimer */}
      <div className="rounded-xl bg-amber-50/90 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-500/30 px-4 py-2.5 text-xs text-amber-950 dark:text-amber-200 flex items-center gap-2.5">
        <ShieldAlert className="w-4 h-4 text-[#B45309] dark:text-amber-400 shrink-0" />
        <span>{v2.safety.visualDisclaimer}</span>
      </div>

      {/* KPI Strip */}
      <div className="fqi-card rounded-2xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[#E3E6DF] dark:divide-[#26352D]">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#565E59] dark:text-[#9CA8A1]">{qc.totalBatches}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#1B1E1C] dark:text-[#F2F5F2] mt-1">
            {kpis.total}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#565E59] dark:text-[#9CA8A1]">{qc.passRate}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#15803D] dark:text-[#34D399] mt-1">
            {kpis.passRate}%
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#565E59] dark:text-[#9CA8A1]">{qc.holdCount}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#B45309] dark:text-amber-300 mt-1">
            {kpis.hold}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-[#565E59] dark:text-[#9CA8A1]">{qc.rejectCount}</p>
          <p className="font-mono text-2xl font-bold tabular-nums text-[#B91C1C] dark:text-rose-400 mt-1">
            {kpis.reject}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* New Inspection Form */}
        <form
          onSubmit={handleSaveRecord}
          className="lg:col-span-5 fqi-card rounded-2xl p-5 sm:p-6 space-y-4"
        >
          <h2 className="font-serif text-lg font-semibold text-[#1B1E1C] dark:text-[#F2F5F2] flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#15803D] dark:text-[#34D399]" />
            <span>{qc.newInspectionTitle}</span>
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block sm:col-span-2 text-xs font-semibold text-[#565E59] dark:text-[#9CA8A1]">
              {qc.itemNameLabel}
              <input
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. Roma Tomatoes Crate A"
                className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
              />
            </label>

            <label className="block text-xs font-semibold text-[#565E59] dark:text-[#9CA8A1]">
              {qc.categoryLabel}
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
              />
            </label>

            <label className="block text-xs font-semibold text-[#565E59] dark:text-[#9CA8A1]">
              {qc.supplierLabel}
              <input
                type="text"
                value={supplier}
                onChange={(e) => setSupplier(e.target.value)}
                placeholder="e.g. Green Valley Farm"
                className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
              />
            </label>

            <label className="block text-xs font-semibold text-[#565E59] dark:text-[#9CA8A1]">
              {qc.batchCodeLabel}
              <input
                type="text"
                value={batchCode}
                onChange={(e) => setBatchCode(e.target.value)}
                placeholder="LOT-2026-01"
                className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
              />
            </label>

            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-semibold text-[#565E59] dark:text-[#9CA8A1]">
                {qc.tempLabel}
                <input
                  type="number"
                  step="0.5"
                  value={receivedTempC}
                  onChange={(e) => setReceivedTempC(e.target.value)}
                  className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                />
              </label>

              <label className="block text-xs font-semibold text-[#565E59] dark:text-[#9CA8A1]">
                {qc.quantityKgLabel}
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={quantityKg}
                  onChange={(e) => setQuantityKg(e.target.value)}
                  className="mt-1 w-full min-h-[40px] px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] text-sm text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
                />
              </label>
            </div>
          </div>

          <div className="pt-2 border-t border-[#E3E6DF] dark:border-[#26352D] space-y-2">
            <p className="text-xs font-mono uppercase tracking-wider text-[#565E59] dark:text-[#9CA8A1]">
              {qc.checklistTitle}
            </p>
            {checklistItems.map((ci) => (
              <label
                key={ci.key}
                className="flex items-center gap-2.5 text-xs text-[#1B1E1C] dark:text-[#E2E8E4] cursor-pointer py-1"
              >
                <input
                  type="checkbox"
                  checked={checklist[ci.key]}
                  onChange={(e) =>
                    setChecklist((prev) => ({ ...prev, [ci.key]: e.target.checked }))
                  }
                  className="w-4 h-4 rounded accent-[#12382A] dark:accent-[#34D399]"
                />
                <span>{ci.label}</span>
              </label>
            ))}
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#565E59] dark:text-[#9CA8A1]">
              {qc.decisionLabel}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'Pass' as QcDecision, label: qc.pass, active: 'bg-[#12382A] text-white border-[#12382A] dark:bg-[#15803D] dark:border-[#15803D]' },
                  { id: 'Hold' as QcDecision, label: qc.hold, active: 'bg-[#B45309] text-white border-[#B45309]' },
                  { id: 'Reject' as QcDecision, label: qc.reject, active: 'bg-[#B91C1C] text-white border-[#B91C1C]' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDecision(opt.id)}
                  className={`min-h-[38px] px-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                    decision === opt.id
                      ? opt.active
                      : 'bg-[#FAF8F4] dark:bg-[#1A2620] border-[#E3E6DF] dark:border-[#26352D] text-[#565E59] dark:text-[#9CA8A1]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="block text-xs font-semibold text-[#565E59] dark:text-[#9CA8A1]">
            {qc.notesLabel}
            <textarea
              rows={2}
              value={inspectorNote}
              onChange={(e) => setInspectorNote(e.target.value)}
              className="mt-1 w-full p-3 rounded-xl bg-[#FAF8F4] dark:bg-[#1A2620] border border-[#E3E6DF] dark:border-[#26352D] text-xs text-[#1B1E1C] dark:text-[#F2F5F2] focus:outline-none focus:border-[#12382A]"
            />
          </label>

          <button
            type="submit"
            disabled={!itemName.trim()}
            className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#12382A] hover:bg-[#0B261C] dark:bg-[#15803D] dark:hover:bg-[#166534] disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
          >
            {qc.saveRecordBtn}
          </button>
        </form>

        {/* Inspection History */}
        <div className="lg:col-span-7 fqi-card rounded-2xl p-5 sm:p-6 space-y-4">
          <h2 className="font-serif text-lg font-semibold text-[#1B1E1C] dark:text-[#F2F5F2]">
            {qc.recordsTitle}
          </h2>

          {records.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#565E59] dark:text-[#9CA8A1]">
              {qc.emptyRecords}
            </div>
          ) : (
            <div className="divide-y divide-[#E3E6DF] dark:divide-[#26352D]">
              {records.map((rec) => {
                const badgeClass =
                  rec.decision === 'Pass'
                    ? 'bg-[#EEF3EE] dark:bg-[#1A2620] text-[#15803D] dark:text-[#34D399] border-[#E3E6DF] dark:border-[#26352D]'
                    : rec.decision === 'Hold'
                      ? 'bg-amber-50 dark:bg-amber-950/60 text-[#B45309] dark:text-amber-300 border-amber-200 dark:border-amber-500/35'
                      : 'bg-rose-50 dark:bg-rose-950/60 text-[#B91C1C] dark:text-rose-300 border-rose-200 dark:border-rose-500/35';

                const passedChecks = Object.values(rec.checklist).filter(Boolean).length;
                return (
                  <div
                    key={rec.id}
                    className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#1B1E1C] dark:text-[#F2F5F2]">
                          {rec.itemName}
                        </span>
                        {rec.batchCode && (
                          <span className="px-2 py-0.5 rounded-md bg-[#EEF3EE] dark:bg-[#1A2620] font-mono text-[10px] text-[#565E59] dark:text-[#9CA8A1]">
                            {rec.batchCode}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-semibold ${badgeClass}`}
                        >
                          {rec.decision === 'Pass'
                            ? qc.pass
                            : rec.decision === 'Hold'
                              ? qc.hold
                              : qc.reject}
                        </span>
                      </div>
                      <p className="text-xs text-[#565E59] dark:text-[#9CA8A1]">
                        {[
                          rec.supplier,
                          rec.category,
                          `${rec.receivedTempC}°C`,
                          `${rec.quantityKg} kg`,
                          `${passedChecks}/5 checks`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                      {rec.inspectorNote && (
                        <p className="text-xs text-[#565E59] dark:text-[#9CA8A1]">
                          {rec.inspectorNote}
                        </p>
                      )}
                      <p className="font-mono text-[10px] text-[#565E59]/80 dark:text-[#9CA8A1]/80">
                        {rec.createdAt.slice(0, 16).replace('T', ' ')}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDeleteRecord(rec.id)}
                      aria-label={`Delete ${rec.itemName}`}
                      className="min-h-[34px] min-w-[34px] rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[#565E59] hover:text-[#B91C1C] inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
