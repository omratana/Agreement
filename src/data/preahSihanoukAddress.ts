import { fromKhmerDigits } from '../utils/khmer';

export interface SihanoukVillageEntry {
  /** Display label in dropdowns, e.g. 'ភូមិ ១' or 'ភូមិ អូរត្រាវ' */
  label: string;
  /** Value written into AgreementData.village (printed after 'ភូមិ ') */
  value: string;
  aliases?: string[];
}

export interface SihanoukCommuneEntry {
  /** Display label in dropdowns, e.g. 'សង្កាត់លេខ១' or 'ឃុំវាលរេញ' */
  label: string;
  /** Value written into AgreementData.commune (printed after 'ឃុំ/សង្កាត់ ') */
  value: string;
  aliases?: string[];
  villages: SihanoukVillageEntry[];
}

export interface SihanoukDistrictEntry {
  /** Display & stored value in AgreementData.district, e.g. 'ក្រុងព្រះសីហនុ' or 'ព្រៃនប់' */
  label: string;
  value: string;
  aliases?: string[];
  communes: SihanoukCommuneEntry[];
}

export const PREAH_SIHANOUK_PROVINCE_VALUE = 'ព្រះសីហនុ';

export const PREAH_SIHANOUK_DISTRICTS: SihanoukDistrictEntry[] = [
  {
    label: 'ក្រុងព្រះសីហនុ',
    value: 'ក្រុងព្រះសីហនុ',
    aliases: ['krong preah sihanouk', 'sihanoukville', 'mittakpheap', 'ព្រះសីហនុ'],
    communes: [
      {
        label: 'សង្កាត់លេខ១',
        value: 'លេខ១',
        aliases: ['sangkat 1', 'sangkat muoy', 'សង្កាត់ ១', '1'],
        villages: [
          { label: 'ភូមិ ១', value: '១', aliases: ['phum 1', '1', 'ភូមិ១'] },
          { label: 'ភូមិ ២', value: '២', aliases: ['phum 2', '2', 'ភូមិ២'] },
          { label: 'ភូមិ ៣', value: '៣', aliases: ['phum 3', '3', 'ភូមិ៣'] },
        ],
      },
      {
        label: 'សង្កាត់លេខ២',
        value: 'លេខ២',
        aliases: ['sangkat 2', 'sangkat pir', 'សង្កាត់ ២', '2'],
        villages: [
          { label: 'ភូមិ ១', value: '១', aliases: ['phum 1', '1', 'ភូមិ១'] },
          { label: 'ភូមិ ២', value: '២', aliases: ['phum 2', '2', 'ភូមិ២'] },
          { label: 'ភូមិ ៣', value: '៣', aliases: ['phum 3', '3', 'ភូមិ៣'] },
        ],
      },
      {
        label: 'សង្កាត់លេខ៣',
        value: 'លេខ៣',
        aliases: ['sangkat 3', 'sangkat bei', 'សង្កាត់ ៣', '3'],
        villages: [
          { label: 'ភូមិ ១', value: '១', aliases: ['phum 1', '1', 'ភូមិ១'] },
          { label: 'ភូមិ ២', value: '២', aliases: ['phum 2', '2', 'ភូមិ២'] },
          { label: 'ភូមិ ៣', value: '៣', aliases: ['phum 3', '3', 'ភូមិ៣'] },
        ],
      },
      {
        label: 'សង្កាត់លេខ៤',
        value: 'លេខ៤',
        aliases: ['sangkat 4', 'sangkat buon', 'សង្កាត់ ៤', '4', 'otres'],
        villages: [
          { label: 'ភូមិ ១', value: '១', aliases: ['phum 1', '1', 'ភូមិ១'] },
          { label: 'ភូមិ ២', value: '២', aliases: ['phum 2', '2', 'ភូមិ២'] },
          { label: 'ភូមិ ៣', value: '៣', aliases: ['phum 3', '3', 'ភូមិ៣'] },
          { label: 'ភូមិ ៤', value: '៤', aliases: ['phum 4', '4', 'ភូមិ៤'] },
          { label: 'ភូមិ ៥', value: '៥', aliases: ['phum 5', '5', 'ភូមិ៥'] },
          { label: 'ភូមិ ៦', value: '៦', aliases: ['phum 6', '6', 'ភូមិ៦', 'otres'] },
        ],
      },
    ],
  },
  {
    label: 'ក្រុងកំពង់សោម',
    value: 'ក្រុងកំពង់សោម',
    aliases: ['kampong som', 'krong kampong som', 'កំពង់សោម'],
    communes: [
      {
        label: 'សង្កាត់រាម',
        value: 'រាម',
        aliases: ['ream', 'ឃុំរាម'],
        villages: [
          { label: 'ភូមិ អុង', value: 'អុង', aliases: ['ong'] },
          { label: 'ភូមិ រាម', value: 'រាម', aliases: ['ream'] },
          { label: 'ភូមិ ស្មាច់ដែង', value: 'ស្មាច់ដែង', aliases: ['smach daeng', 'smach deng'] },
          { label: 'ភូមិ ថ្មធំ', value: 'ថ្មធំ', aliases: ['thma thum', 'thmor thom'] },
        ],
      },
      {
        label: 'សង្កាត់បិតត្រាំង',
        value: 'បិតត្រាំង',
        aliases: ['bet trang', 'bit trang', 'ឃុំបិតត្រាំង'],
        villages: [
          { label: 'ភូមិ ចំណោតរាម', value: 'ចំណោតរាម', aliases: ['chamnaot ream'] },
          { label: 'ភូមិ គគីរ', value: 'គគីរ', aliases: ['kokir'] },
          { label: 'ភូមិ ពូធឿង', value: 'ពូធឿង', aliases: ['pu thoeung'] },
        ],
      },
      {
        label: 'សង្កាត់អូរឧកញ៉ាហេង',
        value: 'អូរឧកញ៉ាហេង',
        aliases: ['ou oknha heng', 'o oknha heng', 'ឃុំអូរឧកញ៉ាហេង'],
        villages: [
          { label: 'ភូមិ បត់គគីរ', value: 'បត់គគីរ', aliases: ['bat kokir'] },
          { label: 'ភូមិ អូរចំណារ', value: 'អូរចំណារ', aliases: ['ou chamnar'] },
          { label: 'ភូមិ អូរតាប៉ាង', value: 'អូរតាប៉ាង', aliases: ['ou ta pang'] },
          { label: 'ភូមិ អូរតាសេក', value: 'អូរតាសេក', aliases: ['ou ta sek'] },
          { label: 'ភូមិ អូរឧកញ៉ាហេង', value: 'អូរឧកញ៉ាហេង', aliases: ['ou oknha heng'] },
        ],
      },
      {
        label: 'សង្កាត់បឹងតាព្រហ្ម',
        value: 'បឹងតាព្រហ្ម',
        aliases: ['boeng ta prum', 'boeung ta prohm', 'ឃុំបឹងតាព្រហ្ម'],
        villages: [
          { label: 'ភូមិ បឹងជុំ', value: 'បឹងជុំ', aliases: ['boeng chum'] },
          { label: 'ភូមិ បឹងតាព្រហ្ម', value: 'បឹងតាព្រហ្ម', aliases: ['boeng ta prum'] },
          { label: 'ភូមិ បឹងតាស្រី', value: 'បឹងតាស្រី', aliases: ['boeng ta srei', 'បឹងតាសី'] },
          { label: 'ភូមិ ដូនលយ', value: 'ដូនលយ', aliases: ['doun loy'] },
          { label: 'ភូមិ ភ្នំតូច', value: 'ភ្នំតូច', aliases: ['phnum touch'] },
          { label: 'ភូមិ ទឹកចេញ', value: 'ទឹកចេញ', aliases: ['tuek chenh'] },
        ],
      },
      {
        label: 'សង្កាត់អូរជ្រៅ',
        value: 'អូរជ្រៅ',
        aliases: ['ou chrov', 'o chrov', 'ឃុំអូរជ្រៅ'],
        villages: [
          { label: 'ភូមិ កោះខ្យង', value: 'កោះខ្យង', aliases: ['kaoh khyang'] },
          { label: 'ភូមិ អូរជ្រៅ', value: 'អូរជ្រៅ', aliases: ['ou chrov'] },
          { label: 'ភូមិ ស្រែចាមក្រោម', value: 'ស្រែចាមក្រោម', aliases: ['srae cham kraom'] },
          { label: 'ភូមិ ស្រែចាមលើ', value: 'ស្រែចាមលើ', aliases: ['srae cham leu'] },
          { label: 'ភូមិ ស្រែក្នុង', value: 'ស្រែក្នុង', aliases: ['srae knong'] },
        ],
      },
    ],
  },
  {
    label: 'ស្រុកព្រៃនប់',
    value: 'ព្រៃនប់',
    aliases: ['prey nob', 'prey nop', 'srok prey nob'],
    communes: [
      {
        label: 'ឃុំព្រៃនប់',
        value: 'ព្រៃនប់',
        aliases: ['prey nob'],
        villages: [
          { label: 'ភូមិ បត់សិរមាន់', value: 'បត់សិរមាន់', aliases: ['bat ser moan'] },
          { label: 'ភូមិ ព្រៃនប់ទី១', value: 'ព្រៃនប់ទី១', aliases: ['prey nob 1'] },
          { label: 'ភូមិ ព្រៃនប់ទី២', value: 'ព្រៃនប់ទី២', aliases: ['prey nob 2'] },
          { label: 'ភូមិ ព្រៃនប់ទី៣', value: 'ព្រៃនប់ទី៣', aliases: ['prey nob 3'] },
          { label: 'ភូមិ បែកក្រង់', value: 'បែកក្រង់', aliases: ['baek krang'] },
        ],
      },
      {
        label: 'ឃុំវាលរេញ',
        value: 'វាលរេញ',
        aliases: ['veal renh', 'veal rinh'],
        villages: [
          { label: 'ភូមិ បឹងវែង', value: 'បឹងវែង', aliases: ['boeng veaeng'] },
          { label: 'ភូមិ វាលមាស', value: 'វាលមាស', aliases: ['veal meas'] },
          { label: 'ភូមិ វាលធំ', value: 'វាលធំ', aliases: ['veal thum'] },
        ],
      },
      {
        label: 'ឃុំអណ្តូងថ្ម',
        value: 'អណ្តូងថ្ម',
        aliases: ['andoung thma', 'andong thmor'],
        villages: [
          { label: 'ភូមិ អណ្តូងថ្ម', value: 'អណ្តូងថ្ម', aliases: ['andoung thma'] },
          { label: 'ភូមិ បន្ទាយប្រីយ៍', value: 'បន្ទាយប្រីយ៍', aliases: ['banteay prei'] },
          { label: 'ភូមិ អូរត្រាវ', value: 'អូរត្រាវ', aliases: ['ou trav'] },
          { label: 'ភូមិ ត្រពាំងស្អុយទី១', value: 'ត្រពាំងស្អុយទី១', aliases: ['trapeang saoy 1'] },
          { label: 'ភូមិ ត្រពាំងស្អុយទី២', value: 'ត្រពាំងស្អុយទី២', aliases: ['trapeang saoy 2'] },
        ],
      },
      {
        label: 'ឃុំជើងគោ',
        value: 'ជើងគោ',
        aliases: ['cheung kou'],
        villages: [
          { label: 'ភូមិ ចំការកៅស៊ូ', value: 'ចំការកៅស៊ូ', aliases: ['chamkar kaosu'] },
          { label: 'ភូមិ ជើងគោ', value: 'ជើងគោ', aliases: ['cheung kou'] },
          { label: 'ភូមិ ត្រពាំងគា', value: 'ត្រពាំងគា', aliases: ['trapeang kea'] },
          { label: 'ភូមិ ព្រែកក្រាញ់', value: 'ព្រែកក្រាញ់', aliases: ['preaek kranh'] },
          { label: 'ភូមិ ត្រពាំងមូល', value: 'ត្រពាំងមូល', aliases: ['trapeang mul'] },
          { label: 'ភូមិ កោះខ្យង', value: 'កោះខ្យង', aliases: ['kaoh khyang'] },
        ],
      },
      {
        label: 'ឃុំសាមគ្គី',
        value: 'សាមគ្គី',
        aliases: ['sameakki', 'samaki'],
        villages: [
          { label: 'ភូមិ តាអោងធំ', value: 'តាអោងធំ', aliases: ['ta aong thum'] },
          { label: 'ភូមិ បឹងរាំង', value: 'បឹងរាំង', aliases: ['boeng reang'] },
          { label: 'ភូមិ ព្រែកក្រាញ់', value: 'ព្រែកក្រាញ់', aliases: ['preaek kranh'] },
        ],
      },
      {
        label: 'ឃុំសំរុង',
        value: 'សំរុង',
        aliases: ['samrong', 'សំរោង', 'សំរ៉ុង'],
        villages: [
          { label: 'ភូមិ ចុងអូរ', value: 'ចុងអូរ', aliases: ['chong ou'] },
          { label: 'ភូមិ សំរុងកណ្ដាល', value: 'សំរុងកណ្ដាល', aliases: ['samrong kandal'] },
          { label: 'ភូមិ សំរុងក្រោម', value: 'សំរុងក្រោម', aliases: ['samrong kraom'] },
          { label: 'ភូមិ សំរុងលើ', value: 'សំរុងលើ', aliases: ['samrong leu'] },
          { label: 'ភូមិ អូត្រជាក់ចិត្ត', value: 'អូត្រជាក់ចិត្ត', aliases: ['ou tracheak chet'] },
        ],
      },
      {
        label: 'ឃុំទឹកល្អក់',
        value: 'ទឹកល្អក់',
        aliases: ['tuek lak', 'teuk laak'],
        villages: [
          { label: 'ភូមិ ទួល', value: 'ទួល', aliases: ['tuol'] },
          { label: 'ភូមិ ព្រែកផ្អាវ', value: 'ព្រែកផ្អាវ', aliases: ['preaek phaav'] },
          { label: 'ភូមិ កំពង់ស្មាច់តូច', value: 'កំពង់ស្មាច់តូច', aliases: ['kampong smach touch'] },
          { label: 'ភូមិ ជ្រលង', value: 'ជ្រលង', aliases: ['chrolong'] },
        ],
      },
      {
        label: 'ឃុំទឹកថ្លា',
        value: 'ទឹកថ្លា',
        aliases: ['tuek thla', 'teuk thla'],
        villages: [
          { label: 'ភូមិ ព្រែកប្រស់', value: 'ព្រែកប្រស់', aliases: ['preaek pras'] },
          { label: 'ភូមិ ព្រែកទាល់', value: 'ព្រែកទាល់', aliases: ['preaek toal'] },
          { label: 'ភូមិ ព្រែកសង្កែ', value: 'ព្រែកសង្កែ', aliases: ['preaek sangkae'] },
          { label: 'ភូមិ កំពង់ចិន', value: 'កំពង់ចិន', aliases: ['kampong chen'] },
        ],
      },
      {
        label: 'ឃុំទួលទទឹង',
        value: 'ទួលទទឹង',
        aliases: ['tuol totueng', 'tuol toteung'],
        villages: [
          { label: 'ភូមិ ទួលទទឹងទី១', value: 'ទួលទទឹងទី១', aliases: ['tuol totueng 1'] },
          { label: 'ភូមិ ទួលទទឹងទី២', value: 'ទួលទទឹងទី២', aliases: ['tuol totueng 2'] },
          { label: 'ភូមិ ទួលទទឹងទី៣', value: 'ទួលទទឹងទី៣', aliases: ['tuol totueng 3'] },
          { label: 'ភូមិ អំពូខ្មៅ', value: 'អំពូខ្មៅ', aliases: ['ampu khmau'] },
        ],
      },
      {
        label: 'ឃុំតានៃ',
        value: 'តានៃ',
        aliases: ['ta ney', 'taney'],
        villages: [
          { label: 'ភូមិ តាពៅ', value: 'តាពៅ', aliases: ['ta pov'] },
          { label: 'ភូមិ តានៃ', value: 'តានៃ', aliases: ['ta ney'] },
          { label: 'ភូមិ មនោរម្យ', value: 'មនោរម្យ', aliases: ['monourom'] },
          { label: 'ភូមិ ស្វាយ', value: 'ស្វាយ', aliases: ['svay'] },
          { label: 'ភូមិ អន្លង់ក្រពើ', value: 'អន្លង់ក្រពើ', aliases: ['anlong krapeu'] },
        ],
      },
    ],
  },
  {
    label: 'ស្រុកស្ទឹងហាវ',
    value: 'ស្ទឹងហាវ',
    aliases: ['stueng hav', 'steung hav', 'stung hav'],
    communes: [
      {
        label: 'ឃុំកំពេញ',
        value: 'កំពេញ',
        aliases: ['kampenh'],
        villages: [
          { label: 'ភូមិ ១', value: '១', aliases: ['1', 'ភូមិ១'] },
          { label: 'ភូមិ ៦២', value: '៦២', aliases: ['62', 'ភូមិ៦២'] },
        ],
      },
      {
        label: 'ឃុំអូរត្រេះ',
        value: 'អូរត្រេះ',
        aliases: ['ou treh', 'o tres'],
        villages: [
          { label: 'ភូមិ ១', value: '១', aliases: ['1', 'ភូមិ១'] },
          { label: 'ភូមិ ២', value: '២', aliases: ['2', 'ភូមិ២'] },
          { label: 'ភូមិ ៣', value: '៣', aliases: ['3', 'ភូមិ៣'] },
          { label: 'ភូមិ ៤', value: '៤', aliases: ['4', 'ភូមិ៤'] },
        ],
      },
      {
        label: 'ឃុំទំនប់រលក',
        value: 'ទំនប់រលក',
        aliases: ['tumnob rolok', 'tomnob rolok'],
        villages: [
          { label: 'ភូមិ ១', value: '១', aliases: ['1', 'ភូមិ១'] },
          { label: 'ភូមិ ២', value: '២', aliases: ['2', 'ភូមិ២'] },
          { label: 'ភូមិ ៣', value: '៣', aliases: ['3', 'ភូមិ៣'] },
          { label: 'ភូមិ ៤', value: '៤', aliases: ['4', 'ភូមិ៤'] },
          { label: 'ភូមិ សម្តេចតា', value: 'សម្តេចតា', aliases: ['samdech ta'] },
        ],
      },
      {
        label: 'ឃុំកែវផុស',
        value: 'កែវផុស',
        aliases: ['kaev phos', 'keo phos'],
        villages: [
          { label: 'ភូមិ កែវផុស', value: 'កែវផុស', aliases: ['kaev phos'] },
          { label: 'ភូមិ ឫទ្ធី១', value: 'ឫទ្ធី១', aliases: ['rithi 1', 'ឫទ្ធី ១'] },
          { label: 'ភូមិ ឫទ្ធី២', value: 'ឫទ្ធី២', aliases: ['rithi 2', 'ឫទ្ធី ២'] },
        ],
      },
    ],
  },
  {
    label: 'ស្រុកកំពង់សីលា',
    value: 'កំពង់សីលា',
    aliases: ['kampong seila', 'kompong seila'],
    communes: [
      {
        label: 'ឃុំកំពង់សីលា',
        value: 'កំពង់សីលា',
        aliases: ['kampong seila'],
        villages: [
          { label: 'ភូមិ ចាំស្រី', value: 'ចាំស្រី', aliases: ['cham srei'] },
          { label: 'ភូមិ ក្រាំងអាត់', value: 'ក្រាំងអាត់', aliases: ['krang at'] },
          { label: 'ភូមិ ថ្មី', value: 'ថ្មី', aliases: ['thmei'] },
          { label: 'ភូមិ វាល', value: 'វាល', aliases: ['veal'] },
        ],
      },
      {
        label: 'ឃុំចំការហ្លួង',
        value: 'ចំការហ្លួង',
        aliases: ['chamkar luong'],
        villages: [
          { label: 'ភូមិ ចំការហ្លួង', value: 'ចំការហ្លួង', aliases: ['chamkar luong'] },
          { label: 'ភូមិ បឹងត្រាច', value: 'បឹងត្រាច', aliases: ['boeng trach'] },
          { label: 'ភូមិ សម្តេចតា', value: 'សម្តេចតា', aliases: ['samdech ta'] },
        ],
      },
      {
        label: 'ឃុំអូរបាក់រទេះ',
        value: 'អូរបាក់រទេះ',
        aliases: ['ou bak roteh'],
        villages: [
          { label: 'ភូមិ ព្រៃប្រសិទ្ធ', value: 'ព្រៃប្រសិទ្ធ', aliases: ['prey praseth'] },
          { label: 'ភូមិ ស្ទឹងច្រាល', value: 'ស្ទឹងច្រាល', aliases: ['stueng chral'] },
          { label: 'ភូមិ ស្ទឹងសំរោង', value: 'ស្ទឹងសំរោង', aliases: ['stueng samrong'] },
        ],
      },
      {
        label: 'ឃុំស្ទឹងឆាយ',
        value: 'ស្ទឹងឆាយ',
        aliases: ['stueng chhay'],
        villages: [
          { label: 'ភូមិ គីរីវន្ត', value: 'គីរីវន្ត', aliases: ['kiri von'] },
          { label: 'ភូមិ អូរតាហយ', value: 'អូរតាហយ', aliases: ['ou ta hoy'] },
          { label: 'ភូមិ ស្ទឹងឆាយជើង', value: 'ស្ទឹងឆាយជើង', aliases: ['stueng chhay cheung'] },
          { label: 'ភូមិ ស្ទឹងឆាយត្បូង', value: 'ស្ទឹងឆាយត្បូង', aliases: ['stueng chhay tboung'] },
        ],
      },
    ],
  },
  {
    label: 'ក្រុងកោះរ៉ុង',
    value: 'ក្រុងកោះរ៉ុង',
    aliases: ['koh rong', 'kaoh rung', 'កោះរ៉ុង'],
    communes: [
      {
        label: 'សង្កាត់កោះរ៉ុង',
        value: 'កោះរ៉ុង',
        aliases: ['koh rong', 'kaoh rung'],
        villages: [
          { label: 'ភូមិ ដើមថ្កូវ', value: 'ដើមថ្កូវ', aliases: ['daeum thkov'] },
          { label: 'ភូមិ ព្រែកស្វាយ', value: 'ព្រែកស្វាយ', aliases: ['preaek svay'] },
          { label: 'ភូមិ សុខសាន្ត', value: 'សុខសាន្ត', aliases: ['sok san'] },
        ],
      },
      {
        label: 'សង្កាត់កោះរ៉ុងសន្លឹម',
        value: 'កោះរ៉ុងសន្លឹម',
        aliases: ['koh rong sanloem'],
        villages: [
          { label: 'ភូមិ កោះរ៉ុងសន្លឹម', value: 'កោះរ៉ុងសន្លឹម', aliases: ['koh rong sanloem'] },
          { label: 'ភូមិ កោះតូច', value: 'កោះតូច', aliases: ['kaoh touch', 'koh touch'] },
        ],
      },
    ],
  },
];

export interface SihanoukSearchResult {
  id: string;
  level: 'district' | 'commune' | 'village';
  primaryText: string;
  breadcrumb: string;
  province: string;
  district: string;
  commune: string;
  village: string;
  score: number;
}

function normalizeQuery(text: string): string {
  return fromKhmerDigits(text)
    .toLowerCase()
    .replace(/[\u200b-\u200d]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isPreahSihanoukProvince(province: string): boolean {
  const norm = normalizeQuery(province);
  return norm === '' || norm === 'ព្រះសីហនុ' || norm === 'ខេត្តព្រះសីហនុ' || norm === 'preah sihanouk' || norm === 'sihanoukville';
}

function scoreMatch(queryTokens: string[], fields: string[]): number {
  const haystacks = fields.map(normalizeQuery);
  const combined = haystacks.join(' ');
  for (const token of queryTokens) {
    if (!combined.includes(token)) return 0;
  }
  let score = 1;
  const primary = haystacks[0] ?? '';
  const fullQuery = queryTokens.join(' ');
  if (primary === fullQuery) score += 10;
  else if (primary.startsWith(fullQuery)) score += 6;
  else if (primary.includes(fullQuery)) score += 3;
  return score;
}

export function searchPreahSihanoukAddresses(
  query: string,
  limit = 16
): SihanoukSearchResult[] {
  const normQ = normalizeQuery(query);
  const tokens = normQ ? normQ.split(' ').filter(Boolean) : [];
  const results: SihanoukSearchResult[] = [];

  for (const dist of PREAH_SIHANOUK_DISTRICTS) {
    const distTerms = [dist.label, dist.value, ...(dist.aliases ?? [])];

    if (tokens.length > 0) {
      const distScore = scoreMatch(tokens, distTerms);
      if (distScore > 0) {
        results.push({
          id: `d:${dist.value}`,
          level: 'district',
          primaryText: dist.label,
          breadcrumb: `ខេត្តព្រះសីហនុ`,
          province: PREAH_SIHANOUK_PROVINCE_VALUE,
          district: dist.value,
          commune: '',
          village: '',
          score: distScore + 1,
        });
      }
    }

    for (const comm of dist.communes) {
      const commTerms = [comm.label, comm.value, ...(comm.aliases ?? []), ...distTerms];
      if (tokens.length > 0) {
        const commScore = scoreMatch(tokens, [comm.label, comm.value, ...(comm.aliases ?? []), dist.label, dist.value]);
        if (commScore > 0) {
          results.push({
            id: `c:${dist.value}:${comm.value}`,
            level: 'commune',
            primaryText: comm.label,
            breadcrumb: `${dist.label} • ខេត្តព្រះសីហនុ`,
            province: PREAH_SIHANOUK_PROVINCE_VALUE,
            district: dist.value,
            commune: comm.value,
            village: '',
            score: commScore + 2,
          });
        }
      }

      for (const vill of comm.villages) {
        const villTerms = [
          vill.label,
          vill.value,
          ...(vill.aliases ?? []),
          comm.label,
          comm.value,
          ...(comm.aliases ?? []),
          ...distTerms,
        ];
        const vScore = tokens.length === 0 ? 1 : scoreMatch(tokens, villTerms);
        if (vScore > 0) {
          results.push({
            id: `v:${dist.value}:${comm.value}:${vill.value}`,
            level: 'village',
            primaryText: vill.label,
            breadcrumb: `${comm.label} • ${dist.label}`,
            province: PREAH_SIHANOUK_PROVINCE_VALUE,
            district: dist.value,
            commune: comm.value,
            village: vill.value,
            score: vScore + 3,
          });
        }
      }
    }
  }

  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function getDistrictOptionsForProvince(province: string, query = ''): SihanoukDistrictEntry[] {
  if (!isPreahSihanoukProvince(province)) return [];
  const q = normalizeQuery(query);
  if (!q) return PREAH_SIHANOUK_DISTRICTS;
  return PREAH_SIHANOUK_DISTRICTS.filter((d) =>
    [d.label, d.value, ...(d.aliases ?? [])].some((t) => normalizeQuery(t).includes(q))
  );
}

export function getCommuneOptionsForDistrict(
  province: string,
  district: string,
  query = ''
): Array<SihanoukCommuneEntry & { districtValue: string; districtLabel: string }> {
  if (!isPreahSihanoukProvince(province)) return [];
  const normDist = normalizeQuery(district);
  const matchingDistricts = normDist
    ? PREAH_SIHANOUK_DISTRICTS.filter(
        (d) =>
          normalizeQuery(d.value) === normDist ||
          normalizeQuery(d.label) === normDist ||
          normalizeQuery(d.label).includes(normDist)
      )
    : PREAH_SIHANOUK_DISTRICTS;

  const sourceDistricts = matchingDistricts.length > 0 ? matchingDistricts : PREAH_SIHANOUK_DISTRICTS;
  const q = normalizeQuery(query);

  const items: Array<SihanoukCommuneEntry & { districtValue: string; districtLabel: string }> = [];
  for (const d of sourceDistricts) {
    for (const c of d.communes) {
      if (
        !q ||
        [c.label, c.value, ...(c.aliases ?? [])].some((t) => normalizeQuery(t).includes(q))
      ) {
        items.push({ ...c, districtValue: d.value, districtLabel: d.label });
      }
    }
  }
  return items;
}

export function getVillageOptionsForCommune(
  province: string,
  district: string,
  commune: string,
  query = ''
): Array<
  SihanoukVillageEntry & {
    communeValue: string;
    communeLabel: string;
    districtValue: string;
    districtLabel: string;
  }
> {
  if (!isPreahSihanoukProvince(province)) return [];
  const normDist = normalizeQuery(district);
  const normComm = normalizeQuery(commune);

  const distList = normDist
    ? PREAH_SIHANOUK_DISTRICTS.filter(
        (d) =>
          normalizeQuery(d.value) === normDist ||
          normalizeQuery(d.label) === normDist ||
          normalizeQuery(d.label).includes(normDist)
      )
    : PREAH_SIHANOUK_DISTRICTS;
  const effectiveDists = distList.length > 0 ? distList : PREAH_SIHANOUK_DISTRICTS;

  const q = normalizeQuery(query);
  const items: Array<
    SihanoukVillageEntry & {
      communeValue: string;
      communeLabel: string;
      districtValue: string;
      districtLabel: string;
    }
  > = [];

  for (const d of effectiveDists) {
    const commList = normComm
      ? d.communes.filter(
          (c) =>
            normalizeQuery(c.value) === normComm ||
            normalizeQuery(c.label) === normComm ||
            normalizeQuery(c.label).includes(normComm)
        )
      : d.communes;

    for (const c of commList) {
      for (const v of c.villages) {
        if (
          !q ||
          [v.label, v.value, ...(v.aliases ?? []), c.label].some((t) =>
            normalizeQuery(t).includes(q)
          )
        ) {
          items.push({
            ...v,
            communeValue: c.value,
            communeLabel: c.label,
            districtValue: d.value,
            districtLabel: d.label,
          });
        }
      }
    }
  }

  return items;
}
