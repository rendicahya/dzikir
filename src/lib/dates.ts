const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  "Sya'ban",
  'Ramadhan',
  'Syawal',
  "Dzulqa'dah",
  'Dzulhijjah',
];

const masehi = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** The first Islamic calendar this browser actually supports, or null. */
const hijri = (() => {
  for (const calendar of ['islamic-umalqura', 'islamic-civil', 'islamic']) {
    try {
      const f = new Intl.DateTimeFormat('en-US-u-ca-' + calendar, {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
      });
      if (f.resolvedOptions().calendar === calendar) return f;
    } catch {
      /* try the next one */
    }
  }
  return null;
})();

export const formatMasehi = (d: Date) => masehi.format(d);

/** e.g. "5 Rajab 1448 H" (Umm al-Qura); `offset` shifts it by whole days to match local sighting. */
export function formatHijri(d: Date, offset = 0): string | null {
  if (!hijri) return null;
  const shifted = new Date(d);
  shifted.setDate(shifted.getDate() + offset);
  const parts = Object.fromEntries(hijri.formatToParts(shifted).map((p) => [p.type, p.value]));
  const day = Number(parts.day);
  const month = Number(parts.month);
  const year = parseInt(parts.year, 10);
  if (!day || !month || !year) return null;
  return `${day} ${HIJRI_MONTHS[month - 1]} ${year} H`;
}
