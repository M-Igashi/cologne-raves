import type { Party } from "./getAllParties";

// Always outdoors. Venues with both a floor and a garden (Odonien, fi, Parkcafe)
// are left out: their open airs are recognised by title instead.
const OUTDOOR_VENUES =
  /bikini beach|blackfoot beach|badesee|fühlinger see|jugendpark|südbrücke|carlsgarten|secret woods|lichtung/i;
const OUTDOOR_TITLES = /\bopen[\s-]?air\b|\boutdoor\b|\bfi garten\b/i;

export function isOutdoor({ title, venue }: Pick<Party, "title" | "venue">): boolean {
  return OUTDOOR_VENUES.test(venue) || OUTDOOR_TITLES.test(title);
}
