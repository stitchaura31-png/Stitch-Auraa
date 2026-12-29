import React, { useState } from 'react';
import { Check, Mail, MessageCircle, Phone } from 'lucide-react';
import type { PageRoute } from '../types';

interface InfoPageProps {
  onNavigate: (route: PageRoute) => void;
}

export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!name.trim() || !email.trim() || !message.trim()) {
      setErr('Please fill in your name, email address, and message.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErr('Please enter a valid email address.');
      return;
    }
    setSent(true);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8 animate-page-settle">
      <div className="border-b border-[#D2AD5C]/20 pb-8">
        <p className="text-xs tracking-[0.14em] text-[#D2AD5C]">Get in touch</p>
        <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium text-[#F3EDE2]">Contact</h1>
        <p className="mt-3 max-w-2xl text-sm sm:text-base text-[#C9BFAF]">
          Questions about a catalog piece, sizing, custom embroidery, or international delivery are answered directly.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6">
          <div className="border border-[#D2AD5C]/20 bg-[#2C231F] p-6 space-y-5">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-[#D2AD5C] mt-0.5 shrink-0" strokeWidth={1.6} />
              <div>
                <p className="text-xs text-[#C9BFAF]">Email</p>
                <a
                  href="mailto:stitchaura31@gmail.com"
                  className="text-sm text-[#F3EDE2] hover:text-[#D2AD5C] transition-colors"
                >
                  stitchaura31@gmail.com
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-[#D2AD5C]/15 pt-5">
              <Phone className="h-5 w-5 text-[#D2AD5C] mt-0.5 shrink-0" strokeWidth={1.6} />
              <div>
                <p className="text-xs text-[#C9BFAF]">Phone</p>
                <a
                  href="tel:+923336343580"
                  className="tnum text-sm text-[#F3EDE2] hover:text-[#D2AD5C] transition-colors"
                >
                  +92 3336 343580
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3 border-t border-[#D2AD5C]/15 pt-5">
              <MessageCircle className="h-5 w-5 text-[#D2AD5C] mt-0.5 shrink-0" strokeWidth={1.6} />
              <div className="space-y-2.5">
                <div>
                  <p className="text-xs text-[#C9BFAF]">WhatsApp</p>
                  <a
                    href="https://wa.me/923336343580"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="tnum text-sm text-[#F3EDE2] hover:text-[#D2AD5C] transition-colors"
                  >
                    +92 3336 343580
                  </a>
                </div>
                <a
                  href="https://wa.me/923336343580"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="press-effect inline-flex min-h-[40px] items-center gap-2 border border-[#D2AD5C]/45 bg-[#3F342F] px-4 py-2 text-xs font-medium text-[#D2AD5C] hover:border-[#D2AD5C] hover:text-[#DFBF75] transition-colors"
                >
                  <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.7} />
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7">
          {sent ? (
            <div className="border border-[#D2AD5C]/30 bg-[#2C231F] p-8 space-y-4">
              <div className="flex items-center gap-3 text-[#D2AD5C]">
                <Check className="h-5 w-5" />
                <span className="font-serif text-2xl text-[#F3EDE2]">Message drafted</span>
              </div>
              <p className="text-sm text-[#C9BFAF]">
                Direct contact form email relay and Turnstile verification connect in Phase 5. Right now, you can reach us immediately at{' '}
                <a href="mailto:stitchaura31@gmail.com" className="text-[#D2AD5C] underline">
                  stitchaura31@gmail.com
                </a>{' '}
                or on WhatsApp at{' '}
                <a
                  href="https://wa.me/923336343580"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tnum text-[#D2AD5C] underline"
                >
                  +92 3336 343580
                </a>.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSent(false);
                  setMessage('');
                }}
                className="press-effect border border-[#D2AD5C]/35 px-5 py-2 text-sm text-[#F3EDE2] hover:border-[#D2AD5C] cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="ct-name" className="block text-sm text-[#C9BFAF] mb-1.5">Name *</label>
                  <input id="ct-name" type="text" required value={name} onChange={(e) => setName(e.target.value)} className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none" />
                </div>
                <div>
                  <label htmlFor="ct-email" className="block text-sm text-[#C9BFAF] mb-1.5">Email *</label>
                  <input id="ct-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none" />
                </div>
              </div>
              <div>
                <label htmlFor="ct-msg" className="block text-sm text-[#C9BFAF] mb-1.5">Message *</label>
                <textarea id="ct-msg" rows={5} required maxLength={2000} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-3 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none" />
              </div>
              {err && <p className="text-sm text-[#E8A87C]" role="alert">{err}</p>}
              <button
                type="submit"
                className="press-effect min-h-[46px] bg-[#D2AD5C] px-7 py-3 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] cursor-pointer"
              >
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function SizeGuidePage({ onNavigate }: InfoPageProps) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 animate-page-settle space-y-10">
      <div className="border-b border-[#D2AD5C]/20 pb-8">
        <p className="text-xs tracking-[0.14em] text-[#D2AD5C]">Tailoring Reference</p>
        <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium text-[#F3EDE2]">Size Guide</h1>
        <p className="mt-3 max-w-2xl text-sm sm:text-base text-[#C9BFAF]">
          Orthodox vestments are tailored to wear comfortably over a cassock. Take measurements in centimetres with a soft tape measure over the garment you wear beneath.
        </p>
      </div>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-medium text-[#F3EDE2]">How to Measure</h2>
        <div className="overflow-x-auto border border-[#D2AD5C]/20 bg-[#2C231F]">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#D2AD5C]/20 text-xs text-[#D2AD5C]">
              <tr>
                <th className="px-4 py-3 font-medium">Measurement</th>
                <th className="px-4 py-3 font-medium">Where to measure</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D2AD5C]/10 text-[#F3EDE2]">
              <tr><td className="px-4 py-3 font-medium">Height</td><td className="px-4 py-3 text-[#C9BFAF]">Standing straight from crown of head to floor, barefoot or in liturgical shoes.</td></tr>
              <tr><td className="px-4 py-3 font-medium">Chest</td><td className="px-4 py-3 text-[#C9BFAF]">Around the fullest part of the chest over your inner cassock.</td></tr>
              <tr><td className="px-4 py-3 font-medium">Shoulders</td><td className="px-4 py-3 text-[#C9BFAF]">Across the back from shoulder seam to shoulder seam.</td></tr>
              <tr><td className="px-4 py-3 font-medium">Sleeve length</td><td className="px-4 py-3 text-[#C9BFAF]">From shoulder edge down the outer arm to the wrist bone.</td></tr>
              <tr><td className="px-4 py-3 font-medium">Back length</td><td className="px-4 py-3 text-[#C9BFAF]">From base of the collar straight down the back to desired hem.</td></tr>
              <tr><td className="px-4 py-3 font-medium">Collar</td><td className="px-4 py-3 text-[#C9BFAF]">Around the neck comfortably with two fingers of ease.</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-serif text-2xl font-medium text-[#F3EDE2]">Standard Reference Chart (cm)</h2>
        <p className="text-xs text-[#C9BFAF]">General starting guidance only — custom measurements are recommended for the best drape.</p>
        <div className="overflow-x-auto border border-[#D2AD5C]/20 bg-[#2C231F]">
          <table className="w-full text-left text-sm tnum">
            <thead className="border-b border-[#D2AD5C]/20 text-xs text-[#D2AD5C]">
              <tr>
                <th className="px-4 py-3 font-medium">Size</th>
                <th className="px-4 py-3 font-medium">Height</th>
                <th className="px-4 py-3 font-medium">Chest</th>
                <th className="px-4 py-3 font-medium">Shoulders</th>
                <th className="px-4 py-3 font-medium">Back length</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D2AD5C]/10 text-[#F3EDE2]">
              <tr><td className="px-4 py-3">Small</td><td className="px-4 py-3">165 – 170</td><td className="px-4 py-3">94 – 98</td><td className="px-4 py-3">43 – 45</td><td className="px-4 py-3">132 – 136</td></tr>
              <tr><td className="px-4 py-3">Medium</td><td className="px-4 py-3">171 – 177</td><td className="px-4 py-3">99 – 106</td><td className="px-4 py-3">45 – 47</td><td className="px-4 py-3">137 – 142</td></tr>
              <tr><td className="px-4 py-3">Large</td><td className="px-4 py-3">178 – 184</td><td className="px-4 py-3">107 – 114</td><td className="px-4 py-3">48 – 50</td><td className="px-4 py-3">143 – 148</td></tr>
              <tr><td className="px-4 py-3">XL</td><td className="px-4 py-3">185 – 192</td><td className="px-4 py-3">115 – 124</td><td className="px-4 py-3">50 – 53</td><td className="px-4 py-3">149 – 155</td></tr>
            </tbody>
          </table>
        </div>
      </section>

      <div>
        <button
          type="button"
          onClick={() => onNavigate({ name: 'custom-design' })}
          className="press-effect min-h-[46px] bg-[#D2AD5C] px-7 py-3 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] cursor-pointer"
        >
          Request custom measurements
        </button>
      </div>
    </div>
  );
}

interface PolicyDocProps {
  title: string;
  subtitle: string;
  sections: { heading: string; body: string }[];
}

function PolicyDoc({ title, subtitle, sections }: PolicyDocProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 animate-page-settle space-y-8">
      <div className="border-b border-[#D2AD5C]/20 pb-6">
        <h1 className="font-serif text-3xl sm:text-5xl font-medium text-[#F3EDE2]">{title}</h1>
        <p className="mt-3 text-sm text-[#C9BFAF]">{subtitle}</p>
      </div>
      <div className="space-y-7">
        {sections.map((s) => (
          <section key={s.heading} className="space-y-2">
            <h2 className="font-serif text-2xl font-medium text-[#D2AD5C]">{s.heading}</h2>
            <p className="text-sm sm:text-base leading-relaxed text-[#F3EDE2]/90">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}

export function ShippingPage() {
  return (
    <PolicyDoc
      title="Shipping"
      subtitle="International delivery information for Stitch Auraa orders."
      sections={[
        {
          heading: 'International Dispatch',
          body: 'Stitch Auraa ships to international parishes and clergy. Because parcel weight and courier rates vary by country and garment set, exact shipping costs are confirmed in your order quote before bank transfer payment.',
        },
        {
          heading: 'Preparation Time',
          body: 'Catalog pieces and bespoke custom designs require tailoring and embroidery inspection before packing. Estimated dispatch dates are provided individually once your order request is confirmed.',
        },
        {
          heading: 'Customs and Duties',
          body: 'Any import duties, VAT, or customs fees required by the destination country are the responsibility of the recipient unless explicitly agreed otherwise in writing.',
        },
        {
          heading: 'Owner Setup Note',
          body: 'Before launch, please add your preferred international couriers, estimated transit windows, and origin city here.',
        },
      ]}
    />
  );
}

export function ReturnsPage() {
  return (
    <PolicyDoc
      title="Returns"
      subtitle="Inspection, alteration, and return policy guidance."
      sections={[
        {
          heading: 'Catalog Items',
          body: 'Unworn, unwashed catalog items should be reported promptly upon delivery if damaged in transit or if an incorrect item was sent. Contact stitchaura31@gmail.com with your order reference and photographs.',
        },
        {
          heading: 'Custom Commissions',
          body: 'Vestments and shrouds embroidered to individual measurements, colours, or custom iconography cannot generally be resold. Please review measurements carefully using the Size Guide before confirming production.',
        },
        {
          heading: 'Owner Setup Note',
          body: 'Before launch, specify your exact return window (in days), return shipping address, and refund/exchange conditions.',
        },
      ]}
    />
  );
}

export function PrivacyPage() {
  return (
    <PolicyDoc
      title="Privacy Policy"
      subtitle="How Stitch Auraa handles customer contact, measurement, and order information."
      sections={[
        {
          heading: 'Information Collected',
          body: 'When you place an order request or custom design inquiry, we ask only for information needed to prepare and deliver your garments: your name, email address, phone/WhatsApp (optional), shipping address, measurements, and any reference image you upload.',
        },
        {
          heading: 'How Information Is Used',
          body: 'Your details are used strictly to communicate about your order, confirm shipping and payment, tailor your vestments, and handle customer support. Stitch Auraa does not sell personal information to third parties.',
        },
        {
          heading: 'Contact for Privacy Requests',
          body: 'To request access to or deletion of your order details, email stitchaura31@gmail.com.',
        },
      ]}
    />
  );
}

export function TermsPage() {
  return (
    <PolicyDoc
      title="Terms of Service"
      subtitle="Terms governing catalog orders and bespoke commissions from Stitch Auraa."
      sections={[
        {
          heading: 'Pricing and Currency',
          body: 'All catalog prices are displayed in Euro (EUR). Out-of-stock designs listed without a price are available only as custom inquiries. Shipping costs are quoted individually before payment.',
        },
        {
          heading: 'Order Acceptance',
          body: 'Submitting an order request creates a reservation request, not a final charge. Orders enter production once availability, measurements, shipping cost, and bank transfer payment are confirmed in writing.',
        },
        {
          heading: 'Natural Variation in Needlework',
          body: 'Slight variations in embroidery tone, woven brocade sheen, or screen colour calibration may occur between catalog photographs and finished garments.',
        },
      ]}
    />
  );
}
