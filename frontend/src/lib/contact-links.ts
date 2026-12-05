/** The landing page's footer links (ticket 16). External links open in a new tab. */
export interface ContactLink {
  label: string;
  href: string;
  icon: "github" | "linkedin" | "mail";
  external: boolean;
}

export const CONTACT_LINKS: readonly ContactLink[] = [
  { label: "GitHub", href: "https://github.com/Coder-Vis13", icon: "github", external: true },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/vismayagowda-cse450612bb",
    icon: "linkedin",
    external: true,
  },
  { label: "Email", href: "mailto:vismaya013@gmail.com", icon: "mail", external: false },
];
