/**
 * Real Ramadan 2026 programs, taken from each organizer's public announcement.
 *
 * Rules for this file:
 * - Every record links to the page it came from (publicSourceUrl).
 * - Only fields the source states are filled. Unknown fields stay null, or an empty
 *   string for registrationType and costType, so the card shows "Not yet confirmed".
 * - Records are labeled Previous Ramadan in seed.ts: history, not current invitations.
 * - Public venues only. No private homes, no personal phone numbers.
 */

export const PUBLIC_RECORDS_HOST_SLUG = "ramadan-map-public-records";

export const RETIRED_SAMPLE_SLUGS = [
  "sample-cedar-bridge-open-neighbor-iftar",
  "sample-maple-creek-newcomer-iftar",
  "sample-oak-hollow-friday-dinner",
];

export type PublicRecord = {
  slug: string;
  gatheringType: string;
  title: string;
  hostOrganization: string;
  dateLocal: string;
  startTime: string;
  endTime: string | null;
  timezone: string;
  recurrenceOption: string;
  venueName: string;
  publicAddress: string;
  city: string;
  region: string;
  postalCode: string | null;
  whoIsWelcome: string[];
  registrationType: string;
  registrationUrl: string | null;
  costType: string;
  costNote: string | null;
  arrivalNote: string | null;
  childrenPolicy: string | null;
  parkingTransitNote: string | null;
  publicContactChannel: string | null;
  languages: string[];
  publicSourceUrl: string;
};

export const PREVIOUS_RAMADAN_2026: PublicRecord[] = [
  {
    slug: "2026-downtown-islamic-center-iftar",
    gatheringType: "community_iftar",
    title: "Iftar at DIC",
    hostOrganization: "Downtown Islamic Center",
    dateLocal: "2026-03-04",
    startTime: "17:00",
    endTime: "19:00",
    timezone: "America/Chicago",
    recurrenceOption: "none",
    venueName: "Downtown Islamic Center",
    publicAddress: "231 South State Street, #4, Chicago, IL 60604",
    city: "Chicago",
    region: "IL",
    postalCode: "60604",
    whoIsWelcome: [],
    registrationType: "required_link",
    registrationUrl: "https://www.eventbrite.com/e/iftar-at-dic-tickets-1981908021243",
    costType: "",
    costNote: null,
    arrivalNote:
      "Everyone registers ahead and brings a ticket; there are no walk-ins. Break your fast and pray Maghrib on the 2nd floor. Iftar is served in the basement. Check in and hand in your iftar coupon within 25 minutes after Maghrib begins.",
    childrenPolicy: null,
    parkingTransitNote: null,
    publicContactChannel: null,
    languages: [],
    publicSourceUrl: "https://www.eventbrite.com/e/iftar-at-dic-tickets-1981908021243",
  },
  {
    slug: "2026-ctu-interfaith-iftar-dinner",
    gatheringType: "civic_interfaith_open_iftar",
    title: "Interfaith Iftar Dinner: The Role of Faith in Times of Crisis",
    hostOrganization: "Catholic-Muslim Studies Program at Catholic Theological Union and the Niagara Foundation",
    dateLocal: "2026-03-01",
    startTime: "16:30",
    endTime: null,
    timezone: "America/Chicago",
    recurrenceOption: "none",
    venueName: "Catholic Theological Union, Room 210",
    publicAddress: "5416 S Cornell Ave, Chicago, IL",
    city: "Chicago",
    region: "IL",
    postalCode: null,
    whoIsWelcome: ["all_faiths"],
    registrationType: "",
    registrationUrl: null,
    costType: "",
    costNote: null,
    arrivalNote: "Doors open at 4:30 PM and the program starts at 4:45 PM: food, fellowship, and a panel discussion.",
    childrenPolicy: null,
    parkingTransitNote: "Free parking in the garage next to the front of the building.",
    publicContactChannel: "ccme@lstc.edu",
    languages: [],
    publicSourceUrl: "https://lstc.edu/event/interfaith-iftar-dinner-26/",
  },
  {
    slug: "2026-taleef-chicago-community-iftar",
    gatheringType: "community_dinner_class",
    title: "Cultivating Presence: Community Iftar",
    hostOrganization: "Ta'leef",
    dateLocal: "2026-03-07",
    startTime: "17:00",
    endTime: "22:00",
    timezone: "America/Chicago",
    recurrenceOption: "weekly",
    venueName: "Ta'leef Chicago",
    publicAddress: "1945 S. Halsted, Chicago, IL 60608",
    city: "Chicago",
    region: "IL",
    postalCode: "60608",
    whoIsWelcome: [],
    registrationType: "required_link",
    registrationUrl: "https://www.eventbrite.com/e/cultivating-presence-community-iftar-tickets-1983329355492",
    costType: "",
    costNote: null,
    arrivalNote: "Class and iftar each Saturday during Ramadan, pairing Ramadan practices with reflections on wellness.",
    childrenPolicy: null,
    parkingTransitNote: null,
    publicContactChannel: null,
    languages: [],
    publicSourceUrl: "https://www.eventbrite.com/e/cultivating-presence-community-iftar-tickets-1983329355492",
  },
  {
    slug: "2026-masjid-alsalam-interfaith-iftaar",
    gatheringType: "civic_interfaith_open_iftar",
    title: "Interfaith Iftaar Dinner",
    hostOrganization: "Masjid AlSalam",
    dateLocal: "2026-03-05",
    startTime: "17:00",
    endTime: "20:00",
    timezone: "America/Chicago",
    recurrenceOption: "none",
    venueName: "Masjid AlSalam Gym",
    publicAddress: "16700 Old Louetta Road, Spring, TX 77379",
    city: "Spring",
    region: "TX",
    postalCode: "77379",
    whoIsWelcome: ["all_faiths"],
    registrationType: "required_link",
    registrationUrl: "https://www.alsalammasjid.org/interfaith-iftaar-2026",
    costType: "",
    costNote: null,
    arrivalNote:
      "For non-Muslim guests, and community members who bring an invited non-Muslim guest, to learn about the faith and its traditions. RSVP through the masjid's form.",
    childrenPolicy: null,
    parkingTransitNote: null,
    publicContactChannel: null,
    languages: [],
    publicSourceUrl: "https://www.alsalammasjid.org/interfaith-iftaar-2026",
  },
  {
    slug: "2026-iccnc-ramadan-open-house-iftar",
    gatheringType: "civic_interfaith_open_iftar",
    title: "Annual Ramadan Open House and Iftar Sharing",
    hostOrganization: "ICCNC",
    dateLocal: "2026-02-28",
    startTime: "17:00",
    endTime: "19:30",
    timezone: "America/Los_Angeles",
    recurrenceOption: "none",
    venueName: "ICCNC",
    publicAddress: "1433 Madison Street, Oakland, CA 94612",
    city: "Oakland",
    region: "CA",
    postalCode: "94612",
    whoIsWelcome: ["all_faiths"],
    registrationType: "",
    registrationUrl: null,
    costType: "",
    costNote: null,
    arrivalNote: "Reflections with elected officials, faith leaders, and the wider community, then communal prayers and iftar.",
    childrenPolicy: null,
    parkingTransitNote: "Parking for participants at the Scottish Rite Center lot, 1558 Madison Street.",
    publicContactChannel: "info@iccnc.org",
    languages: [],
    publicSourceUrl: "https://iccnc.org/events/2024/04/annual-ramadan-open-house-and-iftar-sharing-am9nw-kcwh3-ex3f2",
  },
  {
    slug: "2026-laumc-iftar-break-fast-dinner",
    gatheringType: "civic_interfaith_open_iftar",
    title: "Iftar Break-Fast Dinner",
    hostOrganization: "Los Altos United Methodist Church and Pacifica Institute",
    dateLocal: "2026-03-01",
    startTime: "17:15",
    endTime: "19:30",
    timezone: "America/Los_Angeles",
    recurrenceOption: "none",
    venueName: "Creekside, Los Altos United Methodist Church",
    publicAddress: "655 Magdalena Ave, Los Altos, CA 94024",
    city: "Los Altos",
    region: "CA",
    postalCode: "94024",
    whoIsWelcome: ["all_faiths", "families"],
    registrationType: "required_link",
    registrationUrl: "https://laumc.org/iftar/",
    costType: "",
    costNote: null,
    arrivalNote: "Dinner with conversation around the table. RSVP so the hosts make enough food.",
    childrenPolicy: "children_welcome",
    parkingTransitNote: null,
    publicContactChannel: null,
    languages: [],
    publicSourceUrl: "https://laumc.org/iftar/",
  },
  {
    slug: "2026-ilm-umich-dearborn-iftar",
    gatheringType: "campus_iftar",
    title: "Ramadan Iftar 2026",
    hostOrganization: "Ilm",
    dateLocal: "2026-03-09",
    startTime: "18:30",
    endTime: "21:00",
    timezone: "America/Detroit",
    recurrenceOption: "none",
    venueName: "University of Michigan-Dearborn, RUC Kochoff Halls A and B",
    publicAddress: "4901 Evergreen Road, Dearborn, MI 48128",
    city: "Dearborn",
    region: "MI",
    postalCode: "48128",
    whoIsWelcome: [],
    registrationType: "required_link",
    registrationUrl: "https://www.eventbrite.com/e/ramadan-iftar-2026-tickets-1982908830691",
    costType: "suggested_donation",
    costNote: "Proceeds support a mental health wellness clinic.",
    arrivalNote: "Doors open at 6:00 PM. Food, community, and nasheeds.",
    childrenPolicy: null,
    parkingTransitNote: null,
    publicContactChannel: null,
    languages: [],
    publicSourceUrl: "https://www.eventbrite.com/e/ramadan-iftar-2026-tickets-1982908830691",
  },
];
