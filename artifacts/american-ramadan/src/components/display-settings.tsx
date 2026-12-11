import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { t } from "@/i18n";
import { resetDisplay, setDisplay, useDisplay, type Display, type TextSize } from "@/lib/display";

const SIZES: { value: TextSize; label: string }[] = [
  { value: "default", label: t.display.sizeDefault },
  { value: "large", label: t.display.sizeLarge },
  { value: "larger", label: t.display.sizeLarger },
];

const TOGGLES: { key: "contrast" | "motion" | "links" | "spacing"; label: string; hint: string }[] = [
  { key: "contrast", label: t.display.contrast, hint: t.display.contrastHint },
  { key: "motion", label: t.display.motion, hint: t.display.motionHint },
  { key: "links", label: t.display.links, hint: t.display.linksHint },
  { key: "spacing", label: t.display.spacing, hint: t.display.spacingHint },
];

export function DisplayButton() {
  const [open, setOpen] = useState(false);
  const d = useDisplay();
  const update = (patch: Partial<Display>) => setDisplay({ ...d, ...patch });
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <button type="button" className="display-trigger underline-offset-4 hover:underline" data-testid="button-display">
          {t.display.button}
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="display-overlay fixed inset-0 z-50 bg-black/70" />
        <Dialog.Content
          className="display-dialog fixed z-50 inset-x-3 top-1/2 -translate-y-1/2 mx-auto max-w-md max-h-[90dvh] flex flex-col overflow-hidden rounded-[var(--radius)] border border-[hsl(var(--rule))] bg-[hsl(var(--ivory))] text-[hsl(var(--ink))] text-base"
          aria-describedby={undefined}
          data-testid="dialog-display"
        >
          <Dialog.Title className="font-display text-2xl font-semibold shrink-0 px-5 pt-5">{t.display.title}</Dialog.Title>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-2" tabIndex={-1}>
          <fieldset className="mt-4">
            <legend className="font-semibold">{t.display.textSize}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {SIZES.map((s) => (
                <label key={s.value} className="display-choice">
                  <input
                    type="radio"
                    className="size-6 shrink-0"
                    name="display-text-size"
                    value={s.value}
                    checked={d.text === s.value}
                    onChange={() => update({ text: s.value })}
                  />
                  <span>{s.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <ul className="mt-4 divide-y divide-[hsl(var(--rule))] border-y border-[hsl(var(--rule))]">
            {TOGGLES.map((x) => (
              <li key={x.key}>
                <label className="flex items-start gap-3 py-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-6 shrink-0 accent-[hsl(var(--ink))]"
                    checked={d[x.key]}
                    onChange={(e) => update({ [x.key]: e.target.checked } as Partial<Display>)}
                    data-testid={`display-${x.key}`}
                  />
                  <span>
                    <span className="block font-semibold">{x.label}</span>
                    <span className="block text-sm text-[hsl(var(--muted-foreground))]">{x.hint}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          </div>
          <div className="shrink-0 flex flex-wrap justify-between gap-2 border-t border-[hsl(var(--rule))] bg-[hsl(var(--ivory))] px-5 py-3">
            <button type="button" className="btn btn-outline btn-sm" onClick={resetDisplay}>{t.display.reset}</button>
            <Dialog.Close className="btn btn-ink btn-sm">{t.display.done}</Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
