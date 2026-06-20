'use client';

import { motion } from 'framer-motion';
import { Star, Quote } from 'lucide-react';

const testimonials = [
  {
    name: 'Priya Sharma',
    role: 'SDE Intern → Full-time',
    company: 'Google',
    avatar: 'PS',
    rating: 5,
    quote: "Interviewaxis matched me with Google before I even applied! The AI recommendations were spot-on and the application process was seamless.",
    tag: 'Candidate',
    tagColor: 'badge-navy',
  },
  {
    name: 'Rajesh Mehta',
    role: 'HR Manager',
    company: 'Razorpay',
    avatar: 'RM',
    rating: 5,
    quote: "We reduced our time-to-hire by 65%. The campus hiring tools and AI screening are genuinely world-class. Our best hiring tool by far.",
    tag: 'Employer',
    tagColor: 'badge-crimson',
  },
  {
    name: 'Dr. Anita Verma',
    role: 'Training & Placement Officer',
    company: 'IIT Bombay',
    avatar: 'AV',
    rating: 5,
    quote: "The TPO dashboard is exceptional. We manage 2,400 students, track every placement, and generate NAAC reports in one click. Unmatched.",
    tag: 'Institute',
    tagColor: 'bg-green-100 text-green-700',
  },
  {
    name: 'Arjun Nair',
    role: 'Product Manager Intern',
    company: 'Flipkart',
    avatar: 'AN',
    rating: 5,
    quote: "Got 3 interview calls within a week of completing my profile. The AI career score told me exactly what to improve. Absolute game-changer.",
    tag: 'Candidate',
    tagColor: 'badge-navy',
  },
  {
    name: 'Kavya Reddy',
    role: 'Campus Recruitment Lead',
    company: 'Infosys',
    avatar: 'KR',
    rating: 5,
    quote: "We run 50+ campus drives per year. Interviewaxis makes coordinating with 200+ institutes trivially easy. The data quality is superb.",
    tag: 'Employer',
    tagColor: 'badge-crimson',
  },
  {
    name: 'Prof. Sanjay Gupta',
    role: 'Dean, Placements',
    company: 'BITS Pilani',
    avatar: 'SG',
    rating: 5,
    quote: "Student adoption was 95% in the first month. The platform is intuitive, the employer network is massive, and support is always responsive.",
    tag: 'Institute',
    tagColor: 'bg-green-100 text-green-700',
  },
];

function StarRating({ count }: { count: number }) {
  return (
    <div className="flex gap-0.5">
      {Array.from({ length: count }).map((_, i) => (
        <Star key={i} className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
      ))}
    </div>
  );
}

function Avatar({ initials }: { initials: string }) {
  const colors = ['bg-navy-700', 'bg-crimson-600', 'bg-purple-600', 'bg-blue-600', 'bg-green-600', 'bg-amber-600'];
  const color = colors[initials.charCodeAt(0) % colors.length];
  return (
    <div className={`w-10 h-10 rounded-full ${color} text-white flex items-center justify-center font-bold text-sm shrink-0`}>
      {initials}
    </div>
  );
}

export function TestimonialsSection() {
  return (
    <section className="py-24 bg-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 text-crimson-500 font-semibold text-sm mb-2">
            <div className="w-5 h-0.5 bg-crimson-500 rounded" />
            Testimonials
          </div>
          <h2 className="text-3xl font-bold text-navy-800">Loved by Candidates, Employers & Institutes</h2>
          <p className="text-surface-500 mt-3">
            Real stories from real users across India.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-30px' }}
              transition={{ duration: 0.4, delay: i * 0.08 }}
              className="ia-card p-6 flex flex-col gap-4"
            >
              {/* Quote icon */}
              <Quote className="w-8 h-8 text-crimson-100" />

              {/* Quote */}
              <p className="text-surface-700 text-sm leading-relaxed flex-1">
                "{t.quote}"
              </p>

              {/* Rating */}
              <StarRating count={t.rating} />

              {/* Author */}
              <div className="flex items-center gap-3 pt-3 border-t border-surface-100">
                <Avatar initials={t.avatar} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-navy-800">{t.name}</div>
                  <div className="text-xs text-surface-500 truncate">{t.role} · {t.company}</div>
                </div>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${t.tagColor}`}>
                  {t.tag}
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
