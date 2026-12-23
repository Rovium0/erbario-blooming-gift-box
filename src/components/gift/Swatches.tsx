import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

type Option = { id: string; name: string; color: string; image?: string };

export function Swatches({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: Option[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-3 gap-3">
      {options.map((o) => {
        const selected = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.id)}
            className={cn(
              "group flex flex-col items-center gap-2 rounded-xl border bg-card p-3 text-center text-sm transition-all",
              selected ? "border-primary shadow-md" : "border-border hover:border-primary/50",
            )}
          >
            <span
              className={cn(
                "relative grid size-14 place-items-center overflow-hidden rounded-full ring-offset-2 ring-offset-card transition-shadow",
                selected ? "ring-2 ring-primary" : "ring-1 ring-border",
              )}
              style={{ backgroundColor: o.color }}
            >
              {o.image ? <img src={o.image} alt="" width={56} height={56} loading="lazy" className="size-full object-cover" /> : null}
              {selected ? (
                <span className="absolute grid size-6 place-items-center rounded-full bg-card text-primary shadow">
                  <Check className="size-4" />
                </span>
              ) : null}
            </span>
            <span className="leading-tight text-foreground">{o.name}</span>
          </button>
        );
      })}
    </div>
  );
}
