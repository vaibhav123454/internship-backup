'use client';

import { motion } from 'framer-motion';
import { UserPlus, Sparkles, Send, Handshake } from 'lucide-react';

const steps = [
  {
    icon: UserPlus,
    step: '01',
    title: 'Create Your Profile',
    desc: 'Build a professional profile in minutes. Add your education, skills, and projects. Our AI scores your profile and suggests improvements.',
    color: 'from-blue-500 to-blue-600',
    bgLight: 'bg-blue-50',
    textColor: 'text-blue-600',
  },
  {
    icon: Sparkles,
    step: '02',
    title: 'Get AI-Matched',
    desc: "Our intelligent engine analyzes your profile and instantly matches you with opportunities that fit your skills, experience, and career goals.",
    color: 'from-crimson-500 to-crimson-600',
    bgLight: 'bg-crimson-50',
    textColor: 'text-crimson-500',
  },
  {
    icon: Send,
    step: '03',
    title: 'Apply with One Click',
    desc: "Apply to multiple opportunities with your saved profile and resume. Track your applications in real-time from a single dashboard.",
    color: 'from-purple-500 to-purple-600',
    bgLight: 'bg-purple-50',
    textColor: 'text-purple-600',
  },
  {
    icon: Handshake,
    step: '04',
    title: 'Get Hired',
    desc: "Receive interview invites, manage schedules, and land your dream offer — all tracked in one place. Begin your career journey.",
    color: 'from-green-500 to-green-600',
    bgLight: 'bg-green-50',
    textColor: 'text-green-600',
  },
];

export function HowItWorksSection() {
  return (
    <section className="py-24 bg-surface-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 text-crimson-500 font-semibold text-sm mb-2">
            <div className="w-5 h-0.5 bg-crimson-500 rounded" />
            How It Works
          </div>
          <h2 className="text-3xl font-bold text-navy-800">Land Your Dream Role in 4 Steps</h2>
          <p className="text-surface-500 mt-3 max-w-xl mx-auto">
            From profile creation to offer acceptance — Interviewaxis streamlines every step.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 relative">
          {/* Connecting line (desktop) */}
          <div className="hidden lg:block absolute top-16 left-1/8 right-1/8 h-0.5 bg-surface-200 z-0" />

          {steps.map((step, i) => (
            <motion.div
              key={step.step}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="relative z-10"
            >
              <div className="ia-card p-6 text-center hover:shadow-card-lg transition-shadow">
                {/* Step number */}
                <div className="absolute -top-3 right-5 text-6xl font-black text-surface-100 leading-none select-none">
                  {step.step}
                </div>

                {/* Icon */}
                <div className={`inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br ${step.color} mb-5 shadow-md`}>
                  <step.icon className="w-7 h-7 text-white" />
                </div>

                <h3 className="text-lg font-bold text-navy-800 mb-3">{step.title}</h3>
                <p className="text-sm text-surface-500 leading-relaxed">{step.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
