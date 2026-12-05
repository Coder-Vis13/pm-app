import { test } from "node:test";
import assert from "node:assert/strict";
import { BRAND_GLYPHS } from "../src/lib/brand-glyphs.ts";
import { CONTACT_LINKS } from "../src/lib/contact-links.ts";

// Ticket 16: the footer links to GitHub, LinkedIn and email. External links
// open in a new tab; the mailto link doesn't.

test("the footer links to GitHub, LinkedIn and email, in that order", () => {
  assert.deepEqual(
    CONTACT_LINKS.map((link) => [link.label, link.icon, link.external]),
    [
      ["GitHub", "github", true],
      ["LinkedIn", "linkedin", true],
      ["Email", "mail", false],
    ],
  );
  assert.equal(CONTACT_LINKS[2].href, "mailto:vismaya013@gmail.com");
});

test("every brand icon the landing page links with has an inline glyph", () => {
  for (const icon of ["github", "linkedin"] as const) {
    assert.match(BRAND_GLYPHS[icon].path, /^M/, `${icon} path starts with a moveto`);
  }
});
