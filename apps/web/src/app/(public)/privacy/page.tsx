import Link from 'next/link';

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <div className="mb-10">
          <Link href="/" className="text-sm text-crimson-600 font-medium hover:text-crimson-700">← Back to Home</Link>
          <h1 className="text-3xl font-bold text-navy-900 mt-4">Privacy Policy</h1>
          <p className="text-surface-500 text-sm mt-2">Last updated: May 20, 2026</p>
        </div>

        <div className="prose prose-sm max-w-none space-y-8 text-surface-700">
          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">1. Information We Collect</h2>
            <p className="leading-relaxed">We collect information you provide directly to us, such as when you create an account, post a job, or apply for a position. This includes your name, email address, phone number, resume, academic details, and professional history.</p>
            <p className="leading-relaxed mt-3">We also collect information automatically when you use our platform, including log data, device information, IP addresses, and usage patterns through cookies and similar tracking technologies.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">2. How We Use Your Information</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>To provide, maintain, and improve our services</li>
              <li>To match candidates with relevant job opportunities using AI algorithms</li>
              <li>To send you notifications about application updates, interview schedules, and platform news</li>
              <li>To verify the identity of employers and institutes on our platform</li>
              <li>To comply with applicable laws, including the Digital Personal Data Protection Act, 2023 (DPDP Act)</li>
              <li>To prevent fraud, abuse, and security incidents</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">3. Information Sharing</h2>
            <p className="leading-relaxed">We do not sell your personal data. We share information only in the following circumstances:</p>
            <ul className="list-disc pl-5 space-y-2 mt-3">
              <li><strong>With employers:</strong> Your profile and application details are shared with employers you apply to</li>
              <li><strong>With institutes:</strong> Placement statistics and student data are shared with partnered TPO offices</li>
              <li><strong>Service providers:</strong> We use trusted third-party services for hosting, analytics, and email delivery</li>
              <li><strong>Legal requirements:</strong> We may disclose data when required by law or to protect our rights</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">4. Data Retention</h2>
            <p className="leading-relaxed">We retain your personal data for as long as your account is active or as needed to provide services. You may request deletion of your account and associated data at any time by contacting us at <a href="mailto:privacy@interviewaxis.com" className="text-crimson-600 hover:underline">privacy@interviewaxis.com</a>.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">5. Security</h2>
            <p className="leading-relaxed">We implement industry-standard security measures including 256-bit SSL encryption, secure data storage, and regular security audits to protect your personal information. However, no method of transmission over the internet is 100% secure.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">6. Your Rights (DPDP Act 2023)</h2>
            <p className="leading-relaxed">Under the Digital Personal Data Protection Act, 2023, you have the right to:</p>
            <ul className="list-disc pl-5 space-y-2 mt-3">
              <li>Access the personal data we hold about you</li>
              <li>Correct inaccurate or incomplete personal data</li>
              <li>Erase your personal data (right to be forgotten)</li>
              <li>Nominate another individual to exercise your rights on your behalf</li>
              <li>Withdraw consent for data processing at any time</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">7. Cookies</h2>
            <p className="leading-relaxed">We use cookies and similar technologies to enhance your experience, analyze usage, and personalize content. You can manage cookie preferences through your browser settings. Disabling certain cookies may affect platform functionality.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">8. Contact Us</h2>
            <p className="leading-relaxed">For privacy-related queries, to exercise your rights, or to reach our Data Protection Officer, contact us at:</p>
            <div className="mt-3 p-4 bg-surface-50 rounded-xl text-sm">
              <p><strong>Interview Axis Technologies Pvt. Ltd.</strong></p>
              <p>Email: <a href="mailto:privacy@interviewaxis.com" className="text-crimson-600 hover:underline">privacy@interviewaxis.com</a></p>
              <p>Support: <a href="mailto:support@interviewaxis.com" className="text-crimson-600 hover:underline">support@interviewaxis.com</a></p>
              <p>Website: <a href="https://internship.interviewaxis.com" className="text-crimson-600 hover:underline">internship.interviewaxis.com</a></p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
