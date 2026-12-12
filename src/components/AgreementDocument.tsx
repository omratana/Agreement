import React from 'react';
import { AgreementData } from '../types/agreement';
import { formatFeeDisplay } from '../utils/khmer';

interface AgreementDocumentProps {
  data: AgreementData;
  onFieldClick?: (fieldId: string) => void;
  interactive?: boolean;
}

function CheckboxSvg({ checked }: { checked: boolean }) {
  return (
    <svg
      width="11"
      height="11"
      viewBox="0 0 16 16"
      className="inline-block align-middle mx-0.5 -mt-0.5 shrink-0"
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="14"
        height="14"
        rx="1.2"
        fill="#ffffff"
        stroke="#111827"
        strokeWidth="1.35"
      />
      {checked && (
        <path
          d="M3.5 8.2L6.6 11.3L12.6 4.7"
          fill="none"
          stroke="#111827"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
}

interface DotFieldProps {
  value: string;
  minWidthClass: string;
  fieldId: string;
  onFieldClick?: (fieldId: string) => void;
  interactive?: boolean;
  align?: 'center' | 'left';
}

function DotField({
  value,
  minWidthClass,
  fieldId,
  onFieldClick,
  interactive = true,
  align = 'center',
}: DotFieldProps) {
  const trimmed = value.trim();
  const baseClass = align === 'left' ? 'doc-dot-field-left' : 'doc-dot-field';

  if (trimmed) {
    return (
      <span
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        onClick={interactive ? () => onFieldClick?.(fieldId) : undefined}
        onKeyDown={
          interactive
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onFieldClick?.(fieldId);
                }
              }
            : undefined
        }
        title={interactive ? 'Click to edit this field' : undefined}
        className={`inline px-0.5 text-blue-700 font-normal ${
          interactive
            ? 'cursor-pointer hover:bg-sky-50/80 print:hover:bg-transparent transition-colors rounded-xs'
            : ''
        }`}
      >
        {value}
      </span>
    );
  }

  return (
    <span
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? () => onFieldClick?.(fieldId) : undefined}
      onKeyDown={
        interactive
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onFieldClick?.(fieldId);
              }
            }
          : undefined
      }
      title={interactive ? 'Click to edit this field' : undefined}
      className={`${baseClass} ${minWidthClass} ${
        interactive
          ? 'cursor-pointer hover:bg-sky-50/80 print:hover:bg-transparent transition-colors rounded-xs'
          : ''
      }`}
    >
      <span className="opacity-0 select-none">.</span>
    </span>
  );
}

interface AgreementA5CopyProps {
  data: AgreementData;
  copyLabel: string;
  hasRightCutLine?: boolean;
  onFieldClick?: (fieldId: string) => void;
  interactive?: boolean;
}

const AgreementA5Copy: React.FC<AgreementA5CopyProps> = ({
  data,
  copyLabel,
  hasRightCutLine = false,
  onFieldClick,
  interactive = true,
}) => {
  const hospitalFeeFormatted = formatFeeDisplay(data.hospitalFee, data.currencyUnit);
  const nssfFeeFormatted = formatFeeDisplay(data.nssfFee, data.currencyUnit);
  const equityFeeFormatted = formatFeeDisplay(data.equityFee, data.currencyUnit);
  const additionalFeeFormatted = formatFeeDisplay(data.additionalFee, data.currencyUnit);

  return (
    <div
      className={`bg-white text-black font-khmer-doc select-text flex flex-col justify-between ${
        hasRightCutLine ? 'border-r border-dashed border-slate-300' : ''
      }`}
      style={{
        width: '148.5mm',
        height: '210mm',
        padding: '6.5mm 9.5mm 7mm 9.5mm',
        boxSizing: 'border-box',
      }}
    >
      <div>
        {/* Copy Designation Tag (Department vs Cashier) */}
        <div className="flex justify-end mb-1">
          <span className="inline-block px-2 py-0.5 text-[7.2pt] font-semibold border border-slate-700 text-slate-900 rounded-xs leading-tight">
            {copyLabel}
          </span>
        </div>

        {/* Exact Original Letterhead + Underlined Agreement Title */}
        <div className="w-full mb-2">
          <img
            src="/assets/aistudio/image_176081f2.png"
            alt="ព្រះរាជាណាចក្រកម្ពុជា - មន្ទីរពេទ្យបង្អែក ខេត្តព្រះសីហនុ - កិច្ចព្រមព្រៀងបង់សេវាបន្ថែម"
            className="w-full h-auto block object-contain"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Exact Original Khmer Body Text (Proportioned for A5) */}
        <div
          className="text-[8.1pt] leading-[1.92] text-black tracking-normal"
          style={{ wordSpacing: '0.015em' }}
        >
          {/* Paragraph 1: Payer Details */}
          <p className="mb-0.5" style={{ textIndent: '7.5mm' }}>
            <span>ខ្ញុំបាទ/នាងខ្ញុំឈ្មោះ</span>
            <DotField
              value={data.payerName}
              minWidthClass="min-w-[35mm]"
              fieldId="payerName"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span>ភេទ</span>
            <DotField
              value={data.payerGender}
              minWidthClass="min-w-[9mm]"
              fieldId="payerGender"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span>អាយុ</span>
            <DotField
              value={data.payerAge}
              minWidthClass="min-w-[8mm]"
              fieldId="payerAge"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span>ឆ្នាំ អត្តសញ្ញាណបណ្ណលេខ </span>
            <DotField
              value={data.payerIdNumber}
              minWidthClass="min-w-[34mm]"
              fieldId="payerIdNumber"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span> ទូរស័ព្ទលេខ</span>
            <span className="whitespace-nowrap">
              <DotField
                value={data.payerPhone}
                minWidthClass="min-w-[29mm]"
                fieldId="payerPhone"
                onFieldClick={onFieldClick}
                interactive={interactive}
              />
              <span>{'\u00A0'}។</span>
            </span>
          </p>

          {/* Paragraph 2: Current Address */}
          <p className="mb-0.5" style={{ textIndent: '7.5mm' }}>
            <span>អាសយដ្ឋានបច្ចុប្បន្នៈ ភូមិ</span>
            <DotField
              value={data.village}
              minWidthClass="min-w-[21mm]"
              fieldId="village"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span>ឃុំ/សង្កាត់</span>
            <DotField
              value={data.commune}
              minWidthClass="min-w-[21mm]"
              fieldId="commune"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span>ស្រុក/ក្រុង</span>
            <DotField
              value={data.district}
              minWidthClass="min-w-[20mm]"
              fieldId="district"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span> ខេត្ត/ក្រុង</span>
            <span className="whitespace-nowrap">
              <DotField
                value={data.province}
                minWidthClass="min-w-[29mm]"
                fieldId="province"
                onFieldClick={onFieldClick}
                interactive={interactive}
              />
              <span>{'\u00A0'}។</span>
            </span>
          </p>

          {/* Paragraph 3: Relationship & Patient Details */}
          <p className="mb-0.5" style={{ textIndent: '7.5mm' }}>
            <span>ត្រូវជា</span>
            <DotField
              value={data.relationship}
              minWidthClass="min-w-[22mm]"
              fieldId="relationship"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span>របស់អ្នកជំងឺឈ្មោះ</span>
            <DotField
              value={data.patientName}
              minWidthClass="min-w-[30mm]"
              fieldId="patientName"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span>ភេទ</span>
            <DotField
              value={data.patientGender}
              minWidthClass="min-w-[9mm]"
              fieldId="patientGender"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span>អាយុ</span>
            <DotField
              value={data.patientAge}
              minWidthClass="min-w-[8mm]"
              fieldId="patientAge"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span>ឆ្នាំ លេខបណ្ណ ប.ស.ស</span>
            <DotField
              value={data.nssfCardNumber}
              minWidthClass="min-w-[30mm]"
              fieldId="nssfCardNumber"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span>ទូរស័ព្ទលេខ</span>
            <DotField
              value={data.patientPhone}
              minWidthClass="min-w-[26mm]"
              fieldId="patientPhone"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span> កំពុងសម្រាកព្យាបាលជំងឺ នៅផ្នែក</span>
            <DotField
              value={data.department}
              minWidthClass="min-w-[42mm]"
              fieldId="department"
              onFieldClick={onFieldClick}
              interactive={interactive}
            />
            <span>
              នៃមន្ទីរពេទ្យបង្អែក
              <span className="whitespace-nowrap">ខេត្តព្រះសីហនុ{'\u00A0'}។</span>
            </span>
          </p>

          {/* Paragraph 4: Voluntary Additional Payment & Coverage Checkboxes */}
          <div className="mb-0.5">
            <p style={{ textIndent: '7.5mm' }}>
              <span>ស្ម័គ្រចិត្តបង់សេវាបន្ថែមជូនមន្ទីរពេទ្យ លើតម្លៃសេវា </span>
              <span
                role={interactive ? 'button' : undefined}
                tabIndex={interactive ? 0 : undefined}
                onClick={interactive ? () => onFieldClick?.('coverageType') : undefined}
                className={
                  interactive
                    ? 'cursor-pointer hover:bg-sky-50/80 print:hover:bg-transparent rounded-xs px-0.5'
                    : ''
                }
              >
                <CheckboxSvg checked={data.coverageType === 'nssf'} />
                <span>ប.ស.ស /</span>
                <CheckboxSvg checked={data.coverageType === 'equity'} />
                <span>មូលនិធិសមធម៌</span>
              </span>
              <span> បង់ជូន ចំពោះ</span>
            </p>
            {data.serviceName.trim() ? (
              <p>
                <span>សេវា </span>
                <span
                  role={interactive ? 'button' : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  onClick={interactive ? () => onFieldClick?.('serviceName') : undefined}
                  className={
                    interactive
                      ? 'cursor-pointer hover:bg-sky-50/80 print:hover:bg-transparent rounded-xs px-0.5'
                      : ''
                  }
                >
                  {(() => {
                    const s = data.serviceName.trim();
                    const idx = s.lastIndexOf(' ');
                    if (idx === -1) {
                      return (
                        <span className="whitespace-nowrap">
                          <span className="text-blue-700">{s}</span>
                          <span className="text-black">{'\u00A0'}។</span>
                        </span>
                      );
                    }
                    return (
                      <>
                        <span className="text-blue-700">{s.slice(0, idx + 1)}</span>
                        <span className="whitespace-nowrap">
                          <span className="text-blue-700">{s.slice(idx + 1)}</span>
                          <span className="text-black">{'\u00A0'}។</span>
                        </span>
                      </>
                    );
                  })()}
                </span>
              </p>
            ) : (
              <div className="flex items-baseline gap-1">
                <span className="shrink-0">សេវា</span>
                <span
                  role={interactive ? 'button' : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  onClick={interactive ? () => onFieldClick?.('serviceName') : undefined}
                  className={`doc-dot-field-left flex-1 ${
                    interactive
                      ? 'cursor-pointer hover:bg-sky-50/80 print:hover:bg-transparent'
                      : ''
                  }`}
                >
                  <span className="opacity-0 select-none">.</span>
                </span>
                <span className="shrink-0">។</span>
              </div>
            )}
          </div>

          {/* Fee Breakdown Rows */}
          <div className="pl-[7.5mm] space-y-0.5 mb-1">
            {[
              {
                label: '- តម្លៃសេវារបស់មន្ទីរពេទ្យ',
                value: hospitalFeeFormatted,
                fieldId: 'hospitalFee',
                bold: false,
              },
              {
                label: '- តម្លៃ ប ស ស បង់ជូនមន្ទីរពេទ្យ',
                value: nssfFeeFormatted,
                fieldId: 'nssfFee',
                bold: false,
              },
              {
                label: '- តម្លៃ មូលនិធិសមធម៌ បង់ជូនមន្ទីរពេទ្យ',
                value: equityFeeFormatted,
                fieldId: 'equityFee',
                bold: false,
              },
              {
                label: '- តម្លៃសេវាដែលត្រូវបង់បន្ថែមជូនមន្ទីរពេទ្យ',
                value: additionalFeeFormatted,
                fieldId: 'additionalFee',
                bold: true,
              },
            ].map((row) =>
              row.value ? (
                <div key={row.fieldId} className="flex items-baseline gap-1">
                  <span className="shrink-0">{row.label}៖</span>
                  <span
                    role={interactive ? 'button' : undefined}
                    onClick={interactive ? () => onFieldClick?.(row.fieldId) : undefined}
                    className={`${row.bold ? 'font-semibold' : ''} text-blue-700 ${
                      interactive
                        ? 'cursor-pointer hover:bg-sky-50/80 print:hover:bg-transparent rounded-xs px-0.5'
                        : ''
                    }`}
                  >
                    {row.value}
                  </span>
                </div>
              ) : (
                <div key={row.fieldId} className="flex items-baseline gap-1">
                  <span className="shrink-0">{row.label}</span>
                  <span
                    role={interactive ? 'button' : undefined}
                    onClick={interactive ? () => onFieldClick?.(row.fieldId) : undefined}
                    className={`doc-dot-field-left flex-1 px-1.5 ${
                      interactive
                        ? 'cursor-pointer hover:bg-sky-50/80 print:hover:bg-transparent'
                        : ''
                    }`}
                  >
                    <span className="opacity-0 select-none">.</span>
                  </span>
                </div>
              )
            )}
          </div>

          {/* Paragraph 5: Responsibility Clause */}
          <p
            className="mb-0.5 whitespace-nowrap text-[7.6pt] tracking-[-0.015em]"
            style={{ textIndent: '7.5mm', wordSpacing: '-0.01em' }}
          >
            បើថ្ងៃក្រោយមានការប្តឹង រឺ តវ៉ា លើការបង់សេវាបន្ថែមខាងលើនេះ ខ្ញុំបាទ/នាងខ្ញុំ{' '}
            <span className="whitespace-nowrap">សុខចិត្តទទួលខុសត្រូវទាំងស្រុង{'\u00A0'}។</span>
          </p>

          {/* Paragraph 6: Thumbprint Statement */}
          <p className="mb-1.5" style={{ textIndent: '7.5mm' }}>
            ក្រែងពុំប្រាកដ ខ្ញុំបាទ/នាងខ្ញុំ{' '}
            <span className="whitespace-nowrap">សូមផ្តិតស្នាមមេដៃស្តាំទុកជាភស្តុតាងស្រាប់{'\u00A0'}។</span>
          </p>

          {/* Date, Time & Right Thumbprint / Name Signature Block */}
          <div className="flex justify-end mt-2">
            <div className="text-center">
              <div className="whitespace-nowrap">
                <span>ខេត្តព្រះសីហនុ, ម៉ោង </span>
                <span
                  role={interactive ? 'button' : undefined}
                  onClick={interactive ? () => onFieldClick?.('agreementTime') : undefined}
                  className={`${data.agreementTime ? 'text-blue-700' : ''} ${
                    interactive
                      ? 'cursor-pointer hover:bg-sky-50/80 print:hover:bg-transparent rounded-xs px-0.5'
                      : ''
                  }`}
                >
                  {data.agreementTime || '......'}
                </span>
                <span> ថ្ងៃទី </span>
                <span
                  role={interactive ? 'button' : undefined}
                  onClick={interactive ? () => onFieldClick?.('agreementDay') : undefined}
                  className={`${data.agreementDay ? 'text-blue-700' : ''} ${
                    interactive
                      ? 'cursor-pointer hover:bg-sky-50/80 print:hover:bg-transparent rounded-xs px-0.5'
                      : ''
                  }`}
                >
                  {data.agreementDay || '......'}
                </span>
                <span> ខែ </span>
                <span
                  role={interactive ? 'button' : undefined}
                  onClick={interactive ? () => onFieldClick?.('agreementMonth') : undefined}
                  className={`${data.agreementMonth ? 'text-blue-700' : ''} ${
                    interactive
                      ? 'cursor-pointer hover:bg-sky-50/80 print:hover:bg-transparent rounded-xs px-0.5'
                      : ''
                  }`}
                >
                  {data.agreementMonth || '......'}
                </span>
                <span> ឆ្នាំ ២០</span>
                <span
                  role={interactive ? 'button' : undefined}
                  onClick={interactive ? () => onFieldClick?.('agreementYear') : undefined}
                  className={`${data.agreementYear ? 'text-blue-700' : ''} ${
                    interactive
                      ? 'cursor-pointer hover:bg-sky-50/80 print:hover:bg-transparent rounded-xs'
                      : ''
                  }`}
                >
                  {data.agreementYear || '....'}
                </span>
              </div>

              <div className="mt-0.5 font-normal">ស្នាមមេដៃស្តាំ និង ឈ្មោះ</div>

              {/* Space for physical right thumbprint and printed signer name */}
              <div className="h-[17mm] flex flex-col justify-end items-center">
                {data.printSignerNameUnderThumbprint && data.payerName && (
                  <span className="text-[8.1pt] text-blue-700">{data.payerName}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AgreementDocument: React.FC<AgreementDocumentProps> = ({
  data,
  onFieldClick,
  interactive = true,
}) => {
  return (
    <div
      className="a4-landscape-sheet bg-white mx-auto grid grid-cols-2"
      style={{
        width: '297mm',
        height: '210mm',
        boxSizing: 'border-box',
      }}
    >
      <AgreementA5Copy
        data={data}
        copyLabel="ឯកសារ៖ សម្រាប់ផ្នែក"
        hasRightCutLine
        onFieldClick={onFieldClick}
        interactive={interactive}
      />
      <AgreementA5Copy
        data={data}
        copyLabel="ឯកសារ៖ សម្រាប់ផ្នែកបេឡាករ"
        onFieldClick={onFieldClick}
        interactive={interactive}
      />
    </div>
  );
};
