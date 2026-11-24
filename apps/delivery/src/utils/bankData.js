// Comprehensive Directory of Banks in India & IFSC Verification Helper

export const POPULAR_BANKS = [
  'State Bank of India (SBI)',
  'Punjab National Bank (PNB)',
  'Bank of Baroda (BOB)',
  'Canara Bank',
  'Union Bank of India',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Bank of India (BOI)',
  'IndusInd Bank',
  'Central Bank of India',
  'Indian Bank',
  'Yes Bank',
  'IDFC FIRST Bank',
  'AU Small Finance Bank'
];

export const ALL_INDIAN_BANKS = [
  // Top / Public Sector Banks
  'State Bank of India (SBI)',
  'Punjab National Bank (PNB)',
  'Bank of Baroda (BOB)',
  'Canara Bank',
  'Union Bank of India',
  'Bank of India (BOI)',
  'Indian Bank',
  'Central Bank of India',
  'Indian Overseas Bank (IOB)',
  'UCO Bank',
  'Bank of Maharashtra',
  'Punjab & Sind Bank',

  // Leading Private Sector Banks
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'IndusInd Bank',
  'Yes Bank',
  'IDFC FIRST Bank',
  'Federal Bank',
  'IDBI Bank',
  'Bandhan Bank',
  'RBL Bank',
  'South Indian Bank',
  'Karur Vysya Bank',
  'City Union Bank',
  'Karnataka Bank',
  'Tamilnad Mercantile Bank',
  'Jammu & Kashmir Bank',
  'Nainital Bank',
  'CSB Bank',
  'Dhanlaxmi Bank',

  // Small Finance Banks
  'AU Small Finance Bank',
  'Equitas Small Finance Bank',
  'Ujjivan Small Finance Bank',
  'Jana Small Finance Bank',
  'Capital Small Finance Bank',
  'ESAF Small Finance Bank',
  'Suryoday Small Finance Bank',
  'Utkarsh Small Finance Bank',
  'Shivalik Small Finance Bank',
  'Unity Small Finance Bank',
  'North East Small Finance Bank',

  // Payments Banks
  'India Post Payments Bank (IPPB)',
  'Airtel Payments Bank',
  'Paytm Payments Bank',
  'Fino Payments Bank',
  'Jio Payments Bank',
  'NSDL Payments Bank',

  // Regional Rural Banks (RRBs)
  'Andhra Pradesh Grameena Vikas Bank',
  'Andhra Pragathi Grameena Bank',
  'Arunachal Pradesh Rural Bank',
  'Aryavart Bank',
  'Assam Gramin Vikash Bank',
  'Bangiya Gramin Vikash Bank',
  'Baroda Gujarat Gramin Bank',
  'Baroda Rajasthan Kshetriya Gramin Bank',
  'Baroda UP Bank',
  'Chaitanya Godavari Grameena Bank',
  'Chhattisgarh Rajya Gramin Bank',
  'Dakshin Bihar Gramin Bank',
  'Ellaquai Dehati Bank',
  'Himachal Pradesh Gramin Bank',
  'J&K Grameen Bank',
  'Jharkhand Rajya Gramin Bank',
  'Karnataka Gramin Bank',
  'Karnataka Vikas Grameena Bank',
  'Kerala Gramin Bank',
  'Madhya Pradesh Gramin Bank',
  'Madhyanchal Gramin Bank',
  'Maharashtra Gramin Bank',
  'Manipur Rural Bank',
  'Meghalaya Rural Bank',
  'Mizoram Rural Bank',
  'Nagaland Rural Bank',
  'Odisha Gramya Bank',
  'Paschim Banga Gramin Bank',
  'Prathama UP Gramin Bank',
  'Puduvai Bharathiar Grama Bank',
  'Punjab Gramin Bank',
  'Rajasthan Marudhara Gramin Bank',
  'Saptagiri Grameena Bank',
  'Sarva Haryana Gramin Bank',
  'Saurashtra Gramin Bank',
  'Tamil Nadu Grama Bank',
  'Telangana Grameena Bank',
  'Tripura Gramin Bank',
  'Utkal Grameen Bank',
  'Uttar Bihar Gramin Bank',
  'Uttarakhand Gramin Bank',
  'Uttarbanga Kshetriya Gramin Bank',
  'Vidharbha Konkan Gramin Bank',

  // Leading Scheduled Urban Co-operative Banks
  'Saraswat Co-operative Bank',
  'Cosmos Co-operative Bank',
  'Shamrao Vithal Co-operative Bank (SVC)',
  'Abhyudaya Co-operative Bank',
  'Bharat Co-operative Bank',
  'TJSB Sahakari Bank',
  'Kalupur Commercial Co-op Bank',
  'The Surat People’s Co-op Bank',
  'NKGSB Co-operative Bank',
  'Janata Sahakari Bank',
  'Zoroastrian Co-operative Bank',
  'Ahmedabad Mercantile Co-op Bank',
  'Apna Sahakari Bank',
  'Bassein Catholic Co-operative Bank',
  'Citizencredit Co-operative Bank',
  'Dombivli Nagari Sahakari Bank',
  'Gopinath Patil Parsik Janata Sahakari Bank',
  'Mehsana Urban Co-operative Bank',
  'Nagar Urban Co-operative Bank',
  'New India Co-operative Bank',
  'Nutan Nagarik Sahakari Bank',
  'Praveen Commercial Co-op Bank',
  'Rajkot Nagarik Sahakari Bank',
  'Sangli Urban Co-operative Bank',

  // Foreign Banks Operating in India
  'Standard Chartered Bank',
  'Citibank India',
  'HSBC India',
  'Deutsche Bank',
  'DBS Bank India',
  'Barclays Bank',
  'Bank of America',
  'JPMorgan Chase Bank',

  // Fallback
  'Other / Regional Co-operative Bank'
];

/**
 * Real-time Indian IFSC code verification & branch lookup
 * Queries Razorpay's public high-availability IFSC directory
 * @param {string} rawCode - 11 character IFSC code
 * @returns {Promise<{success: boolean, data?: object, message?: string}>}
 */
export async function fetchIFSCDetails(rawCode) {
  if (!rawCode) return { success: false, message: 'IFSC code is required.' };
  const clean = String(rawCode).trim().toUpperCase();

  if (clean.length !== 11) {
    return { success: false, message: 'IFSC must be exactly 11 characters (e.g. SBIN0001234).' };
  }

  // Standard IFSC pattern: 4 characters bank code, 5th character '0', last 6 alphanumeric branch code
  const ifscRegex = /^[A-Z]{4}0[A-Z0-9]{6}$/;
  if (!ifscRegex.test(clean)) {
    return { success: false, message: 'Invalid IFSC format. 5th character must be "0" (e.g. SBIN0001234).' };
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 7000);

    const res = await fetch(`https://ifsc.razorpay.com/${clean}`, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);

    if (res.status === 200) {
      const data = await res.json();
      return {
        success: true,
        data: {
          bank: data.BANK || '',
          branch: data.BRANCH || '',
          address: data.ADDRESS || '',
          city: data.CITY || data.CENTRE || '',
          district: data.DISTRICT || '',
          state: data.STATE || '',
          micr: data.MICR || '',
          contact: data.CONTACT || '',
          ifsc: clean,
          upi: Boolean(data.UPI),
          neft: Boolean(data.NEFT),
          rtgs: Boolean(data.RTGS),
          imps: Boolean(data.IMPS)
        }
      };
    }

    if (res.status === 404) {
      return {
        success: false,
        message: `IFSC code "${clean}" not found in RBI bank records. Please check the 11-digit code printed on your cheque book or passbook.`
      };
    }

    return { success: false, message: `Could not verify IFSC (HTTP ${res.status}).` };
  } catch (err) {
    if (err.name === 'AbortError') {
      return { success: false, message: 'IFSC verification request timed out. Please check your network connection.' };
    }
    return { success: false, message: 'Network error while verifying IFSC. Please check your internet connection.' };
  }
}
