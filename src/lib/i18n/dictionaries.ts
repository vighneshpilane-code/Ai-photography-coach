import type { Locale } from "@/lib/constants";

export interface Dictionary {
  nav: {
    home: string;
    app: string;
    demo: string;
    privacy: string;
    about: string;
    launchCoach: string;
  };
  hero: {
    badge: string;
    titleLine1: string;
    titleLine2: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    privacyNote: string;
  };
  consent: {
    title: string;
    subtitle: string;
    cameraLabel: string;
    cameraDesc: string;
    micLabel: string;
    micDesc: string;
    aiLabel: string;
    aiDesc: string;
    aiOffBadge: string;
    continueBtn: string;
    deleteAllBtn: string;
  };
  onboarding: {
    title: string;
    subtitle: string;
    skillLabel: string;
    styleLabel: string;
    deviceLabel: string;
    goalLabel: string;
    startBtn: string;
  };
  coach: {
    liveMode: string;
    uploadMode: string;
    analyzeBtn: string;
    retakeBtn: string;
    whyBtn: string;
    voiceOn: string;
    voiceOff: string;
    proMode: string;
    beginnerMode: string;
    aiActive: string;
    onDeviceOnly: string;
    inspectPayload: string;
    noIssues: string;
    reframeTitle: string;
  };
  beforeAfter: {
    title: string;
    improved: string;
    unchanged: string;
    nextStep: string;
    sliderHint: string;
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en: {
    nav: {
      home: "Home",
      app: "Coach Studio",
      demo: "Live Demo",
      privacy: "Privacy",
      about: "About",
      launchCoach: "Open Coach",
    },
    hero: {
      badge: "On-Device Vision + Gemini 2.5 Flash",
      titleLine1: "See Your Style.",
      titleLine2: "Capture Your Story.",
      subtitle:
        "An intelligent photography coach—not a chatbot. Get real-time posing, lighting, framing, and angle guidance right in your viewfinder, with zero server image storage.",
      primaryCta: "Start Coaching Now",
      secondaryCta: "Try No-Key Demo",
      privacyNote: "Zero images stored • EXIF stripped • Works offline",
    },
    consent: {
      title: "Your Camera, Your Rules",
      subtitle:
        "Choose what sensors and AI features to enable. Everything works even with cloud AI turned off.",
      cameraLabel: "Camera Access",
      cameraDesc: "Live viewfinder analysis runs 100% locally in your browser via MediaPipe.",
      micLabel: "Microphone (Optional)",
      micDesc: "Used only for hands-free voice triggers when live coaching is active.",
      aiLabel: "Send Downscaled Frame to Gemini AI",
      aiDesc: "Strips EXIF/GPS metadata and resizes to ≤1024px in memory. Never stored or logged.",
      aiOffBadge: "On-Device Only Mode (Private & Offline)",
      continueBtn: "Continue to Studio",
      deleteAllBtn: "Delete Everything",
    },
    onboarding: {
      title: "Dial In Your Style DNA",
      subtitle: "Takes under 15 seconds. Saved only in your browser's local IndexedDB.",
      skillLabel: "Coaching Language",
      styleLabel: "Visual Style",
      deviceLabel: "Camera Gear",
      goalLabel: "Primary Goal",
      startBtn: "Enter Viewfinder",
    },
    coach: {
      liveMode: "Live Camera",
      uploadMode: "Upload / Sample",
      analyzeBtn: "Coach This Shot",
      retakeBtn: "Retake & Compare",
      whyBtn: "Why this works",
      voiceOn: "Voice On",
      voiceOff: "Voice Off",
      proMode: "Pro",
      beginnerMode: "Beginner",
      aiActive: "AI Frame Analysis Active",
      onDeviceOnly: "On-Device Only (Zero Network)",
      inspectPayload: "What is sent to AI?",
      noIssues: "Great frame! Lighting, horizon, and framing look balanced.",
      reframeTitle: "Need a clearer angle",
    },
    beforeAfter: {
      title: "Before & After Progress",
      improved: "What Improved",
      unchanged: "Consistent Strengths",
      nextStep: "Next Micro-Tweak",
      sliderHint: "Drag slider to compare original and retake",
    },
  },
  hi: {
    nav: {
      home: "होम",
      app: "कोच स्टूडियो",
      demo: "लाइव डेमो",
      privacy: "गोपनीयता",
      about: "हमारे बारे में",
      launchCoach: "कोच खोलें",
    },
    hero: {
      badge: "ऑन-डिवाइस विज़न + Gemini 2.5 Flash",
      titleLine1: "अपनी शैली देखें।",
      titleLine2: "अपनी कहानी कैद करें।",
      subtitle:
        "एक स्मार्ट फ़ोटोग्राफ़ी कोच—चैटबॉट नहीं। व्यूफ़ाइंडर में पोज़, लाइटिंग, फ़्रेमिंग और एंगल की रीयल-टाइम सलाह पाएं, बिना किसी सर्वर स्टोरेज के।",
      primaryCta: "कोचिंग शुरू करें",
      secondaryCta: "बिना API के डेमो देखें",
      privacyNote: "कोई इमेज सेव नहीं • EXIF हटाया गया • ऑफ़लाइन काम करता है",
    },
    consent: {
      title: "आपका कैमरा, आपके नियम",
      subtitle: "चुनें कि कौन से सेंसर और AI फ़ीचर चालू करने हैं। क्लाउड AI बंद होने पर भी काम करता है।",
      cameraLabel: "कैमरा एक्सेस",
      cameraDesc: "लाइव विश्लेषण MediaPipe से सीधे आपके ब्राउज़र में चलता है।",
      micLabel: "माइक्रोफ़ोन (वैकल्पिक)",
      micDesc: "केवल हैंड्स-फ़्री वॉइस कमांड के लिए।",
      aiLabel: "डाउनस्केल फ़्रेम Gemini AI को भेजें",
      aiDesc: "EXIF/GPS मेटाडेटा हटाया जाता है और मेमोरी में ही प्रोसेस होता है। कभी सेव नहीं होता।",
      aiOffBadge: "केवल ऑन-डिवाइस मोड (निजी और ऑफ़लाइन)",
      continueBtn: "स्टूडियो में जाएं",
      deleteAllBtn: "सब कुछ मिटाएं",
    },
    onboarding: {
      title: "अपना स्टाइल DNA चुनें",
      subtitle: "15 सेकंड से कम समय। केवल आपके ब्राउज़र के IndexedDB में सेव होता है।",
      skillLabel: "कोचिंग भाषा",
      styleLabel: "विज़ुअल स्टाइल",
      deviceLabel: "कैमरा डिवाइस",
      goalLabel: "मुख्य लक्ष्य",
      startBtn: "व्यूफ़ाइंडर खोलें",
    },
    coach: {
      liveMode: "लाइव कैमरा",
      uploadMode: "अपलोड / सैंपल",
      analyzeBtn: "शॉट जांचें",
      retakeBtn: "रीटेक और तुलना करें",
      whyBtn: "यह क्यों काम करता है",
      voiceOn: "आवाज़ चालू",
      voiceOff: "आवाज़ बंद",
      proMode: "प्रो",
      beginnerMode: "शुरुआती",
      aiActive: "AI फ़्रेम विश्लेषण सक्रिय",
      onDeviceOnly: "केवल ऑन-डिवाइस (कोई नेटवर्क नहीं)",
      inspectPayload: "AI को क्या भेजा जाता है?",
      noIssues: "बढ़िया फ़्रेम! लाइटिंग, होराइज़न और फ़्रेमिंग संतुलित हैं।",
      reframeTitle: "बेहतर एंगल की ज़रूरत",
    },
    beforeAfter: {
      title: "पहले और बाद की प्रगति",
      improved: "क्या बेहतर हुआ",
      unchanged: "मजबूत पक्ष",
      nextStep: "अगला सुधार",
      sliderHint: "तुलना करने के लिए स्लाइडर खींचें",
    },
  },
};

export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES.en;
}
