import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Calculator,
  Clock,
  Copy,
  UserCheck,
} from 'lucide-react';
import {
  AgreementData,
  GENDER_OPTIONS,
  KHMER_MONTHS,
  RELATIONSHIP_OPTIONS,
} from '../types/agreement';
import {
  computeAdditionalFee,
  getCurrentStamp,
  resolveSmartAgeInput,
} from '../utils/khmer';
import { AddressSmartPicker } from './AddressSmartPicker';

interface AgreementFormProps {
  data: AgreementData;
  onChange: (updater: (prev: AgreementData) => AgreementData) => void;
  highlightedFields: Set<string>;
  requiredFields: Set<string>;
  errorFields: Set<string>;
  focusFieldRequest: { fieldId: string; nonce: number } | null;
  departmentOptions: string[];
  serviceOptions: string[];
  selfSyncEnabled: boolean;
  onToggleSelfSync: (enabled: boolean) => void;
  onCopyPatientToPayer: () => void;
  onCopyPayerToPatient: () => void;
}

export const AgreementForm: React.FC<AgreementFormProps> = ({
  data,
  onChange,
  highlightedFields,
  requiredFields,
  errorFields,
  focusFieldRequest,
  departmentOptions,
  serviceOptions,
  selfSyncEnabled,
  onToggleSelfSync,
  onCopyPatientToPayer,
  onCopyPayerToPatient,
}) => {
  const fieldRefs = useRef<Record<string, HTMLElement | null>>({});
  const [ageConversionNote, setAgeConversionNote] = useState<{
    payer?: string;
    patient?: string;
  }>({});

  useEffect(() => {
    if (!focusFieldRequest) return;
    const el = fieldRefs.current[focusFieldRequest.fieldId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus();
    }
  }, [focusFieldRequest]);

  const setRef = (id: string) => (el: HTMLElement | null) => {
    fieldRefs.current[id] = el;
  };

  const updateField = <K extends keyof AgreementData>(key: K, value: AgreementData[K]) => {
    onChange((prev) => {
      const next: AgreementData = {
        ...prev,
        [key]: value,
        updatedAt: new Date().toISOString(),
      };

      // Live mirror between Payer (អ្នកធានា) and Patient (អ្នកជំងឺ) when Self-Patient Sync is active
      if (selfSyncEnabled || next.relationship === 'ខ្លួនឯង') {
        if (key === 'payerName') next.patientName = value as string;
        if (key === 'payerGender') next.patientGender = value as string;
        if (key === 'payerDob') next.patientDob = value as string;
        if (key === 'payerAge') next.patientAge = value as string;
        if (key === 'payerPhone') next.patientPhone = value as string;
        if (key === 'patientName') next.payerName = value as string;
        if (key === 'patientGender') next.payerGender = value as string;
        if (key === 'patientDob') next.payerDob = value as string;
        if (key === 'patientAge') next.payerAge = value as string;
        if (key === 'patientPhone') next.payerPhone = value as string;
      }

      if (
        next.autoCalculateBalance &&
        (key === 'hospitalFee' ||
          key === 'nssfFee' ||
          key === 'equityFee' ||
          key === 'coverageType' ||
          key === 'autoCalculateBalance')
      ) {
        const computed = computeAdditionalFee(
          next.hospitalFee,
          next.nssfFee,
          next.equityFee,
          next.coverageType
        );
        if (computed !== '') {
          next.additionalFee = computed;
        }
      }

      return next;
    });
  };

  const handleSmartAgeChange = (target: 'payer' | 'patient', rawValue: string) => {
    const resolved = resolveSmartAgeInput(rawValue);
    const noteText =
      resolved.convertedFromYear && resolved.birthYear !== undefined
        ? `✓ គណនាពីឆ្នាំកើត ${resolved.birthYear} → អាយុ ${resolved.age} ឆ្នាំ`
        : undefined;

    onChange((prev) => {
      const next: AgreementData = {
        ...prev,
        updatedAt: new Date().toISOString(),
      };
      const isSynced = selfSyncEnabled || next.relationship === 'ខ្លួនឯង';

      if (target === 'payer') {
        next.payerAge = resolved.age;
        if (isSynced) {
          next.patientAge = resolved.age;
        }
      } else {
        next.patientAge = resolved.age;
        if (isSynced) {
          next.payerAge = resolved.age;
        }
      }

      return next;
    });

    const isSyncedNow = selfSyncEnabled || data.relationship === 'ខ្លួនឯង';
    setAgeConversionNote((prev) => {
      if (isSyncedNow) {
        return { payer: noteText, patient: noteText };
      }
      return { ...prev, [target]: noteText };
    });
  };

  const handleUpdateAddress = (
    patch: Partial<Pick<AgreementData, 'province' | 'district' | 'commune' | 'village'>>
  ) => {
    onChange((prev) => ({
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    }));
  };

  const isFieldFilled = (fieldId: string): boolean => {
    const val = (data as unknown as Record<string, unknown>)[fieldId];
    return typeof val === 'string' && val.trim() !== '';
  };

  const renderRequiredStar = (fieldId: string) =>
    requiredFields.has(fieldId) ? (
      <span className="text-red-600 font-bold ml-0.5">*</span>
    ) : null;

  const inputClass = (fieldId: string, extra = '', customValue?: string) => {
    const hasError = errorFields.has(fieldId);
    const isHighlighted = highlightedFields.has(fieldId);
    const isFilled =
      customValue !== undefined ? customValue.trim() !== '' : isFieldFilled(fieldId);

    return `w-full px-3 py-2 text-sm border rounded-md placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-600/25 focus:border-sky-700 transition-colors ${
      hasError
        ? 'border-red-500 ring-2 ring-red-500/20 bg-red-50/40 text-slate-900'
        : isHighlighted
          ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/30 text-blue-700'
          : isFilled
            ? 'bg-white border-slate-300 text-blue-700 font-medium'
            : 'bg-white border-slate-300 text-slate-900'
    } ${extra}`;
  };

  return (
    <div className="space-y-6">
      {/* Quick Self-Patient Mode Bar (អ្នកជំងឺមកដោយខ្លួនឯងផ្ទាល់) */}
      <div
        className={`rounded-lg border px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-colors ${
          selfSyncEnabled
            ? 'bg-sky-50/80 border-sky-300'
            : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 border ${
              selfSyncEnabled
                ? 'bg-sky-700 border-sky-700 text-white'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-xs font-semibold text-slate-900">
              អ្នកជំងឺមកដោយខ្លួនឯងផ្ទាល់ (Self-Patient Auto-Sync)
            </div>
            <div className="text-[11px] text-slate-600">
              {selfSyncEnabled
                ? 'កំពុងភ្ជាប់ព័ត៌មាន អ្នកធានា ⇄ អ្នកជំងឺ ដូចគ្នាដោយស្វ័យប្រវត្តិ (ត្រូវជា៖ ខ្លួនឯង)'
                : 'បើកមុខងារនេះ ដើម្បីចាប់ព័ត៌មានអ្នកធានា និងអ្នកជំងឺដូចគ្នាដោយស្វ័យប្រវត្តិ'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onToggleSelfSync(!selfSyncEnabled)}
          className={`px-3 py-1.5 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
            selfSyncEnabled
              ? 'bg-sky-700 border-sky-700 text-white hover:bg-sky-800'
              : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
          }`}
        >
          <UserCheck className="w-3.5 h-3.5" />
          {selfSyncEnabled ? 'បើករួចរាល់ (Self-Sync On)' : 'ភ្ជាប់ដូចគ្នា (ខ្លួនឯង)'}
        </button>
      </div>

      {/* Section 1: Payer / Signer */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              01. ព័ត៌មានអ្នកបង់ប្រាក់ / អ្នកធានា (Payer & Signer)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Enter payer / guarantor details manually or sync from patient
            </p>
          </div>
          <button
            type="button"
            onClick={onCopyPatientToPayer}
            className="px-2.5 py-1.5 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            title="ចាប់ព័ត៌មានអ្នកធានា ពីព័ត៌មានអ្នកជំងឺ (Copy Patient -> Payer)"
          >
            <Copy className="w-3.5 h-3.5" />
            ចាប់ពីអ្នកជំងឺ (Patient → Payer)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
          <div className="sm:col-span-6">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ឈ្មោះ (Full Name)
              {renderRequiredStar('payerName')}
            </label>
            <input
              ref={setRef('payerName')}
              type="text"
              value={data.payerName}
              onChange={(e) => updateField('payerName', e.target.value)}
              placeholder="ឧ. សុខ ដារ៉ា"
              className={inputClass('payerName')}
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ភេទ (Gender)
              {renderRequiredStar('payerGender')}
            </label>
            <div
              ref={setRef('payerGender')}
              tabIndex={-1}
              className={`grid grid-cols-2 gap-1 p-1 rounded-md border focus:outline-none ${
                errorFields.has('payerGender')
                  ? 'bg-red-50/40 border-red-500 ring-2 ring-red-500/20'
                  : 'bg-slate-100 border-slate-200'
              }`}
            >
              {GENDER_OPTIONS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => updateField('payerGender', g)}
                  className={`py-1.5 text-xs font-medium rounded transition-colors ${
                    data.payerGender === g
                      ? 'bg-white text-blue-700 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              អាយុ (Age)
              {renderRequiredStar('payerAge')}
            </label>
            <div className="relative">
              <input
                ref={setRef('payerAge')}
                type="text"
                inputMode="numeric"
                value={data.payerAge}
                onChange={(e) => handleSmartAgeChange('payer', e.target.value)}
                placeholder="35 ឬ 1990"
                title="វាយអាយុ ២ ខ្ទង់ (ឧ. 35) ឬ ឆ្នាំកើត ៤ ខ្ទង់ (ឧ. 1990)"
                className={inputClass('payerAge', 'font-mono-tabular pr-11')}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-500">
                ឆ្នាំ
              </span>
            </div>
            {ageConversionNote.payer ? (
              <p className="mt-1 text-[11px] font-medium text-emerald-700">
                {ageConversionNote.payer}
              </p>
            ) : (
              <p className="mt-1 text-[10px] text-slate-400">
                ២ខ្ទង់=អាយុ · ៤ខ្ទង់=ឆ្នាំកើត
              </p>
            )}
          </div>

          <div className="sm:col-span-6">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              អត្តសញ្ញាណបណ្ណលេខ (National ID No.)
              {renderRequiredStar('payerIdNumber')}
            </label>
            <input
              ref={setRef('payerIdNumber')}
              type="text"
              value={data.payerIdNumber}
              onChange={(e) => updateField('payerIdNumber', e.target.value)}
              placeholder="012345678"
              className={inputClass('payerIdNumber', 'font-mono-tabular')}
            />
          </div>

          <div className="sm:col-span-6">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ទូរស័ព្ទលេខ (Phone Number)
              {renderRequiredStar('payerPhone')}
            </label>
            <input
              ref={setRef('payerPhone')}
              type="tel"
              value={data.payerPhone}
              onChange={(e) => updateField('payerPhone', e.target.value)}
              placeholder="012 345 678"
              className={inputClass('payerPhone', 'font-mono-tabular')}
            />
          </div>
        </div>

        {/* Address Subsection with Preah Sihanouk Smart Search & Free Editing for Other Provinces */}
        <AddressSmartPicker
          province={data.province}
          district={data.district}
          commune={data.commune}
          village={data.village}
          highlightedFields={highlightedFields}
          requiredFields={requiredFields}
          errorFields={errorFields}
          registerRef={setRef}
          onUpdateAddress={handleUpdateAddress}
        />
      </section>

      {/* Section 2: Patient & Admission */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              02. ព័ត៌មានអ្នកជំងឺ និងផ្នែកសម្រាកព្យាបាល (Patient & Ward)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select relationship, enter patient details, and choose hospital ward
            </p>
          </div>
          <button
            type="button"
            onClick={onCopyPayerToPatient}
            className="px-2.5 py-1.5 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            title="ចាប់ព័ត៌មានអ្នកជំងឺ ពីព័ត៌មានអ្នកធានា (Copy Payer -> Patient)"
          >
            <Copy className="w-3.5 h-3.5" />
            ចាប់ពីអ្នកធានា (Payer → Patient)
          </button>
        </div>

        {/* Relationship Choice + Manual Input */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label className="block text-xs font-medium text-slate-700">
              ត្រូវជា (Relationship to Patient)
              {renderRequiredStar('relationship')}
            </label>
            {data.relationship === 'ខ្លួនឯង' && (
              <button
                type="button"
                onClick={onCopyPatientToPayer}
                className="text-xs text-sky-700 hover:underline flex items-center gap-1"
              >
                <UserCheck className="w-3.5 h-3.5" />
                ចាប់អ្នកធានាដូចអ្នកជំងឺ
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {RELATIONSHIP_OPTIONS.map((rel) => (
              <button
                key={rel}
                type="button"
                onClick={() => {
                  if (rel === 'ខ្លួនឯង') {
                    onToggleSelfSync(true);
                  } else {
                    if (selfSyncEnabled) {
                      onToggleSelfSync(false);
                    }
                    updateField('relationship', rel);
                  }
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  data.relationship === rel
                    ? 'bg-sky-700 border-sky-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {rel}
              </button>
            ))}
          </div>
          <input
            ref={setRef('relationship')}
            type="text"
            value={data.relationship}
            onChange={(e) => {
              const val = e.target.value;
              if (val !== 'ខ្លួនឯង' && selfSyncEnabled) {
                onToggleSelfSync(false);
              }
              updateField('relationship', val);
            }}
            placeholder="ឬវាយបញ្ចូលទំនាក់ទំនងផ្សេងទៀត..."
            className={inputClass('relationship')}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
          <div className="sm:col-span-6">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ឈ្មោះអ្នកជំងឺ (Patient Name)
              {renderRequiredStar('patientName')}
            </label>
            <input
              ref={setRef('patientName')}
              type="text"
              value={data.patientName}
              onChange={(e) => updateField('patientName', e.target.value)}
              placeholder="ឈ្មោះអ្នកជំងឺ"
              className={inputClass('patientName')}
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ភេទ (Gender)
              {renderRequiredStar('patientGender')}
            </label>
            <div
              ref={setRef('patientGender')}
              tabIndex={-1}
              className={`grid grid-cols-2 gap-1 p-1 rounded-md border focus:outline-none ${
                errorFields.has('patientGender')
                  ? 'bg-red-50/40 border-red-500 ring-2 ring-red-500/20'
                  : 'bg-slate-100 border-slate-200'
              }`}
            >
              {GENDER_OPTIONS.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => updateField('patientGender', g)}
                  className={`py-1.5 text-xs font-medium rounded transition-colors ${
                    data.patientGender === g
                      ? 'bg-white text-blue-700 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              អាយុ (Age)
              {renderRequiredStar('patientAge')}
            </label>
            <div className="relative">
              <input
                ref={setRef('patientAge')}
                type="text"
                inputMode="numeric"
                value={data.patientAge}
                onChange={(e) => handleSmartAgeChange('patient', e.target.value)}
                placeholder="35 ឬ 1990"
                title="វាយអាយុ ២ ខ្ទង់ (ឧ. 35) ឬ ឆ្នាំកើត ៤ ខ្ទង់ (ឧ. 1990)"
                className={inputClass('patientAge', 'font-mono-tabular pr-11')}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-500">
                ឆ្នាំ
              </span>
            </div>
            {ageConversionNote.patient ? (
              <p className="mt-1 text-[11px] font-medium text-emerald-700">
                {ageConversionNote.patient}
              </p>
            ) : (
              <p className="mt-1 text-[10px] text-slate-400">
                ២ខ្ទង់=អាយុ · ៤ខ្ទង់=ឆ្នាំកើត
              </p>
            )}
          </div>

          <div className="sm:col-span-6">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              លេខបណ្ណ ប.ស.ស (NSSF / Equity Card No.)
              {renderRequiredStar('nssfCardNumber')}
            </label>
            <input
              ref={setRef('nssfCardNumber')}
              type="text"
              value={data.nssfCardNumber}
              onChange={(e) => updateField('nssfCardNumber', e.target.value)}
              placeholder="លេខបណ្ណ ប.ស.ស ឬ សមធម៌"
              className={inputClass('nssfCardNumber', 'font-mono-tabular')}
            />
          </div>

          <div className="sm:col-span-6">
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ទូរស័ព្ទលេខ (Patient Phone)
              {renderRequiredStar('patientPhone')}
            </label>
            <input
              ref={setRef('patientPhone')}
              type="tel"
              value={data.patientPhone}
              onChange={(e) => updateField('patientPhone', e.target.value)}
              placeholder="012 345 678"
              className={inputClass('patientPhone', 'font-mono-tabular')}
            />
          </div>
        </div>

        {/* Department Selection + Manual Edit */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-700">
            កំពុងសម្រាកព្យាបាលនៅផ្នែក (Hospital Department / Ward)
            {renderRequiredStar('department')}
          </label>
          <div className="flex flex-wrap gap-1.5">
            {departmentOptions.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => updateField('department', dept)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  data.department === dept
                    ? 'bg-sky-700 border-sky-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {dept}
              </button>
            ))}
          </div>
          <input
            ref={setRef('department')}
            type="text"
            value={data.department}
            onChange={(e) => updateField('department', e.target.value)}
            placeholder="ជ្រើសរើសខាងលើ ឬវាយបញ្ចូលឈ្មោះផ្នែក..."
            className={inputClass('department')}
          />
        </div>
      </section>

      {/* Section 3: Coverage, Service & Fees */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              03. ប្រភេទបណ្ណ សេវាកម្ម និងតម្លៃបង់បន្ថែម (Service & Fees)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Choose coverage scheme, service option, and fee amounts
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Currency Unit Selector */}
            <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200">
              {(['រៀល', '$'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => updateField('currencyUnit', unit)}
                  className={`px-2.5 py-1 text-xs font-medium rounded transition-colors ${
                    data.currencyUnit === unit
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {unit === 'រៀល' ? 'KHR (រៀល)' : 'USD ($)'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Coverage Checkbox Choice */}
        <div ref={setRef('coverageType') as unknown as React.RefObject<HTMLInputElement>} className="space-y-1.5">
          <label className="block text-xs font-medium text-slate-700">
            លើតម្លៃសេវា (Coverage Scheme Checkbox on Form)
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => updateField('coverageType', 'nssf')}
              className={`px-3.5 py-2.5 text-sm font-medium rounded-md border text-left transition-colors flex items-center justify-between ${
                data.coverageType === 'nssf'
                  ? 'bg-sky-50 border-sky-700 text-sky-900'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>☑ ប.ស.ស (NSSF)</span>
              <span className="text-xs text-slate-500">Social Security</span>
            </button>

            <button
              type="button"
              onClick={() => updateField('coverageType', 'equity')}
              className={`px-3.5 py-2.5 text-sm font-medium rounded-md border text-left transition-colors flex items-center justify-between ${
                data.coverageType === 'equity'
                  ? 'bg-sky-50 border-sky-700 text-sky-900'
                  : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span>☑ មូលនិធិសមធម៌ (HEF)</span>
              <span className="text-xs text-slate-500">Equity Fund</span>
            </button>
          </div>
        </div>

        {/* Service Selection + Manual Type */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-slate-700">
            ចំពោះសេវា (Service Description)
            {renderRequiredStar('serviceName')}
          </label>
          <div className="flex flex-wrap gap-1.5">
            {serviceOptions.map((srv) => (
              <button
                key={srv}
                type="button"
                onClick={() => updateField('serviceName', srv)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  data.serviceName === srv
                    ? 'bg-sky-700 border-sky-700 text-white'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {srv}
              </button>
            ))}
          </div>
          <input
            ref={setRef('serviceName')}
            type="text"
            value={data.serviceName}
            onChange={(e) => updateField('serviceName', e.target.value)}
            placeholder="វាយបញ្ចូលឈ្មោះសេវាបន្ថែម..."
            className={inputClass('serviceName')}
          />
        </div>

        {/* 4 Fee Amounts */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">
              តារាងតម្លៃសេវា (Fee Breakdown)
            </span>
            <button
              type="button"
              onClick={() => updateField('autoCalculateBalance', !data.autoCalculateBalance)}
              className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors flex items-center gap-1.5 ${
                data.autoCalculateBalance
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-slate-50 border-slate-300 text-slate-600'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              {data.autoCalculateBalance ? 'Auto-Calc Balance: On' : 'Auto-Calc Balance: Off'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-600 mb-1">
                - តម្លៃសេវារបស់មន្ទីរពេទ្យ (Hospital Fee)
                {renderRequiredStar('hospitalFee')}
              </label>
              <input
                ref={setRef('hospitalFee')}
                type="text"
                value={data.hospitalFee}
                onChange={(e) => updateField('hospitalFee', e.target.value)}
                placeholder="0"
                className={inputClass('hospitalFee', 'font-mono-tabular')}
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 mb-1">
                - តម្លៃ ប ស ស បង់ជូនមន្ទីរពេទ្យ (NSSF Pays)
                {renderRequiredStar('nssfFee')}
              </label>
              <input
                ref={setRef('nssfFee')}
                type="text"
                value={data.nssfFee}
                onChange={(e) => updateField('nssfFee', e.target.value)}
                placeholder="0"
                className={inputClass('nssfFee', 'font-mono-tabular')}
              />
            </div>

            <div>
              <label className="block text-xs text-slate-600 mb-1">
                - តម្លៃ មូលនិធិសមធម៌ បង់ជូន (Equity Fund Pays)
                {renderRequiredStar('equityFee')}
              </label>
              <input
                ref={setRef('equityFee')}
                type="text"
                value={data.equityFee}
                onChange={(e) => updateField('equityFee', e.target.value)}
                placeholder="0"
                className={inputClass('equityFee', 'font-mono-tabular')}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-800 mb-1">
                - តម្លៃត្រូវបង់បន្ថែមជូនមន្ទីរពេទ្យ (Additional Fee Due)
                {renderRequiredStar('additionalFee')}
              </label>
              <input
                ref={setRef('additionalFee')}
                type="text"
                value={data.additionalFee}
                onChange={(e) => {
                  onChange((prev) => ({
                    ...prev,
                    additionalFee: e.target.value,
                    autoCalculateBalance: false,
                    updatedAt: new Date().toISOString(),
                  }));
                }}
                placeholder="0"
                className={inputClass('additionalFee', 'font-mono-tabular font-semibold')}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Date, Time & Sign-off */}
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              04. កាលបរិច្ឆេទ និងហត្ថលេខា (Date, Time & Thumbprint Sign-off)
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              const stamp = getCurrentStamp(false);
              onChange((prev) => ({
                ...prev,
                ...stamp,
                updatedAt: new Date().toISOString(),
              }));
            }}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Clock className="w-3.5 h-3.5" />
            Set Current Time
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs text-slate-600 mb-1">
              ម៉ោង (Time)
              {renderRequiredStar('agreementTime')}
            </label>
            <input
              ref={setRef('agreementTime')}
              type="text"
              value={data.agreementTime}
              onChange={(e) => updateField('agreementTime', e.target.value)}
              placeholder="14:30"
              className={inputClass('agreementTime', 'font-mono-tabular')}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">
              ថ្ងៃទី (Day)
              {renderRequiredStar('agreementDay')}
            </label>
            <input
              ref={setRef('agreementDay')}
              type="text"
              value={data.agreementDay}
              onChange={(e) => updateField('agreementDay', e.target.value)}
              placeholder="01"
              className={inputClass('agreementDay', 'font-mono-tabular')}
            />
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">
              ខែ (Month)
              {renderRequiredStar('agreementMonth')}
            </label>
            <input
              ref={setRef('agreementMonth')}
              type="text"
              list="khmer-months"
              value={data.agreementMonth}
              onChange={(e) => updateField('agreementMonth', e.target.value)}
              placeholder="ធ្នូ"
              className={inputClass('agreementMonth')}
            />
            <datalist id="khmer-months">
              {KHMER_MONTHS.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-xs text-slate-600 mb-1">
              ឆ្នាំ ២០... (Year Suffix)
              {renderRequiredStar('agreementYear')}
            </label>
            <input
              ref={setRef('agreementYear')}
              type="text"
              value={data.agreementYear}
              onChange={(e) => updateField('agreementYear', e.target.value)}
              placeholder="26"
              className={inputClass('agreementYear', 'font-mono-tabular')}
            />
          </div>
        </div>

        <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={data.printSignerNameUnderThumbprint}
            onChange={(e) => updateField('printSignerNameUnderThumbprint', e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-sky-700 focus:ring-sky-600"
          />
          <span>Print payer name under "ស្នាមមេដៃស្តាំ និង ឈ្មោះ" on the A4 form</span>
        </label>
      </section>
    </div>
  );
};
