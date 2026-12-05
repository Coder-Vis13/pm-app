import { BRAND_GLYPHS, TANSTACK_VIEWBOX, type BrandGlyph } from "./brand-glyphs.ts";

/**
 * The "Built with" strip on the landing page (ticket 16), in display order.
 * `color` is each icon's brand colour, always shown (revision 2); React uses its darker
 * site blue, which reads on white. TanStack Query uses TanStack's own logo:
 * the React Query atom read as a second React logo at this size.
 */
export interface TechStackItem {
  id: BrandGlyph;
  name: string;
  color: string;
  path: string;
  viewBox: string;
}

const item = (id: BrandGlyph, name: string, color: string): TechStackItem => ({
  id,
  name,
  color,
  path: BRAND_GLYPHS[id],
  viewBox: id === "tanstack" ? TANSTACK_VIEWBOX : "0 0 24 24",
});

export const TECH_STACK: readonly TechStackItem[] = [
  item("react", "React", "#149ECA"),
  item("typescript", "TypeScript", "#3178C6"),
  item("vite", "Vite", "#9135FF"),
  item("tailwindcss", "Tailwind CSS", "#06B6D4"),
  item("shadcn", "shadcn/ui", "#000000"),
  item("tanstack", "TanStack Query", "#3A3A38"),
  item("nodejs", "Node.js", "#5FA04E"),
  item("express", "Express", "#0A0A0A"),
  item("supabase", "Supabase", "#3FCF8E"),
  item("postgresql", "PostgreSQL", "#4169E1"),
];
