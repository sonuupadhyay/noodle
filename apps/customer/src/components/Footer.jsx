import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, ShieldCheck, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#651B2B] text-[#F8D7DA] pt-16 pb-12 border-t border-[#8F2638] text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-[#8F2638]/70">
          {/* Col 1: Brand & Sacred Mission */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center space-x-3">
              <div className="p-1 rounded-2xl bg-white border border-[#E8A0A8]/40 shadow-md">
                <img 
                  src="/logo.jpg" 
                  alt="Pavitra Jain Meals Logo" 
                  className="h-11 w-auto object-contain rounded-xl" 
                />
              </div>
              <div>
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-display font-black text-xl text-white tracking-tight">
                    Pavitra
                  </span>
                  <span className="font-display font-black text-xl text-[#E8A0A8] tracking-tight">
                    Jain Meals
                  </span>
                </div>
                <span className="text-[10px] font-mono font-bold text-[#FCE8E8] tracking-widest uppercase block mt-1">
                  Jain Rail Bhojan • 100% Satvik Train Delivery
                </span>
              </div>
            </div>
            <p className="text-[#F8D7DA]/90 leading-relaxed max-w-sm text-xs">
              "Shuddh Jain Bhojan, Ab Har Railway Safar Mein." Dedicated to providing pure Jain Satvik food to passengers across all major railway stations in India with 100% Ahimsa discipline.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#8F2638]/60 border border-[#E8A0A8]/30 rounded-full text-[11px] font-mono text-[#FCE8E8]">
              <ShieldCheck size={14} className="text-[#E8A0A8]" />
              <span>FSSAI Master Reg: 10023022001234</span>
            </div>
          </div>

          {/* Col 2: Passenger Services */}
          <div>
            <h4 className="font-mono text-xs font-bold text-white uppercase tracking-[0.2em] mb-4">Passenger Links</h4>
            <ul className="space-y-2.5 text-[#F8D7DA]/85">
              <li><Link to="/explore" className="hover:text-white transition">Explore Pure Jain Menu</Link></li>
              <li><Link to="/jain-promise" className="hover:text-white transition">Our Sacred Food Promise</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white transition">How Station Delivery Works</Link></li>
              <li><Link to="/partners" className="hover:text-white transition">Verified Kitchen Partners</Link></li>
              <li><Link to="/faq" className="hover:text-white transition">Frequently Asked Questions</Link></li>
              <li><Link to="/login" className="hover:text-white transition">Passenger Login</Link></li>
              <li><Link to="/register" className="hover:text-white transition">Register New Account</Link></li>
            </ul>
          </div>

          {/* Col 3: Partner & Registrations */}
          <div>
            <h4 className="font-mono text-xs font-bold text-white uppercase tracking-[0.2em] mb-4">Partner With Us</h4>
            <ul className="space-y-2.5 text-[#F8D7DA]/85">
              <li><Link to="/become-vendor" className="hover:text-white text-[#FCE8E8] font-semibold transition">Become a Food Partner</Link></li>
              <li><Link to="/become-delivery-partner" className="hover:text-white transition">Become a Delivery Partner</Link></li>
              <li><a href="https://jaintrainfood-x12g.vercel.app/vendor/login" target="_blank" rel="noreferrer" className="hover:text-white transition">Vendor Kitchen Portal</a></li>
              <li><a href="https://jaintrainfood-delivery.vercel.app/delivery/login" target="_blank" rel="noreferrer" className="hover:text-white transition">Delivery Runner Panel</a></li>
              <li><a href="https://jaintrainfood-admin.vercel.app/admin/login" target="_blank" rel="noreferrer" className="hover:text-white text-[#E8A0A8] font-bold transition">Super Admin ERP Portal</a></li>
              <li><Link to="/about" className="hover:text-white transition">About Our Mission</Link></li>
              <li><Link to="/contact" className="hover:text-white transition">Contact Customer Support</Link></li>
            </ul>
          </div>

          {/* Col 4: 24x7 Helpline & Support */}
          <div className="space-y-3.5">
            <h4 className="font-mono text-xs font-bold text-white uppercase tracking-[0.2em] mb-4">24x7 Train Helpline</h4>
            <div className="flex items-center space-x-2.5 text-white">
              <Phone size={14} className="text-[#E8A0A8] shrink-0" />
              <span className="font-mono font-bold">+91 98200 12345 / 1800-JAIN-MEAL</span>
            </div>
            <div className="flex items-center space-x-2.5 text-[#F8D7DA]/90">
              <Mail size={14} className="text-[#E8A0A8] shrink-0" />
              <span>support@pavitrajainmeals.com</span>
            </div>
            <div className="flex items-start space-x-2.5 text-[#F8D7DA]/90">
              <MapPin size={14} className="text-[#E8A0A8] shrink-0 mt-0.5" />
              <span>Central Railway Station Terminal, New Delhi - 110001</span>
            </div>
          </div>
        </div>

        {/* Policies & Legal Links */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between text-xs text-[#E8A0A8] gap-4">
          <p>© {new Date().getFullYear()} Jain Rail Bhojan (Pavitra Jain Meals). Powered by Central IRCTC & Roundpay Railway Integration Architecture.</p>
          <div className="flex flex-wrap gap-5 text-[#F8D7DA]/85">
            <Link to="/terms" className="hover:text-white transition">Terms & Conditions</Link>
            <Link to="/privacy" className="hover:text-white transition">Privacy Policy</Link>
            <Link to="/cancellation-policy" className="hover:text-white transition">Cancellation Policy</Link>
            <Link to="/refund-policy" className="hover:text-white transition">Refund Policy</Link>
            <Link to="/shipping-delivery-policy" className="hover:text-white transition">Shipping & Delivery Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
