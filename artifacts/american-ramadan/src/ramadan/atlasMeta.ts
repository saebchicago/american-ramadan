// Country names and world regions used to group the Atlas. Codes are ISO 3166-1 alpha-2
// (XK for Kosovo). Region groupings are for browsing only and make no political claim.

export const ATLAS_REGIONS = [
  "Americas",
  "Europe",
  "Middle East and North Africa",
  "Sub-Saharan Africa",
  "Central and South Asia",
  "East and Southeast Asia",
  "Oceania",
] as const;

export type AtlasRegion = (typeof ATLAS_REGIONS)[number];

const A = "Americas";
const E = "Europe";
const M = "Middle East and North Africa";
const F = "Sub-Saharan Africa";
const S = "Central and South Asia";
const EA = "East and Southeast Asia";
const O = "Oceania";

export const COUNTRIES: Record<string, { name: string; region: AtlasRegion }> = {
  US: { name: "United States", region: A }, CA: { name: "Canada", region: A }, MX: { name: "Mexico", region: A },
  CU: { name: "Cuba", region: A }, JM: { name: "Jamaica", region: A }, TT: { name: "Trinidad and Tobago", region: A },
  PA: { name: "Panama", region: A }, CO: { name: "Colombia", region: A }, VE: { name: "Venezuela", region: A },
  GY: { name: "Guyana", region: A }, SR: { name: "Suriname", region: A }, BR: { name: "Brazil", region: A },
  AR: { name: "Argentina", region: A }, CL: { name: "Chile", region: A },
  GB: { name: "United Kingdom", region: E }, IE: { name: "Ireland", region: E }, FR: { name: "France", region: E },
  ES: { name: "Spain", region: E }, IT: { name: "Italy", region: E }, CH: { name: "Switzerland", region: E },
  AT: { name: "Austria", region: E }, DE: { name: "Germany", region: E }, NL: { name: "Netherlands", region: E },
  BE: { name: "Belgium", region: E }, DK: { name: "Denmark", region: E }, NO: { name: "Norway", region: E },
  SE: { name: "Sweden", region: E }, FI: { name: "Finland", region: E }, PL: { name: "Poland", region: E },
  LT: { name: "Lithuania", region: E }, RU: { name: "Russia", region: E }, BA: { name: "Bosnia and Herzegovina", region: E },
  XK: { name: "Kosovo", region: E }, AL: { name: "Albania", region: E }, MK: { name: "North Macedonia", region: E },
  BG: { name: "Bulgaria", region: E }, GR: { name: "Greece", region: E }, CY: { name: "Cyprus", region: E },
  AZ: { name: "Azerbaijan", region: E }, RO: { name: "Romania", region: E }, RS: { name: "Serbia", region: E },
  UA: { name: "Ukraine", region: E }, SK: { name: "Slovakia", region: E }, SI: { name: "Slovenia", region: E },
  TR: { name: "Turkey", region: M }, IL: { name: "Occupied Palestine", region: M }, MA: { name: "Morocco", region: M }, DZ: { name: "Algeria", region: M },
  TN: { name: "Tunisia", region: M }, LY: { name: "Libya", region: M }, EG: { name: "Egypt", region: M },
  MR: { name: "Mauritania", region: M }, SD: { name: "Sudan", region: M }, LB: { name: "Lebanon", region: M },
  SY: { name: "Syria", region: M }, JO: { name: "Jordan", region: M }, PS: { name: "Palestine", region: M },
  IQ: { name: "Iraq", region: M }, IR: { name: "Iran", region: M }, SA: { name: "Saudi Arabia", region: M },
  KW: { name: "Kuwait", region: M }, BH: { name: "Bahrain", region: M }, QA: { name: "Qatar", region: M },
  AE: { name: "United Arab Emirates", region: M }, OM: { name: "Oman", region: M }, YE: { name: "Yemen", region: M },
  SN: { name: "Senegal", region: F }, GM: { name: "The Gambia", region: F }, GN: { name: "Guinea", region: F },
  SL: { name: "Sierra Leone", region: F }, ML: { name: "Mali", region: F }, BF: { name: "Burkina Faso", region: F },
  CI: { name: "Cote d'Ivoire", region: F }, GH: { name: "Ghana", region: F }, NE: { name: "Niger", region: F },
  NG: { name: "Nigeria", region: F }, TD: { name: "Chad", region: F }, CM: { name: "Cameroon", region: F },
  ER: { name: "Eritrea", region: F }, ET: { name: "Ethiopia", region: F }, DJ: { name: "Djibouti", region: F },
  SO: { name: "Somalia", region: F }, KE: { name: "Kenya", region: F }, UG: { name: "Uganda", region: F },
  TZ: { name: "Tanzania", region: F }, KM: { name: "Comoros", region: F }, MZ: { name: "Mozambique", region: F },
  ZA: { name: "South Africa", region: F },
  KZ: { name: "Kazakhstan", region: S }, KG: { name: "Kyrgyzstan", region: S }, UZ: { name: "Uzbekistan", region: S },
  TJ: { name: "Tajikistan", region: S }, TM: { name: "Turkmenistan", region: S }, AF: { name: "Afghanistan", region: S },
  PK: { name: "Pakistan", region: S }, IN: { name: "India", region: S }, BD: { name: "Bangladesh", region: S },
  LK: { name: "Sri Lanka", region: S }, MV: { name: "Maldives", region: S },
  CN: { name: "China", region: EA }, KR: { name: "South Korea", region: EA }, JP: { name: "Japan", region: EA },
  MM: { name: "Myanmar", region: EA }, TH: { name: "Thailand", region: EA }, MY: { name: "Malaysia", region: EA },
  SG: { name: "Singapore", region: EA }, ID: { name: "Indonesia", region: EA }, BN: { name: "Brunei", region: EA },
  PH: { name: "Philippines", region: EA }, VN: { name: "Vietnam", region: EA }, KH: { name: "Cambodia", region: EA },
  HK: { name: "Hong Kong", region: EA }, TW: { name: "Taiwan", region: EA },
  AU: { name: "Australia", region: O }, NZ: { name: "New Zealand", region: O }, FJ: { name: "Fiji", region: O },
};

/** Jerusalem is grouped under its own name, without a country. */
export const JERUSALEM = { name: "Jerusalem", region: M as AtlasRegion };
