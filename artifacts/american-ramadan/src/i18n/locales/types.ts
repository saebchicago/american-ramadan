import type { Strings } from "../en.ts";

export type DeepPartial<T> = T extends (...args: never[]) => unknown
  ? T
  : T extends readonly unknown[]
    ? T
    : T extends object
      ? { [K in keyof T]?: DeepPartial<T[K]> }
      : T;

export type LocaleStatus = "review_pending" | "approved";

export interface LocaleMeta {
  /** BCP 47 language code, also the value of ?lang=. */
  locale: string;
  /** Native name of the language, shown in the switcher. */
  label: string;
  dir: "ltr" | "rtl";
  /** Only "approved" packs are listed in the public language switcher. */
  status: LocaleStatus;
  reviewedBy: string | null;
  reviewedAt: string | null;
}

export interface LocalePack {
  meta: LocaleMeta;
  strings: DeepPartial<Strings>;
}
