import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "en" | "te" | "hi";
export type TextSize = "normal" | "large" | "xlarge";

export const LANGUAGES: { code: Lang; label: string; locale: string }[] = [
  { code: "en", label: "English", locale: "en-IN" },
  { code: "te", label: "తెలుగు", locale: "te-IN" },
  { code: "hi", label: "हिन्दी", locale: "hi-IN" },
];

type Dict = Record<string, string>;

const en: Dict = {
  "app.name": "WeaveTrack",
  "app.tagline": "Cotton Handloom Management System",

  "common.save": "Save",
  "common.cancel": "Cancel",
  "common.confirm": "Confirm",
  "common.edit": "Edit",
  "common.delete": "Delete",
  "common.search": "Search",
  "common.filter": "Filter",
  "common.add": "Add",
  "common.close": "Close",
  "common.loading": "Loading…",
  "common.back": "Back",
  "common.next": "Next",
  "common.submit": "Submit",
  "common.actions": "Actions",
  "common.status": "Status",
  "common.date": "Date",
  "common.quantity": "Quantity",
  "common.amount": "Amount",
  "common.remarks": "Remarks",
  "common.notes": "Notes",
  "common.all": "All",
  "common.total": "Total",
  "common.view": "View",
  "common.upload": "Upload",
  "common.stop": "Stop",
  "common.language": "Language",
  "common.signOut": "Sign out",
  "common.settings": "Settings",
  "common.profile": "Profile",
  "common.welcome": "Welcome back",
  "common.saved": "Saved successfully",
  "common.weaver": "Weaver",
  "common.product": "Product",
  "common.none": "None",

  "nav.dashboard": "Dashboard",
  "nav.myDashboard": "My Dashboard",
  "nav.weavers": "Manage Weavers",
  "nav.rawMaterials": "Raw Materials",
  "nav.yarnReceipts": "Receive Cotton Yarn",
  "nav.yarnDistribution": "Yarn Distribution",
  "nav.production": "Production Tracking",
  "nav.myWork": "My Work Orders",
  "nav.finishedProducts": "Finished Products",
  "nav.payments": "Payments",
  "nav.myPayments": "My Payments",
  "nav.schemes": "Government Schemes",
  "nav.reports": "Reports & Analytics",
  "nav.notifications": "Notifications",
  "nav.settings": "Settings",
  "nav.userManagement": "User Management",
  "nav.weaverId": "Weaver ID Cards",

  "stage.assigned": "Cotton Yarn Assigned",
  "stage.ratnam": "Ratnam",
  "stage.aasu": "Aasu",
  "stage.banda": "Banda",
  "stage.aachhu": "Aachhu",
  "stage.handloom": "Maggam / Handloom Weaving",
  "stage.quality": "Quality Check",
  "stage.finished": "Finished Product",

  "validation.selectWeaver": "Please select a valid weaver.",
  "validation.invalidAmount": "Please enter an amount greater than zero.",
  "validation.invalidQuantity": "Please enter a valid quantity.",
  "validation.required": "Please fill in all required fields.",
  "validation.notEnoughStock": "Not enough yarn stock available.",
  "validation.invalidRecord": "This record could not be identified. Please reselect.",

  "error.network": "Network problem. Please check your connection and try again.",
  "error.database": "We could not save your data. Please check the details and try again.",
  "error.auth": "Please sign in again to continue.",
  "error.permission": "You do not have permission to do this.",
  "error.unknown": "Something went wrong. Please try again.",

  "settings.title": "Settings",
  "settings.accessibility": "Accessibility",
  "settings.simpleMode": "Simple Mode",
  "settings.simpleModeHelp": "Bigger text and buttons, simpler words — ideal for weavers.",
  "settings.textSize": "Text size",
  "settings.textNormal": "Normal",
  "settings.textLarge": "Large",
  "settings.textXLarge": "Extra Large",
  "settings.highContrast": "High contrast",
  "settings.reduceMotion": "Reduce motion",
  "settings.voiceAssistant": "Voice assistant",
  "settings.readAloud": "Read aloud",

  "voice.title": "Voice assistant",
  "voice.listening": "Listening…",
  "voice.speak": "Speak a command",
  "voice.unsupported": "Voice input is not supported in this browser. You can keep using the buttons.",
  "voice.heard": "Heard",
  "voice.notUnderstood": "Sorry, I did not understand that command.",
  "voice.confirmTitle": "Please confirm",
  "voice.confirmNav": "Do you want to open {page}?",
  "voice.sensitive": "For safety, please complete this action using the on-screen buttons.",
  "voice.help": "Try: “Open dashboard”, “Show my work”, “Show yarn stock”, “Open payments”, “Show my schemes”.",
  "voice.readAloud": "Read aloud",
  "voice.stopReading": "Stop reading",

  "qr.weaverId": "Weaver Digital ID",
  "qr.workOrder": "Work Order QR",
  "qr.scanHelp": "Scanning opens the record inside WeaveTrack. Sign-in is still required.",
  "qr.download": "Download",
  "qr.print": "Print",
  "qr.village": "Village",
  "qr.district": "District",
  "qr.society": "Society",

  "photo.title": "Production photos",
  "photo.add": "Add photo",
  "photo.stage": "Stage",
  "photo.uploading": "Uploading…",
  "photo.uploaded": "Photo uploaded",
  "photo.empty": "No photos yet for this work order.",

  "auth.login": "Log in",
  "auth.register": "Register",
  "auth.email": "Email",
  "auth.password": "Password",
  "auth.showPassword": "Show password",
  "auth.hidePassword": "Hide password",
  "auth.forgot": "Forgot password?",
  "auth.name": "Full name",
  "auth.mobile": "Mobile number",
  "auth.role": "I am a",
  "auth.society": "Society name",
  "auth.village": "Village",
  "auth.district": "District",
  "auth.step": "Step {n} of {total}",
  "auth.confirmDetails": "Please check your details",
  "auth.createAccount": "Create account",

  "role.admin": "Administrator",
  "role.officer": "Society Officer",
  "role.weaver": "Weaver",
  "role.government": "Government Officer",
};

const te: Dict = {
  "app.name": "వీవ్‌ట్రాక్",
  "app.tagline": "పత్తి చేనేత నిర్వహణ వ్యవస్థ",

  "common.save": "సేవ్ చేయండి",
  "common.cancel": "రద్దు",
  "common.confirm": "నిర్ధారించండి",
  "common.edit": "సవరించు",
  "common.delete": "తొలగించు",
  "common.search": "వెతకండి",
  "common.filter": "ఫిల్టర్",
  "common.add": "జోడించు",
  "common.close": "మూసివేయి",
  "common.loading": "లోడ్ అవుతోంది…",
  "common.back": "వెనుకకు",
  "common.next": "తదుపరి",
  "common.submit": "సమర్పించు",
  "common.actions": "చర్యలు",
  "common.status": "స్థితి",
  "common.date": "తేదీ",
  "common.quantity": "పరిమాణం",
  "common.amount": "మొత్తం",
  "common.remarks": "గమనికలు",
  "common.notes": "నోట్స్",
  "common.all": "అన్నీ",
  "common.total": "మొత్తం",
  "common.view": "చూడండి",
  "common.upload": "అప్‌లోడ్",
  "common.stop": "ఆపు",
  "common.language": "భాష",
  "common.signOut": "సైన్ అవుట్",
  "common.settings": "సెట్టింగ్‌లు",
  "common.profile": "ప్రొఫైల్",
  "common.welcome": "మళ్ళీ స్వాగతం",
  "common.saved": "విజయవంతంగా సేవ్ అయింది",
  "common.weaver": "నేత కార్మికుడు",
  "common.product": "ఉత్పత్తి",
  "common.none": "ఏదీ లేదు",

  "nav.dashboard": "డాష్‌బోర్డ్",
  "nav.myDashboard": "నా డాష్‌బోర్డ్",
  "nav.weavers": "నేత కార్మికుల నిర్వహణ",
  "nav.rawMaterials": "ముడి సరుకులు",
  "nav.yarnReceipts": "నూలు స్వీకరణ",
  "nav.yarnDistribution": "నూలు పంపిణీ",
  "nav.production": "ఉత్పత్తి ట్రాకింగ్",
  "nav.myWork": "నా పని ఆర్డర్లు",
  "nav.finishedProducts": "పూర్తయిన ఉత్పత్తులు",
  "nav.payments": "చెల్లింపులు",
  "nav.myPayments": "నా చెల్లింపులు",
  "nav.schemes": "ప్రభుత్వ పథకాలు",
  "nav.reports": "నివేదికలు & విశ్లేషణ",
  "nav.notifications": "నోటిఫికేషన్లు",
  "nav.settings": "సెట్టింగ్‌లు",
  "nav.userManagement": "వినియోగదారుల నిర్వహణ",
  "nav.weaverId": "నేత గుర్తింపు కార్డులు",

  "stage.assigned": "నూలు కేటాయించబడింది",
  "stage.ratnam": "రత్నం",
  "stage.aasu": "ఆసు",
  "stage.banda": "బండ",
  "stage.aachhu": "ఆచ్చు",
  "stage.handloom": "మగ్గం / చేనేత",
  "stage.quality": "నాణ్యత తనిఖీ",
  "stage.finished": "పూర్తయిన ఉత్పత్తి",

  "validation.selectWeaver": "దయచేసి సరైన నేత కార్మికుడిని ఎంచుకోండి.",
  "validation.invalidAmount": "దయచేసి సున్నా కంటే ఎక్కువ మొత్తాన్ని నమోదు చేయండి.",
  "validation.invalidQuantity": "దయచేసి సరైన పరిమాణాన్ని నమోదు చేయండి.",
  "validation.required": "దయచేసి అవసరమైన అన్ని వివరాలు నింపండి.",
  "validation.notEnoughStock": "తగినంత నూలు నిల్వ లేదు.",
  "validation.invalidRecord": "ఈ రికార్డును గుర్తించలేకపోయాము. దయచేసి మళ్ళీ ఎంచుకోండి.",

  "error.network": "నెట్‌వర్క్ సమస్య. దయచేసి మీ కనెక్షన్ తనిఖీ చేసి మళ్ళీ ప్రయత్నించండి.",
  "error.database": "మీ డేటాను సేవ్ చేయలేకపోయాము. వివరాలు తనిఖీ చేసి మళ్ళీ ప్రయత్నించండి.",
  "error.auth": "కొనసాగించడానికి దయచేసి మళ్ళీ సైన్ ఇన్ చేయండి.",
  "error.permission": "ఇది చేయడానికి మీకు అనుమతి లేదు.",
  "error.unknown": "ఏదో తప్పు జరిగింది. దయచేసి మళ్ళీ ప్రయత్నించండి.",

  "settings.title": "సెట్టింగ్‌లు",
  "settings.accessibility": "సులభ వినియోగం",
  "settings.simpleMode": "సులభ మోడ్",
  "settings.simpleModeHelp": "పెద్ద అక్షరాలు, పెద్ద బటన్లు, సులభమైన మాటలు — నేత కార్మికులకు అనువైనది.",
  "settings.textSize": "అక్షర పరిమాణం",
  "settings.textNormal": "సాధారణం",
  "settings.textLarge": "పెద్దది",
  "settings.textXLarge": "చాలా పెద్దది",
  "settings.highContrast": "అధిక కాంట్రాస్ట్",
  "settings.reduceMotion": "కదలికలు తగ్గించు",
  "settings.voiceAssistant": "వాయిస్ సహాయకుడు",
  "settings.readAloud": "చదివి వినిపించు",

  "voice.title": "వాయిస్ సహాయకుడు",
  "voice.listening": "వింటున్నాను…",
  "voice.speak": "ఆదేశం చెప్పండి",
  "voice.unsupported": "ఈ బ్రౌజర్‌లో వాయిస్ పని చేయదు. బటన్లను ఉపయోగించవచ్చు.",
  "voice.heard": "విన్నది",
  "voice.notUnderstood": "క్షమించండి, ఆ ఆదేశం అర్థం కాలేదు.",
  "voice.confirmTitle": "దయచేసి నిర్ధారించండి",
  "voice.confirmNav": "{page} తెరవాలా?",
  "voice.sensitive": "భద్రత కోసం, ఈ చర్యను స్క్రీన్‌పై ఉన్న బటన్లతో పూర్తి చేయండి.",
  "voice.help": "ప్రయత్నించండి: “డాష్‌బోర్డ్ తెరవండి”, “నా పని చూపించు”, “నూలు నిల్వ చూపించు”, “చెల్లింపులు తెరవండి”, “నా పథకాలు చూపించు”.",
  "voice.readAloud": "చదివి వినిపించు",
  "voice.stopReading": "చదవడం ఆపు",

  "qr.weaverId": "నేత డిజిటల్ గుర్తింపు",
  "qr.workOrder": "పని ఆర్డర్ QR",
  "qr.scanHelp": "స్కాన్ చేస్తే వీవ్‌ట్రాక్‌లో రికార్డు తెరుచుకుంటుంది. సైన్ ఇన్ అవసరం.",
  "qr.download": "డౌన్‌లోడ్",
  "qr.print": "ప్రింట్",
  "qr.village": "గ్రామం",
  "qr.district": "జిల్లా",
  "qr.society": "సంఘం",

  "photo.title": "ఉత్పత్తి ఫోటోలు",
  "photo.add": "ఫోటో జోడించు",
  "photo.stage": "దశ",
  "photo.uploading": "అప్‌లోడ్ అవుతోంది…",
  "photo.uploaded": "ఫోటో అప్‌లోడ్ అయింది",
  "photo.empty": "ఈ పని ఆర్డర్‌కు ఇంకా ఫోటోలు లేవు.",

  "auth.login": "లాగిన్",
  "auth.register": "నమోదు",
  "auth.email": "ఇమెయిల్",
  "auth.password": "పాస్‌వర్డ్",
  "auth.showPassword": "పాస్‌వర్డ్ చూపించు",
  "auth.hidePassword": "పాస్‌వర్డ్ దాచు",
  "auth.forgot": "పాస్‌వర్డ్ మర్చిపోయారా?",
  "auth.name": "పూర్తి పేరు",
  "auth.mobile": "మొబైల్ నంబర్",
  "auth.role": "నేను",
  "auth.society": "సంఘం పేరు",
  "auth.village": "గ్రామం",
  "auth.district": "జిల్లా",
  "auth.step": "దశ {n} / {total}",
  "auth.confirmDetails": "దయచేసి మీ వివరాలు తనిఖీ చేయండి",
  "auth.createAccount": "ఖాతా సృష్టించు",

  "role.admin": "నిర్వాహకుడు",
  "role.officer": "సంఘ అధికారి",
  "role.weaver": "నేత కార్మికుడు",
  "role.government": "ప్రభుత్వ అధికారి",
};

const hi: Dict = {
  "app.name": "वीवट्रैक",
  "app.tagline": "कपास हथकरघा प्रबंधन प्रणाली",

  "common.save": "सहेजें",
  "common.cancel": "रद्द करें",
  "common.confirm": "पुष्टि करें",
  "common.edit": "संपादित करें",
  "common.delete": "हटाएं",
  "common.search": "खोजें",
  "common.filter": "फ़िल्टर",
  "common.add": "जोड़ें",
  "common.close": "बंद करें",
  "common.loading": "लोड हो रहा है…",
  "common.back": "पीछे",
  "common.next": "आगे",
  "common.submit": "जमा करें",
  "common.actions": "क्रियाएं",
  "common.status": "स्थिति",
  "common.date": "तारीख",
  "common.quantity": "मात्रा",
  "common.amount": "राशि",
  "common.remarks": "टिप्पणी",
  "common.notes": "नोट्स",
  "common.all": "सभी",
  "common.total": "कुल",
  "common.view": "देखें",
  "common.upload": "अपलोड",
  "common.stop": "रोकें",
  "common.language": "भाषा",
  "common.signOut": "साइन आउट",
  "common.settings": "सेटिंग्स",
  "common.profile": "प्रोफ़ाइल",
  "common.welcome": "पुनः स्वागत है",
  "common.saved": "सफलतापूर्वक सहेजा गया",
  "common.weaver": "बुनकर",
  "common.product": "उत्पाद",
  "common.none": "कोई नहीं",

  "nav.dashboard": "डैशबोर्ड",
  "nav.myDashboard": "मेरा डैशबोर्ड",
  "nav.weavers": "बुनकर प्रबंधन",
  "nav.rawMaterials": "कच्चा माल",
  "nav.yarnReceipts": "धागा प्राप्ति",
  "nav.yarnDistribution": "धागा वितरण",
  "nav.production": "उत्पादन ट्रैकिंग",
  "nav.myWork": "मेरे कार्य आदेश",
  "nav.finishedProducts": "तैयार उत्पाद",
  "nav.payments": "भुगतान",
  "nav.myPayments": "मेरे भुगतान",
  "nav.schemes": "सरकारी योजनाएं",
  "nav.reports": "रिपोर्ट और विश्लेषण",
  "nav.notifications": "सूचनाएं",
  "nav.settings": "सेटिंग्स",
  "nav.userManagement": "उपयोगकर्ता प्रबंधन",
  "nav.weaverId": "बुनकर पहचान पत्र",

  "stage.assigned": "धागा आवंटित",
  "stage.ratnam": "रत्नम",
  "stage.aasu": "आसु",
  "stage.banda": "बंदा",
  "stage.aachhu": "आच्चु",
  "stage.handloom": "मग्गम / हथकरघा बुनाई",
  "stage.quality": "गुणवत्ता जांच",
  "stage.finished": "तैयार उत्पाद",

  "validation.selectWeaver": "कृपया सही बुनकर चुनें।",
  "validation.invalidAmount": "कृपया शून्य से अधिक राशि दर्ज करें।",
  "validation.invalidQuantity": "कृपया सही मात्रा दर्ज करें।",
  "validation.required": "कृपया सभी आवश्यक जानकारी भरें।",
  "validation.notEnoughStock": "पर्याप्त धागा स्टॉक उपलब्ध नहीं है।",
  "validation.invalidRecord": "यह रिकॉर्ड पहचाना नहीं जा सका। कृपया दोबारा चुनें।",

  "error.network": "नेटवर्क समस्या। कृपया कनेक्शन जांचें और पुनः प्रयास करें।",
  "error.database": "हम आपका डेटा सहेज नहीं सके। कृपया जानकारी जांचें और पुनः प्रयास करें।",
  "error.auth": "जारी रखने के लिए कृपया फिर से साइन इन करें।",
  "error.permission": "आपको यह करने की अनुमति नहीं है।",
  "error.unknown": "कुछ गलत हो गया। कृपया पुनः प्रयास करें।",

  "settings.title": "सेटिंग्स",
  "settings.accessibility": "सुगम्यता",
  "settings.simpleMode": "सरल मोड",
  "settings.simpleModeHelp": "बड़ा टेक्स्ट और बटन, आसान शब्द — बुनकरों के लिए उपयुक्त।",
  "settings.textSize": "अक्षर आकार",
  "settings.textNormal": "सामान्य",
  "settings.textLarge": "बड़ा",
  "settings.textXLarge": "बहुत बड़ा",
  "settings.highContrast": "उच्च कंट्रास्ट",
  "settings.reduceMotion": "कम एनिमेशन",
  "settings.voiceAssistant": "वॉइस सहायक",
  "settings.readAloud": "पढ़कर सुनाएं",

  "voice.title": "वॉइस सहायक",
  "voice.listening": "सुन रहा हूँ…",
  "voice.speak": "आदेश बोलें",
  "voice.unsupported": "इस ब्राउज़र में वॉइस समर्थित नहीं है। आप बटन उपयोग कर सकते हैं।",
  "voice.heard": "सुना",
  "voice.notUnderstood": "क्षमा करें, यह आदेश समझ नहीं आया।",
  "voice.confirmTitle": "कृपया पुष्टि करें",
  "voice.confirmNav": "क्या {page} खोलें?",
  "voice.sensitive": "सुरक्षा के लिए, कृपया यह कार्य स्क्रीन के बटनों से पूरा करें।",
  "voice.help": "आज़माएं: “डैशबोर्ड खोलो”, “मेरा काम दिखाओ”, “धागे का स्टॉक दिखाओ”, “भुगतान खोलो”, “मेरी योजनाएं दिखाओ”।",
  "voice.readAloud": "पढ़कर सुनाएं",
  "voice.stopReading": "पढ़ना रोकें",

  "qr.weaverId": "बुनकर डिजिटल पहचान",
  "qr.workOrder": "कार्य आदेश QR",
  "qr.scanHelp": "स्कैन करने पर रिकॉर्ड वीवट्रैक में खुलता है। साइन इन आवश्यक है।",
  "qr.download": "डाउनलोड",
  "qr.print": "प्रिंट",
  "qr.village": "गांव",
  "qr.district": "जिला",
  "qr.society": "समिति",

  "photo.title": "उत्पादन तस्वीरें",
  "photo.add": "तस्वीर जोड़ें",
  "photo.stage": "चरण",
  "photo.uploading": "अपलोड हो रहा है…",
  "photo.uploaded": "तस्वीर अपलोड हुई",
  "photo.empty": "इस कार्य आदेश के लिए अभी कोई तस्वीर नहीं है।",

  "auth.login": "लॉग इन",
  "auth.register": "पंजीकरण",
  "auth.email": "ईमेल",
  "auth.password": "पासवर्ड",
  "auth.showPassword": "पासवर्ड दिखाएं",
  "auth.hidePassword": "पासवर्ड छिपाएं",
  "auth.forgot": "पासवर्ड भूल गए?",
  "auth.name": "पूरा नाम",
  "auth.mobile": "मोबाइल नंबर",
  "auth.role": "मैं हूँ",
  "auth.society": "समिति का नाम",
  "auth.village": "गांव",
  "auth.district": "जिला",
  "auth.step": "चरण {n} / {total}",
  "auth.confirmDetails": "कृपया अपनी जानकारी जांचें",
  "auth.createAccount": "खाता बनाएं",

  "role.admin": "प्रशासक",
  "role.officer": "समिति अधिकारी",
  "role.weaver": "बुनकर",
  "role.government": "सरकारी अधिकारी",
};

const DICTS: Record<Lang, Dict> = { en, te, hi };

export type Prefs = {
  simpleMode: boolean;
  textSize: TextSize;
  highContrast: boolean;
  reduceMotion: boolean;
  voiceAssistant: boolean;
  readAloud: boolean;
};

const DEFAULT_PREFS: Prefs = {
  simpleMode: false,
  textSize: "normal",
  highContrast: false,
  reduceMotion: false,
  voiceAssistant: true,
  readAloud: true,
};

type Ctx = {
  lang: Lang;
  locale: string;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  prefs: Prefs;
  setPref: <K extends keyof Prefs>(key: K, value: Prefs[K]) => void;
};

const I18nContext = createContext<Ctx | null>(null);

const LANG_KEY = "weavetrack.lang";
const PREFS_KEY = "weavetrack.prefs";

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);

  // Read persisted preferences after hydration (avoids SSR mismatch).
  useEffect(() => {
    try {
      const l = localStorage.getItem(LANG_KEY) as Lang | null;
      if (l && DICTS[l]) setLangState(l);
      const p = localStorage.getItem(PREFS_KEY);
      if (p) setPrefs({ ...DEFAULT_PREFS, ...JSON.parse(p) });
    } catch {
      /* storage unavailable — keep defaults */
    }
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      /* ignore */
    }
  }, []);

  const setPref = useCallback<Ctx["setPref"]>((key, value) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  // Apply preferences + language to the document element.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const el = document.documentElement;
    el.lang = lang;
    el.dataset.textSize = prefs.textSize;
    el.dataset.simpleMode = prefs.simpleMode ? "on" : "off";
    el.dataset.contrast = prefs.highContrast ? "high" : "normal";
    el.dataset.motion = prefs.reduceMotion ? "reduced" : "normal";
  }, [lang, prefs]);

  const t = useCallback<Ctx["t"]>(
    (key, vars) => {
      const raw = DICTS[lang][key] ?? DICTS.en[key] ?? key;
      if (!vars) return raw;
      return raw.replace(/\{(\w+)\}/g, (_m, k) => String(vars[k] ?? `{${k}}`));
    },
    [lang],
  );

  const locale = LANGUAGES.find((l) => l.code === lang)?.locale ?? "en-IN";

  const value = useMemo<Ctx>(
    () => ({ lang, locale, setLang, t, prefs, setPref }),
    [lang, locale, setLang, t, prefs, setPref],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): Ctx {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    // Safe fallback so components never crash outside the provider.
    return {
      lang: "en",
      locale: "en-IN",
      setLang: () => {},
      t: (k) => en[k] ?? k,
      prefs: DEFAULT_PREFS,
      setPref: () => {},
    };
  }
  return ctx;
}
