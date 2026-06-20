'use client';

import { motion } from 'framer-motion';

const LOGOS = [
  { name: 'Google', width: 80 },
  { name: 'Microsoft', width: 110 },
  { name: 'Amazon', width: 90 },
  { name: 'Flipkart', width: 85 },
  { name: 'Infosys', width: 80 },
  { name: 'TCS', width: 60 },
  { name: 'Wipro', width: 75 },
  { name: 'Swiggy', width: 70 },
  { name: 'Zomato', width: 80 },
  { name: 'Razorpay', width: 95 },
  { name: 'CRED', width: 65 },
  { name: 'Meesho', width: 85 },
];

export function TrustBarSection() {
  return (
    <section className="py-14 bg-surface-50 border-y border-surface-200 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <p className="text-center text-xs font-semibold text-surface-400 uppercase tracking-widest mb-8">
          Trusted by 50,000+ companies including
        </p>
        <div className="relative">
          {/* Fade edges */}
          <div className="absolute left-0 top-0 bottom-0 w-20 bg-gradient-to-r from-surface-50 to-transparent z-10" />
          <div className="absolute right-0 top-0 bottom-0 w-20 bg-gradient-to-l from-surface-50 to-transparent z-10" />

          <div className="flex items-center gap-12 animate-[scroll_30s_linear_infinite]">
            {[...LOGOS, ...LOGOS].map((logo, i) => (
              <div
                key={`${logo.name}-${i}`}
                className="shrink-0 text-surface-300 font-bold text-lg tracking-tight whitespace-nowrap hover:text-navy-800 transition-colors cursor-default"
                style={{ fontSize: Math.max(14, logo.width / 7) }}
              >
                {logo.name}
              </div>
            ))}
          </div>
        </div>

        <style jsx>{`
          @keyframes scroll {
            from { transform: translateX(0); }
            to { transform: translateX(-50%); }
          }
        `}</style>
      </div>
    </section>
  );
}
