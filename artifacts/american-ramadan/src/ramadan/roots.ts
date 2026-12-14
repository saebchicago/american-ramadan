// Roots of the fast: how fasting appears in the Abrahamic traditions, each in that
// tradition's own words. Rules: every entry cites its text and a page that was opened
// and states the claim; contested history is left out rather than asserted.

export type RootEntry = {
  id: string;
  tradition: "Judaism" | "Christianity" | "Islam" | "Shared";
  era: string;
  line: string;
  depth: string;
  primaryRef: string;
  sourceUrl: string;
  sourceTitle: string;
  /** Extra links, each placed beside the claim it supports. */
  links?: { label: string; url: string; note?: string }[];
  /** Optional short heading shown before the line. */
  title?: string;
  /** Editorial note, not scripture or sourced history. Rendered in a distinct style. */
  application?: string;
};

const NRSVUE = (q: string) => `https://www.biblegateway.com/passage/?search=${encodeURIComponent(q)}&version=NRSVUE`;
const JE = "https://www.jewishencyclopedia.com/articles/6033-fasting-and-fast-days";

export const ROOTS: RootEntry[] = [
  {
    id: "moses-forty-days",
    tradition: "Judaism",
    era: "Torah",
    line: "Exodus says Moses spent forty days and nights with God on the mountain, eating no bread and drinking no water.",
    depth: "The fast comes as the covenant is renewed and the words are written on the second tablets. The number forty returns in the Gospel account of Jesus' fast.",
    primaryRef: "Exodus 34:28",
    sourceUrl: NRSVUE("Exodus 34:28"),
    sourceTitle: "Exodus 34:28 (NRSVUE, Bible Gateway)",
  },
  {
    id: "yom-kippur",
    tradition: "Judaism",
    era: "Torah",
    line: "The Day of Atonement, Yom Kippur, is the one fast day set by the law of Moses.",
    depth: "Leviticus 16:29 commands self-denial on the tenth day of the seventh month. Yom Kippur and the Ninth of Av run from evening to evening. The minor fasts begin at dawn and end at nightfall.",
    primaryRef: "Leviticus 16:29",
    sourceUrl: JE,
    sourceTitle: "Fasting and Fast-Days (Jewish Encyclopedia)",
  },
  {
    id: "communal-fasts",
    tradition: "Judaism",
    era: "Prophets",
    line: "The prophets describe whole communities fasting together, from Nineveh in Jonah to Joel's call to consecrate a fast.",
    depth: "In Jonah, the people of Nineveh proclaim a fast and put on sackcloth, great and small, and God relents. Joel calls the people to return with fasting and to rend their hearts, not their clothing.",
    primaryRef: "Jonah 3:5-10; Joel 2:12-15",
    sourceUrl: NRSVUE("Jonah 3:5-10; Joel 2:12-15"),
    sourceTitle: "Jonah 3 and Joel 2 (NRSVUE, Bible Gateway)",
  },
  {
    id: "esther-fast",
    tradition: "Judaism",
    era: "Book of Esther",
    line: "In the biblical account, Esther asks the Jews of Susa to fast three days, night and day, before she goes to the king.",
    depth: "That three-day fast is the story told in Esther 4:16. The contemporary Fast of Esther, observed before Purim, is a single day, from dawn to nightfall.",
    primaryRef: "Esther 4:16",
    sourceUrl: NRSVUE("Esther 4:16"),
    sourceTitle: "Esther 4:16 (NRSVUE, Bible Gateway)",
  },
  {
    id: "ninth-of-av",
    tradition: "Judaism",
    era: "After the Temples",
    line: "The Ninth of Av became a fast of mourning for the destruction of the First and Second Temples.",
    depth: "Zechariah 8:19 already speaks of fasts in the fourth, fifth, seventh and tenth months. Like Yom Kippur, the Ninth of Av runs from evening to evening.",
    primaryRef: "Zechariah 8:19",
    sourceUrl: JE,
    sourceTitle: "Fasting and Fast-Days (Jewish Encyclopedia)",
  },
  {
    id: "jesus-forty-days",
    tradition: "Christianity",
    era: "1st century",
    line: "The Gospel of Matthew says Jesus fasted forty days and forty nights in the wilderness.",
    depth: "Matthew places the fast after Jesus' baptism and before his public ministry. Many Western Christian traditions observe Lent as a season of prayer, fasting and preparation for Easter; practices vary.",
    primaryRef: "Matthew 4:1-2",
    sourceUrl: NRSVUE("Matthew 4:1-2"),
    sourceTitle: "Matthew 4:1-2 (NRSVUE, Bible Gateway)",
  },
  {
    id: "didache-fast-days",
    tradition: "Christianity",
    era: "Early church",
    line: "The Didache, an early Christian manual, tells believers to fast on Wednesdays and Fridays.",
    depth: "It sets these days apart from the Monday and Thursday fasts of others in its time.",
    primaryRef: "Didache 8",
    sourceUrl: "https://www.newadvent.org/fathers/0714.htm",
    sourceTitle: "The Didache (New Advent)",
  },
  {
    id: "lent",
    tradition: "Christianity",
    era: "325 CE onward",
    line: "By 325 the Council of Nicaea could schedule synods \"before Lent,\" a season of preparation before Easter.",
    depth: "Many Western Christian traditions observe Lent as a season of prayer, fasting and preparation for Easter; practices vary. Western Lent begins on Ash Wednesday; Eastern Great Lent begins on the Monday of the seventh week before Easter.",
    primaryRef: "Council of Nicaea, Canon 5",
    sourceUrl: "https://www.britannica.com/topic/Lent",
    sourceTitle: "Lent (Encyclopaedia Britannica)",
  },
  {
    id: "quraysh-ashura",
    tradition: "Islam",
    era: "Before Islam",
    line: "Aisha reports that the Quraysh of Mecca fasted on Ashura before Islam, and that the Prophet fasted it too.",
    depth: "The report places a fast day in Mecca before the Qur'an commanded the Ramadan fast.",
    primaryRef: "Sahih al-Bukhari 2002",
    sourceUrl: "https://sunnah.com/bukhari:2002",
    sourceTitle: "Sahih al-Bukhari 2002 (Sunnah.com)",
  },
  {
    id: "quran-2-183",
    tradition: "Islam",
    era: "Medina",
    line: "The Qur'an prescribes fasting for believers as it was prescribed for those before them, so they may become mindful of God.",
    depth: "The verse places the Muslim fast in a line of earlier fasting communities. Its stated aim, taqwa, is often translated as God-consciousness.",
    primaryRef: "Qur'an 2:183",
    sourceUrl: "https://quran.com/2/183",
    sourceTitle: "Al-Baqarah 2:183 (Quran.com)",
    links: [
      { label: "Qur'an 2:183 (Quran.com)", url: "https://quran.com/2/183" },
      { label: "Further reading: Irfan Ahmad Khan, Reflections on the Qur'an: Understanding Surahs al-Fatihah and al-Baqarah (Islamic Foundation, 2005), reviewed in Intellectual Discourse", url: "https://doi.org/10.31436/id.v14i2.101", note: "Disclosure: the author is the builder's grandfather." },
    ],
  },
  {
    id: "quran-2-185",
    tradition: "Islam",
    era: "Medina",
    line: "Ramadan is named as the month in which the Qur'an was revealed as guidance for humanity.",
    depth: "Those present for the month fast it; the ill and travelers make up the days later. The verse adds that God intends ease, not hardship.",
    primaryRef: "Qur'an 2:185",
    sourceUrl: "https://quran.com/2/185",
    sourceTitle: "Al-Baqarah 2:185 (Quran.com)",
    links: [
      { label: "Qur'an 2:185 (Quran.com)", url: "https://quran.com/2/185" },
      { label: "Further reading: Irfan Ahmad Khan, Reflections on the Qur'an: Understanding Surahs al-Fatihah and al-Baqarah (Islamic Foundation, 2005), reviewed in Intellectual Discourse", url: "https://doi.org/10.31436/id.v14i2.101", note: "Disclosure: the author is the builder's grandfather." },
    ],
  },
  {
    id: "ashura-moses",
    tradition: "Islam",
    era: "Medina",
    line: "Ibn Abbas reports that Jews in Medina told the Prophet that Moses fasted on Ashura after God rescued the Israelites.",
    depth: "The Prophet also fasted on Ashura. Aisha reports that fasting on Ashura became optional when Ramadan fasting was prescribed.",
    links: [{ label: "Sahih al-Bukhari 2002", url: "https://sunnah.com/bukhari:2002" }],
    primaryRef: "Sahih al-Bukhari 2004",
    sourceUrl: "https://sunnah.com/bukhari:2004",
    sourceTitle: "Sahih al-Bukhari 2004 (Sunnah.com)",
  },
  {
    id: "suhoor-and-dates",
    tradition: "Islam",
    era: "Medina",
    line: "Hadith urges a pre-dawn meal, suhoor, and records the Prophet breaking his fast with dates, or else water.",
    depth: "On suhoor, the hadith reads \"Take suhur, as there is a blessing in it\" (Bukhari 1923). On breaking the fast, Anas ibn Malik reports that the Prophet broke it with fresh dates; if there were none, with dry dates; and if there were none, with a few sips of water (Abu Dawud 2356). Many tables where the fast is broken still open with dates.",
    primaryRef: "Sahih al-Bukhari 1923; Sunan Abi Dawud 2356",
    sourceUrl: "https://sunnah.com/abudawud:2356",
    sourceTitle: "Sunan Abi Dawud 2356 (Sunnah.com)",
    links: [
      { label: "Suhoor: Sahih al-Bukhari 1923 (Sunnah.com)", url: "https://sunnah.com/bukhari:1923" },
      { label: "Breaking the fast: Sunan Abi Dawud 2356 (Sunnah.com)", url: "https://sunnah.com/abudawud:2356" },
    ],
  },
  {
    id: "night-prayer-taraweeh",
    tradition: "Islam",
    era: "Medina",
    line: "Hadith praises standing in prayer through Ramadan nights, and records Umar gathering Medina's scattered prayer groups behind one reciter.",
    depth: "A hadith in Bukhari (2009) says that whoever prays at night in Ramadan out of faith and hope of reward will be forgiven past sins. Umar chose Ubayy ibn Ka'b to lead the joined prayer (Bukhari 2010). Hadith collections file these under night prayer in Ramadan, known as taraweeh.",
    primaryRef: "Sahih al-Bukhari 2009, 2010",
    sourceUrl: "https://sunnah.com/bukhari/31",
    sourceTitle: "Sahih al-Bukhari, Book 31: Praying at Night in Ramadan (Taraweeh) (Sunnah.com)",
  },
  {
    id: "laylat-al-qadr",
    tradition: "Islam",
    era: "Qur'an",
    line: "The Qur'an names Laylat al-Qadr, the Night of Glory, as the night it was sent down, \"better than a thousand months.\"",
    depth: "What the Qur'an says: Surah 97 describes the night, its worth and its peace until dawn (97:1-5). What hadith say: seek the night among the odd nights of Ramadan's last ten (Bukhari 2017). Later interpretation: the verses do not name the date, and Muslim communities and scholars have understood and observed the night in different ways.",
    primaryRef: "Qur'an 97:1-5; Sahih al-Bukhari 2017",
    sourceUrl: "https://quran.com/97",
    sourceTitle: "Al-Qadr 97 (Quran.com)",
    links: [
      { label: "Qur'an 97:1-5 (Quran.com)", url: "https://quran.com/97" },
      { label: "Hadith: Sahih al-Bukhari 2017 (Sunnah.com)", url: "https://sunnah.com/bukhari:2017" },
    ],
  },
  {
    id: "quran-76-8-9",
    tradition: "Islam",
    era: "Qur'an",
    title: "Feeding others",
    line: "The Qur'an describes people who share food with those in need, seeking neither repayment nor thanks (paraphrase).",
    depth: "This is a paraphrase, not a translation. Read the verses in a translation you trust.",
    application: "During Ramadan, that generosity can be a shared meal, a box left for a neighbor, or a seat kept for someone arriving alone.",
    primaryRef: "Qur'an 76:8-9",
    sourceUrl: "https://quran.com/76/8-9",
    sourceTitle: "Read Al-Insan 76:8-9 (Quran.com)",
  },
  {
    id: "shared-word",
    tradition: "Shared",
    era: "Language",
    line: "Arabic sawm and siyam sit close to Hebrew tsom, a kinship scholars have long noted.",
    depth: "The Jewish Encyclopedia (1906) argues the Arabic terms took on their religious sense in agreement with the Hebrew. Treat it as a scholarly view, not a settled origin.",
    primaryRef: "Hebrew tsom; Arabic sawm, siyam",
    sourceUrl: JE,
    sourceTitle: "Fasting and Fast-Days (Jewish Encyclopedia)",
  },
  {
    id: "lent-ramadan-2027",
    tradition: "Shared",
    era: "2027",
    title: "Two fasts, one week",
    line: "In 2027, Western Lent and Ramadan begin within days of each other.",
    depth: "Ash Wednesday falls on February 10, 2027. Ramadan is projected to begin around February 8, subject to the sighting of the new crescent, and to end in early March, while Western Lent runs to Easter on March 28.",
    primaryRef: "2027 calendars",
    sourceUrl: "https://gulfnews.com/uae/ramadan/when-does-ramadan-2027-begin-everything-you-need-to-know-1.500630523",
    sourceTitle: "When does Ramadan 2027 begin? (Gulf News)",
    links: [
      { label: "Ash Wednesday, February 10, 2027 (CalendarDate)", url: "https://www.calendardate.com/ramadan_2027.htm" },
      { label: "Lent (Encyclopaedia Britannica)", url: "https://www.britannica.com/topic/Lent" },
    ],
  },
];
