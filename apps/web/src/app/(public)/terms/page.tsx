import Link from 'next/link';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white">
      <div className="max-w-3xl mx-auto px-6 py-16">
        <div className="mb-10">
          <Link href="/" className="text-sm text-crimson-600 font-medium hover:text-crimson-700">← Back to Home</Link>
          <h1 className="text-3xl font-bold text-navy-900 mt-4">Terms & Conditions</h1>
          <p className="text-surface-500 text-sm mt-2">Last updated: May 20, 2026</p>
        </div>

        <div className="prose prose-sm max-w-none space-y-8 text-surface-700">
          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">1. Acceptance of Terms</h2>
            <p className="leading-relaxed">By accessing or using Interview Axis (&quot;the Platform&quot;), you agree to be bound by these Terms and Conditions. If you do not agree, you may not use the Platform. These terms apply to all users including candidates, employers, institutes, and administrators.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">2. Eligibility</h2>
            <p className="leading-relaxed">You must be at least 18 years of age to create an account. By registering, you represent that all information provided is accurate, complete, and up-to-date. Misrepresentation of qualifications, identity, or organizational affiliation is grounds for immediate account termination.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">3. Account Responsibilities</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>You are responsible for maintaining the confidentiality of your account credentials</li>
              <li>You must notify us immediately of any unauthorized use of your account</li>
              <li>You may not share your account with others or create multiple accounts</li>
              <li>We reserve the right to suspend or terminate accounts that violate these terms</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">4. Employer & Institute Obligations</h2>
            <p className="leading-relaxed">Employers and institutes using the Platform agree to:</p>
            <ul className="list-disc pl-5 space-y-2 mt-3">
              <li>Post only genuine, accurate job opportunities and campus drive information</li>
              <li>Comply with all applicable labour laws and equal opportunity employment regulations</li>
              <li>Not use candidate data for purposes beyond recruitment as stated on the Platform</li>
              <li>Complete verification processes to maintain a trustworthy ecosystem</li>
              <li>Respond to candidate applications in a timely and professional manner</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">5. Candidate Obligations</h2>
            <ul className="list-disc pl-5 space-y-2">
              <li>Upload accurate resumes, portfolios, and academic credentials</li>
              <li>Apply only to positions you are genuinely interested in and qualified for</li>
              <li>Attend scheduled interviews or notify employers promptly if unable to do so</li>
              <li>Not engage in fraudulent application practices</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">6. Prohibited Activities</h2>
            <p className="leading-relaxed">You agree not to:</p>
            <ul className="list-disc pl-5 space-y-2 mt-3">
              <li>Scrape, crawl, or extract data from the Platform using automated tools</li>
              <li>Post spam, fraudulent listings, or misleading content</li>
              <li>Harass, abuse, or discriminate against other users</li>
              <li>Attempt to circumvent any security or access controls</li>
              <li>Use the Platform for any unlawful purpose</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">7. Intellectual Property</h2>
            <p className="leading-relaxed">All content on the Platform, including logos, designs, software, and text, is the property of Interview Axis Technologies Pvt. Ltd. and is protected under applicable intellectual property laws. You may not reproduce, distribute, or create derivative works without our written consent.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">8. Limitation of Liability</h2>
            <p className="leading-relaxed">Interview Axis is a platform that connects candidates with employers. We do not guarantee employment outcomes, accuracy of third-party listings, or the conduct of any user. Our liability is limited to the maximum extent permitted under applicable law.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">9. Subscription & Payments</h2>
            <p className="leading-relaxed">Paid plans for employers are billed as described at the time of purchase. All fees are non-refundable except as required by law. We reserve the right to modify pricing with 30 days&apos; notice to active subscribers.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">10. Governing Law</h2>
            <p className="leading-relaxed">These Terms are governed by the laws of India. Any disputes shall be subject to the exclusive jurisdiction of courts in Mumbai, Maharashtra. These Terms are subject to the Information Technology Act, 2000 and the Digital Personal Data Protection Act, 2023.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">11. Changes to Terms</h2>
            <p className="leading-relaxed">We may update these Terms at any time. Continued use of the Platform after changes constitutes acceptance of the revised Terms. We will notify registered users of material changes via email.</p>
          </section>

          <section>
            <h2 className="text-lg font-bold text-navy-800 mb-3">12. Contact</h2>
            <div className="p-4 bg-surface-50 rounded-xl text-sm">
              <p><strong>Interview Axis Technologies Pvt. Ltd.</strong></p>
              <p>Email: <a href="mailto:legal@interviewaxis.com" className="text-crimson-600 hover:underline">legal@interviewaxis.com</a></p>
              <p>Support: <a href="mailto:support@interviewaxis.com" className="text-crimson-600 hover:underline">support@interviewaxis.com</a></p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
