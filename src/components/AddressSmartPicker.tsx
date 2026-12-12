import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, MapPin, RotateCcw, Search, X } from 'lucide-react';
import {
  CambodiaAddressResult,
  getCommuneChoices,
  getDistrictChoices,
  getProvinceChoices,
  getVillageChoices,
  isPreahSihanoukProvince,
  PREAH_SIHANOUK_PROVINCE_VALUE,
  resolveProvince,
  searchCambodiaAddresses,
} from '../data/cambodiaAddress';
import { AgreementData } from '../types/agreement';

interface AddressSmartPickerProps {
  province: string;
  district: string;
  commune: string;
  village: string;
  highlightedFields: Set<string>;
  requiredFields: Set<string>;
  errorFields: Set<string>;
  registerRef: (id: string) => (el: HTMLInputElement | null) => void;
  onUpdateAddress: (
    patch: Partial<Pick<AgreementData, 'province' | 'district' | 'commune' | 'village'>>
  ) => void;
}

interface ComboOption {
  key: string;
  label: string;
  sublabel?: string;
  value: string;
  meta?: Record<string, string>;
}

interface SmartComboFieldProps {
  label: string;
  fieldId: 'province' | 'district' | 'commune' | 'village';
  value: string;
  placeholder: string;
  options: ComboOption[];
  isHighlighted: boolean;
  isRequired: boolean;
  hasError: boolean;
  registerRef: (id: string) => (el: HTMLInputElement | null) => void;
  onTextChange: (val: string) => void;
  onSelectOption: (opt: ComboOption) => void;
}

const SmartComboField: React.FC<SmartComboFieldProps> = ({
  label,
  fieldId,
  value,
  placeholder,
  options,
  isHighlighted,
  isRequired,
  hasError,
  registerRef,
  onTextChange,
  onSelectOption,
}) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  const hasOptions = options.length > 0;

  return (
    <div ref={containerRef} className="relative">
      <label className="block text-xs text-slate-600 mb-1">
        {label}
        {isRequired && <span className="text-red-600 font-bold ml-0.5">*</span>}
      </label>
      <div className="relative">
        <input
          ref={registerRef(fieldId)}
          type="text"
          value={value}
          onFocus={() => {
            if (hasOptions) setOpen(true);
          }}
          onChange={(e) => {
            onTextChange(e.target.value);
            if (hasOptions) setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
          }}
          placeholder={placeholder}
          autoComplete="off"
          className={`w-full px-3 py-2 text-sm border rounded-md placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/25 focus:border-sky-700 transition-colors ${
            hasOptions ? 'pr-8' : ''
          } ${
            hasError
              ? 'border-red-500 ring-2 ring-red-500/20 bg-red-50/40 text-slate-900'
              : isHighlighted
                ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/30 text-blue-700'
                : value.trim() !== ''
                  ? 'bg-white border-slate-300 text-blue-700 font-medium'
                  : 'bg-white border-slate-300 text-slate-900'
          }`}
        />
        {hasOptions && (
          <button
            type="button"
            tabIndex={-1}
            onClick={() => setOpen((prev) => !prev)}
            className="absolute inset-y-0 right-0 px-2 flex items-center text-slate-400 hover:text-slate-700"
            title="បង្ហាញជម្រើស"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        )}
      </div>

      {open && hasOptions && (
        <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-md shadow-lg max-h-56 overflow-y-auto py-1">
          {options.map((opt) => {
            const active = opt.value === value.trim() || opt.label === value.trim();
            return (
              <button
                key={opt.key}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onSelectOption(opt);
                  setOpen(false);
                }}
                className={`w-full text-left px-3 py-1.5 text-sm flex items-center justify-between gap-2 hover:bg-sky-50 transition-colors ${
                  active ? 'bg-sky-50 text-sky-900 font-medium' : 'text-slate-800'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {opt.sublabel && (
                  <span className="text-[11px] text-slate-500 shrink-0 truncate max-w-[45%]">
                    {opt.sublabel}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const AddressSmartPicker: React.FC<AddressSmartPickerProps> = ({
  province,
  district,
  commune,
  village,
  highlightedFields,
  requiredFields,
  errorFields,
  registerRef,
  onUpdateAddress,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchScope, setSearchScope] = useState<'all' | 'province'>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!searchOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [searchOpen]);

  const inPreahSihanouk = isPreahSihanoukProvince(province);
  const resolvedProv = useMemo(() => resolveProvince(province), [province]);
  const activeProvinceValue = resolvedProv?.name ?? (province.trim() || PREAH_SIHANOUK_PROVINCE_VALUE);

  const smartResults = useMemo(() => {
    return searchCambodiaAddresses(searchQuery, {
      scopeProvince: searchScope === 'province' ? activeProvinceValue : undefined,
      boostProvince: activeProvinceValue,
      limit: 24,
    });
  }, [searchQuery, searchScope, activeProvinceValue]);

  const provinceOptions = useMemo<ComboOption[]>(() => {
    const allProvs = getProvinceChoices();
    const exactMatch = allProvs.some(
      (p) => p.value === province.trim() || p.label === province.trim()
    );
    const list = getProvinceChoices(exactMatch ? '' : province);
    return list.map((p) => ({
      key: p.code,
      label: p.label,
      sublabel: p.enName,
      value: p.value,
    }));
  }, [province]);

  const districtOptions = useMemo<ComboOption[]>(() => {
    if (!resolvedProv) return [];
    const allInProv = getDistrictChoices(resolvedProv.name);
    const exactMatch = allInProv.some(
      (d) => d.value === district.trim() || d.label === district.trim()
    );
    const list = getDistrictChoices(resolvedProv.name, exactMatch ? '' : district);
    const finalList = list.length > 0 ? list : allInProv;
    return finalList.map((d) => ({
      key: d.code,
      label: d.label,
      sublabel: `${d.communeCount} ឃុំ/សង្កាត់`,
      value: d.value,
    }));
  }, [resolvedProv, district]);

  const communeOptions = useMemo<ComboOption[]>(() => {
    if (!resolvedProv) return [];
    const allInDist = getCommuneChoices(resolvedProv.name, district);
    const exactMatch = allInDist.some(
      (c) => c.value === commune.trim() || c.label === commune.trim()
    );
    const list = getCommuneChoices(
      resolvedProv.name,
      district,
      exactMatch ? '' : commune
    );
    const finalList = list.length > 0 ? list : allInDist;
    return finalList.slice(0, 120).map((c) => ({
      key: c.code,
      label: c.label,
      sublabel: district.trim() ? `${c.villageCount} ភូមិ` : c.districtLabel,
      value: c.value,
      meta: { district: c.districtValue },
    }));
  }, [resolvedProv, district, commune]);

  const villageOptions = useMemo<ComboOption[]>(() => {
    if (!resolvedProv) return [];
    const allInScope = getVillageChoices(resolvedProv.name, district, commune);
    const exactMatch = allInScope.some(
      (v) => v.value === village.trim() || v.label === village.trim()
    );
    const list = getVillageChoices(
      resolvedProv.name,
      district,
      commune,
      exactMatch ? '' : village
    );
    const finalList = list.length > 0 ? list : allInScope;
    return finalList.slice(0, 80).map((v) => ({
      key: v.code,
      label: v.label,
      sublabel: commune.trim() ? v.enName || undefined : `${v.communeLabel} • ${v.districtLabel}`,
      value: v.value,
      meta: {
        district: v.districtValue,
        commune: v.communeValue,
      },
    }));
  }, [resolvedProv, district, commune, village]);

  const handleSelectSearchResult = (item: CambodiaAddressResult) => {
    onUpdateAddress({
      province: item.province,
      district: item.district,
      commune: item.commune,
      village: item.village,
    });
    setSearchQuery('');
    setSearchOpen(false);
  };

  return (
    <div className="pt-3 border-t border-slate-100 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="w-3.5 h-3.5 text-sky-700" />
          <span className="text-xs font-semibold text-slate-700">
            អាសយដ្ឋានបច្ចុប្បន្ន (Current Address)
          </span>
          {inPreahSihanouk && (
            <span className="px-1.5 py-0.5 text-[10px] font-medium text-sky-800 bg-sky-50 border border-sky-200 rounded">
              លំនាំដើម៖ ខេត្តព្រះសីហនុ
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {(!inPreahSihanouk || province.trim() === '') && (
            <button
              type="button"
              onClick={() =>
                onUpdateAddress({
                  province: PREAH_SIHANOUK_PROVINCE_VALUE,
                  district: '',
                  commune: '',
                  village: '',
                })
              }
              className="px-2 py-1 text-[11px] font-medium text-sky-800 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded transition-colors"
            >
              ប្តូរមកខេត្តព្រះសីហនុ (Default)
            </button>
          )}
          {(district || commune || village) && (
            <button
              type="button"
              onClick={() =>
                onUpdateAddress({
                  district: '',
                  commune: '',
                  village: '',
                })
              }
              className="px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded transition-colors flex items-center gap-1"
              title="សម្អាត ក្រុង/ស្រុក ឃុំ/សង្កាត់ ភូមិ"
            >
              <RotateCcw className="w-3 h-3" />
              សម្អាត
            </button>
          )}
        </div>
      </div>

      {/* Cambodia-Wide Smart Search Bar (Preah Sihanouk Default + All 25 Provinces) */}
      <div ref={searchBoxRef} className="relative">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-sky-700 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setSearchOpen(false);
                } else if (e.key === 'Enter' && searchOpen && smartResults.length > 0) {
                  e.preventDefault();
                  handleSelectSearchResult(smartResults[0]);
                }
              }}
              placeholder={
                searchScope === 'all'
                  ? 'Smart Search ទូទាំងកម្ពុជា (២៥ ខេត្ត/ក្រុង)៖ វាយ ភូមិ ឃុំ/សង្កាត់ ក្រុង/ស្រុក ឬ ខេត្ត...'
                  : `ស្វែងរកក្នុងខេត្ត ${activeProvinceValue}៖ វាយឈ្មោះ ភូមិ ឃុំ/សង្កាត់ ឬ ក្រុង/ស្រុក...`
              }
              className="w-full pl-9 pr-8 py-2 text-sm bg-sky-50/50 border border-sky-200 rounded-md text-slate-900 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-600/25 focus:border-sky-700 focus:bg-white transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                title="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <select
            value={searchScope}
            onChange={(e) => {
              setSearchScope(e.target.value as 'all' | 'province');
              setSearchOpen(true);
            }}
            aria-label="វិសាលភាពស្វែងរកអាសយដ្ឋាន"
            className="sm:w-52 px-2.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-sky-600/25 focus:border-sky-700"
          >
            <option value="all">ទូទាំងកម្ពុជា (២៥ ខេត្ត/ក្រុង)</option>
            <option value="province">
              តែខេត្ត៖ {activeProvinceValue}
            </option>
          </select>
        </div>

        {searchOpen && (
          <div className="absolute left-0 right-0 top-full mt-1 z-40 bg-white border border-slate-200 rounded-md shadow-xl max-h-72 overflow-y-auto py-1">
            {smartResults.length === 0 ? (
              <div className="px-3 py-3 text-xs text-slate-500">
                មិនឃើញលទ្ធផលត្រូវគ្នាទេ — លោកអ្នកអាចវាយបញ្ចូលអាសយដ្ឋានដោយផ្ទាល់ក្នុងប្រអប់ខាងក្រោមបាន។
              </div>
            ) : (
              <>
                <div className="px-3 py-1 text-[11px] font-medium text-slate-400 border-b border-slate-100 flex items-center justify-between gap-2">
                  <span>
                    {searchQuery.trim()
                      ? `លទ្ធផលស្វែងរក (${smartResults.length}) — ចុចដើម្បីបំពេញអាសយដ្ឋានស្វ័យប្រវត្តិ`
                      : `ទីតាំងក្នុងខេត្ត ${activeProvinceValue} — ឬវាយឈ្មោះខេត្ត/ស្រុក/ឃុំ/ភូមិផ្សេងទៀត`}
                  </span>
                </div>
                {smartResults.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectSearchResult(item);
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-sky-50 transition-colors flex items-center justify-between gap-3 border-b border-slate-50 last:border-b-0"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-slate-900">{item.primaryText}</span>
                      {item.enHint && (
                        <span className="ml-1.5 text-[11px] text-slate-400">
                          ({item.enHint})
                        </span>
                      )}
                      <span className="ml-2 text-xs text-slate-500">{item.breadcrumb}</span>
                    </div>
                    <span className="text-[11px] text-sky-700 shrink-0 font-medium">
                      {item.level === 'province'
                        ? 'ខេត្ត/រាជធានី'
                        : item.level === 'village'
                          ? 'ភូមិ'
                          : item.level === 'commune'
                            ? 'ឃុំ/សង្កាត់'
                            : 'ក្រុង/ស្រុក'}
                    </span>
                  </button>
                ))}
              </>
            )}
          </div>
        )}
      </div>

      {/* 4 Cascading + Free-Editable Address Fields: Province -> District -> Commune -> Village */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <SmartComboField
          label="ខេត្ត/ក្រុង (Province)"
          fieldId="province"
          value={province}
          placeholder="ព្រះសីហនុ ឬជ្រើសរើសខេត្ត..."
          options={provinceOptions}
          isHighlighted={highlightedFields.has('province')}
          isRequired={requiredFields.has('province')}
          hasError={errorFields.has('province')}
          registerRef={registerRef}
          onTextChange={(val) => onUpdateAddress({ province: val })}
          onSelectOption={(opt) => {
            const switchingProvince = opt.value !== province.trim();
            onUpdateAddress(
              switchingProvince
                ? { province: opt.value, district: '', commune: '', village: '' }
                : { province: opt.value }
            );
          }}
        />

        <SmartComboField
          label="ក្រុង/ស្រុក (District/City)"
          fieldId="district"
          value={district}
          placeholder={
            districtOptions.length > 0
              ? 'ជ្រើសរើស ឬវាយក្រុង/ស្រុក...'
              : 'វាយឈ្មោះស្រុក/ក្រុង...'
          }
          options={districtOptions}
          isHighlighted={highlightedFields.has('district')}
          isRequired={requiredFields.has('district')}
          hasError={errorFields.has('district')}
          registerRef={registerRef}
          onTextChange={(val) => onUpdateAddress({ district: val })}
          onSelectOption={(opt) => {
            const changed = opt.value !== district.trim();
            const nextProvince = resolvedProv?.name ?? (province.trim() || PREAH_SIHANOUK_PROVINCE_VALUE);
            onUpdateAddress(
              changed
                ? {
                    province: nextProvince,
                    district: opt.value,
                    commune: '',
                    village: '',
                  }
                : { province: nextProvince, district: opt.value }
            );
          }}
        />

        <SmartComboField
          label="ឃុំ/សង្កាត់ (Commune)"
          fieldId="commune"
          value={commune}
          placeholder={
            communeOptions.length > 0
              ? 'ជ្រើសរើស ឬវាយឃុំ/សង្កាត់...'
              : 'វាយឈ្មោះឃុំ/សង្កាត់...'
          }
          options={communeOptions}
          isHighlighted={highlightedFields.has('commune')}
          isRequired={requiredFields.has('commune')}
          hasError={errorFields.has('commune')}
          registerRef={registerRef}
          onTextChange={(val) => onUpdateAddress({ commune: val })}
          onSelectOption={(opt) => {
            const nextProvince = resolvedProv?.name ?? (province.trim() || PREAH_SIHANOUK_PROVINCE_VALUE);
            const targetDistrict = opt.meta?.district ?? district;
            const changed = opt.value !== commune.trim();
            onUpdateAddress({
              province: nextProvince,
              district: targetDistrict,
              commune: opt.value,
              village: changed ? '' : village,
            });
          }}
        />

        <SmartComboField
          label="ភូមិ (Village)"
          fieldId="village"
          value={village}
          placeholder={
            villageOptions.length > 0 ? 'ជ្រើសរើស ឬវាយភូមិ...' : 'វាយឈ្មោះភូមិ...'
          }
          options={villageOptions}
          isHighlighted={highlightedFields.has('village')}
          isRequired={requiredFields.has('village')}
          hasError={errorFields.has('village')}
          registerRef={registerRef}
          onTextChange={(val) => onUpdateAddress({ village: val })}
          onSelectOption={(opt) => {
            const nextProvince = resolvedProv?.name ?? (province.trim() || PREAH_SIHANOUK_PROVINCE_VALUE);
            onUpdateAddress({
              province: nextProvince,
              district: opt.meta?.district ?? district,
              commune: opt.meta?.commune ?? commune,
              village: opt.value,
            });
          }}
        />
      </div>

      <p className="text-[11px] text-slate-500">
        {inPreahSihanouk
          ? 'លំនាំដើមគឺខេត្តព្រះសីហនុ៖ លោកអ្នកអាចប្រើ Smart Search ខាងលើដើម្បីស្វែងរកទីតាំងទូទាំង ២៥ ខេត្ត/ក្រុង ឬជ្រើសរើសតាមលំដាប់ខាងក្រោម។'
          : `កំពុងជ្រើសរើសអាសយដ្ឋានក្នុង «${activeProvinceValue}» — មានបញ្ជី ក្រុង/ស្រុក ឃុំ/សង្កាត់ និង ភូមិ រួចជាស្រេច ឬអាចវាយបញ្ចូលដោយសេរី។`}
      </p>
    </div>
  );
};
