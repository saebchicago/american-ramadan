// Reading paths: hand-picked groups of existing Field Guide records around one question.
// Each id was read and chosen by an editor. Nothing here adds a fact or a claim of impact;
// the records keep their own text and sources.
export const STORIES = {
  institutions: [
    "on-call-halal-kansas-city-hospital-meals-2020",
    "howard-university-ramadan-dining-hall-meals",
    "usc-suhoor-to-go-boxes-2022",
    "essex-county-jail-newark-ramadan-list-2021",
    "everglades-ci-miami-ramadan-suhoor-2022",
    "lincoln-mosque-date-boxes-prisons-2020",
    "bradford-hospital-fast-packs-2022",
    "edmonton-queen-elizabeth-high-prayer-room-2024",
    "london-ontario-louise-arbour-ramadan-club-2022",
  ],
  welcome: [
    "minnesota-deaf-iftar-wilder-foundation-2024",
    "johnson-county-islamic-center-first-night-iftar",
    "islamic-center-greater-miami-open-house-iftar",
    "gratosoglio-shared-iftar-milan",
    "anderkilla-shahi-jame-mosque-open-iftar-2001",
    "muscat-mosques-iftar-homeless-workers-2017",
    "prophets-mosque-deaf-ramadan-last-ten-nights",
    "sheikh-zayed-mosque-ramadan-2026-wheelchairs-accessible-parking",
    "ras-al-khaimah-emirati-home-iftar-non-muslims-2025",
  ],
  service: [
    "edinburgh-central-mosque-ramadan-health-fair-2002",
    "ferguson-muslim-run-covid-testing-ramadan-2020",
    "minnesota-mosques-vaccinate-before-ramadan-2021",
    "jefferson-barracks-memorial-day-barbecue-fasting-volunteers",
    "malaysia-ramadan-blood-donation-suite-2024",
  ],
  cooks: [
    "otsuka-mosque-iftar-meals-tokyo-2022",
    "darwin-sikh-food-van-friday-iftar",
    "sibu-bukit-assek-bubur-lambuk-gotong-royong",
    "banda-aceh-lemang-mosque-iftar-curries",
    "bazin-tajoura",
    "cape-town-nakhlistan-eid-pots",
    "herald-square-muslims-giving-back-ramadan-meals",
  ],
  surplus: [
    "helping-handzzz-leftover-iftar-dearborn",
    "east-london-mosque-surplus-iftar-shelters",
    "sepang-mysavefood-ramadan-bazaars-2026",
    "green-lane-masjid-plastic-free-ramadan-2019",
    "atlanta-zero-waste-iftars",
    "daar-ul-islam-ballwin-zero-waste-iftar-2023",
  ],
  alone: [
    "charlottetown-nightly-iftar-students",
    "tampa-saudi-students-cook-iftar-together",
    "melbourne-ill-fast-with-you-converts-iftar",
    "northern-virginia-makespace-convert-first-ramadan",
    "gippsland-weekly-community-iftar",
  ],
  dating: [
    "ibn-rushd-moon-sighting-disagreement-1180",
    "berkeley-moonsighting-lawrence-hall",
    "nuit-du-doute-grande-mosquee-paris",
    "fcna-calculation-decision-2006",
    "umm-al-qura-calendar-rule-2002",
    "icop-crescent-observations-1998",
    "hmnao-crescent-visibility-taunton",
  ],
  purpose: [
    "biruni-chronology-fasting-1000",
    "ghazali-mysteries-of-fasting-1100",
    "ibn-rushd-moon-sighting-disagreement-1180",
  ],
} as const satisfies Record<string, readonly string[]>;

export type StoryKey = keyof typeof STORIES;
export const STORY_KEYS = Object.keys(STORIES) as StoryKey[];
