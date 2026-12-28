import { ListChecks } from "lucide-react";

/** Shown until the author marks a section with converted Steps complete. */
export const ConversionNotice = () => (
  <aside
    role="note"
    className="flex gap-3 rounded-xl border border-warning/40 bg-warning-soft px-4 py-3.5 text-sm text-warning-soft-foreground"
  >
    <ListChecks aria-hidden className="mt-0.5 size-4 shrink-0" />
    <div>
      <p className="font-semibold">Review these steps</p>
      <p className="mt-0.5 leading-relaxed">
        We turned your existing text into steps. All the words were kept, but bold, italic and underline were removed. Check that each step is one
        action and in the right order, then mark the section complete.
      </p>
    </div>
  </aside>
);
