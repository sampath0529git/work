'use client';

import { useState } from 'react';
import { z } from 'zod';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name').max(120),
  email: z.string().trim().email('Please enter a valid UK or international email address'),
  topic: z.enum(['calculator-feedback', 'tax-rate-update', 'accessibility', 'general']),
  message: z.string().trim().min(15, 'Please share at least 15 characters').max(2000),
});

export function ContactFormClient({ contactEmail }: { contactEmail: string | null }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState<'calculator-feedback' | 'tax-rate-update' | 'accessibility' | 'general'>(
    'calculator-feedback',
  );
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const parsed = contactSchema.safeParse({ name, email, topic, message });
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      setErrors({
        name: fieldErrors.name?.[0] ?? '',
        email: fieldErrors.email?.[0] ?? '',
        message: fieldErrors.message?.[0] ?? '',
      });
      setSubmitted(false);
      return;
    }

    setErrors({});
    setSubmitted(true);
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-xl border border-[#E2E8F0]/90 bg-white/80 p-6 backdrop-blur-md shadow-[0_8px_28px_-14px_rgba(23,32,51,0.09),inset_0_1px_0_0_rgba(255,255,255,0.92)]"
    >
      <div>
        <label htmlFor="contact-name" className="block text-sm font-medium text-[#172033]">
          Your name
        </label>
        <input
          id="contact-name"
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033] focus:border-[#007958] focus:outline-none"
        />
        {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
      </div>

      <div>
        <label htmlFor="contact-email" className="block text-sm font-medium text-[#172033]">
          Email address
        </label>
        <input
          id="contact-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033] focus:border-[#007958] focus:outline-none"
        />
        {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
      </div>

      <div>
        <label htmlFor="contact-topic" className="block text-sm font-medium text-[#172033]">
          Enquiry topic
        </label>
        <select
          id="contact-topic"
          value={topic}
          onChange={(e) =>
            setTopic(
              e.target.value as 'calculator-feedback' | 'tax-rate-update' | 'accessibility' | 'general',
            )
          }
          className="mt-1.5 min-h-[44px] w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm text-[#172033] focus:border-[#007958] focus:outline-none"
        >
          <option value="calculator-feedback">Calculator feedback or bug report</option>
          <option value="tax-rate-update">2026/27 tax rate or circular update</option>
          <option value="accessibility">Accessibility improvement</option>
          <option value="general">General enquiry</option>
        </select>
      </div>

      <div>
        <label htmlFor="contact-message" className="block text-sm font-medium text-[#172033]">
          Message
        </label>
        <textarea
          id="contact-message"
          rows={5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="mt-1.5 w-full rounded-lg border border-[#E2E8F0] px-3 py-2 text-sm text-[#172033] focus:border-[#007958] focus:outline-none"
        />
        {errors.message && <p className="mt-1 text-xs text-red-600">{errors.message}</p>}
      </div>

      <button
        type="submit"
        className="min-h-[44px] rounded-full bg-[#007958] px-6 py-2.5 text-sm font-bold text-white hover:bg-[#006348] transition-colors"
      >
        Prepare message
      </button>

      {submitted && (
        <div
          role="status"
          className="rounded-lg border border-[#007958]/30 bg-[#ECFDF5] p-4 text-sm text-[#172033]"
        >
          {contactEmail ? (
            <p>
              Your enquiry has been validated. Because My Work Calculators does not store contact
              submissions in a database, please send it directly via{' '}
              <a
                href={`mailto:${contactEmail}?subject=${encodeURIComponent(`[My Work Calculators] ${topic}`)}&body=${encodeURIComponent(`From: ${name} (${email})\n\n${message}`)}`}
                className="font-semibold text-[#005EB8] underline"
              >
                {contactEmail}
              </a>
              .
            </p>
          ) : (
            <p>
              Your enquiry passed local validation. No live owner mailbox or form backend is
              configured yet (`NEXT_PUBLIC_CONTACT_EMAIL` is unset)—the site owner must add their
              official contact email before production launch.
            </p>
          )}
        </div>
      )}
    </form>
  );
}
