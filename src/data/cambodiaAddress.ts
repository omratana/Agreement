import {
  getCommunes,
  getDistricts,
  getProvinces,
  getVillages,
  type Commune,
  type District,
  type Province,
  type Village,
} from '@sothikhorn/cambodia-gazetteer';
import {
  isPreahSihanoukProvince,
  PREAH_SIHANOUK_DISTRICTS,
  PREAH_SIHANOUK_PROVINCE_VALUE,
} from './preahSihanoukAddress';
import { fromKhmerDigits } from '../utils/khmer';

export { isPreahSihanoukProvince, PREAH_SIHANOUK_PROVINCE_VALUE };

export interface CambodiaAddressResult {
  id: string;
  level: 'province' | 'district' | 'commune' | 'village';
  primaryText: string;
  enHint?: string;
  breadcrumb: string;
  province: string;
  district: string;
  commune: string;
  village: string;
  isPreahSihanouk: boolean;
  score: number;
}

export interface ProvinceChoice {
  code: string;
  value: string;
  label: string;
  enName: string;
}

export interface DistrictChoice {
  code: string;
  value: string;
  label: string;
  enName: string;
  communeCount: number;
}

export interface CommuneChoice {
  code: string;
  value: string;
  label: string;
  enName: string;
  districtValue: string;
  districtLabel: string;
  villageCount: number;
}

export interface VillageChoice {
  code: string;
  value: string;
  label: string;
  enName: string;
  communeValue: string;
  communeLabel: string;
  districtValue: string;
  districtLabel: string;
}

/**
 * Normalizes Khmer/Latin address queries so common spelling variations
 * (e.g. ្ដ vs ្ត, ០-៩ vs 0-9, spaces, hyphens, zero-width chars) match reliably.
 */
export function normalizeAddressText(text: string): string {
  return fromKhmerDigits(text)
    .toLowerCase()
    .replace(/[\u200b-\u200d]/g, '')
    .replace(/្ដ/g, '្ត')
    .replace(/[\-_,.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Loose normalization stripping bantoc/diacritics that often vary in Khmer spelling (e.g. បិតត្រាំង vs បិតត្រាង) */
function normalizeLoose(text: string): string {
  return normalizeAddressText(text).replace(/[់៍័៌]/g, '');
}

/**
 * Since AgreementDocument prints "ភូមិ " right before data.village, strip redundant
 * leading "ភូមិ" from gazetteer names like "ភូមិ ១", "ភូមិ១", "ភូមិថ្មី" when storing.
 */
export function toStoredVillageValue(rawName: string): string {
  const trimmed = rawName.trim();
  if (!trimmed.startsWith('ភូមិ')) return trimmed;
  const stripped = trimmed.replace(/^ភូមិ\s*/, '').trim();
  return stripped || trimmed;
}

const PROVINCE_ALIASES: Record<string, string[]> = {
  '01': ['banteay meanchey', 'banteay mean chey', 'បន្ទាយមានជ័យ'],
  '02': ['battambang', 'batdambang', 'បាត់ដំបង'],
  '03': ['kampong cham', 'kompong cham', 'កំពង់ចាម'],
  '04': ['kampong chhnang', 'kompong chhnang', 'កំពង់ឆ្នាំង'],
  '05': ['kampong speu', 'kompong speu', 'kampong spoe', 'កំពង់ស្ពឺ'],
  '06': ['kampong thom', 'kompong thom', 'kampong thum', 'កំពង់ធំ'],
  '07': ['kampot', 'កំពត'],
  '08': ['kandal', 'កណ្តាល', 'កណ្ដាល'],
  '09': ['koh kong', 'kaoh kong', 'កោះកុង'],
  '10': ['kratie', 'kracheh', 'ក្រចេះ'],
  '11': ['mondul kiri', 'mondulkiri', 'mondol kiri', 'មណ្ឌលគិរី'],
  '12': ['phnom penh', 'phnum penh', 'រាជធានីភ្នំពេញ', 'ភ្នំពេញ'],
  '13': ['preah vihear', 'ព្រះវិហារ'],
  '14': ['prey veng', 'ព្រៃវែង'],
  '15': ['pursat', 'pouthisat', 'ពោធិ៍សាត់'],
  '16': ['ratanak kiri', 'ratanakiri', 'rattanakiri', 'រតនគិរី'],
  '17': ['siemreap', 'siem reap', 'siem reab', 'សៀមរាប'],
  '18': ['preah sihanouk', 'sihanoukville', 'kampong som', 'ខេត្តព្រះសីហនុ', 'ព្រះសីហនុ'],
  '19': ['stung treng', 'stoeng treng', 'steung treng', 'ស្ទឹងត្រែង'],
  '20': ['svay rieng', 'ស្វាយរៀង'],
  '21': ['takeo', 'តាកែវ'],
  '22': ['oddar meanchey', 'otdar meanchey', 'oddor meanchey', 'ឧត្តរមានជ័យ', 'ឧត្ដរមានជ័យ'],
  '23': ['kep', 'កែប'],
  '24': ['pailin', 'ប៉ៃលិន'],
  '25': ['tboung khmum', 'tbong khmum', 'ត្បូងឃ្មុំ'],
};

const PROVINCE_PRIORITY_CODES = ['18', '07', '09', '23', '12', '08', '21', '05'];

interface IndexedEntry {
  id: string;
  level: 'province' | 'district' | 'commune' | 'village';
  provCode: string;
  provName: string;
  isPreahSihanouk: boolean;
  primaryText: string;
  enHint: string;
  breadcrumb: string;
  province: string;
  district: string;
  commune: string;
  village: string;
  normPrimary: string;
  normPrimaryEn: string;
  normFull: string;
  normFullLoose: string;
}

interface GazetteerMaps {
  provinces: Province[];
  provinceByCode: Map<string, Province>;
  districtsByProv: Map<string, District[]>;
  communesByDist: Map<string, Commune[]>;
  villagesByComm: Map<string, Village[]>;
  searchIndex: IndexedEntry[];
}

let cachedMaps: GazetteerMaps | null = null;

function getMaps(): GazetteerMaps {
  if (cachedMaps) return cachedMaps;

  const provinces = [...getProvinces()].sort((a, b) => {
    const idxA = PROVINCE_PRIORITY_CODES.indexOf(a.code);
    const idxB = PROVINCE_PRIORITY_CODES.indexOf(b.code);
    if (idxA !== -1 && idxB !== -1) return idxA - idxB;
    if (idxA !== -1) return -1;
    if (idxB !== -1) return 1;
    return a.name.localeCompare(b.name, 'km');
  });

  const provinceByCode = new Map<string, Province>();
  for (const p of provinces) {
    provinceByCode.set(p.code, p);
  }

  const allDistricts = getDistricts();
  const districtsByProv = new Map<string, District[]>();
  const districtByCode = new Map<string, District>();
  for (const d of allDistricts) {
    districtByCode.set(d.code, d);
    const provCode = d.code.length === 3 ? `0${d.code[0]}` : d.code.slice(0, 2);
    const arr = districtsByProv.get(provCode);
    if (arr) arr.push(d);
    else districtsByProv.set(provCode, [d]);
  }

  const allCommunes = getCommunes();
  const communesByDist = new Map<string, Commune[]>();
  const communeByCode = new Map<string, Commune>();
  for (const c of allCommunes) {
    communeByCode.set(c.code, c);
    const distCode = c.code.slice(0, c.code.length - 2);
    const arr = communesByDist.get(distCode);
    if (arr) arr.push(c);
    else communesByDist.set(distCode, [c]);
  }

  const allVillages = getVillages();
  const villagesByComm = new Map<string, Village[]>();
  for (const v of allVillages) {
    const commCode = v.code.slice(0, v.code.length - 2);
    const arr = villagesByComm.get(commCode);
    if (arr) arr.push(v);
    else villagesByComm.set(commCode, [v]);
  }

  const searchIndex: IndexedEntry[] = [];

  // 1. Index all 25 provinces
  for (const p of provinces) {
    const aliases = PROVINCE_ALIASES[p.code] ?? [];
    const primaryLabel = p.code === '12' ? 'រាជធានីភ្នំពេញ' : `ខេត្ត${p.name}`;
    const fullText = [p.name, primaryLabel, p.en_name, ...aliases].join(' ');
    searchIndex.push({
      id: `p:${p.code}`,
      level: 'province',
      provCode: p.code,
      provName: p.name,
      isPreahSihanouk: p.code === '18',
      primaryText: primaryLabel,
      enHint: p.en_name,
      breadcrumb: p.code === '18' ? 'ខេត្តលំនាំដើម (Default)' : 'ព្រះរាជាណាចក្រកម្ពុជា',
      province: p.name,
      district: '',
      commune: '',
      village: '',
      normPrimary: normalizeAddressText(`${p.name} ${primaryLabel}`),
      normPrimaryEn: normalizeAddressText([p.en_name, ...aliases].join(' ')),
      normFull: normalizeAddressText(fullText),
      normFullLoose: normalizeLoose(fullText),
    });
  }

  // 2. Index curated Preah Sihanouk (province 18)
  const sihanoukAliases = (PROVINCE_ALIASES['18'] ?? []).join(' ');
  for (const dist of PREAH_SIHANOUK_DISTRICTS) {
    const distTerms = [dist.label, dist.value, ...(dist.aliases ?? [])].join(' ');
    const distFull = `${distTerms} ${PREAH_SIHANOUK_PROVINCE_VALUE} ${sihanoukAliases}`;
    searchIndex.push({
      id: `ps:d:${dist.value}`,
      level: 'district',
      provCode: '18',
      provName: PREAH_SIHANOUK_PROVINCE_VALUE,
      isPreahSihanouk: true,
      primaryText: dist.label,
      enHint: dist.aliases?.[0] ?? '',
      breadcrumb: 'ខេត្តព្រះសីហនុ',
      province: PREAH_SIHANOUK_PROVINCE_VALUE,
      district: dist.value,
      commune: '',
      village: '',
      normPrimary: normalizeAddressText(`${dist.label} ${dist.value}`),
      normPrimaryEn: normalizeAddressText((dist.aliases ?? []).join(' ')),
      normFull: normalizeAddressText(distFull),
      normFullLoose: normalizeLoose(distFull),
    });

    for (const comm of dist.communes) {
      const commTerms = [comm.label, comm.value, ...(comm.aliases ?? [])].join(' ');
      const commFull = `${commTerms} ${distTerms} ${PREAH_SIHANOUK_PROVINCE_VALUE} ${sihanoukAliases}`;
      searchIndex.push({
        id: `ps:c:${dist.value}:${comm.value}`,
        level: 'commune',
        provCode: '18',
        provName: PREAH_SIHANOUK_PROVINCE_VALUE,
        isPreahSihanouk: true,
        primaryText: comm.label,
        enHint: comm.aliases?.[0] ?? '',
        breadcrumb: `${dist.label} • ខេត្តព្រះសីហនុ`,
        province: PREAH_SIHANOUK_PROVINCE_VALUE,
        district: dist.value,
        commune: comm.value,
        village: '',
        normPrimary: normalizeAddressText(`${comm.label} ${comm.value}`),
        normPrimaryEn: normalizeAddressText((comm.aliases ?? []).join(' ')),
        normFull: normalizeAddressText(commFull),
        normFullLoose: normalizeLoose(commFull),
      });

      for (const vill of comm.villages) {
        const villTerms = [vill.label, vill.value, ...(vill.aliases ?? [])].join(' ');
        const villFull = `${villTerms} ${commTerms} ${distTerms} ${PREAH_SIHANOUK_PROVINCE_VALUE} ${sihanoukAliases}`;
        searchIndex.push({
          id: `ps:v:${dist.value}:${comm.value}:${vill.value}`,
          level: 'village',
          provCode: '18',
          provName: PREAH_SIHANOUK_PROVINCE_VALUE,
          isPreahSihanouk: true,
          primaryText: vill.label,
          enHint: vill.aliases?.[0] ?? '',
          breadcrumb: `${comm.label} • ${dist.label} • ព្រះសីហនុ`,
          province: PREAH_SIHANOUK_PROVINCE_VALUE,
          district: dist.value,
          commune: comm.value,
          village: vill.value,
          normPrimary: normalizeAddressText(`${vill.label} ${vill.value}`),
          normPrimaryEn: normalizeAddressText((vill.aliases ?? []).join(' ')),
          normFull: normalizeAddressText(villFull),
          normFullLoose: normalizeLoose(villFull),
        });
      }
    }
  }

  // 3. Index the other 24 provinces from NCDD Cambodia Gazetteer
  for (const d of allDistricts) {
    const provCode = d.code.length === 3 ? `0${d.code[0]}` : d.code.slice(0, 2);
    if (provCode === '18') continue;
    const prov = provinceByCode.get(provCode);
    if (!prov) continue;
    const pAliases = (PROVINCE_ALIASES[provCode] ?? []).join(' ');
    const dFull = `${d.name} ${d.en_name} ${prov.name} ${prov.en_name} ${pAliases}`;
    searchIndex.push({
      id: `d:${d.code}`,
      level: 'district',
      provCode,
      provName: prov.name,
      isPreahSihanouk: false,
      primaryText: d.name,
      enHint: d.en_name,
      breadcrumb: prov.code === '12' ? 'រាជធានីភ្នំពេញ' : `ខេត្ត${prov.name}`,
      province: prov.name,
      district: d.name,
      commune: '',
      village: '',
      normPrimary: normalizeAddressText(d.name),
      normPrimaryEn: normalizeAddressText(d.en_name),
      normFull: normalizeAddressText(dFull),
      normFullLoose: normalizeLoose(dFull),
    });
  }

  for (const c of allCommunes) {
    const distCode = c.code.slice(0, c.code.length - 2);
    const dist = districtByCode.get(distCode);
    if (!dist) continue;
    const provCode = dist.code.length === 3 ? `0${dist.code[0]}` : dist.code.slice(0, 2);
    if (provCode === '18') continue;
    const prov = provinceByCode.get(provCode);
    if (!prov) continue;
    const pAliases = (PROVINCE_ALIASES[provCode] ?? []).join(' ');
    const cFull = `${c.name} ${c.en_name} ${dist.name} ${dist.en_name} ${prov.name} ${prov.en_name} ${pAliases}`;
    searchIndex.push({
      id: `c:${c.code}`,
      level: 'commune',
      provCode,
      provName: prov.name,
      isPreahSihanouk: false,
      primaryText: c.name,
      enHint: c.en_name,
      breadcrumb: `${dist.name} • ${prov.name}`,
      province: prov.name,
      district: dist.name,
      commune: c.name,
      village: '',
      normPrimary: normalizeAddressText(c.name),
      normPrimaryEn: normalizeAddressText(c.en_name),
      normFull: normalizeAddressText(cFull),
      normFullLoose: normalizeLoose(cFull),
    });
  }

  for (const v of allVillages) {
    const commCode = v.code.slice(0, v.code.length - 2);
    const comm = communeByCode.get(commCode);
    if (!comm) continue;
    const distCode = comm.code.slice(0, comm.code.length - 2);
    const dist = districtByCode.get(distCode);
    if (!dist) continue;
    const provCode = dist.code.length === 3 ? `0${dist.code[0]}` : dist.code.slice(0, 2);
    if (provCode === '18') continue;
    const prov = provinceByCode.get(provCode);
    if (!prov) continue;
    const pAliases = (PROVINCE_ALIASES[provCode] ?? []).join(' ');
    const storedVillage = toStoredVillageValue(v.name);
    const vFull = `${v.name} ${storedVillage} ${v.en_name} ${comm.name} ${comm.en_name} ${dist.name} ${dist.en_name} ${prov.name} ${prov.en_name} ${pAliases}`;
    searchIndex.push({
      id: `v:${v.code}`,
      level: 'village',
      provCode,
      provName: prov.name,
      isPreahSihanouk: false,
      primaryText: v.name,
      enHint: v.en_name,
      breadcrumb: `${comm.name} • ${dist.name} • ${prov.name}`,
      province: prov.name,
      district: dist.name,
      commune: comm.name,
      village: storedVillage,
      normPrimary: normalizeAddressText(`${v.name} ${storedVillage}`),
      normPrimaryEn: normalizeAddressText(v.en_name),
      normFull: normalizeAddressText(vFull),
      normFullLoose: normalizeLoose(vFull),
    });
  }

  cachedMaps = {
    provinces,
    provinceByCode,
    districtsByProv,
    communesByDist,
    villagesByComm,
    searchIndex,
  };
  return cachedMaps;
}

export function resolveProvince(provinceInput: string): Province | null {
  const { provinces } = getMaps();
  const norm = normalizeAddressText(provinceInput);
  if (!norm) {
    return provinces.find((p) => p.code === '18') ?? null;
  }
  const loose = normalizeLoose(provinceInput);
  for (const p of provinces) {
    if (
      normalizeAddressText(p.name) === norm ||
      normalizeAddressText(`ខេត្ត${p.name}`) === norm ||
      normalizeAddressText(`រាជធានី${p.name}`) === norm ||
      normalizeAddressText(p.en_name) === norm ||
      p.code === norm
    ) {
      return p;
    }
    const aliases = PROVINCE_ALIASES[p.code] ?? [];
    if (aliases.some((a) => normalizeLoose(a) === loose)) {
      return p;
    }
  }
  return null;
}

export function getProvinceChoices(query = ''): ProvinceChoice[] {
  const { provinces } = getMaps();
  const q = normalizeLoose(query);
  const filtered = q
    ? provinces.filter((p) => {
        const aliases = PROVINCE_ALIASES[p.code] ?? [];
        return [p.name, `ខេត្ត${p.name}`, p.en_name, ...aliases].some((term) =>
          normalizeLoose(term).includes(q)
        );
      })
    : provinces;

  const list = filtered.length > 0 ? filtered : provinces;
  return list.map((p) => ({
    code: p.code,
    value: p.name,
    label:
      p.code === '18'
        ? 'ខេត្តព្រះសីហនុ (Default)'
        : p.code === '12'
          ? 'រាជធានីភ្នំពេញ'
          : `ខេត្ត${p.name}`,
    enName: p.en_name,
  }));
}

export function getDistrictChoices(provinceInput: string, query = ''): DistrictChoice[] {
  const prov = resolveProvince(provinceInput);
  if (!prov) return [];
  const q = normalizeLoose(query);

  if (prov.code === '18') {
    const list = q
      ? PREAH_SIHANOUK_DISTRICTS.filter((d) =>
          [d.label, d.value, ...(d.aliases ?? [])].some((t) => normalizeLoose(t).includes(q))
        )
      : PREAH_SIHANOUK_DISTRICTS;
    return list.map((d, i) => ({
      code: `18-${i}`,
      value: d.value,
      label: d.label,
      enName: d.aliases?.[0] ?? '',
      communeCount: d.communes.length,
    }));
  }

  const { districtsByProv, communesByDist } = getMaps();
  const districts = districtsByProv.get(prov.code) ?? [];
  const list = q
    ? districts.filter((d) =>
        [d.name, d.en_name].some((t) => normalizeLoose(t).includes(q))
      )
    : districts;

  return list.map((d) => ({
    code: d.code,
    value: d.name,
    label: d.name,
    enName: d.en_name,
    communeCount: (communesByDist.get(d.code) ?? []).length,
  }));
}

export function getCommuneChoices(
  provinceInput: string,
  districtInput: string,
  query = ''
): CommuneChoice[] {
  const prov = resolveProvince(provinceInput);
  if (!prov) return [];
  const normDist = normalizeLoose(districtInput);
  const q = normalizeLoose(query);

  if (prov.code === '18') {
    const matchingDists = normDist
      ? PREAH_SIHANOUK_DISTRICTS.filter((d) =>
          [d.value, d.label, ...(d.aliases ?? [])].some((t) => {
            const nt = normalizeLoose(t);
            return nt === normDist || nt.includes(normDist);
          })
        )
      : PREAH_SIHANOUK_DISTRICTS;
    const sourceDists = matchingDists.length > 0 ? matchingDists : PREAH_SIHANOUK_DISTRICTS;
    const out: CommuneChoice[] = [];
    for (const d of sourceDists) {
      for (const c of d.communes) {
        if (
          !q ||
          [c.label, c.value, ...(c.aliases ?? [])].some((t) => normalizeLoose(t).includes(q))
        ) {
          out.push({
            code: `${d.value}:${c.value}`,
            value: c.value,
            label: c.label,
            enName: c.aliases?.[0] ?? '',
            districtValue: d.value,
            districtLabel: d.label,
            villageCount: c.villages.length,
          });
        }
      }
    }
    return out;
  }

  const { districtsByProv, communesByDist, villagesByComm } = getMaps();
  const provDists = districtsByProv.get(prov.code) ?? [];
  const matchingDists = normDist
    ? provDists.filter(
        (d) =>
          normalizeLoose(d.name) === normDist ||
          normalizeLoose(d.en_name) === normDist ||
          normalizeLoose(d.name).includes(normDist)
      )
    : provDists;
  const sourceDists = matchingDists.length > 0 ? matchingDists : provDists;

  const out: CommuneChoice[] = [];
  for (const d of sourceDists) {
    for (const c of communesByDist.get(d.code) ?? []) {
      if (!q || [c.name, c.en_name].some((t) => normalizeLoose(t).includes(q))) {
        out.push({
          code: c.code,
          value: c.name,
          label: c.name,
          enName: c.en_name,
          districtValue: d.name,
          districtLabel: d.name,
          villageCount: (villagesByComm.get(c.code) ?? []).length,
        });
      }
    }
  }
  return out;
}

export function getVillageChoices(
  provinceInput: string,
  districtInput: string,
  communeInput: string,
  query = ''
): VillageChoice[] {
  const prov = resolveProvince(provinceInput);
  if (!prov) return [];
  const normDist = normalizeLoose(districtInput);
  const normComm = normalizeLoose(communeInput);
  const q = normalizeLoose(query);

  if (prov.code === '18') {
    const dists = normDist
      ? PREAH_SIHANOUK_DISTRICTS.filter((d) =>
          [d.value, d.label, ...(d.aliases ?? [])].some((t) => {
            const nt = normalizeLoose(t);
            return nt === normDist || nt.includes(normDist);
          })
        )
      : PREAH_SIHANOUK_DISTRICTS;
    const effectiveDists = dists.length > 0 ? dists : PREAH_SIHANOUK_DISTRICTS;
    const out: VillageChoice[] = [];
    for (const d of effectiveDists) {
      const comms = normComm
        ? d.communes.filter((c) =>
            [c.value, c.label, ...(c.aliases ?? [])].some((t) => {
              const nt = normalizeLoose(t);
              return nt === normComm || nt.includes(normComm);
            })
          )
        : d.communes;
      for (const c of comms) {
        for (const v of c.villages) {
          if (
            !q ||
            [v.label, v.value, ...(v.aliases ?? []), c.label].some((t) =>
              normalizeLoose(t).includes(q)
            )
          ) {
            out.push({
              code: `${d.value}:${c.value}:${v.value}`,
              value: v.value,
              label: v.label,
              enName: v.aliases?.[0] ?? '',
              communeValue: c.value,
              communeLabel: c.label,
              districtValue: d.value,
              districtLabel: d.label,
            });
          }
        }
      }
    }
    return out;
  }

  const { districtsByProv, communesByDist, villagesByComm } = getMaps();
  const provDists = districtsByProv.get(prov.code) ?? [];
  const matchingDists = normDist
    ? provDists.filter(
        (d) =>
          normalizeLoose(d.name) === normDist ||
          normalizeLoose(d.en_name) === normDist ||
          normalizeLoose(d.name).includes(normDist)
      )
    : provDists;
  const effectiveDists = matchingDists.length > 0 ? matchingDists : provDists;

  const out: VillageChoice[] = [];
  for (const d of effectiveDists) {
    const distComms = communesByDist.get(d.code) ?? [];
    const matchingComms = normComm
      ? distComms.filter(
          (c) =>
            normalizeLoose(c.name) === normComm ||
            normalizeLoose(c.en_name) === normComm ||
            normalizeLoose(c.name).includes(normComm)
        )
      : distComms;
    for (const c of matchingComms) {
      for (const v of villagesByComm.get(c.code) ?? []) {
        const storedVal = toStoredVillageValue(v.name);
        if (
          !q ||
          [v.name, storedVal, v.en_name, c.name].some((t) => normalizeLoose(t).includes(q))
        ) {
          out.push({
            code: v.code,
            value: storedVal,
            label: v.name,
            enName: v.en_name,
            communeValue: c.name,
            communeLabel: c.name,
            districtValue: d.name,
            districtLabel: d.name,
          });
        }
      }
    }
  }
  return out;
}

export interface SearchCambodiaOptions {
  /** Restrict results to a specific province (name or code). Leave empty for all 25 provinces. */
  scopeProvince?: string;
  /** Boost results matching this province (defaults to Preah Sihanouk). */
  boostProvince?: string;
  limit?: number;
}

export function searchCambodiaAddresses(
  query: string,
  options: SearchCambodiaOptions = {}
): CambodiaAddressResult[] {
  const { searchIndex } = getMaps();
  const limit = options.limit ?? 24;
  const scopeProv = options.scopeProvince ? resolveProvince(options.scopeProvince) : null;
  const boostProv = resolveProvince(options.boostProvince ?? PREAH_SIHANOUK_PROVINCE_VALUE);
  const boostCode = boostProv?.code ?? '18';

  const normQ = normalizeAddressText(query);
  const looseQ = normalizeLoose(query);
  const tokens = looseQ ? looseQ.split(' ').filter(Boolean) : [];

  // When search input is empty, show helpful quick suggestions for Preah Sihanouk (default) or scoped province
  if (tokens.length === 0) {
    const targetCode = scopeProv?.code ?? boostCode;
    const quick = searchIndex
      .filter(
        (e) =>
          e.provCode === targetCode &&
          (e.level === 'commune' || e.level === 'district')
      )
      .slice(0, limit);
    return quick.map((e, i) => ({
      id: e.id,
      level: e.level,
      primaryText: e.primaryText,
      enHint: e.enHint,
      breadcrumb: e.breadcrumb,
      province: e.province,
      district: e.district,
      commune: e.commune,
      village: e.village,
      isPreahSihanouk: e.isPreahSihanouk,
      score: 100 - i,
    }));
  }

  const scored: CambodiaAddressResult[] = [];

  for (const entry of searchIndex) {
    if (scopeProv && entry.provCode !== scopeProv.code) continue;

    let allMatch = true;
    for (const token of tokens) {
      if (!entry.normFullLoose.includes(token)) {
        allMatch = false;
        break;
      }
    }
    if (!allMatch) continue;

    let score = 1;
    const pKh = entry.normPrimary;
    const pEn = entry.normPrimaryEn;
    const pLoose = normalizeLoose(entry.primaryText);

    if (pKh === normQ || pEn === normQ || pLoose === looseQ) {
      score += 45;
    } else if (
      pKh.startsWith(normQ) ||
      pEn.startsWith(normQ) ||
      pLoose.startsWith(looseQ)
    ) {
      score += 26;
    } else if (
      pKh.includes(normQ) ||
      pEn.includes(normQ) ||
      pLoose.includes(looseQ)
    ) {
      score += 12;
    }

    // Level weighting: provinces & districts rank high when user types their name directly
    if (entry.level === 'province') score += 24;
    else if (entry.level === 'district') score += 14;
    else if (entry.level === 'commune') score += 8;
    else score += tokens.length > 1 ? 10 : 4;

    // Prioritize Preah Sihanouk (default) / active province
    if (entry.provCode === boostCode) score += 7;
    else if (entry.isPreahSihanouk) score += 3;

    scored.push({
      id: entry.id,
      level: entry.level,
      primaryText: entry.primaryText,
      enHint: entry.enHint,
      breadcrumb: entry.breadcrumb,
      province: entry.province,
      district: entry.district,
      commune: entry.commune,
      village: entry.village,
      isPreahSihanouk: entry.isPreahSihanouk,
      score,
    });
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}
