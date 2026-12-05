import { BRAND_GLYPHS, type BrandGlyph } from "./brand-glyphs.ts";

/**
 * The "Built with" strip on the landing page (ticket 16), in display order.
 * `color` is the brand colour each icon turns on hover; React uses its darker
 * site blue, which reads on white.
 */
export interface TechStackItem {
  id: BrandGlyph;
  name: string;
  color: string;
  path: string;
}

const item = (id: BrandGlyph, name: string, color: string): TechStackItem => ({
  id,
  name,
  color,
  path: BRAND_GLYPHS[id],
});

export const TECH_STACK: readonly TechStackItem[] = [
  item("react", "React", "#149ECA"),
  item("typescript", "TypeScript", "#3178C6"),
  item("vite", "Vite", "#9135FF"),
  item("tailwindcss", "Tailwind CSS", "#06B6D4"),
  item("shadcn", "shadcn/ui", "#000000"),
  item("tanstack-query", "TanStack Query", "#FF4154"),
  item("nodejs", "Node.js", "#5FA04E"),
  item("express", "Express", "#0A0A0A"),
  item("supabase", "Supabase", "#3FCF8E"),
  item("postgresql", "PostgreSQL", "#4169E1"),
];
