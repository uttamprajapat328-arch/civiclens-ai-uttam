import type {
  ComplaintStatus,
  DamageCategory,
  Language,
  SeverityLevel,
} from "./types";

export const LANGUAGE_LABELS: Record<Language, { native: string; english: string }> = {
  en: { native: "English", english: "English" },
  hi: { native: "हिन्दी", english: "Hindi" },
  gu: { native: "ગુજરાતી", english: "Gujarati" },
};

export interface Translations {
  appName: string;
  tagline: string;
  nav: {
    home: string;
    report: string;
    track: string;
    citizenLogin: string;
    admin: string;
    backToCitizen: string;
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    trustPoints: {
      aiTitle: string;
      aiDesc: string;
      geoTitle: string;
      geoDesc: string;
      auditTitle: string;
      auditDesc: string;
    };
  };
  howItWorks: {
    title: string;
    subtitle: string;
    steps: { title: string; desc: string }[];
  };
  statusLabels: Record<ComplaintStatus, string>;
  categoryLabels: Record<DamageCategory, string>;
  severityLabels: Record<SeverityLevel, string>;
  report: {
    title: string;
    subtitle: string;
    steps: {
      evidence: string;
      details: string;
      review: string;
    };
    photosTitle: string;
    photosHelp: string;
    captureCamera: string;
    uploadGallery: string;
    photoLimitReached: string;
    removePhoto: string;
    photosCount: string;
    gpsTitle: string;
    gpsHelp: string;
    captureGps: string;
    capturingGps: string;
    gpsCaptured: string;
    gpsAccuracy: string;
    gpsDenied: string;
    gpsUnavailable: string;
    gpsError: string;
    addressHintLabel: string;
    addressHintPlaceholder: string;
    nextToDetails: string;
    back: string;
    aiBoxTitle: string;
    aiBoxSubtitle: string;
    analyzeWithAi: string;
    analyzing: string;
    aiNotConfiguredTitle: string;
    aiNotConfiguredBody: string;
    aiSuccessBadge: string;
    aiErrorPrefix: string;
    manualModeNote: string;
    titleLabel: string;
    titlePlaceholder: string;
    categoryLabel: string;
    severityLabel: string;
    descriptionLabel: string;
    descriptionPlaceholder: string;
    nextToReview: string;
    reviewTitle: string;
    reviewSubtitle: string;
    reviewPhotos: string;
    reviewLocation: string;
    reviewSource: string;
    sourceGemma: string;
    sourceManual: string;
    noGpsText: string;
    confirmCheckbox: string;
    submitButton: string;
    submitting: string;
    successTitle: string;
    successSubtitle: string;
    trackingCodeLabel: string;
    viewComplaint: string;
    reportAnother: string;
    requiredPhotosError: string;
    requiredDetailsError: string;
    confirmRequiredError: string;
  };
  complaints: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    allStatuses: string;
    emptyTitle: string;
    emptyDesc: string;
    reportNow: string;
    viewDetails: string;
    submittedOn: string;
    photosLabel: string;
    repairEvidenceLabel: string;
    noEvidenceYet: string;
    locationLabel: string;
    openMap: string;
    auditHistoryTitle: string;
    descriptionTitle: string;
    aiBadge: string;
    manualBadge: string;
    notFound: string;
  };
  admin: {
    title: string;
    subtitle: string;
    stats: {
      total: string;
      open: string;
      awaiting: string;
      resolved: string;
      rejected: string;
    };
    tableHeaders: {
      complaint: string;
      category: string;
      severity: string;
      status: string;
      evidence: string;
      updated: string;
      action: string;
    };
    reviewAction: string;
    emptyTitle: string;
    emptyDesc: string;
    adminKeyLabel: string;
    adminKeyPlaceholder: string;
    adminKeyHint: string;
    statusControlTitle: string;
    nextStatusLabel: string;
    officerNameLabel: string;
    assignedToLabel: string;
    assignedToPlaceholder: string;
    auditNoteLabel: string;
    auditNotePlaceholder: string;
    updateStatusBtn: string;
    updatingStatus: string;
    evidenceGateWarning: string;
    terminalStatusNote: string;
    uploadEvidenceTitle: string;
    uploadEvidenceHelp: string;
    evidenceCaptionPlaceholder: string;
    uploadEvidenceBtn: string;
    uploadingEvidence: string;
    evidenceUploadedSuccess: string;
    noAuditYet: string;
    systemStatusTitle: string;
    gemmaConfigured: string;
    gemmaNotConfigured: string;
    supabaseConnected: string;
    localPreviewActive: string;
    noOtpDisclaimer: string;
  };
  auth: {
    citizenTitle: string;
    citizenSubtitle: string;
    nameOptionalLabel: string;
    namePlaceholder: string;
    mobileLabel: string;
    sendOtpBtn: string;
    resendOtpBtn: string;
    resendIn: string;
    otpLabel: string;
    verifyOtpBtn: string;
    changeNumber: string;
    otpSentNotice: string;
    invalidPhoneError: string;
    invalidOtpError: string;
    sendOtpError: string;
    verifyOtpError: string;
    smsNotConfiguredTitle: string;
    smsNotConfiguredBody: string;
    networkError: string;
    adminTitle: string;
    adminSubtitle: string;
    emailLabel: string;
    passwordLabel: string;
    adminSignInBtn: string;
    adminLoginError: string;
    adminAccessDenied: string;
    signOutCurrent: string;
    adminNoSignupNote: string;
  };
}

const en: Translations = {
  appName: "CivicLens AI",
  tagline: "AI-Powered Road Damage Reporting & Accountability",
  nav: {
    home: "Home",
    report: "Report Damage",
    track: "Track Complaints",
    citizenLogin: "Citizen Login",
    admin: "Admin Dashboard",
    backToCitizen: "Citizen Portal",
  },
  hero: {
    badge: "MLH Civic Accountability Platform",
    title: "Report road damage clearly. Verify every repair.",
    subtitle:
      "Capture photos from your phone, attach GPS coordinates, generate a structured report with Google Gemma 4, and track municipal repairs with mandatory photo proof.",
    primaryCta: "Report Road Damage",
    secondaryCta: "Track Complaints",
    trustPoints: {
      aiTitle: "Gemma 4 Multimodal Analysis",
      aiDesc: "Drafts accurate complaint descriptions directly from your photos in English, Hindi, or Gujarati.",
      geoTitle: "Verified GPS Tagging",
      geoDesc: "Permission-based location capture with accuracy metadata helps crews reach the exact spot.",
      auditTitle: "Evidence-Gated Repairs",
      auditDesc: "Admins must upload repair photos before requesting resolution. Every status change is audited.",
    },
  },
  howItWorks: {
    title: "Accountable from report to repair",
    subtitle: "Four clear steps built for citizens and municipal engineers.",
    steps: [
      { title: "1. Capture Photos & GPS", desc: "Upload up to 3 photos from camera or gallery and share location with permission." },
      { title: "2. Analyze with Gemma 4", desc: "Our server-side Gemma 4 model analyzes road damage and drafts a structured report." },
      { title: "3. Review & Submit", desc: "You verify and edit every detail before submitting to receive a tracking code." },
      { title: "4. Verify Repair Proof", desc: "Authorities cannot request resolution until repair evidence photos are uploaded." },
    ],
  },
  statusLabels: {
    Submitted: "Submitted",
    "Under Review": "Under Review",
    Assigned: "Assigned",
    "In Progress": "In Progress",
    awaiting_citizen_verification: "Awaiting Citizen Verification",
    reopened: "Reopened by Citizen",
    resolved: "Resolved (Citizen Verified)",
    Rejected: "Rejected",
  },
  categoryLabels: {
    pothole: "Pothole",
    road_crack: "Road Crack",
    waterlogging: "Waterlogging",
    cave_in: "Road Cave-In",
    broken_edge: "Broken Road Edge",
    debris_obstruction: "Debris / Obstruction",
    other: "Other Damage",
  },
  severityLabels: {
    low: "Low",
    medium: "Medium",
    high: "High",
    critical: "Critical",
  },
  report: {
    title: "Report Road Damage",
    subtitle: "Attach up to 3 photos, capture location, review your report, and submit.",
    steps: {
      evidence: "Photos & Location",
      details: "AI Draft & Details",
      review: "Review & Submit",
    },
    photosTitle: "Damage Photos (Max 3)",
    photosHelp: "JPG, PNG, or WebP up to 5 MB each. Clear daylight photos help analysis.",
    captureCamera: "Take Photo",
    uploadGallery: "Choose from Gallery",
    photoLimitReached: "Maximum 3 photos attached.",
    removePhoto: "Remove",
    photosCount: "photos selected",
    gpsTitle: "GPS Location",
    gpsHelp: "Share your current location with browser permission so repair crews can locate the site.",
    captureGps: "Capture GPS Location",
    capturingGps: "Requesting location...",
    gpsCaptured: "Location captured",
    gpsAccuracy: "Accuracy",
    gpsDenied: "Location permission was denied. You can continue by entering a landmark below.",
    gpsUnavailable: "GPS location is unavailable on this device or browser.",
    gpsError: "Unable to capture GPS location. Please try again or enter a landmark.",
    addressHintLabel: "Nearest Landmark / Street Name (optional)",
    addressHintPlaceholder: "e.g., Near SG Highway Service Road, Opp. Metro Pillar 14",
    nextToDetails: "Continue to Details",
    back: "Back",
    aiBoxTitle: "Google Gemma 4 Image Analysis",
    aiBoxSubtitle: "Analyzes your attached photos server-side and drafts the complaint title, category, severity, and description.",
    analyzeWithAi: "Analyze Photos with Gemma 4",
    analyzing: "Analyzing with Gemma 4...",
    aiNotConfiguredTitle: "Gemma 4 API is not configured yet",
    aiNotConfiguredBody:
      "No fake AI text is generated. Set GEMMA_API_KEY on the server to enable real Gemma 4 image analysis, or write the complaint details manually below.",
    aiSuccessBadge: "Generated by Gemma 4",
    aiErrorPrefix: "AI Analysis unavailable:",
    manualModeNote: "You can write or edit every field below before submitting.",
    titleLabel: "Complaint Title",
    titlePlaceholder: "e.g., Deep pothole obstructing left lane",
    categoryLabel: "Damage Category",
    severityLabel: "Estimated Severity",
    descriptionLabel: "Complaint Description",
    descriptionPlaceholder: "Describe the road damage, depth/size, safety hazard, and traffic impact...",
    nextToReview: "Review Complaint",
    reviewTitle: "Review Before Submitting",
    reviewSubtitle: "Please verify all photos, location details, and complaint text before filing.",
    reviewPhotos: "Attached Damage Photos",
    reviewLocation: "Location Details",
    reviewSource: "Description Source",
    sourceGemma: "Google Gemma 4 (Citizen Reviewed)",
    sourceManual: "Manual Citizen Entry",
    noGpsText: "GPS not captured",
    confirmCheckbox: "I have reviewed the attached photos and complaint details and confirm they are accurate.",
    submitButton: "Submit Complaint",
    submitting: "Submitting...",
    successTitle: "Complaint Submitted Successfully",
    successSubtitle: "Your report is now logged with an auditable status history. Save your tracking code.",
    trackingCodeLabel: "Tracking Code",
    viewComplaint: "View Complaint Status",
    reportAnother: "Submit Another Report",
    requiredPhotosError: "Please attach at least 1 road damage photo (max 3).",
    requiredDetailsError: "Please provide a title (min 5 chars) and description (min 15 chars).",
    confirmRequiredError: "Please confirm you have reviewed the complaint before submitting.",
  },
  complaints: {
    title: "Track Complaints",
    subtitle: "Search submitted reports and inspect verified repair evidence and audit history.",
    searchPlaceholder: "Search by tracking code, title, or landmark...",
    allStatuses: "All Statuses",
    emptyTitle: "No complaints yet",
    emptyDesc: "Submitted road damage reports will appear here with full status tracking.",
    reportNow: "Report Road Damage",
    viewDetails: "View Details",
    submittedOn: "Submitted",
    photosLabel: "Citizen Damage Photos",
    repairEvidenceLabel: "Repair Evidence Photos",
    noEvidenceYet: "No repair evidence uploaded yet.",
    locationLabel: "Location",
    openMap: "Open in OpenStreetMap",
    auditHistoryTitle: "Status Audit History",
    descriptionTitle: "Complaint Description",
    aiBadge: "Gemma 4 Drafted",
    manualBadge: "Manual Entry",
    notFound: "Complaint not found.",
  },
  admin: {
    title: "Admin Accountability Dashboard",
    subtitle: "Review citizen complaints, upload mandatory repair evidence, and maintain an immutable status audit trail.",
    stats: {
      total: "Total Reports",
      open: "Active / Open",
      awaiting: "Awaiting Verification",
      resolved: "Resolved",
      rejected: "Rejected",
    },
    tableHeaders: {
      complaint: "Complaint",
      category: "Category",
      severity: "Severity",
      status: "Status",
      evidence: "Repair Proof",
      updated: "Updated",
      action: "Action",
    },
    reviewAction: "Manage",
    emptyTitle: "No complaints in queue",
    emptyDesc: "When citizens submit road damage reports, they will appear here for triage and repair verification.",
    adminKeyLabel: "Admin Access Key (if enabled on server)",
    adminKeyPlaceholder: "Enter ADMIN_ACCESS_KEY",
    adminKeyHint: "Only needed if ADMIN_ACCESS_KEY is configured in server environment variables.",
    statusControlTitle: "Update Complaint Status",
    nextStatusLabel: "Next Status",
    officerNameLabel: "Admin / Officer Name",
    assignedToLabel: "Assign Department / Crew (optional)",
    assignedToPlaceholder: "e.g., West Zone Road Maintenance Team",
    auditNoteLabel: "Audit Note (required)",
    auditNotePlaceholder: "Explain the decision, assignment, or verification note...",
    updateStatusBtn: "Save Status Change",
    updatingStatus: "Updating...",
    evidenceGateWarning:
      "Repair evidence is mandatory before moving to Awaiting Verification or Resolved. Upload at least 1 repair photo first.",
    terminalStatusNote: "This complaint has reached a final status and no further transitions are allowed.",
    uploadEvidenceTitle: "Upload Repair Evidence Photos",
    uploadEvidenceHelp: "Attach up to 3 post-repair photos (JPG, PNG, or WebP, max 5 MB each).",
    evidenceCaptionPlaceholder: "Optional caption (e.g., Asphalt patch completed and leveled)",
    uploadEvidenceBtn: "Upload Repair Evidence",
    uploadingEvidence: "Uploading...",
    evidenceUploadedSuccess: "Repair evidence uploaded.",
    noAuditYet: "No status history entries recorded.",
    systemStatusTitle: "Backend Integration Status",
    gemmaConfigured: "Gemma 4 Configured",
    gemmaNotConfigured: "Gemma 4 Not Configured",
    supabaseConnected: "Supabase Connected",
    localPreviewActive: "Local Preview Store (Supabase not configured)",
    noOtpDisclaimer: "SMS OTP requires Supabase Phone Auth + an SMS provider; WhatsApp is not configured in this MVP.",
  },
  auth: {
    citizenTitle: "Citizen Sign In (Mobile OTP)",
    citizenSubtitle: "Register or sign in with your mobile number. No email or password required.",
    nameOptionalLabel: "Your Name (optional, for new accounts)",
    namePlaceholder: "e.g., Priya Patel",
    mobileLabel: "Mobile Number",
    sendOtpBtn: "Send OTP",
    resendOtpBtn: "Resend OTP",
    resendIn: "Resend in",
    otpLabel: "Enter SMS OTP",
    verifyOtpBtn: "Verify & Continue",
    changeNumber: "Change number",
    otpSentNotice: "OTP request accepted by Supabase. Enter the code delivered to your phone.",
    invalidPhoneError: "Please enter a valid mobile number (7–12 digits).",
    invalidOtpError: "Please enter the numeric OTP code (4–8 digits).",
    sendOtpError: "Unable to send OTP right now.",
    verifyOtpError: "Invalid or expired OTP.",
    smsNotConfiguredTitle: "SMS OTP is not configured yet",
    smsNotConfiguredBody:
      "Enable Phone Auth and configure a real SMS provider in Supabase Dashboard (Authentication → Providers → Phone) to deliver live OTPs. No fake OTP is generated.",
    networkError: "Network error. Please try again.",
    adminTitle: "Admin Sign In",
    adminSubtitle: "Authorized municipal administrators only (email and password).",
    emailLabel: "Admin Email",
    passwordLabel: "Password",
    adminSignInBtn: "Sign In to Admin Portal",
    adminLoginError: "Invalid admin email or password.",
    adminAccessDenied: "This account does not have admin privileges. Citizen accounts cannot access the admin dashboard.",
    signOutCurrent: "Sign out of current account",
    adminNoSignupNote: "Public admin registration is disabled. Admin accounts are provisioned by an authorized administrator.",
  },
};

const hi: Translations = {
  appName: "CivicLens AI",
  tagline: "एआई-संचालित सड़क क्षति रिपोर्टिंग और जवाबदेही मंच",
  nav: {
    home: "होम",
    report: "शिकायत दर्ज करें",
    track: "शिकायत ट्रैक करें",
    citizenLogin: "नागरिक लॉगिन",
    admin: "एडमिन डैशबोर्ड",
    backToCitizen: "नागरिक पोर्टल",
  },
  hero: {
    badge: "MLH नागरिक जवाबदेही मंच",
    title: "सड़क की क्षति स्पष्ट रूप से रिपोर्ट करें। हर मरम्मत को सत्यापित करें।",
    subtitle:
      "मोबाइल कैमरे या गैलरी से फोटो अपलोड करें, जीपीएस लोकेशन जोड़ें, Google Gemma 4 से विवरण तैयार करें और मरम्मत के फोटो प्रमाण के साथ प्रगति ट्रैक करें।",
    primaryCta: "सड़क क्षति की रिपोर्ट करें",
    secondaryCta: "शिकायत ट्रैक करें",
    trustPoints: {
      aiTitle: "Gemma 4 छवि विश्लेषण",
      aiDesc: "आपकी फोटो से अंग्रेज़ी, हिन्दी या गुजराती में स्पष्ट शिकायत विवरण तैयार करने में मदद करता है।",
      geoTitle: "सत्यापित GPS लोकेशन",
      geoDesc: "आपकी अनुमति से प्राप्त निर्देशांक मरम्मत टीम को सही स्थान पर पहुँचाते हैं।",
      auditTitle: "प्रमाण-आधारित मरम्मत",
      auditDesc: "समाधान का अनुरोध करने से पहले एडमिन को मरम्मत फोटो अपलोड करना अनिवार्य है।",
    },
  },
  howItWorks: {
    title: "रिपोर्ट से मरम्मत तक पूरी पारदर्शिता",
    subtitle: "नागरिकों और नगर निगम इंजीनियरों के लिए चार स्पष्ट चरण।",
    steps: [
      { title: "1. फोटो और GPS जोड़ें", desc: "कैमरा या गैलरी से अधिकतम 3 फोटो अपलोड करें और अनुमति के साथ लोकेशन साझा करें।" },
      { title: "2. Gemma 4 विश्लेषण", desc: "सर्वर-साइड Gemma 4 मॉडल फोटो का विश्लेषण कर संरचित शिकायत ड्राफ्ट बनाता है।" },
      { title: "3. समीक्षा और सबमिट", desc: "सबमिट करने से पहले हर विवरण जांचें, सुधारें और ट्रैकिंग कोड प्राप्त करें।" },
      { title: "4. मरम्मत प्रमाण जांचें", desc: "मरम्मत फोटो अपलोड हुए बिना अधिकारी समाधान का अनुरोध नहीं कर सकते।" },
    ],
  },
  statusLabels: {
    Submitted: "दर्ज (Submitted)",
    "Under Review": "समीक्षाधीन (Under Review)",
    Assigned: "आवंटित (Assigned)",
    "In Progress": "प्रगति पर (In Progress)",
    awaiting_citizen_verification: "नागरिक सत्यापन लंबित",
    reopened: "नागरिक द्वारा पुनः खोली गई",
    resolved: "समाधानित (नागरिक सत्यापित)",
    Rejected: "अस्वीकृत (Rejected)",
  },
  categoryLabels: {
    pothole: "गड्ढा (Pothole)",
    road_crack: "सड़क में दरार",
    waterlogging: "जलभराव",
    cave_in: "सड़क धंसना",
    broken_edge: "टूटा सड़क किनारा",
    debris_obstruction: "मलबा / अवरोध",
    other: "अन्य क्षति",
  },
  severityLabels: {
    low: "कम",
    medium: "मध्यम",
    high: "उच्च",
    critical: "गंभीर",
  },
  report: {
    title: "सड़क क्षति की रिपोर्ट करें",
    subtitle: "अधिकतम 3 फोटो जोड़ें, लोकेशन कैप्चर करें, समीक्षा करें और सबमिट करें।",
    steps: {
      evidence: "फोटो और लोकेशन",
      details: "एआई ड्राफ्ट और विवरण",
      review: "समीक्षा और सबमिट",
    },
    photosTitle: "क्षति की फोटो (अधिकतम 3)",
    photosHelp: "JPG, PNG या WebP (अधिकतम 5 MB प्रति फोटो)। दिन की स्पष्ट फोटो बेहतर विश्लेषण देती हैं।",
    captureCamera: "फोटो लें (कैमरा)",
    uploadGallery: "गैलरी से चुनें",
    photoLimitReached: "अधिकतम 3 फोटो जोड़ी जा चुकी हैं।",
    removePhoto: "हटाएं",
    photosCount: "फोटो चुनी गईं",
    gpsTitle: "GPS लोकेशन",
    gpsHelp: "ब्राउज़र अनुमति के साथ अपनी वर्तमान लोकेशन साझा करें ताकि टीम सही स्थान पर पहुँच सके।",
    captureGps: "GPS लोकेशन प्राप्त करें",
    capturingGps: "लोकेशन प्राप्त की जा रही है...",
    gpsCaptured: "लोकेशन प्राप्त हो गई",
    gpsAccuracy: "सटीकता",
    gpsDenied: "लोकेशन अनुमति अस्वीकार की गई। नीचे लैंडमार्क लिखकर आगे बढ़ सकते हैं।",
    gpsUnavailable: "इस डिवाइस या ब्राउज़र पर GPS उपलब्ध नहीं है।",
    gpsError: "GPS लोकेशन प्राप्त नहीं हो सकी। कृपया पुनः प्रयास करें या लैंडमार्क दर्ज करें।",
    addressHintLabel: "नज़दीकी लैंडमार्क / सड़क का नाम (वैकल्पिक)",
    addressHintPlaceholder: "उदा., मेट्रो पिलर 14 के पास, मुख्य सड़क",
    nextToDetails: "विवरण पर जाएं",
    back: "पीछे",
    aiBoxTitle: "Google Gemma 4 छवि विश्लेषण",
    aiBoxSubtitle: "सर्वर पर आपकी फोटो का विश्लेषण करके शीर्षक, श्रेणी, गंभीरता और विवरण तैयार करता है।",
    analyzeWithAi: "Gemma 4 से फोटो विश्लेषण करें",
    analyzing: "Gemma 4 विश्लेषण कर रहा है...",
    aiNotConfiguredTitle: "Gemma 4 API अभी कॉन्फ़िगर नहीं है",
    aiNotConfiguredBody:
      "कोई नकली AI परिणाम नहीं दिखाया जाता। वास्तविक विश्लेषण के लिए सर्वर पर GEMMA_API_KEY सेट करें, या नीचे विवरण स्वयं लिखें।",
    aiSuccessBadge: "Gemma 4 द्वारा तैयार",
    aiErrorPrefix: "AI विश्लेषण उपलब्ध नहीं:",
    manualModeNote: "सबमिट करने से पहले आप नीचे हर फ़ील्ड को लिख या संपादित कर सकते हैं।",
    titleLabel: "शिकायत का शीर्षक",
    titlePlaceholder: "उदा., बाईं लेन में गहरा गड्ढा",
    categoryLabel: "क्षति की श्रेणी",
    severityLabel: "अनुमानित गंभीरता",
    descriptionLabel: "शिकायत विवरण",
    descriptionPlaceholder: "सड़क की क्षति, आकार, सुरक्षा जोखिम और यातायात प्रभाव का वर्णन करें...",
    nextToReview: "शिकायत की समीक्षा करें",
    reviewTitle: "सबमिट करने से पहले समीक्षा करें",
    reviewSubtitle: "कृपया सभी फोटो, लोकेशन और विवरण जांच लें।",
    reviewPhotos: "संलग्न क्षति फोटो",
    reviewLocation: "लोकेशन विवरण",
    reviewSource: "विवरण स्रोत",
    sourceGemma: "Google Gemma 4 (नागरिक द्वारा समीक्षित)",
    sourceManual: "नागरिक द्वारा मैन्युअल प्रविष्टि",
    noGpsText: "GPS कैप्चर नहीं किया गया",
    confirmCheckbox: "मैंने सभी फोटो और शिकायत विवरण देख लिए हैं और पुष्टि करता/करती हूं कि यह सही हैं।",
    submitButton: "शिकायत सबमिट करें",
    submitting: "सबमिट हो रहा है...",
    successTitle: "शिकायत सफलतापूर्वक दर्ज हो गई",
    successSubtitle: "आपकी रिपोर्ट ऑडिट इतिहास के साथ दर्ज कर ली गई है। अपना ट्रैकिंग कोड सुरक्षित रखें।",
    trackingCodeLabel: "ट्रैकिंग कोड",
    viewComplaint: "शिकायत की स्थिति देखें",
    reportAnother: "एक और रिपोर्ट दर्ज करें",
    requiredPhotosError: "कृपया कम से कम 1 और अधिकतम 3 फोटो जोड़ें।",
    requiredDetailsError: "कृपया शीर्षक (न्यूनतम 5 अक्षर) और विवरण (न्यूनतम 15 अक्षर) दर्ज करें।",
    confirmRequiredError: "कृपया सबमिट करने से पहले समीक्षा की पुष्टि करें।",
  },
  complaints: {
    title: "शिकायत ट्रैक करें",
    subtitle: "दर्ज शिकायतें खोजें और मरम्मत प्रमाण व ऑडिट इतिहास देखें।",
    searchPlaceholder: "ट्रैकिंग कोड, शीर्षक या लैंडमार्क से खोजें...",
    allStatuses: "सभी स्थितियाँ",
    emptyTitle: "अभी कोई शिकायत नहीं है",
    emptyDesc: "सबमिट की गई सड़क क्षति रिपोर्ट यहाँ स्थिति ट्रैकिंग के साथ दिखाई देंगी।",
    reportNow: "शिकायत दर्ज करें",
    viewDetails: "विवरण देखें",
    submittedOn: "दर्ज तिथि",
    photosLabel: "नागरिक द्वारा क्षति फोटो",
    repairEvidenceLabel: "मरम्मत प्रमाण फोटो",
    noEvidenceYet: "अभी कोई मरम्मत प्रमाण अपलोड नहीं किया गया है।",
    locationLabel: "लोकेशन",
    openMap: "OpenStreetMap पर खोलें",
    auditHistoryTitle: "स्थिति ऑडिट इतिहास",
    descriptionTitle: "शिकायत विवरण",
    aiBadge: "Gemma 4 ड्राफ्ट",
    manualBadge: "मैन्युअल प्रविष्टि",
    notFound: "शिकायत नहीं मिली।",
  },
  admin: {
    title: "एडमिन जवाबदेही डैशबोर्ड",
    subtitle: "नागरिक शिकायतों की समीक्षा करें, अनिवार्य मरम्मत प्रमाण अपलोड करें और ऑडिट इतिहास बनाए रखें।",
    stats: {
      total: "कुल रिपोर्ट",
      open: "सक्रिय / खुली",
      awaiting: "सत्यापन लंबित",
      resolved: "समाधानित",
      rejected: "अस्वीकृत",
    },
    tableHeaders: {
      complaint: "शिकायत",
      category: "श्रेणी",
      severity: "गंभीरता",
      status: "स्थिति",
      evidence: "मरम्मत प्रमाण",
      updated: "अपडेट",
      action: "कार्रवाई",
    },
    reviewAction: "प्रबंधन",
    emptyTitle: "कतार में कोई शिकायत नहीं है",
    emptyDesc: "जब नागरिक रिपोर्ट सबमिट करेंगे, तो वे समीक्षा और मरम्मत सत्यापन के लिए यहाँ दिखेंगी।",
    adminKeyLabel: "एडमिन एक्सेस की (यदि सर्वर पर सक्षम हो)",
    adminKeyPlaceholder: "ADMIN_ACCESS_KEY दर्ज करें",
    adminKeyHint: "केवल तभी आवश्यक जब सर्वर पर ADMIN_ACCESS_KEY सेट हो।",
    statusControlTitle: "शिकायत स्थिति अपडेट करें",
    nextStatusLabel: "अगली स्थिति",
    officerNameLabel: "एडमिन / अधिकारी का नाम",
    assignedToLabel: "विभाग / टीम आवंटित करें (वैकल्पिक)",
    assignedToPlaceholder: "उदा., पश्चिमी ज़ोन सड़क रखरखाव टीम",
    auditNoteLabel: "ऑडिट नोट (अनिवार्य)",
    auditNotePlaceholder: "निर्णय, आवंटन या सत्यापन का कारण लिखें...",
    updateStatusBtn: "स्थिति परिवर्तन सहेजें",
    updatingStatus: "अपडेट हो रहा है...",
    evidenceGateWarning:
      "Awaiting Verification या Resolved स्थिति में जाने से पहले कम से कम 1 मरम्मत प्रमाण फोटो अपलोड करना अनिवार्य है।",
    terminalStatusNote: "यह शिकायत अंतिम स्थिति में पहुँच चुकी है और आगे बदलाव संभव नहीं है।",
    uploadEvidenceTitle: "मरम्मत प्रमाण फोटो अपलोड करें",
    uploadEvidenceHelp: "अधिकतम 3 मरम्मत फोटो अपलोड करें (JPG, PNG, या WebP, अधिकतम 5 MB)।",
    evidenceCaptionPlaceholder: "वैकल्पिक विवरण (उदा., गड्ढा भरकर सड़क समतल की गई)",
    uploadEvidenceBtn: "मरम्मत प्रमाण अपलोड करें",
    uploadingEvidence: "अपलोड हो रहा है...",
    evidenceUploadedSuccess: "मरम्मत प्रमाण अपलोड हो गया।",
    noAuditYet: "अभी कोई ऑडिट प्रविष्टि नहीं है।",
    systemStatusTitle: "बैकएंड एकीकरण स्थिति",
    gemmaConfigured: "Gemma 4 कॉन्फ़िगर है",
    gemmaNotConfigured: "Gemma 4 कॉन्फ़िगर नहीं है",
    supabaseConnected: "Supabase जुड़ा हुआ है",
    localPreviewActive: "लोकल प्रीव्यू स्टोर (Supabase कॉन्फ़िगर नहीं)",
    noOtpDisclaimer: "SMS OTP के लिए Supabase Phone Auth और SMS प्रदाता आवश्यक है; WhatsApp इस MVP में कॉन्फ़िगर नहीं है।",
  },
  auth: {
    citizenTitle: "नागरिक साइन इन (मोबाइल OTP)",
    citizenSubtitle: "अपने मोबाइल नंबर से पंजीकरण या साइन इन करें। ईमेल या पासवर्ड आवश्यक नहीं है।",
    nameOptionalLabel: "आपका नाम (वैकल्पिक, नए खाते के लिए)",
    namePlaceholder: "उदा., प्रिया पटेल",
    mobileLabel: "मोबाइल नंबर",
    sendOtpBtn: "OTP भेजें",
    resendOtpBtn: "OTP पुनः भेजें",
    resendIn: "पुनः भेजें",
    otpLabel: "SMS OTP दर्ज करें",
    verifyOtpBtn: "सत्यापित करें और आगे बढ़ें",
    changeNumber: "नंबर बदलें",
    otpSentNotice: "OTP अनुरोध Supabase द्वारा स्वीकार किया गया। अपने फ़ोन पर प्राप्त कोड दर्ज करें।",
    invalidPhoneError: "कृपया मान्य मोबाइल नंबर दर्ज करें (7–12 अंक)।",
    invalidOtpError: "कृपया मान्य OTP कोड दर्ज करें (4–8 अंक)।",
    sendOtpError: "अभी OTP भेजा नहीं जा सका।",
    verifyOtpError: "अमान्य या समाप्त OTP।",
    smsNotConfiguredTitle: "SMS OTP अभी कॉन्फ़िगर नहीं है",
    smsNotConfiguredBody:
      "वास्तविक OTP भेजने के लिए Supabase Dashboard (Authentication → Providers → Phone) में Phone Auth और SMS प्रदाता सक्षम करें। कोई नकली OTP नहीं बनाया जाता।",
    networkError: "नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।",
    adminTitle: "एडमिन साइन इन",
    adminSubtitle: "केवल अधिकृत नगर निगम एडमिन के लिए (ईमेल और पासवर्ड)।",
    emailLabel: "एडमिन ईमेल",
    passwordLabel: "पासवर्ड",
    adminSignInBtn: "एडमिन पोर्टल में साइन इन करें",
    adminLoginError: "अमान्य एडमिन ईमेल या पासवर्ड।",
    adminAccessDenied: "इस खाते के पास एडमिन अधिकार नहीं हैं। नागरिक खाते एडमिन डैशबोर्ड एक्सेस नहीं कर सकते।",
    signOutCurrent: "वर्तमान खाते से साइन आउट करें",
    adminNoSignupNote: "सार्वजनिक एडमिन पंजीकरण बंद है। एडमिन खाते अधिकृत प्रशासक द्वारा बनाए जाते हैं।",
  },
};

const gu: Translations = {
  appName: "CivicLens AI",
  tagline: "AI-આધારિત રસ્તાના નુકસાનની ફરિયાદ અને જવાબદારી પ્લેટફોર્મ",
  nav: {
    home: "હોમ",
    report: "ફરિયાદ નોંધાવો",
    track: "ફરિયાદ ટ્રૅક કરો",
    citizenLogin: "નાગરિક લૉગિન",
    admin: "એડમિન ડૅશબોર્ડ",
    backToCitizen: "નાગરિક પોર્ટલ",
  },
  hero: {
    badge: "MLH નાગરિક જવાબદારી પ્લેટફોર્મ",
    title: "રસ્તાના નુકસાનની સ્પષ્ટ ફરિયાદ કરો. દરેક સમારકામ ચકાસો.",
    subtitle:
      "મોબાઇલ કૅમેરા કે ગૅલેરીથી ફોટા અપલોડ કરો, GPS લોકેશન ઉમેરો, Google Gemma 4 થી ફરિયાદ વિગત બનાવો અને સમારકામના પુરાવા સાથે સ્થિતિ ટ્રૅક કરો.",
    primaryCta: "રસ્તાના નુકસાનની ફરિયાદ કરો",
    secondaryCta: "ફરિયાદ ટ્રૅક કરો",
    trustPoints: {
      aiTitle: "Gemma 4 ફોટો વિશ્લેષણ",
      aiDesc: "તમારા ફોટા પરથી અંગ્રેજી, હિન્દી અથવા ગુજરાતીમાં સ્પષ્ટ ફરિયાદ વિગત તૈયાર કરવામાં મદદ કરે છે.",
      geoTitle: "ચકાસાયેલ GPS લોકેશન",
      geoDesc: "તમારી પરવાનગી સાથે મેળવેલું લોકેશન સમારકામ ટીમને ચોક્કસ સ્થળે પહોંચાડે છે.",
      auditTitle: "પુરાવા-આધારિત સમારકામ",
      auditDesc: "ઉકેલની વિનંતી કરતા પહેલાં એડમિન માટે સમારકામ ફોટો અપલોડ કરવો ફરજિયાત છે.",
    },
  },
  howItWorks: {
    title: "ફરિયાદથી સમારકામ સુધી સંપૂર્ણ પારદર્શિતા",
    subtitle: "નાગરિકો અને મ્યુનિસિપલ ઇજનેરો માટે ચાર સ્પષ્ટ પગલાં.",
    steps: [
      { title: "1. ફોટા અને GPS ઉમેરો", desc: "કૅમેરા કે ગૅલેરીથી મહત્તમ 3 ફોટા અપલોડ કરો અને પરવાનગી સાથે લોકેશન શેર કરો." },
      { title: "2. Gemma 4 વિશ્લેષણ", desc: "સર્વર-સાઇડ Gemma 4 મોડલ ફોટાનું વિશ્લેષણ કરી વ્યવસ્થિત ફરિયાદ ડ્રાફ્ટ બનાવે છે." },
      { title: "3. સમીક્ષા અને સબમિટ", desc: "સબમિટ કરતા પહેલાં દરેક વિગત ચકાસો, સુધારો અને ટ્રૅકિંગ કોડ મેળવો." },
      { title: "4. સમારકામ પુરાવો ચકાસો", desc: "સમારકામના ફોટા અપલોડ થયા વિના અધિકારી ઉકેલની વિનંતી કરી શકતા નથી." },
    ],
  },
  statusLabels: {
    Submitted: "નોંધાઈ (Submitted)",
    "Under Review": "સમીક્ષા હેઠળ (Under Review)",
    Assigned: "સોંપાયેલ (Assigned)",
    "In Progress": "પ્રગતિમાં (In Progress)",
    awaiting_citizen_verification: "નાગરિક ચકાસણી બાકી",
    reopened: "નાગરિક દ્વારા ફરી ખોલાયેલ",
    resolved: "ઉકેલાયેલ (નાગરિક ચકાસાયેલ)",
    Rejected: "નકારાયેલ (Rejected)",
  },
  categoryLabels: {
    pothole: "ખાડો (Pothole)",
    road_crack: "રસ્તામાં તિરાડ",
    waterlogging: "પાણી ભરાવું",
    cave_in: "રસ્તો બેસી જવો",
    broken_edge: "તૂટેલી રસ્તાની ધાર",
    debris_obstruction: "કાટમાળ / અવરોધ",
    other: "અન્ય નુકસાન",
  },
  severityLabels: {
    low: "ઓછી",
    medium: "મધ્યમ",
    high: "વધુ",
    critical: "ગંભીર",
  },
  report: {
    title: "રસ્તાના નુકસાનની ફરિયાદ કરો",
    subtitle: "મહત્તમ 3 ફોટા ઉમેરો, લોકેશન કેપ્ચર કરો, સમીક્ષા કરો અને સબમિટ કરો.",
    steps: {
      evidence: "ફોટા અને લોકેશન",
      details: "AI ડ્રાફ્ટ અને વિગત",
      review: "સમીક્ષા અને સબમિટ",
    },
    photosTitle: "નુકસાનના ફોટા (મહત્તમ 3)",
    photosHelp: "JPG, PNG અથવા WebP (મહત્તમ 5 MB પ્રતિ ફોટો). સ્પષ્ટ ફોટા શ્રેષ્ઠ વિશ્લેષણ આપે છે.",
    captureCamera: "ફોટો લો (કૅમેરા)",
    uploadGallery: "ગૅલેરીમાંથી પસંદ કરો",
    photoLimitReached: "મહત્તમ 3 ફોટા ઉમેરાઈ ગયા છે.",
    removePhoto: "દૂર કરો",
    photosCount: "ફોટા પસંદ કર્યા",
    gpsTitle: "GPS લોકેશન",
    gpsHelp: "બ્રાઉઝર પરવાનગી સાથે તમારું હાલનું લોકેશન શેર કરો જેથી ટીમ ચોક્કસ સ્થળે પહોંચી શકે.",
    captureGps: "GPS લોકેશન મેળવો",
    capturingGps: "લોકેશન મેળવી રહ્યાં છીએ...",
    gpsCaptured: "લોકેશન મળી ગયું",
    gpsAccuracy: "ચોકસાઈ",
    gpsDenied: "લોકેશન પરવાનગી નકારવામાં આવી છે. નીચે લેન્ડમાર્ક લખીને આગળ વધી શકો છો.",
    gpsUnavailable: "આ ઉપકરણ અથવા બ્રાઉઝર પર GPS ઉપલબ્ધ નથી.",
    gpsError: "GPS લોકેશન મેળવી શકાયું નથી. ફરી પ્રયાસ કરો અથવા લેન્ડમાર્ક લખો.",
    addressHintLabel: "નજીકનો લેન્ડમાર્ક / રસ્તાનું નામ (વૈકલ્પિક)",
    addressHintPlaceholder: "દા.ત., મેટ્રો પિલર 14 પાસે, SG હાઈવે સર્વિસ રોડ",
    nextToDetails: "વિગતો પર જાઓ",
    back: "પાછળ",
    aiBoxTitle: "Google Gemma 4 ફોટો વિશ્લેષણ",
    aiBoxSubtitle: "સર્વર પર તમારા ફોટાનું વિશ્લેષણ કરીને શીર્ષક, શ્રેણી, ગંભીરતા અને વર્ણન તૈયાર કરે છે.",
    analyzeWithAi: "Gemma 4 થી ફોટાનું વિશ્લેષણ કરો",
    analyzing: "Gemma 4 વિશ્લેષણ કરી રહ્યું છે...",
    aiNotConfiguredTitle: "Gemma 4 API હજી કોન્ફિગર નથી",
    aiNotConfiguredBody:
      "કોઈ નકલી AI પરિણામ બતાવવામાં આવતું નથી. વાસ્તવિક વિશ્લેષણ માટે સર્વર પર GEMMA_API_KEY સેટ કરો, અથવા નીચે જાતે વિગતો લખો.",
    aiSuccessBadge: "Gemma 4 દ્વારા તૈયાર",
    aiErrorPrefix: "AI વિશ્લેષણ ઉપલબ્ધ નથી:",
    manualModeNote: "સબમિટ કરતા પહેલાં તમે નીચેની દરેક વિગત લખી કે સુધારી શકો છો.",
    titleLabel: "ફરિયાદનું શીર્ષક",
    titlePlaceholder: "દા.ત., ડાબી લેનમાં ઊંડો ખાડો",
    categoryLabel: "નુકસાનની શ્રેણી",
    severityLabel: "અંદાજિત ગંભીરતા",
    descriptionLabel: "ફરિયાદનું વર્ણન",
    descriptionPlaceholder: "રસ્તાનું નુકસાન, કદ, સુરક્ષા જોખમ અને ટ્રાફિક પર અસર લખો...",
    nextToReview: "ફરિયાદની સમીક્ષા કરો",
    reviewTitle: "સબમિટ કરતા પહેલાં સમીક્ષા કરો",
    reviewSubtitle: "કૃપા કરીને બધા ફોટા, લોકેશન અને ફરિયાદ વિગત ચકાસો.",
    reviewPhotos: "જોડેલા નુકસાનના ફોટા",
    reviewLocation: "લોકેશન વિગત",
    reviewSource: "વર્ણનનો સ્ત્રોત",
    sourceGemma: "Google Gemma 4 (નાગરિક દ્વારા ચકાસાયેલ)",
    sourceManual: "નાગરિક દ્વારા મેન્યુઅલ એન્ટ્રી",
    noGpsText: "GPS કેપ્ચર થયું નથી",
    confirmCheckbox: "મેં બધા ફોટા અને ફરિયાદની વિગતો જોઈ લીધી છે અને ખાતરી કરું છું કે તે સાચી છે.",
    submitButton: "ફરિયાદ સબમિટ કરો",
    submitting: "સબમિટ થઈ રહ્યું છે...",
    successTitle: "ફરિયાદ સફળતાપૂર્વક નોંધાઈ ગઈ",
    successSubtitle: "તમારી ફરિયાદ ઑડિટ ઇતિહાસ સાથે નોંધાઈ ગઈ છે. તમારો ટ્રૅકિંગ કોડ સાચવી રાખો.",
    trackingCodeLabel: "ટ્રૅકિંગ કોડ",
    viewComplaint: "ફરિયાદની સ્થિતિ જુઓ",
    reportAnother: "બીજી ફરિયાદ નોંધાવો",
    requiredPhotosError: "કૃપા કરીને ઓછામાં ઓછો 1 અને મહત્તમ 3 ફોટા ઉમેરો.",
    requiredDetailsError: "કૃપા કરીને શીર્ષક (ઓછામાં ઓછા 5 અક્ષરો) અને વર્ણન (ઓછામાં ઓછા 15 અક્ષરો) લખો.",
    confirmRequiredError: "સબમિટ કરતા પહેલાં કૃપા કરીને સમીક્ષાની ખાતરી કરો.",
  },
  complaints: {
    title: "ફરિયાદ ટ્રૅક કરો",
    subtitle: "નોંધાયેલી ફરિયાદો શોધો અને સમારકામ પુરાવો તથા ઑડિટ ઇતિહાસ જુઓ.",
    searchPlaceholder: "ટ્રૅકિંગ કોડ, શીર્ષક અથવા લેન્ડમાર્કથી શોધો...",
    allStatuses: "બધી સ્થિતિઓ",
    emptyTitle: "હજી કોઈ ફરિયાદ નથી",
    emptyDesc: "સબમિટ કરેલી રસ્તાના નુકસાનની ફરિયાદો અહીં સ્થિતિ ટ્રૅકિંગ સાથે દેખાશે.",
    reportNow: "ફરિયાદ નોંધાવો",
    viewDetails: "વિગતો જુઓ",
    submittedOn: "નોંધણી તારીખ",
    photosLabel: "નાગરિકના નુકસાનના ફોટા",
    repairEvidenceLabel: "સમારકામ પુરાવાના ફોટા",
    noEvidenceYet: "હજી સુધી કોઈ સમારકામ પુરાવો અપલોડ થયો નથી.",
    locationLabel: "લોકેશન",
    openMap: "OpenStreetMap પર ખોલો",
    auditHistoryTitle: "સ્થિતિ ઑડિટ ઇતિહાસ",
    descriptionTitle: "ફરિયાદનું વર્ણન",
    aiBadge: "Gemma 4 ડ્રાફ્ટ",
    manualBadge: "મેન્યુઅલ એન્ટ્રી",
    notFound: "ફરિયાદ મળી નથી.",
  },
  admin: {
    title: "એડમિન જવાબદારી ડૅશબોર્ડ",
    subtitle: "નાગરિક ફરિયાદોની સમીક્ષા કરો, ફરજિયાત સમારકામ પુરાવો અપલોડ કરો અને ઑડિટ ઇતિહાસ જાળવો.",
    stats: {
      total: "કુલ ફરિયાદો",
      open: "સક્રિય / ખુલ્લી",
      awaiting: "ચકાસણી બાકી",
      resolved: "ઉકેલાયેલ",
      rejected: "નકારાયેલ",
    },
    tableHeaders: {
      complaint: "ફરિયાદ",
      category: "શ્રેણી",
      severity: "ગંભીરતા",
      status: "સ્થિતિ",
      evidence: "સમારકામ પુરાવો",
      updated: "અપડેટ",
      action: "પગલું",
    },
    reviewAction: "મેનેજ",
    emptyTitle: "કતારમાં કોઈ ફરિયાદ નથી",
    emptyDesc: "જ્યારે નાગરિકો ફરિયાદ સબમિટ કરશે, ત્યારે તે સમીક્ષા અને સમારકામ ચકાસણી માટે અહીં દેખાશે.",
    adminKeyLabel: "એડમિન ઍક્સેસ કી (જો સર્વર પર ચાલુ હોય)",
    adminKeyPlaceholder: "ADMIN_ACCESS_KEY દાખલ કરો",
    adminKeyHint: "ફક્ત ત્યારે જ જરૂરી છે જ્યારે સર્વર પર ADMIN_ACCESS_KEY સેટ હોય.",
    statusControlTitle: "ફરિયાદની સ્થિતિ અપડેટ કરો",
    nextStatusLabel: "આગળની સ્થિતિ",
    officerNameLabel: "એડમિન / અધિકારીનું નામ",
    assignedToLabel: "વિભાગ / ટીમ સોંપો (વૈકલ્પિક)",
    assignedToPlaceholder: "દા.ત., પશ્ચિમ ઝોન રોડ મેન્ટેનન્સ ટીમ",
    auditNoteLabel: "ઑડિટ નોંધ (ફરજિયાત)",
    auditNotePlaceholder: "નિર્ણય, સોંપણી અથવા ચકાસણીની નોંધ લખો...",
    updateStatusBtn: "સ્થિતિ ફેરફાર સાચવો",
    updatingStatus: "અપડેટ થઈ રહ્યું છે...",
    evidenceGateWarning:
      "Awaiting Verification અથવા Resolved સ્થિતિમાં જતાં પહેલાં ઓછામાં ઓછો 1 સમારકામ પુરાવો ફોટો અપલોડ કરવો ફરજિયાત છે.",
    terminalStatusNote: "આ ફરિયાદ અંતિમ સ્થિતિએ પહોંચી ગઈ છે અને વધુ ફેરફાર થઈ શકતો નથી.",
    uploadEvidenceTitle: "સમારકામ પુરાવાના ફોટા અપલોડ કરો",
    uploadEvidenceHelp: "મહત્તમ 3 સમારકામ ફોટા અપલોડ કરો (JPG, PNG અથવા WebP, મહત્તમ 5 MB).",
    evidenceCaptionPlaceholder: "વૈકલ્પિક નોંધ (દા.ત., ખાડો પૂરીને રસ્તો સમતલ કર્યો)",
    uploadEvidenceBtn: "સમારકામ પુરાવો અપલોડ કરો",
    uploadingEvidence: "અપલોડ થઈ રહ્યું છે...",
    evidenceUploadedSuccess: "સમારકામ પુરાવો અપલોડ થયો.",
    noAuditYet: "હજી કોઈ ઑડિટ નોંધ નથી.",
    systemStatusTitle: "બેકએન્ડ એકીકરણ સ્થિતિ",
    gemmaConfigured: "Gemma 4 કોન્ફિગર છે",
    gemmaNotConfigured: "Gemma 4 કોન્ફિગર નથી",
    supabaseConnected: "Supabase જોડાયેલ છે",
    localPreviewActive: "લોકલ પ્રીવ્યૂ સ્ટોર (Supabase કોન્ફિગર નથી)",
    noOtpDisclaimer: "SMS OTP માટે Supabase Phone Auth અને SMS પ્રદાતા જરૂરી છે; WhatsApp આ MVP માં કોન્ફિગર કરેલ નથી.",
  },
  auth: {
    citizenTitle: "નાગરિક સાઇન ઇન (મોબાઇલ OTP)",
    citizenSubtitle: "તમારા મોબાઇલ નંબરથી નોંધણી અથવા સાઇન ઇન કરો. ઇમેઇલ કે પાસવર્ડ જરૂરી નથી.",
    nameOptionalLabel: "તમારું નામ (વૈકલ્પિક, નવા ખાતા માટે)",
    namePlaceholder: "દા.ત., પ્રિયા પટેલ",
    mobileLabel: "મોબાઇલ નંબર",
    sendOtpBtn: "OTP મોકલો",
    resendOtpBtn: "OTP ફરી મોકલો",
    resendIn: "ફરી મોકલો",
    otpLabel: "SMS OTP દાખલ કરો",
    verifyOtpBtn: "ચકાસો અને આગળ વધો",
    changeNumber: "નંબર બદલો",
    otpSentNotice: "OTP વિનંતી Supabase દ્વારા સ્વીકારાઈ છે. તમારા ફોન પર આવેલો કોડ દાખલ કરો.",
    invalidPhoneError: "કૃપા કરીને માન્ય મોબાઇલ નંબર દાખલ કરો (7–12 અંક).",
    invalidOtpError: "કૃપા કરીને માન્ય OTP કોડ દાખલ કરો (4–8 અંક).",
    sendOtpError: "હમણાં OTP મોકલી શકાયું નથી.",
    verifyOtpError: "અમાન્ય અથવા સમાપ્ત થયેલ OTP.",
    smsNotConfiguredTitle: "SMS OTP હજી કોન્ફિગર નથી",
    smsNotConfiguredBody:
      "વાસ્તવિક OTP મોકલવા માટે Supabase Dashboard (Authentication → Providers → Phone) માં Phone Auth અને SMS પ્રદાતા ચાલુ કરો. કોઈ નકલી OTP બનાવવામાં આવતો નથી.",
    networkError: "નેટવર્ક ભૂલ. કૃપા કરીને ફરી પ્રયાસ કરો.",
    adminTitle: "એડમિન સાઇન ઇન",
    adminSubtitle: "ફક્ત અધિકૃત મ્યુનિસિપલ એડમિન માટે (ઇમેઇલ અને પાસવર્ડ).",
    emailLabel: "એડમિન ઇમેઇલ",
    passwordLabel: "પાસવર્ડ",
    adminSignInBtn: "એડમિન પોર્ટલમાં સાઇન ઇન કરો",
    adminLoginError: "અમાન્ય એડમિન ઇમેઇલ અથવા પાસવર્ડ.",
    adminAccessDenied: "આ ખાતાને એડમિન અધિકાર નથી. નાગરિક ખાતા એડમિન ડૅશબોર્ડ ઍક્સેસ કરી શકતા નથી.",
    signOutCurrent: "હાલના ખાતામાંથી સાઇન આઉટ કરો",
    adminNoSignupNote: "જાહેર એડમિન નોંધણી બંધ છે. એડમિન ખાતા અધિકૃત સંચાલક દ્વારા બનાવવામાં આવે છે.",
  },
};

export const DICTIONARIES: Record<Language, Translations> = { en, hi, gu };

export function getTranslations(lang: Language): Translations {
  return DICTIONARIES[lang] ?? DICTIONARIES.en;
}
