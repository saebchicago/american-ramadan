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
    depth: "Leviticus 16:29 commands self-denial on the tenth day of the seventh month. The Jewish Encyclopedia notes that Yom Kippur and the Ninth of Av run from evening to evening, while other fasts begin at sunrise.",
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
    line: "Esther asks the Jews of Susa to fast three days, night and day, before she goes to the king.",
    depth: "The Jewish Encyclopedia records this as an additional fast in the Book of Esther, one that is still commonly observed.",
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
    depth: "Matthew places the fast after Jesus' baptism and before his public ministry. Western churches keep Lent as a forty-day fast in imitation of it.",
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
    depth: "Western Lent begins on Ash Wednesday; Eastern Great Lent begins on the Monday of the seventh week before Easter.",
    primaryRef: "Council of Nicaea, Canon 5",
    sourceUrl: "https://www.britannica.com/topic/Lent",
    sourceTitle: "Lent (Encyclopaedia Britannica)",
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
  },
  {
    id: "ashura-moses",
    tradition: "Islam",
    era: "Medina",
    line: "Hadith records the Prophet finding Medina's Jews fasting on Ashura for Moses' rescue, and fasting it too.",
    depth: "He said, \"We have more claim over Moses than you,\" and told Muslims to fast the day.",
    primaryRef: "Sahih al-Bukhari 2004",
    sourceUrl: "https://sunnah.com/bukhari:2004",
    sourceTitle: "Sahih al-Bukhari 2004 (Sunnah.com)",
  },
  {
    id: "suhoor-and-dates",
    tradition: "Islam",
    era: "Medina",
    line: "Hadith urges a pre-dawn meal, suhoor, and records the Prophet breaking his fast with dates, or else water.",
    depth: "\"Take suhur, as there is a blessing in it\" (Bukhari 1923). Anas ibn Malik reports fresh dates, then dry dates, then a few sips of water (Abu Dawud 2356). Many iftar tables still open with dates.",
    primaryRef: "Sahih al-Bukhari 1923; Sunan Abi Dawud 2356",
    sourceUrl: "https://sunnah.com/abudawud:2356",
    sourceTitle: "Sunan Abi Dawud 2356 (Sunnah.com)",
  },
  {
    id: "night-prayer-taraweeh",
    tradition: "Islam",
    era: "Medina",
    line: "Hadith praises standing in prayer through Ramadan nights, and records Umar gathering Medina's scattered prayer groups behind one reciter.",
    depth: "Whoever prays at night in Ramadan out of faith and hope of reward is promised forgiveness of past sins (Bukhari 2009). Umar chose Ubayy ibn Ka'b to lead the joined prayer (Bukhari 2010). Hadith collections file these under night prayer in Ramadan, known as taraweeh.",
    primaryRef: "Sahih al-Bukhari 2009, 2010",
    sourceUrl: "https://sunnah.com/bukhari/31",
    sourceTitle: "Sahih al-Bukhari, Book 31: Praying at Night in Ramadan (Taraweeh) (Sunnah.com)",
  },
  {
    id: "laylat-al-qadr",
    tradition: "Islam",
    era: "Qur'an",
    line: "The Qur'an names Laylat al-Qadr, the Night of Glory, as the night it was sent down, \"better than a thousand months.\"",
    depth: "Surah 97 closes: \"It is all peace until the break of dawn.\" Hadith says to seek the night among the odd nights of Ramadan's last ten (Bukhari 2017). In 1835, Muslims in Salvador, Brazil timed their uprising to it; see the History layer.",
    primaryRef: "Qur'an 97:1-5; Sahih al-Bukhari 2017",
    sourceUrl: "https://quran.com/97",
    sourceTitle: "Al-Qadr 97 (Quran.com)",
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
];
