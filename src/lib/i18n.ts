/**
 * Configurable multilingual registry aligned with the 22 Scheduled Languages
 * of India. Only `en` (English) and `hi` (Hindi) are marked operational today;
 * the remaining entries represent the roadmap without claiming unimplemented
 * translation support. Zero external translation APIs are called.
 */

export type LanguageCode =
  | "en"
  | "hi"
  | "or"
  | "bn"
  | "te"
  | "mr"
  | "ta"
  | "ur"
  | "gu"
  | "kn"
  | "ml"
  | "pa"
  | "as"
  | "mai"
  | "sat"
  | "ks"
  | "ne"
  | "kok"
  | "sd"
  | "doi"
  | "mni"
  | "brx"
  | "sa";

export interface LanguageEntry {
  code: LanguageCode;
  name: string;
  nativeName: string;
  script: string;
  status: "operational" | "planned";
}

export const LANGUAGE_REGISTRY: readonly LanguageEntry[] = [
  { code: "en", name: "English", nativeName: "English", script: "Latin", status: "operational" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी", script: "Devanagari", status: "operational" },
  { code: "or", name: "Odia", nativeName: "ଓଡ଼ିଆ", script: "Odia", status: "planned" },
  { code: "bn", name: "Bengali", nativeName: "বাংলা", script: "Bengali", status: "planned" },
  { code: "te", name: "Telugu", nativeName: "తెలుగు", script: "Telugu", status: "planned" },
  { code: "mr", name: "Marathi", nativeName: "मराठी", script: "Devanagari", status: "planned" },
  { code: "ta", name: "Tamil", nativeName: "தமிழ்", script: "Tamil", status: "planned" },
  { code: "ur", name: "Urdu", nativeName: "اردو", script: "Perso-Arabic", status: "planned" },
  { code: "gu", name: "Gujarati", nativeName: "ગુજરાતી", script: "Gujarati", status: "planned" },
  { code: "kn", name: "Kannada", nativeName: "ಕನ್ನಡ", script: "Kannada", status: "planned" },
  { code: "ml", name: "Malayalam", nativeName: "മലയാളം", script: "Malayalam", status: "planned" },
  { code: "pa", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", script: "Gurmukhi", status: "planned" },
  { code: "as", name: "Assamese", nativeName: "অসমীয়া", script: "Bengali-Assamese", status: "planned" },
  { code: "mai", name: "Maithili", nativeName: "मैथिली", script: "Devanagari", status: "planned" },
  { code: "sat", name: "Santali", nativeName: "ᱥᱟᱱᱛᱟᱲᱤ", script: "Ol Chiki", status: "planned" },
  { code: "ks", name: "Kashmiri", nativeName: "कॉशुर", script: "Perso-Arabic/Devanagari", status: "planned" },
  { code: "ne", name: "Nepali", nativeName: "नेपाली", script: "Devanagari", status: "planned" },
  { code: "kok", name: "Konkani", nativeName: "कोंकणी", script: "Devanagari", status: "planned" },
  { code: "sd", name: "Sindhi", nativeName: "سنڌي", script: "Perso-Arabic", status: "planned" },
  { code: "doi", name: "Dogri", nativeName: "डोगरी", script: "Devanagari", status: "planned" },
  { code: "mni", name: "Manipuri", nativeName: "মৈতৈলোন্", script: "Meitei", status: "planned" },
  { code: "brx", name: "Bodo", nativeName: "बड़ो", script: "Devanagari", status: "planned" },
  { code: "sa", name: "Sanskrit", nativeName: "संस्कृतम्", script: "Devanagari", status: "planned" },
];

export const OPERATIONAL_LANGUAGES = LANGUAGE_REGISTRY.filter(
  (lang) => lang.status === "operational"
);

export function isOperationalLanguage(code: string): code is "en" | "hi" {
  return code === "en" || code === "hi";
}
