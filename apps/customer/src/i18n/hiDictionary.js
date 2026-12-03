export const HI_DICTIONARY = {
  "Noodle": "नूडल (Noodle)",
  "Pure Jain & Satvik Delivery": "शुद्ध जैन एवं सात्विक होम डिलीवरी",
  "Home": "होम",
  "Restaurants": "रेस्तरां",
  "How It Works": "यह कैसे काम करता है",
  "Jain Food Promise": "जैन भोजन का वादा",
  "Partner With Us": "हमारे साथ जुड़ें",
  "Contact": "संपर्क",
  "Explore Restaurants": "रेस्तरां देखें",
  "Become a Food Partner": "फ़ूड पार्टनर बनें",
  "Pure Jain Food, Delivered Fresh to Your Doorstep.": "शुद्ध जैन भोजन, ताज़ा आपके घर तक।"
};

export const HI_DICTIONARY_NORMALIZED = Object.fromEntries(
  Object.entries(HI_DICTIONARY).map(([k, v]) => [k.trim().toLowerCase(), v])
);

export default HI_DICTIONARY;
