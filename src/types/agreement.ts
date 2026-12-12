export type CoverageType = 'nssf' | 'equity';

export type ScanTarget = 'auto' | 'payer' | 'patient';

export interface AgreementData {
  id: string;
  ownerId?: string;
  createdAt: string;
  updatedAt: string;

  // Payer / Representative (ខ្ញុំបាទ/នាងខ្ញុំ)
  payerName: string;
  payerGender: string;
  payerDob?: string;
  payerAge: string;
  payerIdNumber: string;
  payerPhone: string;

  // Current Address (អាសយដ្ឋានបច្ចុប្បន្ន)
  village: string;
  commune: string;
  district: string;
  province: string;

  // Patient & Relationship (អ្នកជំងឺ)
  relationship: string;
  patientName: string;
  patientGender: string;
  patientDob?: string;
  patientAge: string;
  nssfCardNumber: string;
  patientPhone: string;
  department: string;

  // Service & Fee Breakdown
  coverageType: CoverageType;
  serviceName: string;
  currencyUnit: 'រៀល' | '$';
  hospitalFee: string;
  nssfFee: string;
  equityFee: string;
  additionalFee: string;
  autoCalculateBalance: boolean;

  // Date & Location Sign-off
  agreementTime: string;
  agreementDay: string;
  agreementMonth: string;
  agreementYear: string;
  printSignerNameUnderThumbprint: boolean;
}

export interface ScannedCardResult {
  cardType: 'national_id' | 'nssf' | 'equity' | 'other' | 'none';
  detectedSide: 'front' | 'back' | 'both' | 'unknown';
  fullNameKh: string;
  fullNameLatin: string;
  gender: string;
  dateOfBirth: string;
  age: string;
  idNumber: string;
  nssfNumber: string;
  phone: string;
  village: string;
  commune: string;
  district: string;
  province: string;
  confidence: 'high' | 'medium' | 'low';
  notes: string;
}

export const GENDER_OPTIONS = ['ប្រុស', 'ស្រី'] as const;

export const RELATIONSHIP_OPTIONS = [
  'ខ្លួនឯង',
  'ប្តី',
  'ប្រពន្ធ',
  'កូន',
  'ឪពុក',
  'ម្តាយ',
  'បងប្អូន',
  'សាច់ញាតិ',
] as const;

export const DEPARTMENT_OPTIONS = [
  'សង្គ្រោះបន្ទាន់',
  'សម្ភព និងរោគស្ត្រី',
  'វះកាត់',
  'ជំងឺទូទៅ',
  'កុមារ',
  'ថែទាំពិសេស (ICU)',
  'ឆ្អឹង',
  'ភ្នែក',
  'ត្រចៀក ច្រមុះ បំពង់ក',
  'រូបភាពវេជ្ជសាស្ត្រ',
] as const;

export const SERVICE_OPTIONS = [
  'បន្ទប់សម្រាកពិសេស',
  'សេវាវះកាត់បន្ថែម',
  'ថ្នាំ និងសម្ភារៈបន្ថែមក្រៅបញ្ជី',
  'ពិនិត្យ CT Scan',
  'ពិនិត្យអេកូ និងមន្ទីរពិសោធន៍ពិសេស',
  'សេវាថែទាំពិសេស',
] as const;

export const PROVINCE_OPTIONS = [
  'ព្រះសីហនុ',
  'កំពត',
  'កោះកុង',
  'កែប',
  'ភ្នំពេញ',
  'កណ្តាល',
  'តាកែវ',
  'កំពង់ស្ពឺ',
  'កំពង់ចាម',
  'ត្បូងឃ្មុំ',
  'ព្រៃវែង',
  'ស្វាយរៀង',
  'កំពង់ឆ្នាំង',
  'ពោធិ៍សាត់',
  'បាត់ដំបង',
  'ប៉ៃលិន',
  'បន្ទាយមានជ័យ',
  'ឧត្តរមានជ័យ',
  'សៀមរាប',
  'កំពង់ធំ',
  'ព្រះវិហារ',
  'ស្ទឹងត្រែង',
  'ក្រចេះ',
  'រតនគិរី',
  'មណ្ឌលគិរី',
] as const;

export const KHMER_MONTHS = [
  'មករា',
  'កុម្ភៈ',
  'មីនា',
  'មេសា',
  'ឧសភា',
  'មិថុនា',
  'កក្កដា',
  'សីហា',
  'កញ្ញា',
  'តុលា',
  'វិច្ឆិកា',
  'ធ្នូ',
] as const;

export type RequiredFieldKey =
  | 'payerName'
  | 'payerGender'
  | 'payerAge'
  | 'payerIdNumber'
  | 'payerPhone'
  | 'province'
  | 'district'
  | 'commune'
  | 'village'
  | 'relationship'
  | 'patientName'
  | 'patientGender'
  | 'patientAge'
  | 'nssfCardNumber'
  | 'patientPhone'
  | 'department'
  | 'serviceName'
  | 'hospitalFee'
  | 'nssfFee'
  | 'equityFee'
  | 'additionalFee'
  | 'agreementTime'
  | 'agreementDay'
  | 'agreementMonth'
  | 'agreementYear';

export interface FormFieldConfig {
  key: RequiredFieldKey;
  labelKh: string;
  labelEn: string;
  section: 'payer' | 'address' | 'patient' | 'service' | 'date';
}

export const CONFIGURABLE_FORM_FIELDS: FormFieldConfig[] = [
  // 01. Payer
  { key: 'payerName', labelKh: 'ឈ្មោះអ្នកបង់ប្រាក់ / អ្នកធានា', labelEn: 'Payer Name', section: 'payer' },
  { key: 'payerGender', labelKh: 'ភេទអ្នកបង់ប្រាក់', labelEn: 'Payer Gender', section: 'payer' },
  { key: 'payerAge', labelKh: 'អាយុអ្នកបង់ប្រាក់', labelEn: 'Payer Age', section: 'payer' },
  { key: 'payerIdNumber', labelKh: 'អត្តសញ្ញាណបណ្ណលេខ', labelEn: 'National ID No.', section: 'payer' },
  { key: 'payerPhone', labelKh: 'ទូរស័ព្ទលេខ (អ្នកធានា)', labelEn: 'Payer Phone', section: 'payer' },
  // Address
  { key: 'province', labelKh: 'ខេត្ត/ក្រុង', labelEn: 'Province/City', section: 'address' },
  { key: 'district', labelKh: 'ក្រុង/ស្រុក', labelEn: 'District/City', section: 'address' },
  { key: 'commune', labelKh: 'ឃុំ/សង្កាត់', labelEn: 'Commune/Sangkat', section: 'address' },
  { key: 'village', labelKh: 'ភូមិ', labelEn: 'Village', section: 'address' },
  // 02. Patient
  { key: 'relationship', labelKh: 'ត្រូវជា (ទំនាក់ទំនង)', labelEn: 'Relationship', section: 'patient' },
  { key: 'patientName', labelKh: 'ឈ្មោះអ្នកជំងឺ', labelEn: 'Patient Name', section: 'patient' },
  { key: 'patientGender', labelKh: 'ភេទអ្នកជំងឺ', labelEn: 'Patient Gender', section: 'patient' },
  { key: 'patientAge', labelKh: 'អាយុអ្នកជំងឺ', labelEn: 'Patient Age', section: 'patient' },
  { key: 'nssfCardNumber', labelKh: 'លេខបណ្ណ ប.ស.ស / សមធម៌', labelEn: 'NSSF / Equity Card No.', section: 'patient' },
  { key: 'patientPhone', labelKh: 'ទូរស័ព្ទលេខ (អ្នកជំងឺ)', labelEn: 'Patient Phone', section: 'patient' },
  { key: 'department', labelKh: 'កំពុងសម្រាកព្យាបាលនៅផ្នែក', labelEn: 'Department / Ward', section: 'patient' },
  // 03. Service & Fees
  { key: 'serviceName', labelKh: 'ចំពោះសេវា', labelEn: 'Service Description', section: 'service' },
  { key: 'hospitalFee', labelKh: 'តម្លៃសេវារបស់មន្ទីរពេទ្យ', labelEn: 'Hospital Fee', section: 'service' },
  { key: 'nssfFee', labelKh: 'តម្លៃ ប ស ស បង់ជូន', labelEn: 'NSSF Pays', section: 'service' },
  { key: 'equityFee', labelKh: 'តម្លៃ មូលនិធិសមធម៌ បង់ជូន', labelEn: 'Equity Fund Pays', section: 'service' },
  { key: 'additionalFee', labelKh: 'តម្លៃត្រូវបង់បន្ថែម', labelEn: 'Additional Fee Due', section: 'service' },
  // 04. Date & Time
  { key: 'agreementTime', labelKh: 'ម៉ោង', labelEn: 'Time', section: 'date' },
  { key: 'agreementDay', labelKh: 'ថ្ងៃទី', labelEn: 'Day', section: 'date' },
  { key: 'agreementMonth', labelKh: 'ខែ', labelEn: 'Month', section: 'date' },
  { key: 'agreementYear', labelKh: 'ឆ្នាំ', labelEn: 'Year Suffix', section: 'date' },
];

export const STANDARD_REQUIRED_FIELDS_PRESET: RequiredFieldKey[] = [
  'payerName',
  'payerGender',
  'payerAge',
  'payerPhone',
  'province',
  'district',
  'commune',
  'village',
  'relationship',
  'patientName',
  'patientGender',
  'patientAge',
  'department',
  'serviceName',
  'additionalFee',
];

export const DEFAULT_REQUIRED_FIELDS: RequiredFieldKey[] = [];
