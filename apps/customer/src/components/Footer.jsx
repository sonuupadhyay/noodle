import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, Mail, MapPin, ShieldCheck, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-gradient-to-br from-[#0C4A6E] via-[#075985] to-[#0284C7] text-white pt-14 pb-8 border-t border-sky-300/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 pb-10 border-b border-white/10 text-xs">
          {/* Col 1: Brand & Sacred Mission */}
          <div className="lg:col-span-2 space-y-3">
            <div className="flex items-center space-x-3">
              <div className="p-1 rounded-2xl bg-gradient-to-tr from-amber-400 via-yellow-200 to-amber-500 shadow-md border border-amber-300">
                <img 
                  src="/logo.jpg" 
                  alt="Pavitra Jain Meals Logo" 
                  className="h-12 w-auto object-contain rounded-xl bg-white p-0.5" 
                />
              </div>
              <div>
                <div className="flex items-center gap-1.5 leading-none">
                  <span className="font-display font-black text-lg text-amber-200 tracking-tight">
                    Pavitra
                  </span>
                  <span className="font-display font-black text-lg text-emerald-300 tracking-tight">
                    Jain Meals
                  </span>
                </div>
                <span className="text-[10px] text-amber-400/90 font-bold tracking-widest uppercase block mt-1">
                  Jain Rail Bhojan • 100% Satvik Train Delivery
                </span>
              </div>
            </div>
            <p className="text-white/70 leading-relaxed max-w-sm">
              "Shuddh Jain Bhojan, Ab Har Railway Safar Mein." Dedicated to providing pure Jain Satvik food to passengers across all major railway stations in India with 100% Ahimsa discipline.
            </p>
            <p className="text-saffron font-bold text-[11px]">
              FSSAI Master Reg: 10023022001234
            </p>
          </div>

          {/* Col 2: Passenger Services */}
          <div>
            <h4 className="font-bold text-sm text-saffron uppercase tracking-wider mb-3">Passenger Links</h4>
            <ul className="space-y-2 text-white/80">
              <li><Link to="/explore" className="hover:text-saffron transition">Explore Pure Jain Menu</Link></li>
              <li><Link to="/jain-promise" className="hover:text-saffron transition">Our Sacred Food Promise</Link></li>
              <li><Link to="/how-it-works" className="hover:text-saffron transition">How Station Delivery Works</Link></li>
              <li><Link to="/partners" className="hover:text-saffron transition">Verified Kitchen Partners</Link></li>
              <li><Link to="/faq" className="hover:text-saffron transition">Frequently Asked Questions</Link></li>
              <li><Link to="/login" className="hover:text-saffron transition">Passenger Login</Link></li>
              <li><Link to="/register" className="hover:text-saffron transition">Register New Account</Link></li>
            </ul>
          </div>

          {/* Col 3: Partner & Registrations */}
          <div>
            <h4 className="font-bold text-sm text-saffron uppercase tracking-wider mb-3">Partner With Us</h4>
            <ul className="space-y-2 text-white/80">
              <li><Link to="/become-vendor" className="hover:text-saffron transition font-semibold text-saffron">Become a Food Partner</Link></li>
              <li><Link to="/become-delivery-partner" className="hover:text-saffron transition">Become a Delivery Partner</Link></li>
              <li><a href="https://jaintrainfood-x12g.vercel.app/vendor/login" target="_blank" rel="noreferrer" className="hover:text-saffron transition">Vendor Kitchen Portal</a></li>
              <li><a href="https://jaintrainfood-delivery.vercel.app/delivery/login" target="_blank" rel="noreferrer" className="hover:text-saffron transition">Delivery Runner Panel</a></li>
              <li><a href="https://jaintrainfood-admin.vercel.app/admin/login" target="_blank" rel="noreferrer" className="hover:text-saffron transition font-bold text-saffron">Super Admin ERP Portal</a></li>
              <li><Link to="/about" className="hover:text-saffron transition">About Our Mission</Link></li>
              <li><Link to="/contact" className="hover:text-saffron transition">Contact Customer Support</Link></li>
            </ul>
          </div>

          {/* Col 4: 24x7 Helpline & Support */}
          <div className="space-y-3">
            <h4 className="font-bold text-sm text-saffron uppercase tracking-wider mb-3">24x7 Train Helpline</h4>
            <div className="flex items-center space-x-2 text-white/80">
              <Phone size={14} className="text-saffron shrink-0" />
              <span className="font-bold">+91 98200 12345 / 1800-JAIN-MEAL</span>
            </div>
            <div className="flex items-center space-x-2 text-white/80">
              <Mail size={14} className="text-saffron shrink-0" />
              <span>support@pavitrajainmeals.com</span>
            </div>
            <div className="flex items-start space-x-2 text-white/80">
              <MapPin size={14} className="text-saffron shrink-0 mt-0.5" />
              <span>Central Railway Station Terminal, New Delhi - 110001</span>
            </div>
          </div>
        </div>

        {/* Policies & Legal Links */}
        <div className="pt-6 flex flex-col md:flex-row items-center justify-between text-[11px] text-white/60 gap-3 border-t border-white/5">
          <p>© {new Date().getFullYear()} Jain Rail Bhojan (Pavitra Jain Meals). Powered by Central IRCTC & Roundpay Railway Integration Architecture.</p>
          <div className="flex flex-wrap gap-4 text-white/70">
            <Link to="/terms" className="hover:text-saffron transition">Terms & Conditions</Link>
            <Link to="/privacy" className="hover:text-saffron transition">Privacy Policy</Link>
            <Link to="/cancellation-policy" className="hover:text-saffron transition">Cancellation Policy</Link>
            <Link to="/refund-policy" className="hover:text-saffron transition">Refund Policy</Link>
            <Link to="/shipping-delivery-policy" className="hover:text-saffron transition">Shipping & Delivery Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
