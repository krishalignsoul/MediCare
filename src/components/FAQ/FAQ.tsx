import { Plus } from "lucide-react";
import type { FaqItem } from "@/lib/landing.types";

/** Questions that open in place. Works without JavaScript. */
export default function FAQ({ items }: { items: readonly FaqItem[] }) {
  return (
    <div className="border-t border-line">
      {items.map((item) => (
        <details key={item.question} name="faq" className="group border-b border-line">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-6 text-xl font-medium tracking-[-0.02em] transition-colors hover:text-garnet sm:text-2xl [&::-webkit-details-marker]:hidden">
            {item.question}
            <Plus size={24} aria-hidden className="shrink-0 text-garnet transition-transform duration-300 group-open:rotate-45" />
          </summary>
          <p className="max-w-[60ch] pb-7 text-lead text-body">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}
