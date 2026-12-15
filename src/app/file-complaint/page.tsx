"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  Camera,
  CheckCircle2,
  FileText,
  Gauge,
  Image as ImageIcon,
  MapPin,
  Mic,
  Navigation,
  Send,
  Shield,
  Zap,
} from "lucide-react";
import { type ConsumerLang } from "@/components/ConsumerHeader";
import { ConsumerShell } from "@/components/ConsumerShell";
import { SafetyBanner } from "@/components/SafetyBanner";
import { submitComplaint } from "@/lib/api";
import { useSession } from "@/lib/session-store";
import type { Category, Complaint } from "@/lib/types";

const COPY = {
  en: {
    eyebrow: "Consumer Grievance Desk",
    title: "Tell us what's wrong",
    subtitle:
      "Share a few details below. Your complaint routes directly to the responsible sub-division office.",
    accountLabel: "Consumer Account Number",
    accountHelp: "Found on the top-right of your electricity bill",
    categoryHeading: "Issue Category",
    categories: {
      SUPPLY: "No supply",
      BILLING: "Billing issue",
      METER: "Meter problem",
      SAFETY: "Safety hazard",
    },
    safetyHint: "Spark, fallen or low wire",
    emergencyBanner:
      "If someone is in immediate danger, call 112 / your local emergency line.",
    descLabel: "Describe the problem in your own words",
    descPlaceholder: "Pole near school gate sparking since morning, kids pass here",
    voiceIdle: "Prefer speaking? Tap the mic.",
    voiceListening: "Listening... tap again to stop.",
    voiceDone: "Voice note transcribed.",
    voiceBtn: "Voice Input",
    photosLabel: "Site Photos (Optional)",
    addPhoto: "Add photo",
    photoAdded: "Photo added",
    locationLabel: "Location & Feeder",
    locationHelp: "Helps crew locate the pole",
    useLocation: "Use my current location",
    phoneLabel: "Mobile Number for SMS Updates",
    verifyOtp: "Verify OTP",
    otpHelp: "We will send a 4-digit SMS code to confirm.",
    otpVerified: "Mobile verified (+91 98204 51920).",
    submitCta: "Submit Complaint",
    submitting: "Submitting...",
    trackBtn: "Track Complaint Status",
  },
  hi: {
    eyebrow: "उपभोक्ता शिकायत डेस्क",
    title: "अपनी समस्या बताएं",
    subtitle:
      "नीचे कुछ जानकारी दें। आपकी शिकायत तुरंत संबंधित बिजली उप-केंद्र को भेजी जाएगी।",
    accountLabel: "उपभोक्ता खाता संख्या",
    accountHelp: "आपके बिजली बिल के ऊपरी दाएँ कोने पर लिखी होती है",
    categoryHeading: "समस्या का प्रकार",
    categories: {
      SUPPLY: "बिजली नहीं है",
      BILLING: "बिल की समस्या",
      METER: "मीटर की समस्या",
      SAFETY: "सुरक्षा खतरा",
    },
    safetyHint: "चिंगारी, गिरा या झूलता तार",
    emergencyBanner:
      "यदि कोई तत्काल खतरे में है, तो 112 / स्थानीय आपातकालीन नंबर पर कॉल करें।",
    descLabel: "अपनी समस्या अपने शब्दों में लिखें",
    descPlaceholder: "स्कूल गेट के पास खंभे से सुबह से चिंगारी निकल रही है",
    voiceIdle: "बोलकर दर्ज करना चाहते हैं? माइक दबाएं।",
    voiceListening: "सुन रहे हैं... रोकने के लिए फिर टैप करें।",
    voiceDone: "वॉइस नोट लिख दिया गया है।",
    voiceBtn: "वॉइस इनपुट",
    photosLabel: "साइट फ़ोटो (वैकल्पिक)",
    addPhoto: "फ़ोटो जोड़ें",
    photoAdded: "फ़ोटो जोड़ी गई",
    locationLabel: "स्थान और फीडर",
    locationHelp: "टीम को खंभा खोजने में मदद करता है",
    useLocation: "मेरा वर्तमान स्थान उपयोग करें",
    phoneLabel: "SMS अपडेट के लिए मोबाइल नंबर",
    verifyOtp: "OTP सत्यापित करें",
    otpHelp: "पुष्टि के लिए हम 4-अंकों का SMS कोड भेजेंगे।",
    otpVerified: "मोबाइल सत्यापित (+91 98204 51920)।",
    submitCta: "शिकायत दर्ज करें",
    submitting: "दर्ज हो रहा है...",
    trackBtn: "शिकायत की स्थिति देखें",
  },
} as const;

export default function FileComplaintPage() {
  const user = useSession((s) => s.user);
  const [lang, setLang] = useState<ConsumerLang>("en");
  const t = COPY[lang];

  const [account, setAccount] = useState("4821 7730 15");
  const [accountTouched, setAccountTouched] = useState(false);

  useEffect(() => {
    if (user?.consumer_account && !accountTouched) {
      setAccount(user.consumer_account);
    }
  }, [user?.consumer_account, accountTouched]);
  const [category, setCategory] = useState<Category>("SAFETY");
  const [description, setDescription] = useState(
    "Pole near school gate sparking since morning, kids pass here"
  );
  const [voiceState, setVoiceState] = useState<"idle" | "listening" | "done">(
    "idle"
  );
  const [photoCount, setPhotoCount] = useState(0);
  const [locationLabel, setLocationLabel] = useState(
    "Sector 14 Sub-Division • 11 kV Rai Feeder"
  );
  const [phone, setPhone] = useState("98204 51920");
  const [otpVerified, setOtpVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Complaint | null>(null);

  const handleVoiceToggle = () => {
    if (voiceState === "listening") {
      setVoiceState("done");
    } else {
      setVoiceState("listening");
      if (!description.trim()) {
        setDescription(
          "Pole near school gate sparking since morning, kids pass here."
        );
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!description.trim()) {
      setError(
        lang === "hi"
          ? "कृपया अपनी समस्या का विवरण दर्ज करें।"
          : "Please describe the problem before submitting."
      );
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitComplaint({
        text: description.trim(),
        consumer_account: account.trim() || "4821 7730 15",
        category_hint: category,
        phone: `+91 ${phone}`,
        photo_count: photoCount,
        location: {
          lat: 28.9845,
          lng: 77.0189,
          label: locationLabel,
        },
      });
      setCreated(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not submit complaint."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ConsumerShell lang={lang} onLangChange={setLang}>
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="flex-1 flex flex-col"
      >
        <main className="flex-1 px-gutter-lg py-gutter-xl pb-28 flex flex-col gap-gutter-xl">
          {/* Editorial Serif Heading */}
          <section className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
              {t.eyebrow}
            </span>
            <h1 className="font-serif-editorial text-[30px] leading-tight font-medium text-light-on-surface text-balance">
              {t.title}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty">
              {t.subtitle}
            </p>
          </section>

          {/* Consumer Account Number */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
            <label
              htmlFor="account-number"
              className="font-label text-label-sm uppercase text-light-on-surface-variant"
            >
              {t.accountLabel}
            </label>
            <input
              id="account-number"
              type="text"
              value={account}
              onChange={(e) => {
                setAccountTouched(true);
                setAccount(e.target.value);
              }}
              placeholder="e.g. 4821 7730 15"
              className="w-full min-h-12 px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md tabular-nums focus:border-light-secondary focus:ring-light-secondary"
            />
            <div className="flex items-center gap-gutter-xs text-light-on-surface-variant">
              <FileText className="w-[15px] h-[15px] shrink-0" aria-hidden="true" />
              <span className="font-body text-body-sm">{t.accountHelp}</span>
            </div>
          </section>

          {/* Quick-Select Issue Tiles + Emergency Strip */}
          <section className="flex flex-col gap-gutter-md">
            <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
              {t.categoryHeading}
            </h2>
            <div
              className="grid grid-cols-2 gap-gutter-md items-stretch"
              role="radiogroup"
              aria-label={t.categoryHeading}
            >
              {(
                [
                  { id: "SUPPLY" as const, Icon: Zap },
                  { id: "BILLING" as const, Icon: FileText },
                  { id: "METER" as const, Icon: Gauge },
                ] as const
              ).map(({ id, Icon }) => {
                const active = category === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setCategory(id)}
                    className={`h-full min-h-24 rounded p-gutter-md flex flex-col items-start justify-between gap-gutter-sm text-left transition-colors duration-state-change ease-state-change border ${
                      active
                        ? "bg-light-primary-container border-light-primary text-light-on-surface"
                        : "bg-light-surface-container-lowest border-light-outline-variant text-light-on-surface hover:bg-light-surface-container-low"
                    }`}
                  >
                    <Icon className="w-5 h-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                    <span className="font-title text-title-md">
                      {t.categories[id]}
                    </span>
                  </button>
                );
              })}

              {/* Safety Hazard Tile */}
              <button
                type="button"
                aria-pressed={category === "SAFETY"}
                onClick={() => setCategory("SAFETY")}
                className={`h-full min-h-24 rounded p-gutter-md flex flex-col items-start justify-between gap-gutter-sm text-left transition-colors duration-state-change ease-state-change border border-light-error ${
                  category === "SAFETY"
                    ? "bg-light-error text-light-on-error"
                    : "bg-light-error-container text-light-on-error-container"
                }`}
              >
                <Shield className="w-5 h-5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-title text-title-md">
                    {t.categories.SAFETY}
                  </span>
                  <span className="font-body text-body-sm">{t.safetyHint}</span>
                </div>
              </button>
            </div>

            <SafetyBanner variant="consumer" message={t.emergencyBanner} />
          </section>

          {/* Description + Voice Input */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
            <label
              htmlFor="problem-desc"
              className="font-label text-label-sm uppercase text-light-on-surface-variant"
            >
              {t.descLabel}
            </label>
            <textarea
              id="problem-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.descPlaceholder}
              className="w-full p-gutter-md rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-body text-body-md focus:border-light-secondary focus:ring-light-secondary"
            />
            <div className="flex items-center justify-between gap-gutter-md">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {voiceState === "listening"
                  ? t.voiceListening
                  : voiceState === "done"
                    ? t.voiceDone
                    : t.voiceIdle}
              </span>
              <button
                type="button"
                onClick={handleVoiceToggle}
                className={`inline-flex items-center justify-center gap-gutter-xs min-h-10 px-gutter-md py-gutter-xs rounded border border-light-outline-variant transition-colors duration-state-change ${
                  voiceState === "listening"
                    ? "bg-light-primary text-light-on-primary"
                    : "bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container"
                }`}
              >
                <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="font-label text-label-lg">{t.voiceBtn}</span>
              </button>
            </div>
          </section>

          {/* Photo Upload (up to 3 images) */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
                {t.photosLabel}
              </h2>
              <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                {photoCount} / 3 images
              </span>
            </div>
            <div className="grid grid-cols-3 gap-gutter-md">
              <button
                type="button"
                onClick={() => setPhotoCount((c) => Math.min(3, c + 1))}
                className="min-h-20 rounded border border-dashed border-light-secondary bg-light-surface-container-low flex flex-col items-center justify-center gap-gutter-xs p-gutter-sm text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
              >
                <Camera className="w-5 h-5" aria-hidden="true" />
                <span className="font-label text-label-sm">
                  {photoCount > 0 ? t.photoAdded : t.addPhoto}
                </span>
              </button>

              {[1, 2].map((slot) => (
                <div
                  key={slot}
                  className={`min-h-20 rounded border flex items-center justify-center ${
                    photoCount >= slot
                      ? "border-light-success bg-light-success-container text-light-on-success-container"
                      : "border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant"
                  }`}
                >
                  {photoCount >= slot ? (
                    <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <ImageIcon className="w-[18px] h-[18px]" aria-hidden="true" />
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Current Location + Mini GIS Pin */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
                {t.locationLabel}
              </h2>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {t.locationHelp}
              </span>
            </div>
            <button
              type="button"
              onClick={() =>
                setLocationLabel(
                  "Sector 14 Sub-Division • 11 kV Rai Feeder (Pinned)"
                )
              }
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-11 px-gutter-lg py-gutter-sm rounded bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container transition-colors duration-state-change"
            >
              <Navigation className="w-[18px] h-[18px]" aria-hidden="true" />
              <span className="font-label text-label-lg">{t.useLocation}</span>
            </button>
            <div className="rounded overflow-hidden border border-light-outline-variant bg-light-surface-container-lowest">
              <div className="h-28 relative bg-light-surface flex items-center justify-center">
                <svg
                  viewBox="0 0 320 110"
                  className="w-full h-full"
                  role="img"
                  aria-label="Neighborhood feeder pin map"
                >
                  <path
                    d="M 16 84 L 112 64 L 180 54 L 304 26"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                    className="text-light-secondary"
                  />
                  <circle cx="160" cy="56" r="18" className="fill-light-error/15" />
                  <circle cx="160" cy="56" r="6" className="fill-light-error" />
                  <circle cx="160" cy="56" r="2.5" className="fill-pure-white" />
                </svg>
                <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-light-surface-container-lowest border border-light-outline-variant font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                  28.9845° N, 77.0189° E
                </span>
              </div>
              <div className="px-gutter-md py-gutter-sm flex items-center gap-gutter-xs bg-light-surface-container-lowest border-t border-light-outline-variant">
                <MapPin
                  className="w-[15px] h-[15px] text-light-error shrink-0"
                  aria-hidden="true"
                />
                <span className="font-body text-body-sm text-light-on-surface">
                  {locationLabel}
                </span>
              </div>
            </div>
          </section>

          {/* Phone Number + OTP Verify */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
            <label
              htmlFor="phone-input"
              className="font-label text-label-sm uppercase text-light-on-surface-variant"
            >
              {t.phoneLabel}
            </label>
            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center min-h-11 px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-mono-md text-light-on-surface tabular-nums">
                +91
              </span>
              <input
                id="phone-input"
                type="tel"
                inputMode="numeric"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98204 51920"
                className="flex-1 min-w-0 min-h-11 px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md tabular-nums focus:border-light-secondary focus:ring-light-secondary"
              />
              <button
                type="button"
                onClick={() => setOtpVerified(true)}
                className="inline-flex items-center justify-center min-h-11 px-gutter-lg py-gutter-sm rounded bg-light-secondary text-light-on-secondary hover:opacity-90 shrink-0 transition-opacity duration-state-change"
              >
                <span className="font-label text-label-lg">{t.verifyOtp}</span>
              </button>
            </div>
            <p
              className={`font-body text-body-sm ${
                otpVerified ? "text-light-success" : "text-light-on-surface-variant"
              }`}
            >
              {otpVerified ? t.otpVerified : t.otpHelp}
            </p>
          </section>

          {error ? (
            <div
              role="alert"
              className="bg-light-error-container border border-light-error rounded p-gutter-md font-label text-label-sm text-light-on-error-container"
            >
              {error}
            </div>
          ) : null}

          {created ? (
            <div
              role="status"
              className="bg-light-success-container border border-light-success rounded p-gutter-lg flex flex-col gap-gutter-md"
            >
              <div className="flex items-center gap-gutter-md">
                <CheckCircle2
                  className="w-5 h-5 text-light-success shrink-0"
                  aria-hidden="true"
                />
                <div>
                  <p className="font-label text-label-lg text-light-on-success-container">
                    Complaint logged:{" "}
                    <span className="font-mono tabular-nums">{created.id}</span>
                  </p>
                  <p className="font-body text-body-sm text-light-on-success-container">
                    Sent to {created.recommended_office} for immediate triage.
                  </p>
                </div>
              </div>
              <Link
                href={`/track/${encodeURIComponent(created.id)}`}
                className="inline-flex items-center justify-center min-h-10 px-gutter-md py-1.5 rounded bg-light-secondary text-light-on-secondary font-label text-label-sm"
              >
                {t.trackBtn} ({created.id})
              </Link>
            </div>
          ) : null}
        </main>

        {/* Sticky Bottom Primary CTA */}
        <footer className="sticky bottom-0 z-20 bg-light-surface-container-lowest border-t border-light-outline-variant px-gutter-lg py-gutter-md">
          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-12 px-gutter-xl py-gutter-md rounded bg-light-primary text-light-on-primary hover:opacity-90 disabled:opacity-60 transition-opacity duration-state-change"
          >
            <Send className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="font-label text-label-lg">
              {submitting ? t.submitting : t.submitCta}
            </span>
          </button>
        </footer>
      </form>
    </ConsumerShell>
  );
}
