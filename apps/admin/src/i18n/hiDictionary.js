// Instant, curated English -> Hindi (Devanagari) UI dictionary for Jain Rail Bhojan Admin Panel
export const HI_DICTIONARY = {
  // Brand & Top Header
  'Jain Rail Bhojan': 'जैन रेल भोजन',
  'JAIN RAIL BHOJAN': 'जैन रेल भोजन',
  'Pavitra Jain Meals': 'पवित्र जैन मील्स',
  'SUPER ADMIN ERP': 'सुपर एडमिन ERP',
  'Super Admin ERP': 'सुपर एडमिन ERP',
  'Admin ERP': 'एडमिन ERP',
  'IRCTC & Roundpay Adapter: Online': 'IRCTC और राउंडपे एडेप्टर: ऑनलाइन',
  'Master Super Admin': 'मास्टर सुपर एडमिन',
  'Sign Out ERP': 'ERP साइन आउट',

  // Navigation Sections & Items
  'CORE OPERATIONS': 'मुख्य संचालन',
  'PARTNERS & FLEET': 'पार्टनर्स और बेड़ा',
  'RAILWAY NETWORK': 'रेलवे नेटवर्क',
  'FOOD & SATVIK AUDIT': 'भोजन और सात्विक ऑडिट',
  'FINANCE & SETTLEMENTS': 'वित्त और निपटान',
  'ANALYTICS & REPORTS': 'एनालिटिक्स और रिपोर्ट्स',
  'SYSTEM & SECURITY': 'सिस्टम और सुरक्षा',

  'Dashboard': 'डैशबोर्ड',
  'Orders Management': 'ऑर्डर प्रबंधन',
  'Live Operations Map': 'लाइव संचालन मानचित्र',
  'Customers Directory': 'ग्राहक निर्देशिका',
  'Jain Kitchen Vendors': 'जैन किचन वेंडर्स',
  'Delivery Fleet Partners': 'डिलीवरी फ्लीट पार्टनर्स',
  'Trains Master': 'ट्रेन मास्टर',
  'Stations Master': 'स्टेशन मास्टर',
  'Roundpay Railway API': 'राउंडपे रेलवे API',
  'Ahimsa Food Master': 'अहिंसा भोजन मास्टर',
  'Categories Master': 'श्रेणी मास्टर',
  'Live Satvik Audits': 'लाइव सात्विक ऑडिट',
  'Vendor Commissions': 'वेंडर कमीशन',
  'Rider Payouts': 'राइडर भुगतान',
  'GST & Tax Reports': 'GST और टैक्स रिपोर्ट',
  'Executive Analytics': 'कार्यकारी एनालिटिक्स',
  'AI Revenue Forecasts': 'AI रेवेन्यू पूर्वानुमान',
  'System Logs & Health': 'सिस्टम लॉग्स और स्थिति',
  'Dispute Resolution': 'विवाद समाधान',
  'Global Settings': 'ग्लोबल सेटिंग्स',

  // Common Admin Terms
  'Search': 'खोजें',
  'Filter': 'फ़िल्टर',
  'Status': 'स्थिति',
  'Actions': 'कार्रवाई',
  'Total Orders': 'कुल ऑर्डर',
  'Gross Revenue': 'सकल राजस्व',
  'Active Kitchens': 'सक्रिय किचन',
  'Live Riders': 'लाइव राइडर्स',
  'Pending Approvals': 'लंबित स्वीकृतियां',
  'Approve': 'स्वीकृत करें',
  'Reject': 'अस्वीकार करें',
  'View Details': 'विवरण देखें',
  'Edit': 'संपादित करें',
  'Delete': 'हटाएं',
  'Save Changes': 'बदलाव सहेजें',
  'Cancel': 'रद्द करें',
  'Select Language': 'भाषा चुनें',
  'Language': 'भाषा',
  'English': 'अंग्रेज़ी',
  'Hindi': 'हिंदी'
};

export const HI_DICTIONARY_NORMALIZED = new Map(
  Object.entries(HI_DICTIONARY).map(([k, v]) => [k.trim().replace(/\s+/g, ' ').toLowerCase(), v])
);
