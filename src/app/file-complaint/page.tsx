"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  CheckCircle2,
  FileText,
  Gauge,
  Image as ImageIcon,
  Loader2,
  Mic,
  MicOff,
  Navigation,
  Send,
  Shield,
  X,
  Zap,
} from "lucide-react";
import { type ConsumerLang } from "@/components/ConsumerHeader";
import { ConsumerShell } from "@/components/ConsumerShell";
import { LocationMap } from "@/components/LocationMap";
import { SafetyBanner } from "@/components/SafetyBanner";
import {
  resolveUploadedAssetUrl,
  sendMobileOtp,
  submitComplaint,
  uploadSitePhoto,
  verifyMobileOtp,
} from "@/lib/api";
import { useSession } from "@/lib/session-store";
import type { Category, Complaint } from "@/lib/types";

interface BrowserSpeechRecognitionAlternative {
  transcript: string;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionCtor;
  webkitSpeechRecognition?: SpeechRecognitionCtor;
}

interface UploadedPhotoItem {
  id: string;
  previewUrl: string;
  remoteUrl?: string;
  name: string;
  uploading: boolean;
  error?: string;
}

const MAX_PHOTOS = 3;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

async function readAndCompressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const dataUrl = String(reader.result ?? "");
      if (file.size <= 700_000) {
        resolve(dataUrl);
        return;
      }
      const img = new window.Image();
      img.onerror = () => resolve(dataUrl);
      img.onload = () => {
        const maxDim = 1400;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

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
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState("");
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const baseTextRef = useRef("");
  const finalChunkRef = useRef("");
  const hadTranscriptRef = useRef(false);
  const manualStopRef = useRef(false);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);
  const [photos, setPhotos] = useState<UploadedPhotoItem[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [lat, setLat] = useState(28.9845);
  const [lng, setLng] = useState(77.0189);
  const [locationLabel, setLocationLabel] = useState(
    "Sector 14 Sub-Division • 11 kV Rai Feeder"
  );
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  const [phone, setPhone] = useState("98204 51920");
  const [otpVerified, setOtpVerified] = useState(false);
  const [otpVerifiedPhone, setOtpVerifiedPhone] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpDemoCode, setOtpDemoCode] = useState<string | null>(null);
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleSendOtp = async () => {
    setOtpError(null);
    const digits = phone.replace(/\D+/g, "");
    if (digits.length !== 10) {
      setOtpError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    setOtpBusy(true);
    try {
      const res = await sendMobileOtp(digits);
      setOtpSent(true);
      setOtpCode("");
      setOtpDemoCode(res.demo_mode ? res.demo_code ?? null : null);
      setResendCooldown(res.resend_in_seconds || 15);
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "Could not send OTP.");
    } finally {
      setOtpBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    setOtpError(null);
    const digits = phone.replace(/\D+/g, "");
    const cleanCode = otpCode.replace(/\D+/g, "");
    if (cleanCode.length !== 4) {
      setOtpError("Enter the 4-digit OTP code.");
      return;
    }
    setOtpBusy(true);
    try {
      const res = await verifyMobileOtp(digits, cleanCode);
      if (res.verified) {
        setOtpVerified(true);
        setOtpVerifiedPhone(res.phone);
        setOtpSent(false);
        setOtpDemoCode(null);
        setOtpCode("");
      }
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "Invalid OTP code.");
    } finally {
      setOtpBusy(false);
    }
  };

  const handleChangePhone = () => {
    setOtpVerified(false);
    setOtpVerifiedPhone(null);
    setOtpSent(false);
    setOtpCode("");
    setOtpDemoCode(null);
    setOtpError(null);
  };
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Complaint | null>(null);

  const handleSelectPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setPhotoError(null);
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      setPhotoError("Maximum 3 photos allowed.");
      e.target.value = "";
      return;
    }

    const files = Array.from(fileList).slice(0, remaining);
    e.target.value = "";

    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
        setPhotoError("Please select JPEG, PNG, or WebP images only.");
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setPhotoError(`"${file.name}" exceeds the 5 MB limit.`);
        continue;
      }

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      try {
        const compressedDataUrl = await readAndCompressImage(file);
        setPhotos((prev) => [
          ...prev,
          {
            id,
            previewUrl: compressedDataUrl,
            name: file.name,
            uploading: true,
          },
        ]);

        try {
          const uploaded = await uploadSitePhoto(compressedDataUrl, file.name);
          setPhotos((prev) =>
            prev.map((p) =>
              p.id === id
                ? {
                    ...p,
                    remoteUrl: uploaded.url,
                    previewUrl:
                      resolveUploadedAssetUrl(uploaded.url) ?? compressedDataUrl,
                    uploading: false,
                  }
                : p
            )
          );
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Upload failed.";
          setPhotos((prev) =>
            prev.map((p) =>
              p.id === id ? { ...p, uploading: false, error: msg } : p
            )
          );
        }
      } catch (err) {
        setPhotoError(
          err instanceof Error ? err.message : "Could not read selected photo."
        );
      }
    }
  };

  const handleRemovePhoto = (id: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== id));
    setPhotoError(null);
  };

  const handleUseCurrentLocation = () => {
    setLocationError(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocationError("Geolocation is not supported on this browser.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextLat = pos.coords.latitude;
        const nextLng = pos.coords.longitude;
        setLat(nextLat);
        setLng(nextLng);
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${nextLat}&lon=${nextLng}&zoom=18&addressdetails=1`,
            { headers: { Accept: "application/json" } }
          );
          if (res.ok) {
            const data = (await res.json()) as { display_name?: string };
            if (data.display_name) {
              setLocationLabel(
                data.display_name.split(",").slice(0, 3).join(",").trim()
              );
            }
          }
        } catch {
          setLocationLabel(
            `Current GPS location (${nextLat.toFixed(4)}° N, ${nextLng.toFixed(4)}° E)`
          );
        } finally {
          setLocating(false);
        }
      },
      (geoErr) => {
        setLocating(false);
        if (geoErr.code === geoErr.PERMISSION_DENIED) {
          setLocationError(
            "Location permission denied. Allow access in your browser or drag the pin on the map."
          );
        } else {
          setLocationError(
            "Could not detect GPS location. Try maximizing the map to search or drag the pin."
          );
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleVoiceToggle = () => {
    setVoiceError(null);

    if (voiceState === "listening") {
      manualStopRef.current = true;
      recognitionRef.current?.stop();
      return;
    }

    if (typeof window === "undefined") return;
    const win = window as WindowWithSpeech;
    const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;

    if (!Ctor) {
      setVoiceState("idle");
      setVoiceError(
        lang === "hi"
          ? "इस ब्राउज़र में वॉइस इनपुट समर्थित नहीं है। कृपया Chrome या Edge का उपयोग करें।"
          : "Voice input is not supported in this browser. Try Google Chrome or Microsoft Edge."
      );
      return;
    }

    const recognition = new Ctor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";

    baseTextRef.current = description.trim();
    finalChunkRef.current = "";
    hadTranscriptRef.current = false;
    manualStopRef.current = false;
    setInterimTranscript("");

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const res = event.results[i];
        const piece = res[0]?.transcript ?? "";
        if (res.isFinal) {
          finalChunkRef.current = `${finalChunkRef.current} ${piece}`.trim();
        } else {
          interim += piece;
        }
      }

      const combinedSpoken = `${finalChunkRef.current} ${interim}`.trim();
      if (combinedSpoken) {
        hadTranscriptRef.current = true;
        setInterimTranscript(interim.trim());
        const merged = baseTextRef.current
          ? `${baseTextRef.current} ${combinedSpoken}`
          : combinedSpoken;
        setDescription(merged);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "aborted") return;
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        setVoiceError(
          lang === "hi"
            ? "माइक्रोफ़ोन की अनुमति नहीं मिली। ब्राउज़र में माइक्रोफ़ोन सक्षम करें।"
            : "Microphone access denied. Allow microphone permission in your browser and try again."
        );
      } else if (event.error === "audio-capture") {
        setVoiceError(
          lang === "hi"
            ? "कोई माइक्रोफ़ोन नहीं मिला। अपना माइक जांचें।"
            : "No microphone found. Check that your mic is connected and enabled."
        );
      } else if (event.error === "no-speech") {
        setVoiceError(
          lang === "hi"
            ? "कोई आवाज़ सुनाई नहीं दी। कृपया थोड़ा तेज़ बोलकर फिर प्रयास करें।"
            : "No speech detected. Check your microphone and try speaking again."
        );
      } else if (event.error === "network") {
        setVoiceError(
          "Speech recognition network error. Check your internet connection and try again."
        );
      } else {
        setVoiceError(`Voice input error: ${event.error}`);
      }
      setVoiceState("idle");
      setInterimTranscript("");
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      setInterimTranscript("");
      if (hadTranscriptRef.current) {
        setVoiceState("done");
      } else {
        setVoiceState("idle");
        if (manualStopRef.current) {
          setVoiceError(
            lang === "hi"
              ? "कोई आवाज़ रिकॉर्ड नहीं हुई। कृपया फिर प्रयास करें।"
              : "No speech was captured. Make sure your mic is unmuted and try again."
          );
        }
      }
    };

    try {
      recognitionRef.current = recognition;
      setVoiceState("listening");
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setVoiceState("idle");
      setVoiceError(
        "Could not start microphone listening. Please try again."
      );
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

    if (photos.some((p) => p.uploading)) {
      setError("Please wait for your site photo upload to finish.");
      return;
    }

    setSubmitting(true);
    try {
      const uploadedPhotos = photos.filter((p) => p.remoteUrl && !p.error);
      const result = await submitComplaint({
        text: description.trim(),
        consumer_account: account.trim() || "4821 7730 15",
        category_hint: category,
        phone: `+91 ${phone}`,
        photo_count: uploadedPhotos.length,
        photo_url: uploadedPhotos[0]?.remoteUrl,
        location: {
          lat,
          lng,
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
        <main className="flex-1 px-gutter-md lg:px-gutter-lg py-gutter-lg lg:py-gutter-xl pb-28 lg:pb-12 flex flex-col gap-gutter-lg">
          {/* Editorial Heading */}
          <section className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm uppercase text-light-on-surface-variant">
              {t.eyebrow}
            </span>
            <h1 className="font-serif-editorial text-[28px] lg:text-[32px] leading-tight font-medium text-light-on-surface text-balance">
              {t.title}
            </h1>
            <p className="font-body text-body-md text-light-on-surface-variant text-pretty max-w-2xl">
              {t.subtitle}
            </p>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <div className="lg:col-span-7 flex flex-col gap-gutter-lg">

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
            <div className="flex flex-col gap-gutter-xs">
              <div className="flex items-center justify-between gap-gutter-md flex-wrap">
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {voiceState === "listening"
                    ? interimTranscript
                      ? `Hearing: "${interimTranscript}"`
                      : t.voiceListening
                    : voiceState === "done"
                      ? t.voiceDone
                      : t.voiceIdle}
                </span>
                <button
                  type="button"
                  aria-pressed={voiceState === "listening"}
                  onClick={handleVoiceToggle}
                  className={`inline-flex items-center justify-center gap-gutter-xs min-h-10 px-gutter-md py-gutter-xs rounded border transition-colors duration-state-change shrink-0 ${
                    voiceState === "listening"
                      ? "bg-light-error text-light-on-error border-light-error animate-safety-pulse"
                      : "bg-light-surface-container-low text-light-on-surface border-light-outline-variant hover:bg-light-surface-container"
                  }`}
                >
                  {voiceState === "listening" ? (
                    <MicOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Mic className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="font-label text-label-lg">
                    {voiceState === "listening"
                      ? lang === "hi"
                        ? "रोकें"
                        : "Stop Listening"
                      : t.voiceBtn}
                  </span>
                </button>
              </div>
              {voiceError ? (
                <p role="alert" className="font-body text-body-sm text-light-error">
                  {voiceError}
                </p>
              ) : null}
              <p className="font-mono text-[11px] text-light-on-surface-variant">
                Speech language: {lang === "hi" ? "हिन्दी (hi-IN)" : "English (en-IN)"} • Uses browser microphone
              </p>
            </div>
          </section>

          {/* Real Device Photo Upload (up to 3 images) */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
                {t.photosLabel}
              </h2>
              <span className="font-mono text-label-sm text-light-on-surface-variant tabular-nums">
                {photos.length} / {MAX_PHOTOS} images
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => void handleSelectPhotos(e)}
              className="hidden"
              aria-label="Upload site photos from device"
            />

            <div className="grid grid-cols-3 gap-gutter-md">
              {photos.map((photo) => (
                <div
                  key={photo.id}
                  className={`relative h-24 rounded overflow-hidden border bg-light-surface ${
                    photo.error ? "border-light-error" : "border-light-outline-variant"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setLightboxUrl(photo.previewUrl)}
                    className="w-full h-full block focus:outline-none focus:ring-2 focus:ring-light-primary"
                    aria-label={`Preview ${photo.name}`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={photo.previewUrl}
                      alt={photo.name}
                      className="w-full h-full object-cover"
                    />
                  </button>

                  {photo.uploading ? (
                    <div className="absolute inset-0 bg-black/55 flex items-center justify-center">
                      <Loader2 className="w-5 h-5 text-light-on-secondary animate-spin" aria-label="Uploading" />
                    </div>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(photo.id)}
                    aria-label={`Remove ${photo.name}`}
                    className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-light-error transition-colors"
                  >
                    <X className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}

              {photos.length < MAX_PHOTOS ? (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="h-24 rounded border border-dashed border-light-secondary bg-light-surface-container-low flex flex-col items-center justify-center gap-gutter-xs p-gutter-sm text-light-on-surface hover:bg-light-surface-container transition-colors duration-state-change"
                >
                  <Camera className="w-5 h-5" aria-hidden="true" />
                  <span className="font-label text-label-sm">{t.addPhoto}</span>
                </button>
              ) : null}

              {Array.from({
                length: Math.max(0, MAX_PHOTOS - photos.length - (photos.length < MAX_PHOTOS ? 1 : 0)),
              }).map((_, idx) => (
                <div
                  key={`empty-${idx}`}
                  className="h-24 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant flex items-center justify-center"
                >
                  <ImageIcon className="w-[18px] h-[18px]" aria-hidden="true" />
                </div>
              ))}
            </div>

            <p className="font-body text-body-sm text-light-on-surface-variant">
              JPEG, PNG, or WebP from your camera or gallery (max 5 MB each). Tap a photo to preview.
            </p>
            {photoError ? (
              <p role="alert" className="font-label text-label-sm text-light-error">
                {photoError}
              </p>
            ) : null}
            {photos.some((p) => p.error) ? (
              <p role="alert" className="font-label text-label-sm text-light-error">
                One or more photos failed to upload. Remove and try again.
              </p>
            ) : null}
          </section>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-gutter-lg lg:sticky lg:top-20">
          {/* Current Location + High-Resolution Interactive Map */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between gap-gutter-sm flex-wrap">
              <h2 className="font-label text-label-sm uppercase text-light-on-surface-variant">
                {t.locationLabel}
              </h2>
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {t.locationHelp}
              </span>
            </div>
            <button
              type="button"
              disabled={locating}
              onClick={handleUseCurrentLocation}
              className="w-full inline-flex items-center justify-center gap-gutter-sm min-h-11 px-gutter-lg py-gutter-sm rounded bg-light-surface-container-low text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container disabled:opacity-60 transition-colors duration-state-change"
            >
              {locating ? (
                <Loader2 className="w-[18px] h-[18px] animate-spin" aria-hidden="true" />
              ) : (
                <Navigation className="w-[18px] h-[18px]" aria-hidden="true" />
              )}
              <span className="font-label text-label-lg">
                {locating ? "Detecting location..." : t.useLocation}
              </span>
            </button>
            {locationError ? (
              <p role="alert" className="font-body text-body-sm text-light-error">
                {locationError}
              </p>
            ) : null}

            <LocationMap
              lat={lat}
              lng={lng}
              label={locationLabel}
              interactive
              heightClass="h-60"
              locating={locating}
              onLocateClick={handleUseCurrentLocation}
              onLocationChange={(next) => {
                setLat(next.lat);
                setLng(next.lng);
                setLocationLabel(next.label);
              }}
            />
          </section>

          {/* Phone Number + Real 3-Step OTP Verify */}
          <section className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <label
                htmlFor="phone-input"
                className="font-label text-label-sm uppercase text-light-on-surface-variant"
              >
                {t.phoneLabel}
              </label>
              {otpVerified ? (
                <button
                  type="button"
                  onClick={handleChangePhone}
                  className="font-label text-label-sm text-light-on-surface-variant underline hover:text-light-on-surface"
                >
                  Change
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-gutter-sm">
              <span className="inline-flex items-center justify-center min-h-11 px-gutter-md rounded border border-light-outline-variant bg-light-surface-container-low font-mono text-mono-md text-light-on-surface tabular-nums">
                +91
              </span>
              <input
                id="phone-input"
                type="tel"
                inputMode="numeric"
                disabled={otpVerified}
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (otpSent) {
                    setOtpSent(false);
                    setOtpCode("");
                    setOtpDemoCode(null);
                  }
                  setOtpError(null);
                }}
                placeholder="98204 51920"
                className="flex-1 min-w-0 min-h-11 px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md tabular-nums disabled:opacity-70 focus:border-light-secondary focus:ring-light-secondary"
              />
              {otpVerified ? (
                <span className="inline-flex items-center gap-1 min-h-11 px-gutter-md rounded bg-light-success-container border border-light-success text-light-on-success-container font-label text-label-sm shrink-0">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Verified</span>
                </span>
              ) : (
                <button
                  type="button"
                  disabled={otpBusy || (otpSent && resendCooldown > 0)}
                  onClick={() => void handleSendOtp()}
                  className="inline-flex items-center justify-center gap-1.5 min-h-11 px-gutter-lg py-gutter-sm rounded bg-light-secondary text-light-on-secondary hover:opacity-90 disabled:opacity-60 shrink-0 transition-opacity duration-state-change"
                >
                  {otpBusy && !otpSent ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : null}
                  <span className="font-label text-label-lg">
                    {otpSent
                      ? resendCooldown > 0
                        ? `Resend (${resendCooldown}s)`
                        : "Resend OTP"
                      : "Send OTP"}
                  </span>
                </button>
              )}
            </div>

            {otpSent && !otpVerified ? (
              <div className="mt-1 rounded border border-light-outline-variant bg-light-surface p-gutter-md flex flex-col gap-gutter-sm">
                {otpDemoCode ? (
                  <div
                    role="status"
                    className="rounded border border-light-primary bg-light-primary-container px-gutter-md py-gutter-xs flex items-center justify-between gap-gutter-sm flex-wrap"
                  >
                    <span className="font-label text-label-sm text-light-on-primary-container">
                      <span className="font-mono uppercase px-1.5 py-0.5 rounded bg-light-primary text-light-on-primary mr-1.5">
                        Demo SMS
                      </span>
                      No live SMS gateway configured. Your 4-digit test code is:
                    </span>
                    <span className="font-mono text-mono-md font-semibold tracking-widest text-light-on-primary-container tabular-nums">
                      {otpDemoCode}
                    </span>
                  </div>
                ) : null}

                <div className="flex items-center gap-gutter-sm">
                  <input
                    id="otp-code-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={4}
                    value={otpCode}
                    onChange={(e) => {
                      setOtpCode(e.target.value.replace(/\D+/g, "").slice(0, 4));
                      setOtpError(null);
                    }}
                    placeholder="Enter 4-digit code"
                    aria-label="4-digit OTP code"
                    className="flex-1 min-w-0 min-h-11 px-gutter-md py-gutter-sm rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md tracking-widest tabular-nums focus:border-light-secondary focus:ring-light-secondary"
                  />
                  <button
                    type="button"
                    disabled={otpBusy || otpCode.length !== 4}
                    onClick={() => void handleVerifyOtp()}
                    className="inline-flex items-center justify-center gap-1.5 min-h-11 px-gutter-lg py-gutter-sm rounded bg-light-primary text-light-on-primary hover:opacity-90 disabled:opacity-50 shrink-0"
                  >
                    {otpBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    ) : null}
                    <span className="font-label text-label-lg">{t.verifyOtp}</span>
                  </button>
                </div>
              </div>
            ) : null}

            {otpError ? (
              <p role="alert" className="font-body text-body-sm text-light-error">
                {otpError}
              </p>
            ) : (
              <p
                className={`font-body text-body-sm ${
                  otpVerified ? "text-light-success" : "text-light-on-surface-variant"
                }`}
              >
                {otpVerified
                  ? `Mobile verified (${otpVerifiedPhone ?? `+91 ${phone}`}).`
                  : otpSent
                    ? "Enter the 4-digit code above to verify your number (expires in 5 min)."
                    : t.otpHelp}
              </p>
            )}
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

          {/* Laptop/Desktop inline Submit CTA */}
          <button
            type="submit"
            disabled={submitting}
            className="hidden lg:inline-flex w-full items-center justify-center gap-gutter-sm min-h-12 px-gutter-xl py-gutter-md rounded bg-light-primary text-light-on-primary hover:opacity-90 disabled:opacity-60 transition-opacity duration-state-change font-semibold"
          >
            <Send className="w-[18px] h-[18px]" aria-hidden="true" />
            <span className="font-label text-label-lg">
              {submitting ? t.submitting : t.submitCta}
            </span>
          </button>
          </div>
          </div>
        </main>

        {/* Sticky Bottom Primary CTA (mobile & tablet) */}
        <footer className="lg:hidden sticky bottom-0 z-20 bg-light-surface-container-lowest border-t border-light-outline-variant px-gutter-lg py-gutter-md">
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

      {/* Photo Lightbox Preview Modal */}
      {lightboxUrl ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Site photo preview"
          className="fixed inset-0 z-50 flex items-center justify-center p-gutter-lg bg-black/75 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxUrl(null);
          }}
        >
          <div className="relative max-w-3xl max-h-[88vh] rounded overflow-hidden border border-light-outline-variant bg-light-surface-container-lowest">
            <button
              type="button"
              onClick={() => setLightboxUrl(null)}
              aria-label="Close photo preview"
              className="absolute top-2 right-2 w-9 h-9 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-light-error"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxUrl}
              alt="Site photo full preview"
              className="max-w-full max-h-[85vh] object-contain"
            />
          </div>
        </div>
      ) : null}
    </ConsumerShell>
  );
}
