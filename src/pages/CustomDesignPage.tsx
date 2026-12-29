import React, { useMemo, useState } from 'react';
import { Check, Upload, X } from 'lucide-react';
import { TurnstileWidget } from '../components/TurnstileWidget';
import { useCatalog } from '../context/CatalogContext';
import { createCustomRequestInDb, type ReferencePhotoAttachment } from '../lib/storefrontDb';
import type { CustomRequestRecord, PageRoute } from '../types';

interface CustomDesignPageProps {
  refSlug?: string;
  onNavigate: (route: PageRoute) => void;
  onSubmitRequest: (req: CustomRequestRecord) => void;
}

const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/webp'];

export function CustomDesignPage({ refSlug, onNavigate, onSubmitRequest }: CustomDesignPageProps) {
  const { sections, getProductBySlug, getSectionBySlug } = useCatalog();
  const refProduct = useMemo(() => (refSlug ? getProductBySlug(refSlug) : undefined), [refSlug, getProductBySlug]);
  const refSection = refProduct ? getSectionBySlug(refProduct.section) : undefined;

  const [garment, setGarment] = useState(refSection?.name ?? sections[0]?.name ?? 'Priest Vestments');
  const [fabric, setFabric] = useState('Velvet');
  const [primaryColor, setPrimaryColor] = useState('');
  const [embroideryColor, setEmbroideryColor] = useState('Gold');
  const [measurements, setMeasurements] = useState({
    heightCm: '',
    chestCm: '',
    shouldersCm: '',
    sleeveCm: '',
    lengthCm: '',
    collarCm: '',
  });
  const [embroideryNotes, setEmbroideryNotes] = useState(
    refProduct ? `Based on catalog design ${refProduct.code ?? refProduct.name}. ` : ''
  );
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCountry, setCustomerCountry] = useState('');
  const [refFile, setRefFile] = useState<{
    name: string;
    previewUrl: string;
    attachment: ReferencePhotoAttachment;
  } | null>(null);
  const [fileError, setFileError] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [submittedEmailSent, setSubmittedEmailSent] = useState(false);
  const [turnstileActive, setTurnstileActive] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileReset, setTurnstileReset] = useState(0);

  const compressImageFile = (file: File): Promise<ReferencePhotoAttachment> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Invalid image file.'));
        img.onload = () => {
          const maxSide = 900;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const width = Math.max(1, Math.round(img.width * scale));
          const height = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Canvas unavailable.'));
            return;
          }
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
          const sizeBytes = Math.round((dataUrl.length * 3) / 4);
          if (sizeBytes > 510_000) {
            const smallerUrl = canvas.toDataURL('image/jpeg', 0.62);
            const smallerBytes = Math.round((smallerUrl.length * 3) / 4);
            if (smallerBytes > 510_000) {
              reject(new Error('Compressed image is still too large. Please pick a simpler image.'));
              return;
            }
            resolve({ fileName: file.name, mimeType: 'image/jpeg', dataUrl: smallerUrl, sizeBytes: smallerBytes });
            return;
          }
          resolve({ fileName: file.name, mimeType: 'image/jpeg', dataUrl, sizeBytes });
        };
        img.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_MIME.includes(file.type)) {
      setFileError('Please select a JPEG, PNG, or WebP image file.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setFileError('Image must be 5 MB or smaller.');
      return;
    }
    try {
      const attachment = await compressImageFile(file);
      setRefFile({ name: file.name, previewUrl: attachment.dataUrl, attachment });
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'Unable to process image.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!customerName.trim() || !customerEmail.trim() || !customerCountry.trim()) {
      setFormError('Please fill in your name, email address, and country.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      setFormError('Please enter a valid email address.');
      return;
    }

    const requestRef = `CD-${Date.now().toString(36).toUpperCase().slice(-6)}`;
    const record: CustomRequestRecord = {
      requestRef,
      createdAt: new Date().toISOString(),
      status: 'New',
      garment,
      referenceProductCode: refProduct?.code,
      fabric,
      primaryColor: primaryColor.trim(),
      embroideryColor: embroideryColor.trim(),
      measurements: { ...measurements },
      embroideryNotes: embroideryNotes.trim(),
      customerName: customerName.trim(),
      customerEmail: customerEmail.trim(),
      customerPhone: customerPhone.trim(),
      customerCountry: customerCountry.trim(),
      referenceFileName: refFile?.name,
      hasReferencePhoto: Boolean(refFile?.attachment),
      emailStatus: 'pending',
    };

    if (turnstileActive && !turnstileToken) {
      setFormError('Please complete the human verification check before submitting your request.');
      return;
    }

    setSubmitting(true);
    try {
      await createCustomRequestInDb(record, refFile?.attachment ?? null);

      let emailSent = false;
      try {
        const notifyRes = await fetch('/api/notify/custom-request', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestRef: record.requestRef,
            garment: record.garment,
            referenceProductCode: record.referenceProductCode,
            fabric: record.fabric,
            primaryColor: record.primaryColor,
            embroideryColor: record.embroideryColor,
            measurements: record.measurements,
            embroideryNotes: record.embroideryNotes,
            customerName: record.customerName,
            customerEmail: record.customerEmail,
            customerPhone: record.customerPhone,
            customerCountry: record.customerCountry,
            referenceFileName: record.referenceFileName,
            hasReferencePhoto: record.hasReferencePhoto,
            ...(turnstileToken ? { turnstileToken } : {}),
          }),
        });
        if (notifyRes.ok) {
          const notifyData = (await notifyRes.json()) as { emailStatus?: string };
          emailSent = notifyData.emailStatus === 'sent';
          record.emailStatus = (notifyData.emailStatus as CustomRequestRecord['emailStatus']) ?? 'pending';
        }
      } catch {
        record.emailStatus = 'failed';
      }

      setSubmittedEmailSent(emailSent);
      onSubmitRequest(record);
      setSubmittedRef(requestRef);
    } catch {
      setFormError('Could not save your request right now. Please try again or email stitchaura31@gmail.com.');
    } finally {
      setSubmitting(false);
      setTurnstileReset((n) => n + 1);
    }
  };

  if (submittedRef) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 animate-page-settle">
        <div className="border border-[#D2AD5C]/30 bg-[#2C231F] p-8 sm:p-10 text-center space-y-5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center border border-[#D2AD5C]/50 text-[#D2AD5C]">
            <Check className="h-6 w-6" strokeWidth={1.8} />
          </div>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#F3EDE2]">
            Custom design request saved
          </h1>
          <p className="text-sm text-[#C9BFAF]">
            Reference number: <span className="tnum font-semibold text-[#D2AD5C]">{submittedRef}</span>
          </p>
          <p className="text-sm leading-relaxed text-[#C9BFAF]">
            {submittedEmailSent
              ? 'Your commission details and reference photo are saved privately, and confirmation emails have been sent to you and Stitch Auraa.'
              : 'Your commission details and any attached reference photo are saved privately in the Stitch Auraa database for review. For urgent questions, reach us on WhatsApp at +92 3336 343580.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-3">
            <button
              type="button"
              onClick={() => onNavigate({ name: 'products' })}
              className="press-effect min-h-[44px] bg-[#D2AD5C] px-6 py-2.5 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] cursor-pointer"
            >
              Browse catalog
            </button>
            <button
              type="button"
              onClick={() => setSubmittedRef(null)}
              className="press-effect min-h-[44px] border border-[#D2AD5C]/35 px-6 py-2.5 text-sm text-[#F3EDE2] hover:border-[#D2AD5C] cursor-pointer"
            >
              Submit another request
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8 animate-page-settle">
      <div className="border-b border-[#D2AD5C]/20 pb-8">
        <p className="text-xs tracking-[0.14em] text-[#D2AD5C]">Bespoke Commissions</p>
        <h1 className="mt-2 font-serif text-3xl sm:text-5xl font-medium text-[#F3EDE2]">
          Custom Design Request
        </h1>
        <p className="mt-3 max-w-2xl text-sm sm:text-base text-[#C9BFAF]">
          Share your preferred garment type, fabric, colours, measurements, and embroidery instructions. Every custom piece is quoted individually in Euro before work begins.
        </p>
        {refProduct && (
          <p className="mt-3 text-sm text-[#D2AD5C]">
            Referenced catalog piece: {refProduct.name}
            {refProduct.code ? ` (${refProduct.code})` : ''}
          </p>
        )}
      </div>

      <form onSubmit={handleSubmit} className="mt-10 space-y-10" noValidate>
        {/* Garment & materials */}
        <section className="space-y-5">
          <h2 className="font-serif text-2xl font-medium text-[#F3EDE2]">01. Garment and Materials</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="cd-garment" className="block text-sm text-[#C9BFAF] mb-1.5">
                Garment type
              </label>
              <select
                id="cd-garment"
                value={garment}
                onChange={(e) => setGarment(e.target.value)}
                className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
              >
                {sections.map((sec) => (
                  <option key={sec.slug} value={sec.name}>
                    {sec.name}
                  </option>
                ))}
                <option value="Full Matching Set">Full Matching Set</option>
                <option value="Other Liturgical Textile">Other Liturgical Textile</option>
              </select>
            </div>

            <div>
              <label htmlFor="cd-fabric" className="block text-sm text-[#C9BFAF] mb-1.5">
                Preferred fabric
              </label>
              <select
                id="cd-fabric"
                value={fabric}
                onChange={(e) => setFabric(e.target.value)}
                className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
              >
                <option value="Velvet">Velvet</option>
                <option value="Brocade / Jacquard">Brocade / Jacquard</option>
                <option value="Silk Blend">Silk Blend</option>
                <option value="Cotton / Linen Blend">Cotton / Linen Blend</option>
                <option value="Gabardine">Gabardine</option>
                <option value="Recommend for me">Recommend for me</option>
              </select>
            </div>

            <div>
              <label htmlFor="cd-color" className="block text-sm text-[#C9BFAF] mb-1.5">
                Main garment colour
              </label>
              <input
                id="cd-color"
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                placeholder="e.g. Deep burgundy, ivory, forest green"
                className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] placeholder:text-[#C9BFAF]/50 focus:border-[#D2AD5C] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="cd-emb-color" className="block text-sm text-[#C9BFAF] mb-1.5">
                Embroidery thread colour
              </label>
              <input
                id="cd-emb-color"
                type="text"
                value={embroideryColor}
                onChange={(e) => setEmbroideryColor(e.target.value)}
                placeholder="e.g. Gold, silver, antique copper"
                className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] placeholder:text-[#C9BFAF]/50 focus:border-[#D2AD5C] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* Measurements */}
        <section className="space-y-5 border-t border-[#D2AD5C]/15 pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-2xl font-medium text-[#F3EDE2]">02. Measurements (cm)</h2>
            <button
              type="button"
              onClick={() => onNavigate({ name: 'size-guide' })}
              className="text-xs text-[#D2AD5C] underline underline-offset-4 hover:text-[#DFBF75] cursor-pointer"
            >
              Open Size Guide
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {[
              { key: 'heightCm', label: 'Height (cm)', placeholder: 'e.g. 178' },
              { key: 'chestCm', label: 'Chest (cm)', placeholder: 'e.g. 104' },
              { key: 'shouldersCm', label: 'Shoulders (cm)', placeholder: 'e.g. 46' },
              { key: 'sleeveCm', label: 'Sleeve length (cm)', placeholder: 'e.g. 64' },
              { key: 'lengthCm', label: 'Back length (cm)', placeholder: 'e.g. 142' },
              { key: 'collarCm', label: 'Collar (cm)', placeholder: 'e.g. 42' },
            ].map((field) => (
              <div key={field.key}>
                <label htmlFor={`cd-${field.key}`} className="block text-sm text-[#C9BFAF] mb-1.5">
                  {field.label}
                </label>
                <input
                  id={`cd-${field.key}`}
                  type="number"
                  inputMode="decimal"
                  min={0}
                  max={300}
                  step="0.5"
                  value={measurements[field.key as keyof typeof measurements]}
                  onChange={(e) =>
                    setMeasurements((prev) => ({ ...prev, [field.key]: e.target.value }))
                  }
                  placeholder={field.placeholder}
                  className="tnum min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] placeholder:text-[#C9BFAF]/50 focus:border-[#D2AD5C] focus:outline-none"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Embroidery notes & reference photo */}
        <section className="space-y-5 border-t border-[#D2AD5C]/15 pt-8">
          <h2 className="font-serif text-2xl font-medium text-[#F3EDE2]">03. Embroidery Notes and Reference Photo</h2>
          <div>
            <label htmlFor="cd-notes" className="block text-sm text-[#C9BFAF] mb-1.5">
              Embroidery, iconography, inscription, or trim details
            </label>
            <textarea
              id="cd-notes"
              rows={4}
              maxLength={2000}
              value={embroideryNotes}
              onChange={(e) => setEmbroideryNotes(e.target.value)}
              placeholder="Describe crosses, medallions, inscriptions, fringe colour, or changes to a catalog garment."
              className="w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-3 text-sm text-[#F3EDE2] placeholder:text-[#C9BFAF]/50 focus:border-[#D2AD5C] focus:outline-none"
            />
          </div>

          <div>
            <span className="block text-sm text-[#C9BFAF] mb-2">
              Reference image (optional · JPEG, PNG, or WebP · max 5 MB)
            </span>
            {refFile ? (
              <div className="flex items-center gap-4 border border-[#D2AD5C]/30 bg-[#2C231F] p-4">
                <img
                  src={refFile.previewUrl}
                  alt="Uploaded reference preview"
                  className="h-20 w-20 object-contain border border-[#D2AD5C]/15 bg-[#3F342F]"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-[#F3EDE2]">{refFile.name}</p>
                  <p className="text-xs text-[#C9BFAF]">Preview ready for submission</p>
                </div>
                <button
                  type="button"
                  onClick={() => setRefFile(null)}
                  className="press-effect inline-flex h-9 w-9 items-center justify-center border border-[#D2AD5C]/25 text-[#C9BFAF] hover:text-[#F3EDE2] cursor-pointer"
                  aria-label="Remove reference image"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <label className="press-effect flex cursor-pointer flex-col items-center justify-center border border-dashed border-[#D2AD5C]/35 bg-[#2C231F] px-6 py-8 text-center hover:border-[#D2AD5C]/70 transition-colors">
                <Upload className="h-6 w-6 text-[#D2AD5C] mb-2" strokeWidth={1.6} />
                <span className="text-sm text-[#F3EDE2]">Choose a reference photo</span>
                <span className="mt-1 text-xs text-[#C9BFAF]">JPEG, PNG, or WebP up to 5 MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            )}
            {fileError && <p className="mt-2 text-xs text-[#E8A87C]" role="alert">{fileError}</p>}
          </div>
        </section>

        {/* Contact details */}
        <section className="space-y-5 border-t border-[#D2AD5C]/15 pt-8">
          <h2 className="font-serif text-2xl font-medium text-[#F3EDE2]">04. Your Contact Details</h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="cd-name" className="block text-sm text-[#C9BFAF] mb-1.5">
                Full name *
              </label>
              <input
                id="cd-name"
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cd-email" className="block text-sm text-[#C9BFAF] mb-1.5">
                Email address *
              </label>
              <input
                id="cd-email"
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cd-phone" className="block text-sm text-[#C9BFAF] mb-1.5">
                Phone / WhatsApp (optional)
              </label>
              <input
                id="cd-phone"
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="cd-country" className="block text-sm text-[#C9BFAF] mb-1.5">
                Country *
              </label>
              <input
                id="cd-country"
                type="text"
                required
                value={customerCountry}
                onChange={(e) => setCustomerCountry(e.target.value)}
                className="min-h-[44px] w-full border border-[#D2AD5C]/25 bg-[#2C231F] px-3.5 py-2.5 text-sm text-[#F3EDE2] focus:border-[#D2AD5C] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {formError && (
          <p className="border border-[#E8A87C]/50 bg-[#2C231F] px-4 py-3 text-sm text-[#E8A87C]" role="alert">
            {formError}
          </p>
        )}

        <TurnstileWidget
          onToken={setTurnstileToken}
          onActiveChange={setTurnstileActive}
          resetSignal={turnstileReset}
        />

        <div className="flex flex-col gap-3 border-t border-[#D2AD5C]/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#C9BFAF] max-w-md">
            Your specifications and any uploaded reference photo are stored privately in our online database for owner review only.
          </p>
          <button
            type="submit"
            disabled={submitting}
            className="press-effect min-h-[48px] bg-[#D2AD5C] px-8 py-3 text-sm font-semibold text-[#2C231F] hover:bg-[#DFBF75] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
          >
            {submitting ? 'Saving Request…' : 'Submit Custom Request'}
          </button>
        </div>
      </form>
    </div>
  );
}
