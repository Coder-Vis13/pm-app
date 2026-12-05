import { test } from "node:test";
import assert from "node:assert/strict";
import { avatarColour, projectColour } from "../src/lib/identity-colours.ts";

// Ticket 21: people and Projects get an identity colour, picked by hashing
// their id, so the same Member or Project looks the same everywhere.

const IDS = Array.from({ length: 64 }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);

test("the same Member always gets the same avatar colour", () => {
  assert.deepEqual(avatarColour("user-priya"), avatarColour("user-priya"));
});

test("Members spread across the palette (about eight hues)", () => {
  const distinct = new Set(IDS.map((id) => avatarColour(id)));
  assert.ok(distinct.size >= 6, `only ${distinct.size} distinct avatar colours`);
  assert.ok(distinct.size <= 10, `${distinct.size} avatar colours is more than a small palette`);
});

test("an avatar is a pale tint with dark text (AA), never the brand burgundy", () => {
  for (const id of IDS) {
    const className = avatarColour(id);
    assert.match(className, /\bbg-[a-z]+-100\b/, className);
    assert.match(className, /\btext-[a-z]+-(800|900)\b/, className);
    assert.doesNotMatch(className, /brand|red-/, className);
  }
});

test("a missing id gets the neutral grey, not a hashed hue", () => {
  assert.equal(avatarColour(null), "bg-muted text-muted-foreground");
  assert.equal(avatarColour(undefined), "bg-muted text-muted-foreground");
  assert.equal(avatarColour(""), "bg-muted text-muted-foreground");
});

test("no identity hue can be mistaken for amber, red, orange or the brand", () => {
  for (const id of IDS) {
    for (const className of [avatarColour(id), projectColour(id)]) {
      assert.doesNotMatch(className, /\b(bg|text)-(orange|amber|yellow|red|rose|pink|brand)-/, className);
    }
  }
});

test("the same Project always gets the same tile colour", () => {
  assert.deepEqual(projectColour("project-atlas"), projectColour("project-atlas"));
});

test("a Project tile is a solid mid-tone that carries a white icon", () => {
  const distinct = new Set<string>();
  for (const id of IDS) {
    const className = projectColour(id);
    distinct.add(className);
    assert.match(className, /\bbg-[a-z]+-(600|700)\b/, className);
    assert.match(className, /\btext-white\b/, className);
  }
  assert.ok(distinct.size >= 6, `only ${distinct.size} distinct Project colours`);
});
