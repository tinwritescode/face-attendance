"use client";

import {
  GlassAccordion,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionTrigger,
} from "@/components/liquid-glass";

export type FaqItem = {
  readonly q: string;
  readonly a: string;
};

export function DocsFaqAccordion({ items }: { items: readonly FaqItem[] }) {
  return (
    <GlassAccordion
      variant="tiles"
      defaultValue={["faq-0"]}
      tempo="quick"
      tint={0.78}
      className="w-full"
    >
      {items.map((item, idx) => (
        <GlassAccordionItem key={item.q} value={`faq-${idx}`}>
          <GlassAccordionTrigger className="min-h-12 text-left text-sm font-semibold text-foreground">
            {item.q}
          </GlassAccordionTrigger>
          <GlassAccordionContent className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
            {item.a}
          </GlassAccordionContent>
        </GlassAccordionItem>
      ))}
    </GlassAccordion>
  );
}
