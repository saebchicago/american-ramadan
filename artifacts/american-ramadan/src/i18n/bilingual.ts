import { useQuery } from "@tanstack/react-query";

export type SecondaryLocale = "ar" | "es" | "ur";

export interface TranslationPackInfo {
  locale: SecondaryLocale;
  label: string;
  dir: "ltr" | "rtl";
  status: "review_pending" | "approved";
  approvedAt: string | null;
}

export interface BilingualFixedLabels {
  locale: SecondaryLocale;
  label: string;
  dir: "ltr" | "rtl";
  canICome: string;
  whenThere: string;
  whoHelps: string;
  when: string;
  where: string;
  whoIsWelcome: string;
  cost: string;
  registration: string;
  languages: string;
  children: string;
  arrival: string;
  entrance: string;
  dress: string;
  food: string;
  comingAlone: string;
  welcomeContact: string;
  publicContact: string;
  stepFree: string;
  restroom: string;
  seating: string;
  parking: string;
  doorSignHeading: string;
  doorSignSub: string;
  trustLabels: Record<string, string>;
}

export const BILINGUAL_PACKS: Record<SecondaryLocale, BilingualFixedLabels> = {
  ar: {
    locale: "ar",
    label: "Arabic (العربية)",
    dir: "rtl",
    canICome: "هل يمكنني الحضور؟",
    whenThere: "ماذا يحدث عند الوصول؟",
    whoHelps: "من يمكنه مساعدتي؟",
    when: "الوقت",
    where: "المكان",
    whoIsWelcome: "من المرحب بهم",
    cost: "التكلفة",
    registration: "التسجيل",
    languages: "اللغات",
    children: "الأطفال",
    arrival: "عند الوصول",
    entrance: "المدخل",
    dress: "اللباس",
    food: "الطعام",
    comingAlone: "إذا كنت تحضر بمفردك",
    welcomeContact: "من سيستقبلك",
    publicContact: "جهة التواصل",
    stepFree: "مدخل بدون درجات",
    restroom: "دورة مياه مجهزة",
    seating: "مقاعد متوفرة",
    parking: "المواقف والمواصلات",
    doorSignHeading: "أول مرة هنا؟ امسح الرمز لتعرف ما تتوقعه",
    doorSignSub: "افتح بطاقة الترحيب لهذا التجمع.",
    trustLabels: {
      sample: "نموذج تجريبي",
      host_confirmed: "مؤكد من المضيف",
      needs_reconfirmation: "يحتاج إعادة تأكيد",
      cancelled_expired: "ملغي أو منتهي",
      draft: "مسودة",
      listed_osm_unconfirmed: "مدرج غير مؤكد",
    },
  },
  es: {
    locale: "es",
    label: "Spanish (Español)",
    dir: "ltr",
    canICome: "¿Puedo asistir?",
    whenThere: "¿Qué sucede al llegar?",
    whoHelps: "¿Quién puede ayudarme?",
    when: "Cuándo",
    where: "Dónde",
    whoIsWelcome: "Quiénes son bienvenidos",
    cost: "Costo",
    registration: "Registro",
    languages: "Idiomas",
    children: "Niños",
    arrival: "Al llegar",
    entrance: "Qué entrada usar",
    dress: "Qué vestir",
    food: "Comida y notas dietéticas",
    comingAlone: "Si vienes solo",
    welcomeContact: "Quién te recibirá",
    publicContact: "Contacto público",
    stepFree: "Entrada sin escalones",
    restroom: "Baño accesible",
    seating: "Asientos disponibles",
    parking: "Estacionamiento y transporte",
    doorSignHeading: "¿Primera vez aquí? Escanea para ver qué esperar",
    doorSignSub: "Abre la tarjeta de bienvenida de este encuentro.",
    trustLabels: {
      sample: "Ejemplo",
      host_confirmed: "Confirmado por el anfitrión",
      needs_reconfirmation: "Necesita reconfirmación",
      cancelled_expired: "Cancelado o pasado",
      draft: "Borrador",
      listed_osm_unconfirmed: "Listado, no confirmado",
    },
  },
  ur: {
    locale: "ur",
    label: "Urdu (اردو)",
    dir: "rtl",
    canICome: "کیا میں آ سکتا ہوں؟",
    whenThere: "پہنچنے پر کیا ہوگا؟",
    whoHelps: "میری مدد کون کرے گا؟",
    when: "وقت",
    where: "جگہ",
    whoIsWelcome: "کون شریک ہو سکتا ہے",
    cost: "فیس یا عطیہ",
    registration: "رجسٹریشن",
    languages: "زبانیں",
    children: "بچے",
    arrival: "آمد کے وقت",
    entrance: "کون سا دروازہ",
    dress: "لباس",
    food: "کھانا اور غذائی معلومات",
    comingAlone: "اگر آپ اکیلے آ رہے ہیں",
    welcomeContact: "خوش آمدید کہنے والا",
    publicContact: "عوامی رابطہ",
    stepFree: "بغیر سیڑھیوں والا راستہ",
    restroom: "قابلِ رسائی بیت الخلا",
    seating: "بیٹھنے کی سہولت",
    parking: "پارکنگ اور ٹرانسپورٹ",
    doorSignHeading: "پہلی بار آئے ہیں؟ تفصیلات کے لیے اسکین کریں",
    doorSignSub: "اس تقریب کا ویلکم کارڈ کھولیں۔",
    trustLabels: {
      sample: "نمونہ",
      host_confirmed: "میزبان سے تصدیق شدہ",
      needs_reconfirmation: "دوبارہ تصدیق درکار ہے",
      cancelled_expired: "منسوخ یا گزر چکا",
      draft: "مسودہ",
      listed_osm_unconfirmed: "فہرست میں شامل، غیر تصدیق شدہ",
    },
  },
};

export function useTranslations() {
  return useQuery<{ languages: TranslationPackInfo[] }>({
    queryKey: ["translations"],
    queryFn: async () => {
      const res = await fetch("/api/translations");
      if (!res.ok) return { languages: [] };
      return (await res.json()) as { languages: TranslationPackInfo[] };
    },
    staleTime: 60_000,
  });
}

export function useApprovedBilingualPack(locale?: string | null): BilingualFixedLabels | null {
  const { data } = useTranslations();
  if (!locale || (locale !== "ar" && locale !== "es" && locale !== "ur")) return null;
  const approved = data?.languages.some((l) => l.locale === locale && l.status === "approved");
  return approved ? BILINGUAL_PACKS[locale] : null;
}
