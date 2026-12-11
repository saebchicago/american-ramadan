export type CardRamadanStartBasis =
  | "follow_saudi"
  | "local_sighting"
  | "national_authority"
  | "calculation"
  | "host_date";

type DataCredit = {
  name: string;
  url: string;
};

type LiveCountryConfig = {
  code: string;
  enabled: true;
  locale: string;
  prayerMethod: number;
  prayerMethodLabel: string;
  ramadanStartBasis: "national_or_host";
  addressVisibility: {
    publicVenue: {
      card: "full_address";
      shareImage: "full_address";
      linkPreview: "city_region_only";
      printHeader: "full_address";
      hostDashboard: "full_address";
    };
    privateHome: {
      card: "city_region_only";
      shareImage: "city_region_only";
      linkPreview: "city_region_only";
      printHeader: "city_region_only";
      hostDashboard: "host_only_full_address";
    };
  };
  dataCredits: readonly DataCredit[];
};

const ADDRESS_VISIBILITY: LiveCountryConfig["addressVisibility"] = {
  publicVenue: {
    card: "full_address",
    shareImage: "full_address",
    linkPreview: "city_region_only",
    printHeader: "full_address",
    hostDashboard: "full_address",
  },
  privateHome: {
    card: "city_region_only",
    shareImage: "city_region_only",
    linkPreview: "city_region_only",
    printHeader: "city_region_only",
    hostDashboard: "host_only_full_address",
  },
};

export const COUNTRIES: Record<"US" | "CA" | "GB" | "AU" | "NZ" | "IE", LiveCountryConfig> = {
  US: {
    code: "US",
    enabled: true,
    locale: "en-US",
    prayerMethod: 2,
    prayerMethodLabel: "ISNA",
    ramadanStartBasis: "national_or_host",
    addressVisibility: {
      publicVenue: {
        card: "full_address",
        shareImage: "full_address",
        linkPreview: "city_region_only",
        printHeader: "full_address",
        hostDashboard: "full_address",
      },
      privateHome: {
        card: "city_region_only",
        shareImage: "city_region_only",
        linkPreview: "city_region_only",
        printHeader: "city_region_only",
        hostDashboard: "host_only_full_address",
      },
    },
    dataCredits: [
      { name: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright" },
      { name: "Aladhan", url: "https://aladhan.com/prayer-times-api" },
      { name: "US Census Geocoder", url: "https://geocoding.geo.census.gov/" },
      {
        name: "US Census ZCTA Gazetteer",
        url: "https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html",
      },
      { name: "LaunchGood", url: "https://www.launchgood.com/" },
      {
        name: "National Register of Historic Places",
        url: "https://mapservices.nps.gov/arcgis/rest/services/cultural_resources/nrhp_locations/MapServer",
      },
      { name: "Wikidata", url: "https://www.wikidata.org/" },
      {
        name: "Wikipedia",
        url: "https://en.wikipedia.org/wiki/Wikipedia:Text_of_the_Creative_Commons_Attribution-ShareAlike_4.0_International_License",
      },
      {
        name: "USGS Geographic Names Information System",
        url: "https://prd-tnm.s3.amazonaws.com/index.html?prefix=StagedProducts/GeographicNames/",
      },
      { name: "HMdb.org", url: "https://www.hmdb.org/" },
    ],
  },
  CA: {
    code: "CA",
    enabled: true,
    locale: "en-CA",
    prayerMethod: 2,
    prayerMethodLabel: "ISNA",
    ramadanStartBasis: "national_or_host",
    addressVisibility: ADDRESS_VISIBILITY,
    dataCredits: [
      { name: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright" },
      { name: "Aladhan", url: "https://aladhan.com/prayer-times-api" },
      { name: "LaunchGood", url: "https://www.launchgood.com/" },
      { name: "Wikidata", url: "https://www.wikidata.org/" },
    ],
  },
  GB: {
    code: "GB",
    enabled: true,
    locale: "en-GB",
    prayerMethod: 15,
    prayerMethodLabel: "Moonsighting Committee Worldwide",
    ramadanStartBasis: "national_or_host",
    addressVisibility: ADDRESS_VISIBILITY,
    dataCredits: [
      { name: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright" },
      { name: "Aladhan", url: "https://aladhan.com/prayer-times-api" },
      { name: "LaunchGood", url: "https://www.launchgood.com/" },
      { name: "Wikidata", url: "https://www.wikidata.org/" },
    ],
  },
  AU: {
    code: "AU",
    enabled: true,
    locale: "en-AU",
    prayerMethod: 3,
    prayerMethodLabel: "Muslim World League",
    ramadanStartBasis: "national_or_host",
    addressVisibility: ADDRESS_VISIBILITY,
    dataCredits: [
      { name: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright" },
      { name: "Aladhan", url: "https://aladhan.com/prayer-times-api" },
      { name: "LaunchGood", url: "https://www.launchgood.com/" },
      { name: "Wikidata", url: "https://www.wikidata.org/" },
    ],
  },
  NZ: {
    code: "NZ",
    enabled: true,
    locale: "en-NZ",
    prayerMethod: 3,
    prayerMethodLabel: "Muslim World League",
    ramadanStartBasis: "national_or_host",
    addressVisibility: ADDRESS_VISIBILITY,
    dataCredits: [
      { name: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright" },
      { name: "Aladhan", url: "https://aladhan.com/prayer-times-api" },
      { name: "LaunchGood", url: "https://www.launchgood.com/" },
      { name: "Wikidata", url: "https://www.wikidata.org/" },
    ],
  },
  IE: {
    code: "IE",
    enabled: true,
    locale: "en-IE",
    prayerMethod: 3,
    prayerMethodLabel: "Muslim World League",
    ramadanStartBasis: "national_or_host",
    addressVisibility: ADDRESS_VISIBILITY,
    dataCredits: [
      { name: "OpenStreetMap", url: "https://www.openstreetmap.org/copyright" },
      { name: "Aladhan", url: "https://aladhan.com/prayer-times-api" },
      { name: "LaunchGood", url: "https://www.launchgood.com/" },
      { name: "Wikidata", url: "https://www.wikidata.org/" },
    ],
  },
};

export function getEnabledCountryConfig(countryCode: string): LiveCountryConfig | null {
  const normalized = countryCode.trim().toUpperCase();
  const country = COUNTRIES[normalized as keyof typeof COUNTRIES];
  return country?.enabled ? country : null;
}

export function defaultCardRamadanStartBasis(country: LiveCountryConfig): CardRamadanStartBasis {
  return country.ramadanStartBasis === "national_or_host" ? "national_authority" : "calculation";
}

export function resolveCardRamadanStartBasis(
  country: LiveCountryConfig,
  hostSetStartDate?: string | null,
  requestedBasis?: CardRamadanStartBasis,
): CardRamadanStartBasis {
  return requestedBasis ?? (hostSetStartDate ? "host_date" : defaultCardRamadanStartBasis(country));
}
