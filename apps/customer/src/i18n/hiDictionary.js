export const HI_DICTIONARY = {
  "Noodle": "नूडल (Noodle)",
  "Fast Home Food Delivery": "तेज़ होम फ़ूड डिलीवरी",
  "Home": "होम",
  "Restaurants": "रेस्तरां",
  "How It Works": "यह कैसे काम करता है",
  "Quality Promise": "क्वालिटी प्रॉमिस",
  "Partner With Us": "हमारे साथ जुड़ें",
  "Contact": "संपर्क",
  "Explore Restaurants": "रेस्तरां देखें",
  "Become a Food Partner": "फ़ूड पार्टनर बनें",
  "Craving Great Food, Delivered Hot & Fast to Your Door.": "लज़ीज़ खाना, गरमा-गरम और तेज़ आपके दरवाज़े तक।"
};

export const HI_DICTIONARY_NORMALIZED = Object.fromEntries(
  Object.entries(HI_DICTIONARY).map(([k, v]) => [k.trim().toLowerCase(), v])
);

export default HI_DICTIONARY;
