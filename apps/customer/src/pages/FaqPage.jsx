import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp, Search, Phone, Mail } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function FaqPage() {
  const [openIndex, setOpenIndex] = useState(0);
  const [search, setSearch] = useState('');

  const faqs = [
    {
      category: 'Jain Food Purity & Ahimsa',
      q: 'How do you guarantee that the food is 100% pure Jain Satvik?',
      a: 'All our partner kitchens are strictly vetted and execute legally binding Ahimsa contracts. They are physically inspected to ensure complete absence of onions, garlic, underground root vegetables (potatoes, carrots, radishes, beetroots), and segregated utensils. We also cater to Temple Style, Swamivatsalya, and Vrat/Tithi requirements.'
    },
    {
      category: 'Jain Food Purity & Ahimsa',
      q: 'Do you use root-based spices like ginger or turmeric powder?',
      a: 'We strictly prohibit fresh root ginger. Turmeric is sourced as certified pure dry stem powder processed under Satvik observation. Many of our partner kitchens prepare dishes strictly without root spices upon selecting Temple Style or Fasting Food filters.'
    },
    {
      category: 'Train Delivery & Delays',
      q: 'What happens if my train is delayed?',
      a: 'Our centralized dispatch system tracks live train running status in real time via our railway integration engine. The partner kitchen only begins fresh cooking once the train’s estimated arrival at your selected delivery station is within our preparation buffer window. If the train is delayed by several hours, your order preparation is automatically postponed so your food is always served piping hot.'
    },
    {
      category: 'Train Delivery & Delays',
      q: 'How will the delivery partner find my seat?',
      a: 'When placing your order, you provide your Coach (e.g. B2, S4) and Seat / Berth number. Our station delivery runner enters the train as soon as it halts at the scheduled platform, walks directly to your seat, calls your mobile number, and hands over your food box upon verifying your 4-digit security OTP.'
    },
    {
      category: 'Train Delivery & Delays',
      q: 'What if my train has a very short halt (e.g., 2 minutes)?',
      a: 'Our delivery partners are positioned on the platform beside your coach location 10 minutes prior to train arrival. Because our logistics engine only permits ordering at stations with sufficient halt time and buffer, deliveries are completed smoothly within 60 to 90 seconds.'
    },
    {
      category: 'Cancellation & Refunds',
      q: 'Can I cancel my train food order?',
      a: 'Yes, orders can be cancelled free of charge as long as the kitchen has not commenced cooking (typically up to 60-90 minutes before scheduled train arrival at the delivery station). If cancelled in time, 100% of the payment is instantly credited back to your original payment method.'
    },
    {
      category: 'Cancellation & Refunds',
      q: 'What if the train route is cancelled or diverted by Indian Railways?',
      a: 'If Indian Railways officially cancels the train or diverts it away from your chosen delivery station, our automated safety engine flags the order and issues an unconditional 100% full refund immediately.'
    },
    {
      category: 'Packaging & Hygiene',
      q: 'How is the food packaged?',
      a: 'Every meal is packed in food-grade, multi-compartment, tamper-evident sealed trays. The package includes wooden cutlery, paper napkins, and a sacred Jain mukhwas sachet. The tamper seal ensures nobody can open the food until you verify the delivery OTP.'
    }
  ];

  const filteredFaqs = faqs.filter(f =>
    f.q.toLowerCase().includes(search.toLowerCase()) ||
    f.a.toLowerCase().includes(search.toLowerCase()) ||
    f.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Header */}
      <div className="text-center space-y-3">
        <span className="px-3.5 py-1 bg-saffron text-maroon font-bold text-xs rounded-full uppercase tracking-wider inline-flex items-center space-x-1">
          <HelpCircle size={14} />
          <span>Frequently Asked Questions</span>
        </span>
        <h1 className="text-3xl sm:text-4xl font-extrabold font-display text-maroon">
          Got Questions? We Have Answers.
        </h1>
        <p className="text-sm text-gray-600 max-w-xl mx-auto">
          Everything you need to know about pure Jain Satvik food preparation, train seat deliveries, delays and refunds.
        </p>
      </div>

      {/* Search Input */}
      <div className="max-w-md mx-auto">
        <div className="relative">
          <Search size={16} className="absolute left-3.5 top-3.5 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions (e.g. delay, onion, refund, coach)..."
            className="w-full pl-10 pr-4 py-3 text-xs border border-gray-300 rounded-xl focus:outline-none focus:border-maroon shadow-sm"
          />
        </div>
      </div>

      {/* FAQ Accordion */}
      <div className="space-y-3">
        {filteredFaqs.map((faq, index) => {
          const isOpen = openIndex === index;
          return (
            <div
              key={index}
              className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm transition"
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? -1 : index)}
                className="w-full p-4 sm:p-5 text-left flex justify-between items-center space-x-4 hover:bg-cream/40 transition"
              >
                <div>
                  <span className="text-[10px] font-bold text-saffron uppercase tracking-wider block mb-1">
                    {faq.category}
                  </span>
                  <h3 className="font-bold text-sm text-gray-900 leading-snug">{faq.q}</h3>
                </div>
                <div className="text-maroon shrink-0">
                  {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                </div>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 text-xs text-gray-600 leading-relaxed border-t border-gray-100 pt-3">
                  <p>{faq.a}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Still need help banner */}
      <div className="bg-cream rounded-3xl p-6 sm:p-8 border border-saffron/30 text-center space-y-3">
        <h3 className="text-base font-bold text-maroon font-display">Need Immediate Assistance with a Running Train?</h3>
        <p className="text-xs text-gray-600 max-w-md mx-auto">
          Our dedicated train control desk is active 24 hours a day to assist passengers across all railway routes.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2 text-xs font-bold text-maroon">
          <div className="flex items-center space-x-1.5 bg-white px-4 py-2 rounded-xl shadow-sm border border-saffron/20">
            <Phone size={14} className="text-saffron" />
            <span>+91 98200 12345 / 1800-JAIN-MEAL</span>
          </div>
          <div className="flex items-center space-x-1.5 bg-white px-4 py-2 rounded-xl shadow-sm border border-saffron/20">
            <Mail size={14} className="text-saffron" />
            <span>support@pavitrajainmeals.com</span>
          </div>
        </div>
      </div>
    </div>
  );
}

