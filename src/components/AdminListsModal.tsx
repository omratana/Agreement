import React, { useState } from 'react';
import {
  Check,
  CheckSquare,
  ListChecks,
  Lock,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  CONFIGURABLE_FORM_FIELDS,
  FormFieldConfig,
  RequiredFieldKey,
  STANDARD_REQUIRED_FIELDS_PRESET,
} from '../types/agreement';

interface EditableListSectionProps {
  titleKh: string;
  subtitle: string;
  options: string[];
  onUpdateOptions: (nextOptions: string[], renamed?: { from: string; to: string }) => void;
  onResetDefaults: () => void;
  addPlaceholder: string;
}

const EditableListSection: React.FC<EditableListSectionProps> = ({
  titleKh,
  subtitle,
  options,
  onUpdateOptions,
  onResetDefaults,
  addPlaceholder,
}) => {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');
  const [newItemText, setNewItemText] = useState('');

  const handleStartEdit = (idx: number, currentVal: string) => {
    setEditingIndex(idx);
    setEditingText(currentVal);
  };

  const handleSaveEdit = (idx: number) => {
    const trimmed = editingText.trim();
    const oldVal = options[idx];
    if (!trimmed || trimmed === oldVal) {
      setEditingIndex(null);
      return;
    }
    const next = options.map((item, i) => (i === idx ? trimmed : item));
    onUpdateOptions(next, { from: oldVal, to: trimmed });
    setEditingIndex(null);
  };

  const handleDelete = (idx: number) => {
    const next = options.filter((_, i) => i !== idx);
    onUpdateOptions(next);
    if (editingIndex === idx) {
      setEditingIndex(null);
    }
  };

  const handleAdd = () => {
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    if (!options.includes(trimmed)) {
      onUpdateOptions([...options, trimmed]);
    }
    setNewItemText('');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">{titleKh}</h4>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            onResetDefaults();
            setEditingIndex(null);
          }}
          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          ស្តារបញ្ជីដើមវិញ (Reset)
        </button>
      </div>

      {/* Add New Item */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={addPlaceholder}
          className="flex-1 text-sm px-3 py-2 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700 text-slate-900"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!newItemText.trim()}
          className="px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 disabled:opacity-50 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          បន្ថែមជម្រើសថ្មី
        </button>
      </div>

      {/* Items List */}
      <div className="border border-slate-200 rounded-md divide-y divide-slate-100 max-h-72 overflow-y-auto bg-white">
        {options.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-slate-500">
            មិនទាន់មានទិន្នន័យទេ។ សូមបន្ថែមជម្រើសថ្មី ឬចុច "ស្តារបញ្ជីដើមវិញ"។
          </div>
        ) : (
          options.map((opt, idx) => (
            <div
              key={`${idx}-${opt}`}
              className="px-3 py-2 flex items-center gap-2 hover:bg-slate-50/80"
            >
              <span className="text-xs font-mono-tabular text-slate-400 w-5 shrink-0">
                {idx + 1}.
              </span>

              {editingIndex === idx ? (
                <>
                  <input
                    type="text"
                    value={editingText}
                    onChange={(e) => setEditingText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleSaveEdit(idx);
                      } else if (e.key === 'Escape') {
                        setEditingIndex(null);
                      }
                    }}
                    autoFocus
                    className="flex-1 text-sm px-2.5 py-1 border border-sky-600 rounded focus:outline-none text-slate-900 bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveEdit(idx)}
                    className="p-1.5 text-emerald-700 hover:bg-emerald-50 rounded transition-colors"
                    title="រក្សាទុក (Save)"
                  >
                    <Check className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingIndex(null)}
                    className="p-1.5 text-slate-500 hover:bg-slate-100 rounded transition-colors"
                    title="បោះបង់ (Cancel)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <>
                  <span className="flex-1 text-sm text-slate-800 truncate">{opt}</span>
                  <button
                    type="button"
                    onClick={() => handleStartEdit(idx, opt)}
                    className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-sky-700 hover:bg-sky-50 rounded transition-colors flex items-center gap-1 whitespace-nowrap"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    កែឈ្មោះ
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(idx)}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                    title="លុប (Delete)"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const FIELD_SECTION_LABELS: Record<FormFieldConfig['section'], string> = {
  payer: '01. ព័ត៌មានអ្នកបង់ប្រាក់ / អ្នកធានា (Payer & Signer)',
  address: 'អាសយដ្ឋានបច្ចុប្បន្ន (Current Address)',
  patient: '02. ព័ត៌មានអ្នកជំងឺ និងផ្នែកសម្រាកព្យាបាល (Patient & Ward)',
  service: '03. សេវាកម្ម និងតម្លៃ (Service & Fees)',
  date: '04. កាលបរិច្ឆេទ និងម៉ោង (Date & Time)',
};

interface RequiredFieldsSectionProps {
  requiredFields: RequiredFieldKey[];
  onUpdateRequiredFields: (next: RequiredFieldKey[]) => void;
}

const RequiredFieldsSection: React.FC<RequiredFieldsSectionProps> = ({
  requiredFields,
  onUpdateRequiredFields,
}) => {
  const requiredSet = new Set<RequiredFieldKey>(requiredFields);

  const toggleField = (key: RequiredFieldKey) => {
    if (requiredSet.has(key)) {
      onUpdateRequiredFields(requiredFields.filter((k) => k !== key));
    } else {
      onUpdateRequiredFields([...requiredFields, key]);
    }
  };

  const sections: FormFieldConfig['section'][] = ['payer', 'address', 'patient', 'service', 'date'];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">
            កំណត់វាលបង្ខំឱ្យបំពេញ (Required Field Rules)
          </h4>
          <p className="text-xs text-slate-500">
            ប្រអប់ដែលបានធីក (*) នឹងតម្រូវឱ្យបំពេញជាចាំបាច់មុនពេល Save Data ឬ Print Preview។
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => onUpdateRequiredFields([...STANDARD_REQUIRED_FIELDS_PRESET])}
            className="px-2.5 py-1.5 text-xs font-medium text-sky-800 bg-sky-50 border border-sky-200 hover:bg-sky-100 rounded-md transition-colors flex items-center gap-1 whitespace-nowrap"
          >
            <ListChecks className="w-3.5 h-3.5" />
            វាលសំខាន់ៗ (Standard)
          </button>
          <button
            type="button"
            onClick={() =>
              onUpdateRequiredFields(CONFIGURABLE_FORM_FIELDS.map((f) => f.key))
            }
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
          >
            ទាំងអស់
          </button>
          <button
            type="button"
            onClick={() => onUpdateRequiredFields([])}
            className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
          >
            ដកចេញទាំងអស់
          </button>
        </div>
      </div>

      <div className="border border-slate-200 rounded-md divide-y divide-slate-200 max-h-80 overflow-y-auto bg-white">
        {sections.map((sec) => {
          const items = CONFIGURABLE_FORM_FIELDS.filter((f) => f.section === sec);
          return (
            <div key={sec} className="p-3 space-y-2">
              <div className="text-xs font-semibold text-slate-700">
                {FIELD_SECTION_LABELS[sec]}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {items.map((field) => {
                  const isReq = requiredSet.has(field.key);
                  return (
                    <button
                      key={field.key}
                      type="button"
                      onClick={() => toggleField(field.key)}
                      className={`px-2.5 py-2 rounded-md border text-left transition-colors flex items-center justify-between gap-2 ${
                        isReq
                          ? 'bg-red-50/60 border-red-200 text-slate-900'
                          : 'bg-slate-50/60 border-slate-200 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {isReq ? (
                          <CheckSquare className="w-4 h-4 text-red-600 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-medium truncate">
                            {field.labelKh}
                            {isReq && <span className="text-red-600 font-bold ml-1">*</span>}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">
                            {field.labelEn}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[10px] font-semibold px-1.5 py-0.5 rounded shrink-0 ${
                          isReq
                            ? 'bg-red-100 text-red-700'
                            : 'bg-slate-200/70 text-slate-600'
                        }`}
                      >
                        {isReq ? 'Required' : 'Optional'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface AdminListsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated: boolean;
  onAuthenticated: () => void;
  onLogout: () => void;
  departmentOptions: string[];
  onUpdateDepartmentOptions: (next: string[], renamed?: { from: string; to: string }) => void;
  onResetDepartmentOptions: () => void;
  serviceOptions: string[];
  onUpdateServiceOptions: (next: string[], renamed?: { from: string; to: string }) => void;
  onResetServiceOptions: () => void;
  requiredFields: RequiredFieldKey[];
  onUpdateRequiredFields: (next: RequiredFieldKey[]) => void;
}

export const AdminListsModal: React.FC<AdminListsModalProps> = ({
  isOpen,
  onClose,
  isAuthenticated,
  onAuthenticated,
  onLogout,
  departmentOptions,
  onUpdateDepartmentOptions,
  onResetDepartmentOptions,
  serviceOptions,
  onUpdateServiceOptions,
  onResetServiceOptions,
  requiredFields,
  onUpdateRequiredFields,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'departments' | 'services' | 'requirements'>(
    'departments'
  );

  if (!isOpen) return null;

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim().toLowerCase() === 'admin' && password === '123') {
      setAuthError(null);
      setPassword('');
      onAuthenticated();
    } else {
      setAuthError('ឈ្មោះអ្នកប្រើ ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ (Invalid username or password).');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/45 backdrop-blur-[1px] no-print">
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-lg shadow-xl overflow-hidden"
        role="dialog"
        aria-label="Admin List Management"
      >
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-slate-900 text-white flex items-center justify-center shrink-0">
              {isAuthenticated ? (
                <ShieldCheck className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                ការកំណត់បញ្ជី និងលក្ខខណ្ឌវាល (Admin Settings)
              </h2>
              <p className="text-xs text-slate-500">
                {isAuthenticated
                  ? 'កែប្រែបញ្ជីផ្នែក សេវាកម្ម និងកំណត់វាលដែលត្រូវបំពេញជាចាំបាច់ (*)'
                  : 'សូមបញ្ចូលគណនី Admin ដើម្បីកែប្រែការកំណត់'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <button
                type="button"
                onClick={onLogout}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                ចាក់សោ (Lock)
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        {!isAuthenticated ? (
          <form onSubmit={handleLoginSubmit} className="p-6 space-y-4 max-w-md mx-auto">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                ឈ្មោះអ្នកប្រើ (Username)
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setAuthError(null);
                }}
                placeholder="Admin"
                autoFocus
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-slate-700">
                ពាក្យសម្ងាត់ (Password)
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setAuthError(null);
                }}
                placeholder="•••"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600/20 focus:border-sky-700 font-mono-tabular"
              />
            </div>

            {authError && (
              <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                {authError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors"
              >
                បោះបង់ (Cancel)
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                ចូលកំណត់ (Unlock Admin)
              </button>
            </div>
          </form>
        ) : (
          <div className="p-5 space-y-4">
            {/* Tabs: Departments | Services | Required Fields */}
            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setActiveTab('departments')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'departments'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                កំពុងសម្រាកព្យាបាលនៅផ្នែក ({departmentOptions.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('services')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'services'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                ចំពោះសេវា ({serviceOptions.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('requirements')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  activeTab === 'requirements'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                កំណត់វាលបង្ខំ ({requiredFields.length})
              </button>
            </div>

            {activeTab === 'departments' ? (
              <EditableListSection
                titleKh="បញ្ជីឈ្មោះផ្នែកសម្រាកព្យាបាល (Hospital Departments / Wards)"
                subtitle="ការកែប្រែត្រូវបានរក្សាទុកក្នុង Browser ដោយស្វ័យប្រវត្តិ"
                options={departmentOptions}
                onUpdateOptions={onUpdateDepartmentOptions}
                onResetDefaults={onResetDepartmentOptions}
                addPlaceholder="វាយបញ្ចូលឈ្មោះផ្នែកថ្មី..."
              />
            ) : activeTab === 'services' ? (
              <EditableListSection
                titleKh="បញ្ជីឈ្មោះសេវាកម្ម (Service Descriptions)"
                subtitle="ការកែប្រែត្រូវបានរក្សាទុកក្នុង Browser ដោយស្វ័យប្រវត្តិ"
                options={serviceOptions}
                onUpdateOptions={onUpdateServiceOptions}
                onResetDefaults={onResetServiceOptions}
                addPlaceholder="វាយបញ្ចូលឈ្មោះសេវាថ្មី..."
              />
            ) : (
              <RequiredFieldsSection
                requiredFields={requiredFields}
                onUpdateRequiredFields={onUpdateRequiredFields}
              />
            )}

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-md transition-colors"
              >
                រួចរាល់ (Done)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
