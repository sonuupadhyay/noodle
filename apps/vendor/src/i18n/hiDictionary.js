export const HI_DICTIONARY = {
  "Noodle Kitchen": "नूडल किचन",
  "Restaurant Partner ERP": "रेस्तरां पार्टनर पैनल",
  "Verified Partner": "सत्यापित पार्टनर"
};

export const HI_DICTIONARY_NORMALIZED = new Map(
  Object.entries(HI_DICTIONARY).map(([k, v]) => [k.trim().replace(/\s+/g, ' ').toLowerCase(), v])
);

export default HI_DICTIONARY;
