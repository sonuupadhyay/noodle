export const HI_DICTIONARY = {
  "Noodle Kitchen": "नूडल किचन",
  "Restaurant Partner ERP": "रेस्तरां पार्टनर पैनल",
  "100% Ahimsa Satvik": "100% अहिंसा सात्विक"
};

export const HI_DICTIONARY_NORMALIZED = Object.fromEntries(
  Object.entries(HI_DICTIONARY).map(([k, v]) => [k.trim().toLowerCase(), v])
);

export default HI_DICTIONARY;
