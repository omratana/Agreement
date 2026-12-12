import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Cloud,
  CloudOff,
  Clock,
  Copy,
  FileText,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Search,
  SquarePen,
  Trash2,
  User,
} from 'lucide-react';
import { AgreementData, KHMER_MONTHS } from '../types/agreement';
import {
  formatFeeDisplay,
  fromKhmerDigits,
  parseNumericFee,
} from '../utils/khmer';

export type SyncStatus = 'idle' | 'pending' | 'syncing' | 'synced' | 'error';

interface AgreementsHistoryViewProps {
  records: AgreementData[];
  currentId: string;
  storageMode?: 'firebase' | 'local';
  firebaseEmail?: string | null;
  autoSyncEnabled?: boolean;
  syncStatus?: SyncStatus;
  lastSyncedAt?: Date | null;
  onConnectFirebase?: () => void;
  onCreateNew: () => void;
  onEditRecord: (record: AgreementData) => void;
  onPrintRecord: (record: AgreementData) => void;
  onDuplicateRecord: (record: AgreementData) => void;
  onDeleteRecord: (id: string) => void;
}

type PageSize = 10 | 20 | 50;

function toLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getRecordDateYmd(rec: AgreementData): string {
  const yearDigits = fromKhmerDigits(rec.agreementYear || '').replace(/\D/g, '');
  const dayDigits = fromKhmerDigits(rec.agreementDay || '').replace(/\D/g, '');
  const monthIdx = KHMER_MONTHS.indexOf(
    (rec.agreementMonth || '').trim() as (typeof KHMER_MONTHS)[number]
  );

  if (yearDigits && dayDigits && monthIdx >= 0) {
    const fullYear = yearDigits.length === 2 ? Number(`20${yearDigits}`) : Number(yearDigits);
    const monthNum = monthIdx + 1;
    const dayNum = Number(dayDigits);
    if (fullYear >= 2000 && fullYear <= 2100 && dayNum >= 1 && dayNum <= 31) {
      return `${fullYear}-${String(monthNum).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
    }
  }

  const parsed = new Date(rec.createdAt || rec.updatedAt);
  if (!Number.isNaN(parsed.getTime())) {
    return toLocalYmd(parsed);
  }
  return '';
}

function formatDateSlash(rec: AgreementData): string {
  const ymd = getRecordDateYmd(rec);
  if (ymd && ymd.length === 10) {
    const [y, m, d] = ymd.split('-');
    return `${d}/${m}/${y}`;
  }
  return '—';
}

function formatTimeDisplay(rec: AgreementData): string {
  if (rec.agreementTime && rec.agreementTime.trim()) {
    return fromKhmerDigits(rec.agreementTime.trim());
  }
  const parsed = new Date(rec.createdAt || rec.updatedAt);
  if (!Number.isNaN(parsed.getTime())) {
    return `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`;
  }
  return '—';
}

function normalizeSearchText(val: string): string {
  return fromKhmerDigits(val).toLowerCase().trim();
}

function normalizeCompactDigits(val: string): string {
  return fromKhmerDigits(val).toLowerCase().replace(/[\s\-().]/g, '');
}

function formatFeeCell(raw: string, unit: 'រៀល' | '$'): string {
  if (!raw || !raw.trim()) {
    return unit === '$' ? '$0.00' : '0 រៀល';
  }
  const num = parseNumericFee(raw);
  if (num === null) return formatFeeDisplay(raw, unit);
  if (unit === '$') {
    return `$${num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  return `${num.toLocaleString('en-US')} រៀល`;
}

export const AgreementsHistoryView: React.FC<AgreementsHistoryViewProps> = ({
  records,
  currentId,
  storageMode = 'local',
  firebaseEmail,
  autoSyncEnabled = true,
  syncStatus = 'idle',
  lastSyncedAt = null,
  onConnectFirebase,
  onCreateNew,
  onEditRecord,
  onPrintRecord,
  onDuplicateRecord,
  onDeleteRecord,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [coverageFilter, setCoverageFilter] = useState<'all' | 'nssf' | 'equity'>('all');
  const [pageSize, setPageSize] = useState<PageSize>(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [pendingDelete, setPendingDelete] = useState<AgreementData | null>(null);

  // Assign stable sequential display codes (oldest = AGR-00001)
  const recordCodes = useMemo(() => {
    const map = new Map<string, string>();
    const total = records.length;
    records.forEach((rec, idx) => {
      const seq = total - idx;
      map.set(rec.id, `AGR-${String(Math.max(1, seq)).padStart(5, '0')}`);
    });
    return map;
  }, [records]);

  const filtered = useMemo(() => {
    const qNorm = normalizeSearchText(searchQuery);
    const qCompact = normalizeCompactDigits(searchQuery);

    return records.filter((rec) => {
      if (coverageFilter !== 'all' && rec.coverageType !== coverageFilter) {
        return false;
      }

      const recYmd = getRecordDateYmd(rec);
      if (fromDate && (!recYmd || recYmd < fromDate)) {
        return false;
      }
      if (toDate && (!recYmd || recYmd > toDate)) {
        return false;
      }

      if (!qNorm) return true;

      const code = recordCodes.get(rec.id) ?? '';
      const textMatches = [
        code,
        rec.patientName,
        rec.payerName,
        rec.serviceName,
        rec.department,
        rec.nssfCardNumber,
        rec.payerIdNumber,
        rec.patientPhone,
        rec.payerPhone,
      ].some((field) => normalizeSearchText(field || '').includes(qNorm));

      if (textMatches) return true;

      if (qCompact) {
        const compactMatches = [
          code,
          rec.patientPhone,
          rec.payerPhone,
          rec.nssfCardNumber,
          rec.payerIdNumber,
        ].some((field) => normalizeCompactDigits(field || '').includes(qCompact));
        if (compactMatches) return true;
      }

      return false;
    });
  }, [records, recordCodes, searchQuery, coverageFilter, fromDate, toDate]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, coverageFilter, fromDate, toDate, pageSize]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedRecords = useMemo(() => {
    const startIdx = (safePage - 1) * pageSize;
    return filtered.slice(startIdx, startIdx + pageSize);
  }, [filtered, safePage, pageSize]);

  const startItem = filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, filtered.length);

  const handleReset = () => {
    setSearchQuery('');
    setFromDate('');
    setToDate('');
    setCoverageFilter('all');
    setCurrentPage(1);
  };

  const applyQuickDate = (preset: 'today' | '7days' | 'month') => {
    const now = new Date();
    const todayStr = toLocalYmd(now);
    if (preset === 'today') {
      setFromDate(todayStr);
      setToDate(todayStr);
    } else if (preset === '7days') {
      const start = new Date(now);
      start.setDate(now.getDate() - 6);
      setFromDate(toLocalYmd(start));
      setToDate(todayStr);
    } else {
      setFromDate(`${todayStr.slice(0, 7)}-01`);
      setToDate(todayStr);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Header matching standard History layout */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            ប្រវត្តិកិច្ចព្រមព្រៀងបង់សេវាបន្ថែម (Agreements History)
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-0.5 text-xs text-slate-500">
            <span
              className={`inline-block w-2 h-2 rounded-full ${
                storageMode === 'firebase'
                  ? syncStatus === 'error'
                    ? 'bg-red-500'
                    : syncStatus === 'syncing' || syncStatus === 'pending'
                      ? 'bg-sky-500 animate-pulse'
                      : autoSyncEnabled
                        ? 'bg-emerald-500'
                        : 'bg-slate-400'
                  : 'bg-amber-500'
              }`}
            />
            <span className="flex items-center gap-1.5">
              {storageMode === 'firebase' ? (
                <>
                  {(syncStatus === 'syncing' || syncStatus === 'pending') && (
                    <RefreshCw className="w-3 h-3 text-sky-600 animate-spin" />
                  )}
                  <span>
                    {autoSyncEnabled ? 'AUTO-SYNC TO FIREBASE ACTIVE' : 'FIREBASE CONNECTED (AUTO-SYNC PAUSED)'}
                    {firebaseEmail ? ` (${firebaseEmail})` : ''}
                    {lastSyncedAt ? ` • Sync ចុងក្រោយ ${lastSyncedAt.toLocaleTimeString()}` : ''}
                    {` • សរុប ${records.length} កិច្ចព្រមព្រៀង`}
                  </span>
                </>
              ) : (
                <span>
                  LOCAL AUTO-SAVE ACTIVE • សរុប {records.length} កិច្ចព្រមព្រៀង
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {storageMode !== 'firebase' && onConnectFirebase && (
            <button
              type="button"
              onClick={onConnectFirebase}
              className="px-3.5 py-2 text-xs font-semibold text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <CloudOff className="w-4 h-4 text-sky-600" />
              <span>ភ្ជាប់ Firebase Auto-Sync</span>
            </button>
          )}
          {storageMode === 'firebase' && (
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
              <Cloud className="w-3.5 h-3.5 text-emerald-600" />
              <span>{autoSyncEnabled ? 'Auto-Sync: On' : 'Auto-Sync: Off'}</span>
            </span>
          )}
          <button
            type="button"
            onClick={onCreateNew}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center gap-1.5 shadow-xs whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>បង្កើតថ្មី (Create New)</span>
          </button>
        </div>
      </div>

      {/* Filter Bar Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3 shadow-xs">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
          {/* Page Size Selector (10 / 20 / 50) */}
          <div className="lg:col-span-2">
            <select
              value={pageSize}
              onChange={(e) => setPageSize(Number(e.target.value) as PageSize)}
              aria-label="Rows per page"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 font-medium focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              <option value={10}>បង្ហាញ 10</option>
              <option value={20}>បង្ហាញ 20</option>
              <option value={50}>បង្ហាញ 50</option>
            </select>
          </div>

          {/* Search Input */}
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ស្វែងរកឈ្មោះជំងឺ លេខទូរស័ព្ទ ឬ លេខ ប.ស.ស..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          {/* FROM Date */}
          <div className="lg:col-span-2 flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 shrink-0">
              FROM
            </span>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          {/* TO Date */}
          <div className="lg:col-span-2 flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 shrink-0">
              TO
            </span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full px-2.5 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>

          {/* TYPE Dropdown */}
          <div className="lg:col-span-2 flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 shrink-0">
              TYPE
            </span>
            <select
              value={coverageFilter}
              onChange={(e) =>
                setCoverageFilter(e.target.value as 'all' | 'nssf' | 'equity')
              }
              className="w-full px-2.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            >
              <option value="all">All</option>
              <option value="nssf">ប.ស.ស</option>
              <option value="equity">មូលនិធិសមធម៌</option>
            </select>
          </div>
        </div>

        {/* Reset & Quick Date Shortcuts */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="px-4 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <div className="flex items-center gap-1.5 pl-1">
              <button
                type="button"
                onClick={() => applyQuickDate('today')}
                className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-md transition-colors"
              >
                ថ្ងៃនេះ
              </button>
              <button
                type="button"
                onClick={() => applyQuickDate('7days')}
                className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-md transition-colors"
              >
                ៧ ថ្ងៃ
              </button>
              <button
                type="button"
                onClick={() => applyQuickDate('month')}
                className="px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-blue-700 bg-slate-50 hover:bg-blue-50 border border-slate-200 rounded-md transition-colors"
              >
                ខែនេះ
              </button>
            </div>
          </div>

          <div className="text-xs text-slate-500 font-mono-tabular">
            រកឃើញ {filtered.length} កំណត់ត្រា
          </div>
        </div>
      </div>

      {/* Standard Data Table Card */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="bg-slate-50/70 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">លេខកិច្ចព្រមព្រៀង</th>
                <th className="py-3.5 px-4">អ្នកជំងឺ (PATIENT)</th>
                <th className="py-3.5 px-4">កាលបរិច្ឆេទ (DATE)</th>
                <th className="py-3.5 px-4">អ្នកធានា (PAYER)</th>
                <th className="py-3.5 px-4">ផ្នែក &amp; សេវា (WARD / SERVICE)</th>
                <th className="py-3.5 px-4 text-right">តម្លៃមន្ទីរពេទ្យ</th>
                <th className="py-3.5 px-4 text-right">ប.ស.ស / សមធម៌</th>
                <th className="py-3.5 px-4 text-right">បង់បន្ថែម</th>
                <th className="py-3.5 px-4 text-center">ACTIONS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {paginatedRecords.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-16 text-center">
                    <FileText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-slate-700">
                      {records.length === 0
                        ? 'មិនទាន់មានទិន្នន័យកិច្ចព្រមព្រៀងរក្សាទុកទេ'
                        : 'រកមិនឃើញកំណត់ត្រាដែលត្រូវនឹងលក្ខខណ្ឌស្វែងរកទេ'}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      {records.length === 0
                        ? 'សូមបំពេញទិន្នន័យ រួចចុច Save Data ដើម្បីបង្ហាញក្នុងតារាងនេះ។'
                        : 'សូមសាកល្បងចុច Reset ឬផ្លាស់ប្តូរថ្ងៃខែឆ្នាំ និងពាក្យស្វែងរក។'}
                    </p>
                  </td>
                </tr>
              ) : (
                paginatedRecords.map((rec) => {
                  const code = recordCodes.get(rec.id) ?? 'AGR-00001';
                  const isCurrent = rec.id === currentId;
                  const coveredRaw =
                    rec.coverageType === 'nssf' ? rec.nssfFee : rec.equityFee;
                  const patientSubParts = [
                    rec.nssfCardNumber ? `ប.ស.ស: ${rec.nssfCardNumber}` : '',
                    rec.patientPhone || rec.payerPhone
                      ? `Tel: ${rec.patientPhone || rec.payerPhone}`
                      : '',
                    rec.patientAge
                      ? `(${rec.patientAge}${
                          rec.patientGender === 'ស្រី'
                            ? 'F'
                            : rec.patientGender === 'ប្រុស'
                              ? 'M'
                              : ''
                        })`
                      : '',
                  ].filter(Boolean);

                  return (
                    <tr
                      key={rec.id}
                      className={`hover:bg-slate-50/90 transition-colors ${
                        isCurrent ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      {/* Agreement No */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <span className="inline-block px-2.5 py-1 text-xs font-mono-tabular font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-md">
                          {code}
                        </span>
                      </td>

                      {/* Patient */}
                      <td className="py-3.5 px-4 align-middle">
                        <div className="font-semibold text-slate-900">
                          {rec.patientName || '—'}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono-tabular mt-0.5">
                          {patientSubParts.join(' • ') || 'គ្មានលេខទូរស័ព្ទ / ប.ស.ស'}
                        </div>
                      </td>

                      {/* Date & Time */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <div className="font-semibold text-slate-900 font-mono-tabular text-xs">
                          {formatDateSlash(rec)}
                        </div>
                        <div className="inline-flex items-center gap-1 text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded px-1.5 py-0.5 mt-1 font-mono-tabular">
                          <Clock className="w-3 h-3 text-slate-400" />
                          <span>{formatTimeDisplay(rec)}</span>
                        </div>
                      </td>

                      {/* Payer */}
                      <td className="py-3.5 px-4 align-middle">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-md text-xs font-medium text-slate-700">
                          <User className="w-3 h-3 text-slate-400 shrink-0" />
                          <span className="truncate max-w-[140px]">
                            {rec.payerName || '—'}
                          </span>
                        </div>
                        {rec.relationship && (
                          <div className="text-[11px] text-slate-500 mt-0.5 pl-0.5">
                            ត្រូវជា៖ {rec.relationship}
                          </div>
                        )}
                      </td>

                      {/* Department & Service */}
                      <td className="py-3.5 px-4 align-middle">
                        <div className="font-medium text-slate-900 text-xs">
                          {rec.department || '—'}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 truncate max-w-[190px]">
                          {rec.serviceName || '—'}
                        </div>
                      </td>

                      {/* Hospital Fee */}
                      <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                        <div className="font-semibold text-slate-900 font-mono-tabular text-xs">
                          {formatFeeCell(rec.hospitalFee, rec.currencyUnit)}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {rec.coverageType === 'nssf' ? 'ប.ស.ស' : 'មូលនិធិ'}
                        </div>
                      </td>

                      {/* Covered Amount */}
                      <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                        <div className="font-semibold text-blue-600 font-mono-tabular text-xs">
                          {formatFeeCell(coveredRaw, rec.currencyUnit)}
                        </div>
                      </td>

                      {/* Additional Due */}
                      <td className="py-3.5 px-4 align-middle text-right whitespace-nowrap">
                        <div className="font-semibold text-emerald-600 font-mono-tabular text-xs">
                          {formatFeeCell(rec.additionalFee, rec.currencyUnit)}
                        </div>
                      </td>

                      {/* Actions: Edit, Print, Duplicate, Delete */}
                      <td className="py-3.5 px-4 align-middle whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditRecord(rec)}
                            className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-md transition-colors"
                            title="កែប្រែទិន្នន័យ (Edit)"
                          >
                            <SquarePen className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onPrintRecord(rec)}
                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                            title="បោះពុម្ព / Print Preview"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDuplicateRecord(rec)}
                            className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            title="ចម្លងបង្កើតថ្មី (Duplicate)"
                          >
                            <Copy className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDelete(rec)}
                            className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                            title="លុបទិន្នន័យ (Delete)"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-600 font-mono-tabular">
            {filtered.length === 0
              ? '0 ឯកសារ'
              : `បង្ហាញ ${startItem}–${endItem} ក្នុងចំណោម ${filtered.length} ឯកសារ`}
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex items-center p-0.5 bg-slate-200/70 rounded-md mr-1">
              {([10, 20, 50] as const).map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setPageSize(size)}
                  className={`px-2 py-1 text-xs font-mono-tabular font-semibold rounded transition-colors ${
                    pageSize === size
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>

            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              មុន
            </button>
            <span className="px-2 text-xs font-mono-tabular text-slate-700">
              ទំព័រ {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1"
            >
              បន្ទាប់
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-[1px]"
          role="dialog"
          aria-label="Confirm Delete"
        >
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl shadow-xl p-5 space-y-4">
            <div className="space-y-1">
              <h3 className="text-sm font-bold text-slate-900">
                បញ្ជាក់ការលុបកិច្ចព្រមព្រៀង
              </h3>
              <p className="text-xs text-slate-600">
                តើលោកអ្នកពិតជាចង់លុបកិច្ចព្រមព្រៀងរបស់អ្នកជំងឺ{' '}
                <span className="font-semibold text-slate-900">
                  {pendingDelete.patientName || pendingDelete.payerName || '—'}
                </span>{' '}
                ({recordCodes.get(pendingDelete.id)}) មែនទេ?
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="px-3.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
              >
                បោះបង់ (Cancel)
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteRecord(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md"
              >
                លុបចោល (Delete)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
