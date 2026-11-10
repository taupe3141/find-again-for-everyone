import { Switch } from "@/components/ui/switch";
import { Tx, useApp } from "@/lib/app-state";
import { LANG_LABELS, LANGS } from "@/lib/i18n";
import type { TextSize } from "@/lib/types";
import { cn } from "@/lib/utils";

const SIZES: { v: TextSize; k: "a11y_s" | "a11y_m" | "a11y_l"; px: number }[] = [
  { v: "s", k: "a11y_s", px: 14 },
  { v: "m", k: "a11y_m", px: 16 },
  { v: "l", k: "a11y_l", px: 19 },
];

export function LangPicker({ compact }: { compact?: boolean }) {
  const { settings, updateSettings } = useApp();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold text-ink">
        <Tx k="a11y_lang" /> <span className="font-normal text-muted-foreground">/ Language</span>
      </legend>
      <div className={cn("grid gap-1.5", compact ? "grid-cols-2" : "grid-cols-2 sm:grid-cols-4")}>
        {LANGS.map((l) => (
          <button
            key={l}
            type="button"
            lang={l}
            aria-pressed={settings.lang === l}
            onClick={() => updateSettings({ lang: l })}
            className={cn(
              "rounded-lg border px-3 py-2 text-left text-sm font-bold transition-colors",
              settings.lang === l ? "border-primary bg-primary-soft text-primary" : "border-border bg-card text-ink hover:bg-muted",
            )}
          >
            {LANG_LABELS[l]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function SizePicker() {
  const { settings, updateSettings } = useApp();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold text-ink">
        <Tx k="a11y_size" />
      </legend>
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
        {SIZES.map((s) => (
          <button
            key={s.v}
            type="button"
            aria-pressed={settings.size === s.v}
            onClick={() => updateSettings({ size: s.v })}
            className={cn(
              "flex flex-col items-center rounded-lg py-1.5 font-bold transition-colors",
              settings.size === s.v ? "bg-card text-primary shadow-soft" : "text-muted-foreground hover:text-ink",
            )}
          >
            <span style={{ fontSize: s.px }}>
              <Tx k={s.k} />
            </span>
            <span className="text-[0.65rem] font-normal">{s.px}px</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** Only rendered while Japanese is selected. */
export function FuriganaToggle() {
  const { settings, updateSettings } = useApp();
  if (settings.lang !== "ja") return null;
  return (
    <label className="flex items-center justify-between gap-3 rounded-xl bg-muted px-3 py-2.5">
      <span className="text-sm font-bold text-ink">
        ふりがな{" "}
        <span className="ml-1 text-xs text-muted-foreground">{settings.furigana ? "ON" : "OFF"}</span>
      </span>
      <Switch checked={settings.furigana} onCheckedChange={(v) => updateSettings({ furigana: v })} aria-label="ふりがな" />
    </label>
  );
}
