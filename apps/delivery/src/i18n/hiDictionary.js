// Instant, curated English -> Hindi (Devanagari) UI dictionary for Jain Rail Bhojan Delivery Fleet
export const HI_DICTIONARY = {
  // Brand & Top Header
  'Jain Rail Bhojan': 'जैन रेल भोजन',
  'JAIN RAIL BHOJAN': 'जैन रेल भोजन',
  'FLEET': 'फ्लीट',
  'Fleet': 'फ्लीट',
  'Station Delivery Partner': 'स्टेशन डिलीवरी पार्टनर',
  'Verified': 'सत्यापित',
  'Go Online': 'ऑनलाइन जाएं',
  'Go Offline': 'ऑफलाइन जाएं',
  'Online': 'ऑनलाइन',
  'Offline': 'ऑफलाइन',
  'Duty Status': 'ड्यूटी स्थिति',

  // Navigation Items
  'Radar': 'रडार',
  'Tasks': 'कार्य',
  'Map': 'नक्शा',
  'Earnings': 'कमाई',
  'History': 'इतिहास',
  'Support': 'सहायता',
  'Profile': 'प्रोफ़ाइल',

  // Delivery & Task Terms
  'Upcoming Station Deliveries': 'आगामी स्टेशन डिलीवरी',
  'Assigned Train Orders': 'सौंपे गए ट्रेन ऑर्डर',
  'Pickup from Kitchen': 'किचन से पिकअप करें',
  'Delivered to Coach & Berth': 'कोच और बर्थ पर डिलीवर किया गया',
  'Customer OTP': 'ग्राहक OTP',
  'Verify Delivery OTP': 'डिलीवरी OTP सत्यापित करें',
  'Coach': 'कोच',
  'Berth': 'बर्थ',
  'Seat': 'सीट',
  'Platform': 'प्लेटफ़ॉर्म',
  'Train': 'ट्रेन',
  'Arrival': 'आगमन',
  'Departure': 'प्रस्थान',
  'Select Language': 'भाषा चुनें',
  'Language': 'भाषा',
  'English': 'अंग्रेज़ी',
  'Hindi': 'हिंदी'
};

export const HI_DICTIONARY_NORMALIZED = new Map(
  Object.entries(HI_DICTIONARY).map(([k, v]) => [k.trim().replace(/\s+/g, ' ').toLowerCase(), v])
);
