import { useEffect } from 'react';

export type AppLanguage = 'en' | 'kn' | 'hi';
export type FarmerLanguage = AppLanguage;
export type ExperienceMode = 'farmer' | 'advanced';
export type ThemeMode = 'light' | 'dark';

export interface LanguageOption {
  code: AppLanguage;
  label: string;
  nativeLabel: string;
  speechLang: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', speechLang: 'kn-IN' },
  { code: 'en', label: 'English', nativeLabel: 'English', speechLang: 'en-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', speechLang: 'hi-IN' },
];

export const LANGUAGE_LABELS: Record<AppLanguage, string> = {
  kn: 'ಕನ್ನಡ',
  en: 'English',
  hi: 'हिन्दी',
};

export function formatIndianCurrency(amount: number): string {
  const rounded = Math.round(amount || 0);
  return `₹${rounded.toLocaleString('en-IN')}`;
}

export const formatIndianRupee = formatIndianCurrency;

export function formatIndianNumber(num: number): string {
  return (num || 0).toLocaleString('en-IN');
}

export function formatLocalizedDate(lang: AppLanguage, dateInput?: string | Date): string {
  const dateObj = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(dateObj.getTime())) {
    return String(dateInput || '');
  }
  const localeMap: Record<AppLanguage, string> = {
    en: 'en-IN',
    kn: 'kn-IN',
    hi: 'hi-IN',
  };
  try {
    return new Intl.DateTimeFormat(localeMap[lang], {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(dateObj);
  } catch {
    return dateObj.toLocaleDateString('en-IN');
  }
}

const TRANSLATIONS = {
  en: {
    // Theme & Mode
    lightMode: 'Light Mode',
    darkMode: 'Dark Mode',
    experienceLevelLabel: 'Experience Level:',
    mainFarmingMenuLabel: 'Main Farming Menu (6)',

    // Header & Shell
    greetingTitle: 'Namaskara! Welcome to your farm.',
    farmerMode: 'Farmer Mode',
    advancedMode: 'Advanced Mode',
    demoBadge: 'Simulated Demo Mode',
    publicHome: 'Public Home',
    resetDemo: 'Reset Demo Data',
    moreMenu: 'More Services',
    notifications: 'Alerts',
    selectFarm: 'Selected Farm',
    languageLabel: 'Language',

    // 6 Primary Farmer Navigation Sections & Subtitles
    navMyFarm: 'My Farm',
    navMyFarmSub: 'Overview, fields & 3D farm',
    navWater: 'Water & Irrigation',
    navWaterSub: 'Start/stop watering & tank',
    navCropHealth: 'Crop Health',
    navCropHealthSub: 'Check leaves & treatments',
    navWeather: 'Weather',
    navWeatherSub: 'Rain forecast & advice',
    navAskAi: 'Ask AgriVerse',
    navAskAiSub: 'Voice & text farming helper',
    navMoneyMarket: 'Money & Market',
    navMoneyMarketSub: 'Expenses, profit & mandi prices',
    navMoney: 'Money & Market',

    // Secondary / More Navigation
    navSchemes: 'Govt Schemes & Rentals',
    navSensors: 'Farm Sensors & Equipment',
    navMarketplace: 'Sell My Crop (Marketplace)',
    navReports: 'Activity History & Reports',
    nav3dFarm: 'View My Farm in 3D',

    // Landing & Sign-In Page
    landingNavFeatures: 'Farmer Features',
    landingNavMap: '3D & 2D Farm Map',
    landingNavSafety: 'Pump Safety',
    landingNavSignIn: 'Farmer Sign In',
    landingOpenFarmBtn: 'Open My Farm',
    landingHeroBadge: 'FARMER MODE + VOICE HELPER IN KANNADA, HINDI & ENGLISH',
    landingHeroTitle: 'Your entire farm. Simple, clear, and in your language.',
    landingHeroDesc:
      'Check soil water levels at a glance, start or stop field watering safely, inspect your farm in 3D or simple 2D map view, check leaf health, ask farming questions by voice, and track crop prices and farm money.',
    landingChooseModeTitle: 'Choose Your Experience Mode:',
    landingFarmerModeDesc: 'Farmer Mode: Simple words, large buttons, voice support',
    landingAdvancedModeDesc: 'Advanced Mode: Full sensor charts, NDVI, & molecular lab',
    landingPrimaryCta: 'Open My Farm Dashboard',
    landingSecondaryCta: 'Farmer Sign In',
    landingStat1Title: '3 Languages',
    landingStat1Sub: 'Kannada · Hindi · English',
    landingStat2Title: '100% Safe',
    landingStat2Sub: 'Pump Safety Checks',
    landingStat3Title: '3D + 2D Map',
    landingStat3Sub: 'Easy Field Tap View',
    landingCapEyebrow: 'DESIGNED FOR EVERY FARMER',
    landingCapTitle: 'Six simple sections to run your farm with confidence',
    landingCapDesc:
      'No confusing technical words. Switch between simple Farmer Mode and full Advanced Mode anytime with one click.',
    landingMod1Title: 'Clear Status Cards & Today’s Suggestion',
    landingMod1Desc:
      'See Water, Crops, Weather, and Equipment status in plain words, plus what was detected, why it matters, and what to do next.',
    landingMod2Title: 'Safe Start / Stop Watering with Confirmation',
    landingMod2Desc:
      'Check water in the soil, water tank level, and safety checks before starting or stopping field watering with live command status.',
    landingMod3Title: '4-Step Leaf Photo Check & Next Steps',
    landingMod3Desc:
      'Select your crop, upload or choose a leaf photo, and see possible problems, visible symptoms, causes, and when to ask an officer.',
    landingMod4Title: '5 Key Weather Questions Answered Simply',
    landingMod4Desc:
      'Instantly know: Is it going to rain? Should I water today? Is there strong wind? Is it safe to spray? Is there a heat warning?',
    landingMod5Title: 'Speak or Type in Kannada, Hindi, or English',
    landingMod5Desc:
      'Tap a suggested question or use your microphone to ask about watering, yellowing leaves, spraying, or market prices—and listen to the answer aloud.',
    landingMod6Title: 'Today’s Crop Prices & My Farm’s Money',
    landingMod6Desc:
      'Check mandi crop prices in ₹/quintal, record farm expenses and crop sales, and see your money spent, money earned, and expected profit.',
    landingOpenInFarmLink: 'Open in My Farm',
    landingSafetyEyebrow: 'BUILT FOR FARMER TRUST & EQUIPMENT SAFETY',
    landingSafetyTitle: 'Honest data, safe pumps, and zero false promises',
    landingSafetyDesc:
      'AgriVerse AI protects your farm equipment and clearly separates verified sensor readings from estimates:',
    landingSafetyBullet1:
      '1. AI Never Turns On Pumps Automatically: Only you can confirm starting or stopping watering after safety checks pass.',
    landingSafetyBullet2:
      '2. Automatic Pump Protection: Watering is blocked if a field sensor is not connected, the water tank drops below 15%, or Emergency Stop is active.',
    landingSafetyBullet3:
      '3. Honest Labels Everywhere: Simulated demo sensors, sample mandi prices, and estimated harvest profits are clearly labeled so you always know what is real.',
    landingReadyEyebrow: 'READY TO START?',
    landingReadyTitle: 'Open your farm dashboard now',
    landingReadyDesc:
      'Switch between Kannada, Hindi, and English, test watering a field with confirmation, check a leaf photo, or view your farm in 3D and 2D.',
    landingReadyBtn: 'Open AgriVerse AI',
    authEyebrow: 'FARMER & OPERATOR SIGN IN',
    authTitle: 'Sign in to AgriVerse AI',
    authSubtitle:
      'Your entire farm. One simple, intelligent platform in Kannada, Hindi, and English.',
    authDemoTitle: 'Try the Farm Immediately (No Hardware Required)',
    authDemoDesc:
      'Pre-loaded with Sahyadri Precision Agro Estate (16 acres, 4 fields, 3D & 2D farm map, voice helper, crop leaf check, and market prices).',
    authEmailLabel: 'Farmer ID or Email Address',
    authPhoneLabel: 'Registered Mobile Number',
    authSubmitBtn: 'Continue with Farmer Account',

    // 4 Main Farm Status Cards
    statusWaterTitle: 'Water',
    statusWaterGood: 'Good',
    statusWaterNeeds: 'Needs Water',
    statusWaterTooMuch: 'Too Much Water',

    statusCropsTitle: 'Crops',
    statusCropsHealthy: 'Healthy',
    statusCropsAttention: 'Needs Attention',
    statusCropsProblem: 'Problem Detected',

    statusWeatherTitle: 'Weather',
    statusWeatherGood: 'Good Conditions',
    statusWeatherRain: 'Rain Expected',
    statusWeatherWarning: 'Weather Warning',

    statusEquipmentTitle: 'Equipment',
    statusEquipmentWorking: 'Working',
    statusEquipmentOff: 'Switched Off',
    statusEquipmentDisconnected: 'Not Connected',

    // Today's Suggestion
    todaysSuggestion: "Today's Suggestion",
    whatDetected: 'What was detected',
    whyItMatters: 'Why it matters',
    whatToDo: 'What you should do',
    supportingInfo: 'Supporting farm information',
    confidenceLabel: 'System confidence',
    verifiedObservation: 'Verified Farm Observation (Simulated Sensor)',
    aiSuggestionBadge: 'AI Advisory Suggestion',

    // Quick Actions
    quickActionsTitle: 'Quick Actions',
    qaWaterField: 'Water My Field',
    qaCheckCrop: 'Check Crop Health',
    qaAskAi: 'Ask AgriVerse',
    qaView3d: 'View My Farm in 3D',
    qaView3D: 'View My Farm in 3D',
    qaCheckWeather: 'Check Weather',

    // Water & Irrigation
    waterSoilCondition: 'Water in the Soil',
    waterTankLevel: 'Water Tank Level',
    pumpStatus: 'Pump Status',
    irrigationStatus: 'Watering Status',
    startWatering: 'Start Watering',
    stopWatering: 'Stop Watering',
    confirmStartTitle: 'Do you want to start watering',
    confirmStopTitle: 'Do you want to stop watering',
    safetyChecksLabel: 'Safety Checks',
    activityHistoryLabel: 'Activity History',

    // Weather 5 Key Questions
    weatherTitle: 'Today’s Farm Weather Guide',
    weatherRainQ: 'Is it going to rain?',
    weatherWaterQ: 'Should I water my crops?',
    weatherWindQ: 'Is there a strong wind warning?',
    weatherSprayQ: 'Is the weather suitable for spraying?',
    weatherHeatQ: 'Is there a heat warning?',

    // Money & Market
    financeTitle: "My Farm's Money",
    moneySpent: 'Money Spent',
    moneyEarned: 'Money Earned',
    expectedProfit: 'Expected Profit (Estimated)',
    cropExpenses: 'Crop Expenses',
    todaysCropPrices: "Today's Crop Prices",
    addExpenseBtn: 'Add Expense',
    recordSaleBtn: 'Record Crop Sale',
  },
  kn: {
    // Theme & Mode (100% Pure Kannada — zero English suffixes)
    lightMode: 'ಬೆಳಕಿನ ಮೋಡ್',
    darkMode: 'ಕತ್ತಲೆ ಮೋಡ್',
    experienceLevelLabel: 'ಅನುಭವದ ಮಟ್ಟ:',
    mainFarmingMenuLabel: 'ಮುಖ್ಯ ಕೃಷಿ ವಿಭಾಗಗಳು (6)',

    // Header & Shell
    greetingTitle: 'ನಮಸ್ಕಾರ! ನಿಮ್ಮ ಕೃಷಿ ಭೂಮಿಗೆ ಸ್ವಾಗತ.',
    farmerMode: 'ರೈತ ಮೋಡ್',
    advancedMode: 'ತಜ್ಞರ ಮೋಡ್',
    demoBadge: 'ಮಾದರಿ ಡೆಮೊ ಮೋಡ್',
    publicHome: 'ಮುಖಪುಟ',
    resetDemo: 'ಡೆಮೊ ಮಾಹಿತಿ ಮರುಹೊಂದಿಸಿ',
    moreMenu: 'ಇನ್ನಷ್ಟು ಸೇವೆಗಳು',
    notifications: 'ಸೂಚನೆಗಳು',
    selectFarm: 'ಆಯ್ಕೆಮಾಡಿದ ತೋಟ',
    languageLabel: 'ಭಾಷೆ',

    // 6 Primary Farmer Navigation Sections & Subtitles
    navMyFarm: 'ನನ್ನ ತೋಟ',
    navMyFarmSub: 'ತೋಟದ ಮಾಹಿತಿ, ಹೊಲಗಳು ಮತ್ತು 3D ನಕ್ಷೆ',
    navWater: 'ನೀರು ಮತ್ತು ನೀರಾವರಿ',
    navWaterSub: 'ನೀರು ಪ್ರಾರಂಭಿಸಿ ಅಥವಾ ನಿಲ್ಲಿಸಿ',
    navCropHealth: 'ಬೆಳೆ ಆರೋಗ್ಯ',
    navCropHealthSub: 'ಎಲೆ ಪರೀಕ್ಷೆ ಮತ್ತು ಪರಿಹಾರ',
    navWeather: 'ಹವಾಮಾನ',
    navWeatherSub: 'ಮಳೆ ಮುನ್ಸೂಚನೆ ಮತ್ತು ಸಲಹೆ',
    navAskAi: 'ಅಗ್ರಿವರ್ಸ್ ಕೇಳಿ',
    navAskAiSub: 'ಧ್ವನಿ ಮತ್ತು ಪಠ್ಯ ಕೃಷಿ ಸಹಾಯಕ',
    navMoneyMarket: 'ಹಣ ಮತ್ತು ಮಾರುಕಟ್ಟೆ',
    navMoneyMarketSub: 'ಖರ್ಚು, ಲಾಭ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಬೆಲೆ',
    navMoney: 'ಹಣ ಮತ್ತು ಮಾರುಕಟ್ಟೆ',

    // Secondary / More Navigation
    navSchemes: 'ಸರ್ಕಾರಿ ಯೋಜನೆಗಳು ಮತ್ತು ಬಾಡಿಗೆ',
    navSensors: 'ತೋಟದ ಉಪಕರಣಗಳು',
    navMarketplace: 'ಬೆಳೆ ಮಾರಾಟ ಮಾರುಕಟ್ಟೆ',
    navReports: 'ವರದಿಗಳು ಮತ್ತು ಇತಿಹಾಸ',
    nav3dFarm: '3D ನಕ್ಷೆಯಲ್ಲಿ ತೋಟ ನೋಡಿ',

    // Landing & Sign-In Page
    landingNavFeatures: 'ರೈತ ಸೌಲಭ್ಯಗಳು',
    landingNavMap: '3D ಮತ್ತು 2D ತೋಟದ ನಕ್ಷೆ',
    landingNavSafety: 'ಪಂಪ್ ಸುರಕ್ಷತೆ',
    landingNavSignIn: 'ರೈತ ಲಾಗಿನ್',
    landingOpenFarmBtn: 'ನನ್ನ ತೋಟ ತೆರೆಯಿರಿ',
    landingHeroBadge: 'ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಧ್ವನಿ ಸಹಾಯಕ + ಸರಳ ರೈತ ಮೋಡ್',
    landingHeroTitle: 'ನಿಮ್ಮ ಇಡೀ ತೋಟ. ಸರಳವಾಗಿ, ಸ್ಪಷ್ಟವಾಗಿ, ನಿಮ್ಮದೇ ಭಾಷೆಯಲ್ಲಿ.',
    landingHeroDesc:
      'ಮಣ್ಣಿನಲ್ಲಿರುವ ನೀರಿನ ಪ್ರಮಾಣ ನೋಡಿ, ಸುರಕ್ಷಿತವಾಗಿ ಹೊಲಕ್ಕೆ ನೀರು ಹಾಯಿಸಿ, 3D ಅಥವಾ ಸರಳ 2D ನಕ್ಷೆಯಲ್ಲಿ ತೋಟ ಪರೀಕ್ಷಿಸಿ, ಎಲೆಯ ಫೋಟೋ ಮೂಲಕ ಬೆಳೆ ಆರೋಗ್ಯ ತಿಳಿಯಿರಿ, ಧ್ವನಿಯ ಮೂಲಕ ಪ್ರಶ್ನೆ ಕೇಳಿ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಹಾಗೂ ತೋಟದ ಲಾಭ-ವೆಚ್ಚ ನಿರ್ವಹಿಸಿ.',
    landingChooseModeTitle: 'ನಿಮ್ಮ ಅನುಭವದ ಮೋಡ್ ಆಯ್ಕೆಮಾಡಿ:',
    landingFarmerModeDesc: 'ರೈತ ಮೋಡ್: ಸರಳ ಪದಗಳು, ದೊಡ್ಡ ಬಟನ್‌ಗಳು, ಧ್ವನಿ ಸಹಾಯ',
    landingAdvancedModeDesc: 'ತಜ್ಞರ ಮೋಡ್: ಸಂಪೂರ್ಣ ಸೆನ್ಸಾರ್ ಚಾರ್ಟ್ ಮತ್ತು ವಿಜ್ಞಾನ ಪ್ರಯೋಗಾಲಯ',
    landingPrimaryCta: 'ನನ್ನ ತೋಟದ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ',
    landingSecondaryCta: 'ರೈತ ಖಾತೆಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ',
    landingStat1Title: '3 ಭಾಷೆಗಳು',
    landingStat1Sub: 'ಕನ್ನಡ · ಹಿಂದಿ · ಇಂಗ್ಲಿಷ್',
    landingStat2Title: '100% ಸುರಕ್ಷಿತ',
    landingStat2Sub: 'ಪಂಪ್ ಸುರಕ್ಷತಾ ಪರೀಕ್ಷೆ',
    landingStat3Title: '3D + 2D ನಕ್ಷೆ',
    landingStat3Sub: 'ಹೊಲದ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ ನೋಡಿ',
    landingCapEyebrow: 'ಪ್ರತಿಯೊಬ್ಬ ರೈತರಿಗಾಗಿ ವಿನ್ಯಾಸಗೊಳಿಸಲಾಗಿದೆ',
    landingCapTitle: 'ನಿಮ್ಮ ತೋಟವನ್ನು ಸುಲಭವಾಗಿ ನಡೆಸಲು 6 ಸರಳ ವಿಭಾಗಗಳು',
    landingCapDesc:
      'ಯಾವುದೇ ಕಷ್ಟಕರ ತಾಂತ್ರಿಕ ಪದಗಳಿಲ್ಲ. ಒಂದೇ ಕ್ಲಿಕ್‌ನಲ್ಲಿ ಸರಳ ರೈತ ಮೋಡ್ ಮತ್ತು ತಜ್ಞರ ಮೋಡ್ ನಡುವೆ ಬದಲಾಯಿಸಿ.',
    landingMod1Title: 'ಸ್ಪಷ್ಟ ಸ್ಥಿತಿ ಕಾರ್ಡ್‌ಗಳು ಮತ್ತು ಇಂದಿನ ಸಲಹೆ',
    landingMod1Desc:
      'ನೀರು, ಬೆಳೆ, ಹವಾಮಾನ ಮತ್ತು ಉಪಕರಣಗಳ ಸ್ಥಿತಿಯನ್ನು ಸರಳ ಪದಗಳಲ್ಲಿ ನೋಡಿ ಹಾಗೂ ಮುಂದೆ ಏನು ಮಾಡಬೇಕೆಂದು ತಿಳಿಯಿರಿ.',
    landingMod2Title: 'ದೃಢೀಕರಣದೊಂದಿಗೆ ಸುರಕ್ಷಿತ ನೀರಾವರಿ ನಿಯಂತ್ರಣ',
    landingMod2Desc:
      'ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ನೀರಿನ ಟ್ಯಾಂಕ್ ಮಟ್ಟ ಪರಿಶೀಲಿಸಿ, ಸುರಕ್ಷತಾ ಪರೀಕ್ಷೆಯ ನಂತರ ನೀರು ಹಾಯಿಸಲು ಪ್ರಾರಂಭಿಸಿ ಅಥವಾ ನಿಲ್ಲಿಸಿ.',
    landingMod3Title: '4-ಹಂತದ ಎಲೆ ಫೋಟೋ ಪರೀಕ್ಷೆ ಮತ್ತು ಪರಿಹಾರ',
    landingMod3Desc:
      'ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ, ಎಲೆಯ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ ಮತ್ತು ರೋಗದ ಲಕ್ಷಣಗಳು, ಕಾರಣಗಳು ಹಾಗೂ ಕೃಷಿ ಅಧಿಕಾರಿಗಳ ಸಲಹೆ ಪಡೆಯಿರಿ.',
    landingMod4Title: '5 ಮುಖ್ಯ ಹವಾಮಾನ ಪ್ರಶ್ನೆಗಳಿಗೆ ಸರಳ ಉತ್ತರ',
    landingMod4Desc:
      'ಮಳೆ ಬರುತ್ತದೆಯೇ? ಇಂದು ನೀರು ಹಾಯಿಸಬೇಕೇ? ಜೋರು ಗಾಳಿ ಇದೆಯೇ? ಔಷಧಿ ಸಿಂಪಡಿಸಲು ಸೂಕ್ತವೇ? ಬಿಸಿಲಿನ ಎಚ್ಚರಿಕೆ ಇದೆಯೇ? ತಕ್ಷಣ ತಿಳಿಯಿರಿ.',
    landingMod5Title: 'ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ',
    landingMod5Desc:
      'ಮೈಕ್ರೋಫೋನ್ ಬಳಸಿ ನೀರಾವರಿ, ಹಳದಿ ಎಲೆಗಳು ಅಥವಾ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಬಗ್ಗೆ ಪ್ರಶ್ನೆ ಕೇಳಿ ಮತ್ತು ಉತ್ತರವನ್ನು ಧ್ವನಿಯಲ್ಲಿ ಕೇಳಿ.',
    landingMod6Title: 'ಇಂದಿನ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಮತ್ತು ತೋಟದ ಹಣಕಾಸು',
    landingMod6Desc:
      'ಕ್ವಿಂಟಾಲ್‌ಗೆ ₹ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ನೋಡಿ, ತೋಟದ ಖರ್ಚು ಮತ್ತು ಬೆಳೆ ಮಾರಾಟ ದಾಖಲಿಸಿ, ಹಾಗೂ ನಿರೀಕ್ಷಿತ ಲಾಭ ತಿಳಿಯಿರಿ.',
    landingOpenInFarmLink: 'ನನ್ನ ತೋಟದಲ್ಲಿ ತೆರೆಯಿರಿ',
    landingSafetyEyebrow: 'ರೈತರ ನಂಬಿಕೆ ಮತ್ತು ಉಪಕರಣಗಳ ಸುರಕ್ಷತೆಗಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ',
    landingSafetyTitle: 'ಪ್ರಾಮಾಣಿಕ ಮಾಹಿತಿ, ಸುರಕ್ಷಿತ ಪಂಪ್‌ಗಳು',
    landingSafetyDesc:
      'ಅಗ್ರಿವರ್ಸ್ ನಿಮ್ಮ ಪಂಪ್ ಉಪಕರಣಗಳನ್ನು ರಕ್ಷಿಸುತ್ತದೆ ಮತ್ತು ಸೆನ್ಸಾರ್ ಮಾಹಿತಿ ಹಾಗೂ ಅಂದಾಜುಗಳನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಬೇರ್ಪಡಿಸುತ್ತದೆ:',
    landingSafetyBullet1:
      '1. ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಪಂಪ್ ಆನ್ ಆಗುವುದಿಲ್ಲ: ಸುರಕ್ಷತಾ ಪರೀಕ್ಷೆಯ ನಂತರ ರೈತರಾದ ನೀವು ಮಾತ್ರ ನೀರು ಹಾಯಿಸಲು ದೃಢೀಕರಿಸಬಹುದು.',
    landingSafetyBullet2:
      '2. ಸ್ವಯಂಚಾಲಿತ ಪಂಪ್ ರಕ್ಷಣೆ: ಸೆನ್ಸಾರ್ ಸಂಪರ್ಕವಿಲ್ಲದಿದ್ದರೆ ಅಥವಾ ಟ್ಯಾಂಕ್ ನೀರು 15% ಗಿಂತ ಕಡಿಮೆಯಿದ್ದರೆ ಪಂಪ್ ಆನ್ ಆಗುವುದನ್ನು ತಡೆಯಲಾಗುತ್ತದೆ.',
    landingSafetyBullet3:
      '3. ಸ್ಪಷ್ಟ ಮತ್ತು ಪ್ರಾಮಾಣಿಕ ಲೇಬಲ್‌ಗಳು: ಡೆಮೊ ಸೆನ್ಸಾರ್ ಮಾಹಿತಿ, ಮಾದರಿ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಮತ್ತು ಅಂದಾಜು ಲಾಭವನ್ನು ಸ್ಪಷ್ಟವಾಗಿ ಗುರುತಿಸಲಾಗಿದೆ.',
    landingReadyEyebrow: 'ಪ್ರಾರಂಭಿಸಲು ಸಿದ್ಧರಿದ್ದೀರಾ?',
    landingReadyTitle: 'ಈಗಲೇ ನಿಮ್ಮ ತೋಟದ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯಿರಿ',
    landingReadyDesc:
      'ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್ ನಡುವೆ ಬದಲಾಯಿಸಿ, ನೀರಾವರಿ ಪರೀಕ್ಷಿಸಿ, ಎಲೆಯ ಫೋಟೋ ತಪಾಸಣೆ ಮಾಡಿ ಅಥವಾ 3D/2D ನಕ್ಷೆ ನೋಡಿ.',
    landingReadyBtn: 'ಅಗ್ರಿವರ್ಸ್ ತೆರೆಯಿರಿ',
    authEyebrow: 'ರೈತ ಮತ್ತು ಆಪರೇಟರ್ ಲಾಗಿನ್',
    authTitle: 'ಅಗ್ರಿವರ್ಸ್ ಗೆ ಸೈನ್ ಇನ್ ಮಾಡಿ',
    authSubtitle:
      'ನಿಮ್ಮ ಇಡೀ ತೋಟ. ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸರಳ ಮತ್ತು ಬುದ್ಧಿವಂತ ಕೃಷಿ ವೇದಿಕೆ.',
    authDemoTitle: 'ಈಗಲೇ ತೋಟದ ಡೆಮೊ ಪ್ರಯತ್ನಿಸಿ (ಯಾವುದೇ ಯಂತ್ರಾಂಶ ಬೇಕಿಲ್ಲ)',
    authDemoDesc:
      'ಸಹ್ಯಾದ್ರಿ ಪ್ರಿಸಿಷನ್ ಆಗ್ರೋ ಎಸ್ಟೇಟ್ (16 ಎಕರೆ, 4 ಹೊಲಗಳು, 3D ಮತ್ತು 2D ನಕ್ಷೆ, ಧ್ವನಿ ಸಹಾಯಕ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳೊಂದಿಗೆ ಸಿದ್ಧವಾಗಿದೆ).',
    authEmailLabel: 'ರೈತ ಐಡಿ ಅಥವಾ ಇಮೇಲ್ ವಿಳಾಸ',
    authPhoneLabel: 'ನೋಂದಾಯಿತ ಮೊಬೈಲ್ ಸಂಖ್ಯೆ',
    authSubmitBtn: 'ರೈತ ಖಾತೆಯೊಂದಿಗೆ ಮುಂದುವರಿಯಿರಿ',

    // 4 Main Farm Status Cards
    statusWaterTitle: 'ನೀರಿನ ಸ್ಥಿತಿ',
    statusWaterGood: 'ಚೆನ್ನಾಗಿದೆ',
    statusWaterNeeds: 'ನೀರು ಬೇಕಿದೆ',
    statusWaterTooMuch: 'ಹೆಚ್ಚು ನೀರಿದೆ',

    statusCropsTitle: 'ಬೆಳೆ ಸ್ಥಿತಿ',
    statusCropsHealthy: 'ಆರೋಗ್ಯಕರವಾಗಿದೆ',
    statusCropsAttention: 'ಗಮನ ಹರಿಸಿ',
    statusCropsProblem: 'ಸಮಸ್ಯೆ ಕಂಡುಬಂದಿದೆ',

    statusWeatherTitle: 'ಹವಾಮಾನ',
    statusWeatherGood: 'ಉತ್ತಮ ಹವಾಮಾನ',
    statusWeatherRain: 'ಮಳೆ ಸಾಧ್ಯತೆ ಇದೆ',
    statusWeatherWarning: 'ಹವಾಮಾನ ಎಚ್ಚರಿಕೆ',

    statusEquipmentTitle: 'ಉಪಕರಣ',
    statusEquipmentWorking: 'ಕೆಲಸ ಮಾಡುತ್ತಿದೆ',
    statusEquipmentOff: 'ಆಫ್ ಆಗಿದೆ',
    statusEquipmentDisconnected: 'ಸಂಪರ್ಕವಿಲ್ಲ',

    // Today's Suggestion
    todaysSuggestion: 'ಇಂದಿನ ಕೃಷಿ ಸಲಹೆ',
    whatDetected: 'ಏನು ಕಂಡುಬಂದಿದೆ',
    whyItMatters: 'ಇದು ಏಕೆ ಮುಖ್ಯ',
    whatToDo: 'ರೈತರು ಏನು ಮಾಡಬೇಕು',
    supportingInfo: 'ಆಧಾರ ಮಾಹಿತಿ',
    confidenceLabel: 'ವಿಶ್ವಾಸಾರ್ಹತೆ',
    verifiedObservation: 'ತೋಟದ ಸೆನ್ಸಾರ್ ಮಾಹಿತಿ (ಮಾದರಿ)',
    aiSuggestionBadge: 'ಕೃಷಿ ಸಲಹೆ',

    // Quick Actions
    quickActionsTitle: 'ತ್ವರಿತ ಕಾರ್ಯಗಳು',
    qaWaterField: 'ಹೊಲಕ್ಕೆ ನೀರು ಹಾಯಿಸಿ',
    qaCheckCrop: 'ಬೆಳೆ ಆರೋಗ್ಯ ಪರೀಕ್ಷಿಸಿ',
    qaAskAi: 'ಅಗ್ರಿವರ್ಸ್ ಕೇಳಿ',
    qaView3d: '3D ತೋಟ ನೋಡಿ',
    qaView3D: '3D ತೋಟ ನೋಡಿ',
    qaCheckWeather: 'ಹವಾಮಾನ ನೋಡಿ',

    // Water & Irrigation
    waterSoilCondition: 'ಮಣ್ಣಿನಲ್ಲಿರುವ ನೀರಿನ ಪ್ರಮಾಣ',
    waterTankLevel: 'ನೀರಿನ ಟ್ಯಾಂಕ್ ಮಟ್ಟ',
    pumpStatus: 'ಪಂಪ್ ಸ್ಥಿತಿ',
    irrigationStatus: 'ನೀರಾವರಿ ಸ್ಥಿತಿ',
    startWatering: 'ನೀರು ಹಾಯಿಸಲು ಪ್ರಾರಂಭಿಸಿ',
    stopWatering: 'ನೀರು ನಿಲ್ಲಿಸಿ',
    confirmStartTitle: 'ನೀವು ಈ ಹೊಲಕ್ಕೆ ನೀರು ಹಾಯಿಸಲು ಬಯಸುವಿರಾ:',
    confirmStopTitle: 'ನೀವು ನೀರು ಹಾಯಿಸುವುದನ್ನು ನಿಲ್ಲಿಸಲು ಬಯಸುವಿರಾ:',
    safetyChecksLabel: 'ಸುರಕ್ಷತಾ ಪರೀಕ್ಷೆಗಳು',
    activityHistoryLabel: 'ಕೆಲಸದ ಇತಿಹಾಸ',

    // Weather 5 Key Questions
    weatherTitle: 'ಇಂದಿನ ಕೃಷಿ ಹವಾಮಾನ ಮಾಹಿತಿ',
    weatherRainQ: 'ಇಂದು ಅಥವಾ ನಾಳೆ ಮಳೆ ಬರುತ್ತದೆಯೇ?',
    weatherWaterQ: 'ಬೆಳೆಗೆ ಇಂದು ನೀರು ಹಾಯಿಸಬೇಕೇ?',
    weatherWindQ: 'ಜೋರು ಗಾಳಿಯ ಎಚ್ಚರಿಕೆ ಇದೆಯೇ?',
    weatherSprayQ: 'ಔಷಧಿ ಸಿಂಪಡಿಸಲು ಹವಾಮಾನ ಸೂಕ್ತವೇ?',
    weatherHeatQ: 'ಅತಿಯಾದ ಬಿಸಿಲಿನ ಎಚ್ಚರಿಕೆ ಇದೆಯೇ?',

    // Money & Market
    financeTitle: 'ನನ್ನ ತೋಟದ ಹಣಕಾಸು',
    moneySpent: 'ಖರ್ಚಾದ ಹಣ',
    moneyEarned: 'ಬಂದ ಆದಾಯ',
    expectedProfit: 'ನಿರೀಕ್ಷಿತ ಲಾಭ (ಅಂದಾಜು)',
    cropExpenses: 'ಬೆಳೆ ಖರ್ಚುಗಳು',
    todaysCropPrices: 'ಇಂದಿನ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು',
    addExpenseBtn: 'ಖರ್ಚು ಸೇರಿಸಿ',
    recordSaleBtn: 'ಮಾರಾಟ ಸೇರಿಸಿ',
  },
  hi: {
    // Theme & Mode (100% Pure Hindi — zero English suffixes)
    lightMode: 'लाइट मोड',
    darkMode: 'डार्क मोड',
    experienceLevelLabel: 'अनुभव मोड:',
    mainFarmingMenuLabel: 'मुख्य किसान मेनू (6)',

    // Header & Shell
    greetingTitle: 'नमस्कार! आपके खेत में स्वागत है।',
    farmerMode: 'किसान मोड',
    advancedMode: 'एडवांस्ड मोड',
    demoBadge: 'डेमो मोड',
    publicHome: 'होम पेज',
    resetDemo: 'डेमो डेटा रीसेट करें',
    moreMenu: 'अन्य सेवाएं',
    notifications: 'सूचनाएं',
    selectFarm: 'चुना गया खेत',
    languageLabel: 'भाषा',

    // 6 Primary Farmer Navigation Sections & Subtitles
    navMyFarm: 'मेरा खेत',
    navMyFarmSub: 'खेत की जानकारी और 3D नक्शा',
    navWater: 'पानी और सिंचाई',
    navWaterSub: 'पानी चालू/बंद करें और टैंक',
    navCropHealth: 'फसल स्वास्थ्य',
    navCropHealthSub: 'पत्ती जांच और उपचार',
    navWeather: 'मौसम',
    navWeatherSub: 'बारिश पूर्वानुमान और सलाह',
    navAskAi: 'अग्रिवर्स से पूछें',
    navAskAiSub: 'आवाज़ और टेक्स्ट खेती सहायक',
    navMoneyMarket: 'पैसा और मंडी भाव',
    navMoneyMarketSub: 'खर्च, मुनाफा और मंडी रेट',
    navMoney: 'पैसा और मंडी भाव',

    // Secondary / More Navigation
    navSchemes: 'सरकारी योजनाएं और किराया',
    navSensors: 'खेत के सेंसर और उपकरण',
    navMarketplace: 'फसल बेचें (बाज़ार)',
    navReports: 'इतिहास और रिपोर्ट',
    nav3dFarm: '3D में अपना खेत देखें',

    // Landing & Sign-In Page
    landingNavFeatures: 'किसान सुविधाएं',
    landingNavMap: '3D और 2D खेत नक्शा',
    landingNavSafety: 'पंप सुरक्षा',
    landingNavSignIn: 'किसान लॉगिन',
    landingOpenFarmBtn: 'मेरा खेत खोलें',
    landingHeroBadge: 'कन्नड़, हिंदी और अंग्रेज़ी में आवाज़ सहायक + सरल किसान मोड',
    landingHeroTitle: 'आपका पूरा खेत। सरल, स्पष्ट और आपकी अपनी भाषा में।',
    landingHeroDesc:
      'मिट्टी में पानी का स्तर देखें, सुरक्षित रूप से खेत में पानी चालू या बंद करें, 3D या सरल 2D नक्शे में खेत देखें, पत्ती की फोटो से फसल स्वास्थ्य जांचें, बोलकर सवाल पूछें और मंडी भाव व खेत का हिसाब रखें।',
    landingChooseModeTitle: 'अपना अनुभव मोड चुनें:',
    landingFarmerModeDesc: 'किसान मोड: सरल शब्द, बड़े बटन, आवाज़ सहायता',
    landingAdvancedModeDesc: 'एडवांस्ड मोड: पूरे सेंसर चार्ट और बायोसाइंस लैब',
    landingPrimaryCta: 'मेरा खेत डैशबोर्ड खोलें',
    landingSecondaryCta: 'किसान साइन इन',
    landingStat1Title: '3 भाषाएं',
    landingStat1Sub: 'कन्नड़ · हिंदी · अंग्रेज़ी',
    landingStat2Title: '100% सुरक्षित',
    landingStat2Sub: 'पंप सुरक्षा जांच',
    landingStat3Title: '3D + 2D नक्शा',
    landingStat3Sub: 'आसान खेत टैप व्यू',
    landingCapEyebrow: 'हर किसान के लिए डिज़ाइन किया गया',
    landingCapTitle: 'आत्मविश्वास से खेती चलाने के लिए 6 सरल सेक्शन',
    landingCapDesc:
      'कोई कठिन तकनीकी शब्द नहीं। एक क्लिक में सरल किसान मोड और एडवांस्ड मोड के बीच बदलें।',
    landingMod1Title: 'स्पष्ट स्थिति कार्ड और आज की सलाह',
    landingMod1Desc:
      'पानी, फसल, मौसम और उपकरण की स्थिति सरल शब्दों में देखें और जानें कि आगे क्या करना है।',
    landingMod2Title: 'पुष्टि के साथ सुरक्षित पानी चालू / बंद नियंत्रण',
    landingMod2Desc:
      'मिट्टी की नमी और पानी टैंक स्तर जांचें, और सुरक्षा जांच के बाद खेत में पानी शुरू या बंद करें।',
    landingMod3Title: '4-चरण पत्ती फोटो जांच और अगले कदम',
    landingMod3Desc:
      'अपनी फसल चुनें, पत्ती की फोटो अपलोड करें और संभावित समस्या, लक्षण, कारण और कृषि अधिकारी से कब मिलें यह जानें।',
    landingMod4Title: '5 मुख्य मौसम सवालों के सरल जवाब',
    landingMod4Desc:
      'तुरंत जानें: क्या बारिश होगी? क्या आज पानी देना चाहिए? क्या तेज़ हवा है? क्या स्प्रे करना सही है? क्या लू/गर्मी की चेतावनी है?',
    landingMod5Title: 'कन्नड़, हिंदी या अंग्रेज़ी में बोलें या टाइप करें',
    landingMod5Desc:
      'माइक्रोफ़ोन दबाकर सिंचाई, पीली पत्तियों या मंडी भाव के बारे में पूछें और जवाब को आवाज़ में सुनें।',
    landingMod6Title: 'आज के मंडी भाव और मेरे खेत का पैसा',
    landingMod6Desc:
      'क्विंटल में मंडी भाव देखें, खेत के खर्च और फसल बिक्री दर्ज करें, और कुल खर्च व अनुमानित मुनाफा देखें।',
    landingOpenInFarmLink: 'मेरे खेत में खोलें',
    landingSafetyEyebrow: 'किसान के भरोसे और उपकरण सुरक्षा के लिए निर्मित',
    landingSafetyTitle: 'सच्चा डेटा, सुरक्षित पंप और कोई झूठा वादा नहीं',
    landingSafetyDesc:
      'अग्रिवर्स आपके पंप उपकरणों की रक्षा करता है और सेंसर रीडिंग व अनुमानों को स्पष्ट रूप से अलग रखता है:',
    landingSafetyBullet1:
      '1. सिस्टम कभी अपने आप पंप चालू नहीं करता: सुरक्षा जांच पास होने के बाद केवल आप ही पानी शुरू या बंद करने की पुष्टि कर सकते हैं।',
    landingSafetyBullet2:
      '2. स्वचालित पंप सुरक्षा: यदि खेत का सेंसर कनेक्ट नहीं है या टैंक में पानी 15% से कम है, तो पंप चालू होना रुक जाता है।',
    landingSafetyBullet3:
      '3. हर जगह ईमानदार लेबल: डेमो सेंसर, सैंपल मंडी भाव और अनुमानित फसल मुनाफे पर स्पष्ट लेबल लगा होता है।',
    landingReadyEyebrow: 'शुरू करने के लिए तैयार हैं?',
    landingReadyTitle: 'अभी अपना खेत डैशबोर्ड खोलें',
    landingReadyDesc:
      'कन्नड़, हिंदी और अंग्रेज़ी में बदलें, पुष्टि के साथ पानी चालू करें, पत्ती की जांच करें या 3D और 2D नक्शा देखें।',
    landingReadyBtn: 'अग्रिवर्स खोलें',
    authEyebrow: 'किसान और ऑपरेटर साइन इन',
    authTitle: 'अग्रिवर्स में साइन इन करें',
    authSubtitle:
      'आपका पूरा खेत। कन्नड़, हिंदी और अंग्रेज़ी में एक सरल, स्मार्ट कृषि प्लेटफ़ॉर्म।',
    authDemoTitle: 'तुरंत खेत डेमो आज़माएं (किसी हार्डवेयर की ज़रूरत नहीं)',
    authDemoDesc:
      'सह्याद्री प्रिसिजन एग्रो एस्टेट (16 एकड़, 4 खेत, 3D और 2D नक्शा, वॉइस हेल्पर और मंडी भाव के साथ तैयार)।',
    authEmailLabel: 'किसान आईडी या ईमेल पता',
    authPhoneLabel: 'पंजीकृत मोबाइल नंबर',
    authSubmitBtn: 'किसान खाते के साथ आगे बढ़ें',

    // 4 Main Farm Status Cards
    statusWaterTitle: 'पानी की स्थिति',
    statusWaterGood: 'अच्छा है',
    statusWaterNeeds: 'पानी चाहिए',
    statusWaterTooMuch: 'ज़्यादा पानी है',

    statusCropsTitle: 'फसल की स्थिति',
    statusCropsHealthy: 'स्वस्थ है',
    statusCropsAttention: 'ध्यान दें',
    statusCropsProblem: 'समस्या मिली है',

    statusWeatherTitle: 'मौसम',
    statusWeatherGood: 'अच्छा मौसम',
    statusWeatherRain: 'बारिश की संभावना',
    statusWeatherWarning: 'मौसम चेतावनी',

    statusEquipmentTitle: 'उपकरण',
    statusEquipmentWorking: 'चालू है',
    statusEquipmentOff: 'बंद है',
    statusEquipmentDisconnected: 'कनेक्ट नहीं है',

    // Today's Suggestion
    todaysSuggestion: 'आज की खेती सलाह',
    whatDetected: 'क्या पता चला',
    whyItMatters: 'यह क्यों ज़रूरी है',
    whatToDo: 'किसान को क्या करना चाहिए',
    supportingInfo: 'आधार जानकारी',
    confidenceLabel: 'भरोसे का स्तर',
    verifiedObservation: 'सेंसर अवलोकन (डेमो)',
    aiSuggestionBadge: 'खेती सलाह',

    // Quick Actions
    quickActionsTitle: 'त्वरित कार्य',
    qaWaterField: 'खेत में पानी दें',
    qaCheckCrop: 'फसल स्वास्थ्य जांचें',
    qaAskAi: 'अग्रिवर्स से पूछें',
    qaView3d: 'खेत को 3D में देखें',
    qaView3D: 'खेत को 3D में देखें',
    qaCheckWeather: 'मौसम देखें',

    // Water & Irrigation
    waterSoilCondition: 'मिट्टी में नमी (पानी)',
    waterTankLevel: 'पानी टैंक का स्तर',
    pumpStatus: 'पंप की स्थिति',
    irrigationStatus: 'सिंचाई की स्थिति',
    startWatering: 'पानी देना शुरू करें',
    stopWatering: 'पानी बंद करें',
    confirmStartTitle: 'क्या आप इस खेत में पानी शुरू करना चाहते हैं:',
    confirmStopTitle: 'क्या आप पानी बंद करना चाहते हैं:',
    safetyChecksLabel: 'सुरक्षा जांच',
    activityHistoryLabel: 'गतिविधि इतिहास',

    // Weather 5 Key Questions
    weatherTitle: 'आज की सरल मौसम जानकारी',
    weatherRainQ: 'क्या बारिश होने वाली है?',
    weatherWaterQ: 'क्या मुझे फसल में पानी देना चाहिए?',
    weatherWindQ: 'क्या तेज़ हवा की चेतावनी है?',
    weatherSprayQ: 'क्या छिड़काव (स्प्रे) के लिए मौसम सही है?',
    weatherHeatQ: 'क्या तेज़ गर्मी की चेतावनी है?',

    // Money & Market
    financeTitle: 'मेरे खेत का हिसाब',
    moneySpent: 'कुल खर्च',
    moneyEarned: 'कुल कमाई',
    expectedProfit: 'अनुमानित मुनाफा',
    cropExpenses: 'फसल खर्च',
    todaysCropPrices: 'आज के मंडी भाव',
    addExpenseBtn: 'खर्च जोड़ें',
    recordSaleBtn: 'फसल बिक्री जोड़ें',
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.en;

export function t(lang: AppLanguage, key: TranslationKey): string {
  return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.en[key] || key;
}

export function getTranslation(lang: AppLanguage) {
  return TRANSLATIONS[lang] || TRANSLATIONS.en;
}

/**
 * Comprehensive Phrase & Sentence Dictionary for Kannada (kn) and Hindi (hi)
 * so that all dynamic data, 3D FarmTwin overlays, status descriptions, buttons,
 * tables, and form labels convert completely with zero leftover English words.
 */
const PHRASE_MAP_KN: Array<[string, string]> = [
  // Farm & Field Names
  ['Sahyadri Precision Agro Estate', 'ಸಹ್ಯಾದ್ರಿ ಪ್ರಿಸಿಷನ್ ಆಗ್ರೋ ಎಸ್ಟೇಟ್'],
  ['Kaveri Basin Organic Orchards', 'ಕಾವೇರಿ ಬೇಸಿನ್ ಸಾವಯವ ತೋಟ'],
  ['Kaveri Delta Smart Paddy & Pulse Farm', 'ಕಾವೇರಿ ಡೆಲ್ಟಾ ಸ್ಮಾರ್ಟ್ ಭತ್ತ ಮತ್ತು ಬೇಳೆ ತೋಟ'],
  ['Bengaluru Rural, Karnataka', 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ, ಕರ್ನಾಟಕ'],
  ['Bengaluru Rural', 'ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ'],
  ['Mysuru, Karnataka', 'ಮೈಸೂರು, ಕರ್ನಾಟಕ'],
  ['Karnataka', 'ಕರ್ನಾಟಕ'],
  ['Zone A: Drip Irrigation — Hybrid Tomato', 'ವಲಯ A: ಹನಿ ನೀರಾವರಿ — ಹೈಬ್ರಿಡ್ ಟೊಮೆಟೊ'],
  ['Zone B: Precision Cereal — Finger Millet (Ragi)', 'ವಲಯ B: ಧಾನ್ಯ ಬೆಳೆ — ರಾಗಿ'],
  ['Greenhouse Alpha: Hydroponic Bell Pepper', 'ಗ್ರೀನ್‌ಹೌಸ್ ಆಲ್ಫಾ: ಕ್ಯಾಪ್ಸಿಕಂ (ದೊಡ್ಡ ಮೆಣಸಿನಕಾಯಿ)'],
  ['Zone C: Pomegranate Block', 'ವಲಯ C: ದಾಳಿಂಬೆ ತೋಟ'],
  ['Greenhouse Alpha', 'ಗ್ರೀನ್‌ಹೌಸ್ ಆಲ್ಫಾ'],
  ['Zone A', 'ವಲಯ A'],
  ['Zone B', 'ವಲಯ B'],
  ['Zone C', 'ವಲಯ C'],

  // Crops & Growth Stages
  ['Tomato (Arka Rakshak F1)', 'ಟೊಮೆಟೊ (ಅರ್ಕಾ ರಕ್ಷಕ್ F1)'],
  ['Finger Millet (Ragi GPU-28)', 'ರಾಗಿ (GPU-28)'],
  ['Finger Millet (Ragi)', 'ರಾಗಿ'],
  ['Colored Capsicum (Bell Pepper)', 'ಬಣ್ಣದ ಕ್ಯಾಪ್ಸಿಕಂ (ದೊಡ್ಡ ಮೆಣಸಿನಕಾಯಿ)'],
  ['Colored Capsicum', 'ಬಣ್ಣದ ಕ್ಯಾಪ್ಸಿಕಂ'],
  ['Pomegranate (Bhagwa)', 'ದಾಳಿಂಬೆ (ಭಗವಾ)'],
  ['Pomegranate', 'ದಾಳಿಂಬೆ'],
  ['Paddy (Sona Masoori)', 'ಭತ್ತ (ಸೋನಾ ಮಸೂರಿ)'],
  ['Flowering & Fruit Set', 'ಹೂವು ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ ಹಂತ'],
  ['Ear Head Emergence', 'ತೆನೆ ಬರುವ ಹಂತ'],
  ['Vegetative Canopy & First Flush', 'ಬೆಳವಣಿಗೆ ಮತ್ತು ಮೊದಲ ಕಟಾವು ಹಂತ'],
  ['Fruit Maturation', 'ಹಣ್ಣು ಬಲಿಯುವ ಹಂತ'],

  // 3D FarmTwin & 2D Map Strings
  ['Tap a field to see its details.', 'ಹೊಲದ ವಿವರ ನೋಡಲು ಅದರ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ.'],
  ['(Simulated 3D Farm Map — synced with your fields and water pumps)', '(ಮಾದರಿ 3D ತೋಟದ ನಕ್ಷೆ — ನಿಮ್ಮ ಹೊಲ ಮತ್ತು ಪಂಪ್‌ಗಳೊಂದಿಗೆ ಜೋಡಿಸಲಾಗಿದೆ)'],
  ['Switch to Simple 2D Map', 'ಸರಳ 2D ನಕ್ಷೆಗೆ ಬದಲಿಸಿ'],
  ['Switch to 3D Farm View', '3D ತೋಟದ ನಕ್ಷೆಗೆ ಬದಲಿಸಿ'],
  ['Simple 2D Farm Map (Mobile & Low-Power Friendly)', 'ಸರಳ 2D ತೋಟದ ನಕ್ಷೆ (ಮೊಬೈಲ್ ಸ್ನೇಹಿ)'],
  ['Tap a field below to see its details', 'ವಿವರ ನೋಡಲು ಕೆಳಗಿನ ಹೊಲದ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ'],
  ['SELECTED FIELD DETAILS', 'ಆಯ್ಕೆಮಾಡಿದ ಹೊಲದ ವಿವರಗಳು'],
  ['Water Condition', 'ನೀರಿನ ಸ್ಥಿತಿ'],
  ['Crop Health Map', 'ಬೆಳೆ ಆರೋಗ್ಯ ನಕ್ಷೆ'],
  ['Soil Water Map', 'ಮಣ್ಣಿನ ನೀರಿನ ನಕ್ಷೆ'],
  ['Normal View', 'ಸಾಮಾನ್ಯ ನೋಟ'],
  ['Night View', 'ರಾತ್ರಿ ನೋಟ'],
  ['Crop Health', 'ಬೆಳೆ ಆರೋಗ್ಯ'],
  ['Watering Status:', 'ನೀರಾವರಿ ಸ್ಥಿತಿ:'],
  ['Watering Status', 'ನೀರಾವರಿ ಸ್ಥಿತಿ'],
  ['Next Action:', 'ಮುಂದಿನ ಕ್ರಮ:'],
  ['Recommended Next Action:', 'ಶಿಫಾರಸು ಮಾಡಿದ ಮುಂದಿನ ಕ್ರಮ:'],
  ['Water this field for 25–30 mins.', 'ಈ ಹೊಲಕ್ಕೆ 25–30 ನಿಮಿಷ ನೀರು ಹಾಯಿಸಿ.'],
  ['Start watering for 25–30 minutes today.', 'ಇಂದು 25–30 ನಿಮಿಷ ನೀರು ಹಾಯಿಸಲು ಪ್ರಾರಂಭಿಸಿ.'],
  ['Soil has enough water. No watering needed right now.', 'ಮಣ್ಣಿನಲ್ಲಿ ಸಾಕಷ್ಟು ನೀರಿದೆ. ಈಗ ನೀರು ಬೇಕಿಲ್ಲ.'],
  ['Enough water in soil today.', 'ಇಂದು ಮಣ್ಣಿನಲ್ಲಿ ಸಾಕಷ್ಟು ನೀರಿದೆ.'],
  ['Reconnect field sensor first.', 'ಮೊದಲು ಹೊಲದ ಸೆನ್ಸಾರ್ ಸಂಪರ್ಕಿಸಿ.'],
  ['Start Watering (Simulated)', 'ನೀರು ಹಾಯಿಸಲು ಪ್ರಾರಂಭಿಸಿ'],
  ['Start Watering', 'ನೀರು ಪ್ರಾರಂಭಿಸಿ'],
  ['Stop Watering', 'ನೀರು ನಿಲ್ಲಿಸಿ'],
  ['Hide Controls', 'ನಿಯಂತ್ರಣ ಮರೆಮಾಡಿ'],
  ['Show Camera & Map Controls', 'ಕ್ಯಾಮೆರಾ ಮತ್ತು ನಕ್ಷೆ ನಿಯಂತ್ರಣ ತೋರಿಸಿ'],
  ['Hide Camera & Map Controls', 'ಕ್ಯಾಮೆರಾ ಮತ್ತು ನಕ್ಷೆ ನಿಯಂತ್ರಣ ಮರೆಮಾಡಿ'],
  ['Camera:', 'ಕ್ಯಾಮೆರಾ:'],
  ['Entire Farm', 'ಇಡೀ ತೋಟ'],
  ['My Fields', 'ನನ್ನ ಹೊಲಗಳು'],
  ['Greenhouse', 'ಗ್ರೀನ್‌ಹೌಸ್'],
  ['Irrigation', 'ನೀರಾವರಿ'],
  ['Equipment & Tank', 'ಉಪಕರಣ ಮತ್ತು ಟ್ಯಾಂಕ್'],
  ['Map View:', 'ನಕ್ಷೆ ನೋಟ:'],
  ['· Watering', '· ನೀರು ಹಾಯುತ್ತಿದೆ'],
  ['Watering Now (ON)', 'ನೀರು ಹಾಯುತ್ತಿದೆ (ಚಾಲನೆಯಲ್ಲಿದೆ)'],
  ['Watering Now', 'ನೀರು ಹಾಯುತ್ತಿದೆ'],
  ['Switched Off', 'ಆಫ್ ಆಗಿದೆ'],
  ['Device Not Connected', 'ಸಾಧನ ಸಂಪರ್ಕವಿಲ್ಲ'],
  ['Needs Water', 'ನೀರು ಬೇಕಿದೆ'],
  ['Water Good', 'ನೀರು ಚೆನ್ನಾಗಿದೆ'],
  ['Needs Attention', 'ಗಮನ ಹರಿಸಿ'],
  ['Healthy', 'ಆರೋಗ್ಯಕರ'],
  ['Good', 'ಚೆನ್ನಾಗಿದೆ'],

  // Dashboard Strings & Status Details
  ['Farmer: Ramesh Gowda', 'ರೈತರು: ರಮೇಶ್ ಗೌಡ'],
  ['Add / Manage Fields', 'ಹೊಲಗಳನ್ನು ಸೇರಿಸಿ / ನಿರ್ವಹಿಸಿ'],
  ['View My Farm in 3D (Interactive Farm Map)', '3D ನಕ್ಷೆಯಲ್ಲಿ ನನ್ನ ತೋಟ ನೋಡಿ'],
  ['Tap any field on the map or select a field on the right to check its crop and water condition.', 'ಬೆಳೆ ಮತ್ತು ನೀರಿನ ಸ್ಥಿತಿ ನೋಡಲು ನಕ್ಷೆಯಲ್ಲಿರುವ ಯಾವುದೇ ಹೊಲದ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ.'],
  ['Open Water & Irrigation', 'ನೀರು ಮತ್ತು ನೀರಾವರಿ ತೆರೆಯಿರಿ'],
  ['Check Crop Health', 'ಬೆಳೆ ಆರೋಗ್ಯ ಪರೀಕ್ಷಿಸಿ'],
  ['View 7-Day Weather', '7 ದಿನದ ಹವಾಮಾನ ನೋಡಿ'],
  ['Check Pumps & Sensors', 'ಪಂಪ್ ಮತ್ತು ಸೆನ್ಸಾರ್ ಪರಿಶೀಲಿಸಿ'],
  ['Start or stop watering', 'ನೀರು ಪ್ರಾರಂಭಿಸಿ ಅಥವಾ ನಿಲ್ಲಿಸಿ'],
  ['Upload a leaf photo', 'ಎಲೆಯ ಫೋಟೋ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ'],
  ['Ask by voice or text', 'ಧ್ವನಿ ಅಥವಾ ಪಠ್ಯದ ಮೂಲಕ ಕೇಳಿ'],
  ['Interactive 3D map', 'ಸಂವಾದಾತ್ಮಕ 3D ನಕ್ಷೆ'],
  ['Rain & spray forecast', 'ಮಳೆ ಮತ್ತು ಸಿಂಪಡಣೆ ಮುನ್ಸೂಚನೆ'],
  ['Clear explanations of what is happening on your farm today and what to do next.', 'ಇಂದು ನಿಮ್ಮ ತೋಟದಲ್ಲಿ ಏನು ನಡೆಯುತ್ತಿದೆ ಮತ್ತು ಮುಂದೆ ಏನು ಮಾಡಬೇಕೆಂಬ ಸ್ಪಷ್ಟ ವಿವರಣೆ.'],
  ['Verified Observations vs. AI Advisory Clearly Separated', 'ಸೆನ್ಸಾರ್ ಮಾಹಿತಿ ಮತ್ತು ಕೃಷಿ ಸಲಹೆ ಪ್ರತ್ಯೇಕಿಸಲಾಗಿದೆ'],
  ['Light evening showers likely', 'ಸಂಜೆ ಸಾಧಾರಣ ಮಳೆಯಾಗುವ ಸಾಧ್ಯತೆ'],
  ['40% chance of light rain tomorrow evening (~5.5 mm).', 'ನಾಳೆ ಸಂಜೆ ಸಾಧಾರಣ ಮಳೆಯಾಗುವ 40% ಸಾಧ್ಯತೆ ಇದೆ (~5.5 ಮಿ.ಮೀ).'],
  ['Watering Zone B now', 'ವಲಯ B ಗೆ ಈಗ ನೀರು ಹಾಯುತ್ತಿದೆ'],
  ['All 6 farm sensors and pumps are connected and working.', 'ಎಲ್ಲಾ 6 ತೋಟದ ಸೆನ್ಸಾರ್‌ಗಳು ಮತ್ತು ಪಂಪ್‌ಗಳು ಸಂಪರ್ಕದಲ್ಲಿವೆ ಮತ್ತು ಕೆಲಸ ಮಾಡುತ್ತಿವೆ.'],
  ['Soil water is low (24.5%). Water tank is 82% full.', 'ಮಣ್ಣಿನಲ್ಲಿ ನೀರು ಕಡಿಮೆಯಿದೆ (24.5%). ನೀರಿನ ಟ್ಯಾಂಕ್ 82% ತುಂಬಿದೆ.'],
  ['shows mild water stress during', 'ಹಂತದಲ್ಲಿ ಸಾಧಾರಣ ನೀರಿನ ಕೊರತೆ ತೋರಿಸುತ್ತಿದೆ:'],
  ['needs water', 'ಹೊಲಕ್ಕೆ ನೀರು ಬೇಕಿದೆ'],
  ['Check ', 'ಪರಿಶೀಲಿಸಿ: '],
  ['Water This Field Now', 'ಈಗಲೇ ಈ ಹೊಲಕ್ಕೆ ನೀರು ಹಾಯಿಸಿ'],
  ['View Weather Forecast', 'ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ ನೋಡಿ'],
  ['Watering Page', 'ನೀರಾವರಿ ಪುಟ'],
  ['Water in Soil:', 'ಮಣ್ಣಿನಲ್ಲಿ ನೀರು:'],
  ['Soil Water:', 'ಮಣ್ಣಿನ ನೀರು:'],
  ['Today’s Crop Prices (Mandi Sample)', 'ಇಂದಿನ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು (ಮಾದರಿ)'],
  ['See All Prices', 'ಎಲ್ಲಾ ಬೆಲೆಗಳನ್ನು ನೋಡಿ'],
  ['My Farm’s Money (Summary)', 'ನನ್ನ ತೋಟದ ಹಣಕಾಸು (ಸಾರಾಂಶ)'],
  ['Open Money & Market', 'ಹಣ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ತೆರೆಯಿರಿ'],
  ['Recent Farm Alerts', 'ಇತ್ತೀಚಿನ ತೋಟದ ಸೂಚನೆಗಳು'],
  ['View All', 'ಎಲ್ಲವನ್ನೂ ನೋಡಿ'],

  // Today's Suggestion full sentences
  ['Your Tomato (Arka Rakshak F1) field (Zone A) needs water today', 'ನಿಮ್ಮ ಟೊಮೆಟೊ (ಅರ್ಕಾ ರಕ್ಷಕ್ F1) ಹೊಲಕ್ಕೆ (ವಲಯ A) ಇಂದು ನೀರು ಬೇಕಿದೆ'],
  ['Water in the soil dropped to 24.5%, which is below the healthy target of 28% for Tomato (Arka Rakshak F1).', 'ಮಣ್ಣಿನಲ್ಲಿರುವ ನೀರಿನ ಪ್ರಮಾಣ 24.5% ಕ್ಕೆ ಇಳಿದಿದೆ, ಇದು ಟೊಮೆಟೊ ಬೆಳೆಯ ಆರೋಗ್ಯಕರ ಗುರಿಯಾದ 28% ಗಿಂತ ಕಡಿಮೆಯಾಗಿದೆ.'],
  ['This crop is currently in Flowering & Fruit Set (Day 76). Dry soil during flowering and fruit formation can cause flower drop and smaller fruits.', 'ಈ ಬೆಳೆಯು ಪ್ರಸ್ತುತ ಹೂವು ಮತ್ತು ಕಾಯಿ ಕಟ್ಟುವ ಹಂತದಲ್ಲಿದೆ (ದಿನ 76). ಈ ಸಮಯದಲ್ಲಿ ಮಣ್ಣು ಒಣಗಿದರೆ ಹೂವು ಉದುರುವುದು ಮತ್ತು ಕಾಯಿ ಚಿಕ್ಕದಾಗುವ ಸಾಧ್ಯತೆಯಿದೆ.'],
  ['Run drip watering for 25 to 30 minutes this morning. Because light rain is possible tomorrow evening, avoid over-watering.', 'ಇಂದು ಬೆಳಿಗ್ಗೆ 25 ರಿಂದ 30 ನಿಮಿಷಗಳ ಕಾಲ ಹನಿ ನೀರಾವರಿ ನಡೆಸಿ. ನಾಳೆ ಸಂಜೆ ಸಾಧಾರಣ ಮಳೆ ಸಾಧ್ಯತೆಯಿರುವುದರಿಂದ ಅತಿಯಾಗಿ ನೀರು ಹಾಯಿಸಬೇಡಿ.'],
  ['Soil sensor reading: 24.5% water · Farm water tank: 82% full · Weather: 29.8°C (Simulated Demo Data).', 'ಮಣ್ಣಿನ ಸೆನ್ಸಾರ್ ರೀಡಿಂಗ್: 24.5% ನೀರು · ತೋಟದ ನೀರಿನ ಟ್ಯಾಂಕ್: 82% ತುಂಬಿದೆ · ತಾಪಮಾನ: 29.8°C (ಮಾದರಿ ಡೆಮೊ ಮಾಹಿತಿ).'],
  ['High Confidence — Based on direct soil water threshold rules', 'ಹೆಚ್ಚಿನ ವಿಶ್ವಾಸಾರ್ಹತೆ — ನೇರ ಮಣ್ಣಿನ ತೇವಾಂಶ ನಿಯಮಗಳ ಆಧಾರದ ಮೇಲೆ'],
  ['needs watering today', 'ಇಂದು ನೀರು ಹಾಯಿಸಬೇಕಿದೆ'],
  ['Soil water in', 'ಮಣ್ಣಿನಲ್ಲಿರುವ ನೀರಿನ ಪ್ರಮಾಣ'],
  ['dropped to', 'ಇಳಿಕೆಯಾಗಿದೆ:'],
  ['safe minimum is', 'ಸುರಕ್ಷಿತ ಕನಿಷ್ಠ ಮಟ್ಟ'],
  ['The crop is in', 'ಬೆಳೆಯು ಪ್ರಸ್ತುತ'],
  ['Low water during flowering can reduce fruit size and yield.', 'ಹೂವು ಬಿಡುವ ಹಂತದಲ್ಲಿ ನೀರು ಕಡಿಮೆಯಾದರೆ ಕಾಯಿ ಗಾತ್ರ ಮತ್ತು ಇಳುವರಿ ಕಡಿಮೆಯಾಗಬಹುದು.'],
  ['Start watering', 'ನೀರು ಹಾಯಿಸಲು ಪ್ರಾರಂಭಿಸಿ:'],
  ['for 25 to 30 minutes this morning.', 'ಇಂದು ಬೆಳಿಗ್ಗೆ 25 ರಿಂದ 30 ನಿಮಿಷಗಳ ಕಾಲ.'],
  ['Soil sensor reading:', 'ಮಣ್ಣಿನ ಸೆನ್ಸಾರ್ ರೀಡಿಂಗ್:'],
  ['Water tank level:', 'ನೀರಿನ ಟ್ಯಾಂಕ್ ಮಟ್ಟ:'],
  ['High Confidence — Direct soil sensor reading (Simulated Demo Sensor)', 'ಹೆಚ್ಚಿನ ವಿಶ್ವಾಸಾರ್ಹತೆ — ನೇರ ಮಣ್ಣಿನ ಸೆನ್ಸಾರ್ ಮಾಹಿತಿ (ಮಾದರಿ)'],
  ['Light rain expected tomorrow evening — check before heavy watering or spraying', 'ನಾಳೆ ಸಂಜೆ ಸಾಧಾರಣ ಮಳೆ ನಿರೀಕ್ಷೆ — ಹೆಚ್ಚು ನೀರು ಹಾಯಿಸುವ ಅಥವಾ ಔಷಧಿ ಸಿಂಪಡಿಸುವ ಮುನ್ನ ಗಮನಿಸಿ'],
  ['Weather forecast shows a 40% chance of light evening showers (around 5.5 mm) tomorrow.', 'ನಾಳೆ ಸಂಜೆ ಶೇ. 40 ರಷ್ಟು ಸಾಧಾರಣ ಮಳೆಯಾಗುವ (ಸುಮಾರು 5.5 ಮಿ.ಮೀ) ಸಾಧ್ಯತೆಯಿದೆ ಎಂದು ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ ತೋರಿಸುತ್ತದೆ.'],
  ['Spraying leaf nutrients or pesticides right before rain can wash away the spray and waste your money.', 'ಮಳೆಗೆ ಮುನ್ನ ಎಲೆಗಳಿಗೆ ಪೋಷಕಾಂಶ ಅಥವಾ ಔಷಧಿ ಸಿಂಪಡಿಸಿದರೆ ಮಳೆಗೆ ತೊಳೆದುಹೋಗಿ ನಿಮ್ಮ ಹಣ ವ್ಯರ್ಥವಾಗಬಹುದು.'],
  ['Finish any urgent leaf care in the morning, and keep watering cycles short so rainwater does not waterlog the soil.', 'ತುರ್ತು ಎಲೆ ಆರೈಕೆಯನ್ನು ಬೆಳಿಗ್ಗೆಯೇ ಮುಗಿಸಿ ಮತ್ತು ಮಳೆಯಿಂದ ಜಮೀನಿನಲ್ಲಿ ನೀರು ನಿಲ್ಲದಂತೆ ಕಡಿಮೆ ಸಮಯ ನೀರು ಹಾಯಿಸಿ.'],
  ['7-Day Weather Forecast (Simulated Demo Forecast for Bengaluru Rural)', '7-ದಿನದ ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ (ಬೆಂಗಳೂರು ಗ್ರಾಮಾಂತರ ಮಾದರಿ ಮುನ್ಸೂಚನೆ)'],
  ['Moderate Confidence — Weather forecast advisory (Not guaranteed)', 'ಮಧ್ಯಮ ವಿಶ್ವಾಸಾರ್ಹತೆ — ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ ಸಲಹೆ'],

  // Sub-views: Water, Weather, Crop Health, Ask AgriVerse, Money & Market
  ['Water, Fields & Farm Equipment (Simulated Demo)', 'ನೀರು, ಹೊಲಗಳು ಮತ್ತು ತೋಟದ ಉಪಕರಣಗಳು (ಮಾದರಿ ಡೆಮೊ)'],
  ['My Farms & Fields', 'ನನ್ನ ತೋಟಗಳು ಮತ್ತು ಹೊಲಗಳು'],
  ['Farm Sensors', 'ತೋಟದ ಸೆನ್ಸಾರ್‌ಗಳು'],
  ['Before starting any pump, AgriVerse automatically checks that your field sensor is connected, the water tank has enough water (≥15%), and daily watering time is within safe limits.', 'ಯಾವುದೇ ಪಂಪ್ ಪ್ರಾರಂಭಿಸುವ ಮೊದಲು, ಹೊಲದ ಸೆನ್ಸಾರ್ ಸಂಪರ್ಕದಲ್ಲಿದೆಯೇ, ನೀರಿನ ಟ್ಯಾಂಕ್‌ನಲ್ಲಿ ಸಾಕಷ್ಟು ನೀರಿದೆಯೇ (≥15%) ಮತ್ತು ದೈನಂದಿನ ನೀರಾವರಿ ಸಮಯ ಸುರಕ್ಷಿತ ಮಿತಿಯಲ್ಲಿದೆಯೇ ಎಂದು ಅಗ್ರಿವರ್ಸ್ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಪರಿಶೀಲಿಸುತ್ತದೆ.'],
  ['Emergency Stop All Pumps', 'ಎಲ್ಲಾ ಪಂಪ್‌ಗಳನ್ನು ತುರ್ತಾಗಿ ನಿಲ್ಲಿಸಿ'],
  ['Reset Emergency Stop (Allow Watering)', 'ತುರ್ತು ತಡೆ ತೆರವುಗೊಳಿಸಿ (ನೀರಾವರಿಗೆ ಅನುಮತಿಸಿ)'],
  ['Step 1', 'ಹಂತ 1'],
  ['Select a Field to Water', 'ನೀರು ಹಾಯಿಸಲು ಹೊಲವನ್ನು ಆಯ್ಕೆಮಾಡಿ'],
  ['Tap any field below to check its water level and control its pump.', 'ನೀರಿನ ಮಟ್ಟ ಪರಿಶೀಲಿಸಲು ಮತ್ತು ಪಂಪ್ ನಿಯಂತ್ರಿಸಲು ಕೆಳಗಿನ ಹೊಲದ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ.'],
  ['Step 2 & Step 3 — Field Watering Control', 'ಹಂತ 2 ಮತ್ತು ಹಂತ 3 — ಹೊಲದ ನೀರಾವರಿ ನಿಯಂತ್ರಣ'],
  ['Actual Command Status:', 'ಪಂಪ್ ಆಜ್ಞೆಯ ಸ್ಥಿತಿ:'],
  ['Stopped (Pump OFF)', 'ನಿಲ್ಲಿಸಲಾಗಿದೆ (ಪಂಪ್ ಆಫ್)'],
  ['Running (Simulated Pump ON)', 'ನಡೆಯುತ್ತಿದೆ (ಪಂಪ್ ಆನ್)'],
  ['1. Field & Crop', '1. ಹೊಲ ಮತ್ತು ಬೆಳೆ'],
  ['Target:', 'ಗುರಿ ಮಟ್ಟ:'],
  ['Safe minimum: 15%', 'ಸುರಕ್ಷಿತ ಕನಿಷ್ಠ: 15%'],
  ['Ready & Connected', 'ಸಿದ್ಧವಾಗಿದೆ ಮತ್ತು ಸಂಪರ್ಕದಲ್ಲಿದೆ'],
  ['Method: DRIP', 'ವಿಧಾನ: ಹನಿ ನೀರಾವರಿ'],
  ['Method: SPRINKLER', 'ವಿಧಾನ: ತುಂತುರು ನೀರಾವರಿ'],
  ['Simple Farm Weather Advice', 'ಸರಳ ಕೃಷಿ ಹವಾಮಾನ ಸಲಹೆ'],
  ['Plain-Language Farm Forecast', 'ಸರಳ ಭಾಷೆಯ ಕೃಷಿ ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ'],
  ['Go to Water & Irrigation', 'ನೀರು ಮತ್ತು ನೀರಾವರಿಗೆ ಹೋಗಿ'],
  ['Weather Data Source:', 'ಹವಾಮಾನ ಮಾಹಿತಿ ಮೂಲ:'],
  ['Simulated Demo Forecast for', 'ಮಾದರಿ ಹವಾಮಾನ ಮುನ್ಸೂಚನೆ:'],
  ['DEMO WEATHER SAMPLE', 'ಮಾದರಿ ಹವಾಮಾನ ಮಾಹಿತಿ'],
  ['5 Key Questions Answered Simply', '5 ಮುಖ್ಯ ಪ್ರಶ್ನೆಗಳಿಗೆ ಸರಳ ಉತ್ತರ'],
  ['Plain-language answers to help you decide whether to water, spray, or harvest today.', 'ಇಂದು ನೀರು ಹಾಯಿಸಬೇಕೇ, ಔಷಧಿ ಸಿಂಪಡಿಸಬೇಕೇ ಅಥವಾ ಕಟಾವು ಮಾಡಬೇಕೇ ಎಂದು ನಿರ್ಧರಿಸಲು ಸರಳ ಉತ್ತರಗಳು.'],
  ['1. Rain Check', '1. ಮಳೆ ಪರೀಕ್ಷೆ'],
  ['Yes — Light Showers Tomorrow', 'ಹೌದು — ನಾಳೆ ಸಾಧಾರಣ ಮಳೆ'],
  ['2. Watering Advice', '2. ನೀರಾವರಿ ಸಲಹೆ'],
  ['Short Watering Only', 'ಕಡಿಮೆ ಸಮಯ ಮಾತ್ರ ನೀರು ಹಾಯಿಸಿ'],
  ['3. Wind Safety', '3. ಗಾಳಿ ಸುರಕ್ಷತೆ'],
  ['No — Calm Breeze (11 km/h)', 'ಇಲ್ಲ — ಸಾಧಾರಣ ಗಾಳಿ (11 ಕಿ.ಮೀ/ಗಂಟೆ)'],
  ['4. Spraying Check', '4. ಸಿಂಪಡಣೆ ಪರೀಕ್ಷೆ'],
  ['Spray Today Morning Only', 'ಇಂದು ಬೆಳಿಗ್ಗೆ ಮಾತ್ರ ಸಿಂಪಡಿಸಿ'],
  ['5. Heat Check', '5. ಬಿಸಿಲಿನ ಪರೀಕ್ಷೆ'],
  ['No Heat Warning (30.2°C)', 'ಬಿಸಿಲಿನ ಎಚ್ಚರಿಕೆ ಇಲ್ಲ (30.2°C)'],
  ['7-Day Simple Weather & Rain Forecast', '7-ದಿನದ ಸರಳ ಹವಾಮಾನ ಮತ್ತು ಮಳೆ ಮುನ್ಸೂಚನೆ'],
  ['Ask AgriVerse — Your Personal Farming Helper', 'ಅಗ್ರಿವರ್ಸ್ ಕೇಳಿ — ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ಕೃಷಿ ಸಹಾಯಕ'],
  ['Crop Health — Check Leaves & Plant Condition', 'ಬೆಳೆ ಆರೋಗ್ಯ — ಎಲೆ ಮತ್ತು ಗಿಡದ ಸ್ಥಿತಿ ಪರೀಕ್ಷಿಸಿ'],
  ['Your Farm Context', 'ನಿಮ್ಮ ತೋಟದ ಮಾಹಿತಿ'],
  ['Selected Field', 'ಆಯ್ಕೆಮಾಡಿದ ಹೊಲ'],
  ['Should I water my tomato field today?', 'ಇಂದು ನನ್ನ ಟೊಮೆಟೊ ಹೊಲಕ್ಕೆ ನೀರು ಹಾಯಿಸಬೇಕೇ?'],
  ['Why are my leaves turning yellow?', 'ನನ್ನ ಬೆಳೆಯ ಎಲೆಗಳು ಏಕೆ ಹಳದಿಯಾಗುತ್ತಿವೆ?'],
  ['Will it rain tomorrow?', 'ನಾಳೆ ಮಳೆ ಬರುತ್ತದೆಯೇ?'],
  ['How can I improve my crop yield?', 'ಬೆಳೆ ಇಳುವರಿಯನ್ನು ಹೆಚ್ಚಿಸುವುದು ಹೇಗೆ?'],
  ["What is today's tomato market price?", 'ಇಂದಿನ ಟೊಮೆಟೊ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ ಎಷ್ಟು?'],
  ['How much money did I spend this month?', 'ಈ ತಿಂಗಳು ನಾನು ಎಷ್ಟು ಹಣ ಖರ್ಚು ಮಾಡಿದ್ದೇನೆ?'],
  ['Simple Farm Money & Profit Tracker', 'ಸರಳ ತೋಟದ ಹಣಕಾಸು ಮತ್ತು ಲಾಭದ ಲೆಕ್ಕ'],
  ["My Farm's Money", 'ನನ್ನ ತೋಟದ ಹಣಕಾಸು'],
  ["Today's Crop Prices", 'ಇಂದಿನ ಮಾರುಕಟ್ಟೆ ಬೆಲೆಗಳು'],
  ['Sell My Crop', 'ಬೆಳೆ ಮಾರಾಟ ಮಾಡಿ'],
  ['Planned Budget:', 'ಯೋಜಿತ ಬಜೆಟ್:'],
  ['Realized Cash Today:', 'ಇಂದಿನ ನಿವ್ವಳ ನಗದು:'],
  ['estimated future harvest (Not guaranteed)', 'ನಿರೀಕ್ಷಿತ ಮುಂದಿನ ಫಸಲು (ಅಂದಾಜು)'],

  // Additional Sub-view Phrases, simulator, market, schemes, alerts & labels
  ['Please enter both your registered email/farmer ID and mobile number.', 'ದಯವಿಟ್ಟು ನಿಮ್ಮ ನೋಂದಾಯಿತ ಇಮೇಲ್/ರೈತ ಐಡಿ ಮತ್ತು ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯನ್ನು ನಮೂದಿಸಿ.'],
  ['3D Farm View & Crop Plan Comparison', '3D ತೋಟದ ನೋಟ ಮತ್ತು ಬೆಳೆ ಯೋಜನೆ ಹೋಲಿಕೆ'],
  ['& Compare Crop Plans', 'ಮತ್ತು ಬೆಳೆ ಯೋಜನೆ ಹೋಲಿಸಿ'],
  ['Tap any field in the 3D or 2D map above to inspect its crop and water level, or compare two farming plans below.', 'ಬೆಳೆ ಮತ್ತು ನೀರಿನ ಮಟ್ಟವನ್ನು ಪರಿಶೀಲಿಸಲು ಮೇಲಿನ 3D ಅಥವಾ 2D ನಕ್ಷೆಯಲ್ಲಿರುವ ಹೊಲದ ಮೇಲೆ ಟ್ಯಾಪ್ ಮಾಡಿ, ಅಥವಾ ಕೆಳಗೆ ಎರಡು ಕೃಷಿ ಯೋಜನೆಗಳನ್ನು ಹೋಲಿಸಿ.'],
  ['Save This Crop Plan', 'ಈ ಬೆಳೆ ಯೋಜನೆ ಉಳಿಸಿ'],
  ['Test a New Crop or Watering Plan', 'ಹೊಸ ಬೆಳೆ ಅಥವಾ ನೀರಾವರಿ ಯೋಜನೆ ಪರೀಕ್ಷಿಸಿ'],
  ['Plan Name', 'ಯೋಜನೆಯ ಹೆಸರು'],
  ['Crop Choice', 'ಬೆಳೆ ಆಯ್ಕೆ'],
  ['Watering Method', 'ನೀರಾವರಿ ವಿಧಾನ'],
  ['Sensor-Guided Drip Watering', 'ಸೆನ್ಸಾರ್ ಆಧಾರಿತ ಹನಿ ನೀರಾವರಿ'],
  ['Water-Saving Drip', 'ನೀರು ಉಳಿಸುವ ಹನಿ ನೀರಾವರಿ'],
  ['Regular Timed Drip', 'ನಿಯಮಿತ ಸಮಯದ ಹನಿ ನೀರಾವರಿ'],
  ['Open Channel / Flood Watering', 'ಕಾಲುವೆ / ಪ್ರವಾಹ ನೀರಾವರಿ'],
  ['Expected Weather', 'ನಿರೀಕ್ಷಿತ ಹವಾಮಾನ'],
  ['Normal Rain Season', 'ಸಾಮಾನ್ಯ ಮಳೆಗಾಲ'],
  ['Low Rain / Dry Spell', 'ಕಡಿಮೆ ಮಳೆ / ಒಣ ಹವಾಮಾನ'],
  ['Heavy Unseasonal Rain', 'ಅಕಾಲಿಕ ಭಾರೀ ಮಳೆ'],
  ['Water Available', 'ಲಭ್ಯವಿರುವ ನೀರು'],
  ['Seeds & Fertilizer (₹/Acre)', 'ಬೀಜ ಮತ್ತು ಗೊಬ್ಬರ (₹/ಎಕರೆ)'],
  ['Workers & Electricity (₹/Acre)', 'ಕಾರ್ಮಿಕರು ಮತ್ತು ವಿದ್ಯುತ್ (₹/ಎಕರೆ)'],
  ['Expected Harvest (Quintals/Acre)', 'ನಿರೀಕ್ಷಿತ ಇಳುವರಿ (ಕ್ವಿಂಟಾಲ್/ಎಕರೆ)'],
  ['Expected Market Price (₹/Qtl)', 'ನಿರೀಕ್ಷಿತ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ (₹/ಕ್ವಿಂಟಾಲ್)'],
  ['Saved Plans', 'ಉಳಿಸಿದ ಯೋಜನೆಗಳು'],
  ['Tap to Load', 'ಲೋಡ್ ಮಾಡಲು ಟ್ಯಾಪ್ ಮಾಡಿ'],
  ['ESTIMATED PLAN COMPARISON', 'ಅಂದಾಜು ಯೋಜನೆ ಹೋಲಿಕೆ'],
  ['Current Plan vs. New Plan Comparison', 'ಪ್ರಸ್ತುತ ಯೋಜನೆ ಮತ್ತು ಹೊಸ ಯೋಜನೆ ಹೋಲಿಕೆ'],
  ['Water Saved', 'ಉಳಿಸಿದ ನೀರು'],
  ['less water used', 'ಕಡಿಮೆ ನೀರು ಬಳಕೆ'],
  ['Expected Profit Difference', 'ನಿರೀಕ್ಷಿತ ಲಾಭದ ವ್ಯತ್ಯಾಸ'],
  ['New Plan Profit:', 'ಹೊಸ ಯೋಜನೆ ಲಾಭ:'],
  ['Minimum Safe Selling Price', 'ಕನಿಷ್ಠ ಸುರಕ್ಷಿತ ಮಾರಾಟ ಬೆಲೆ'],
  ['Current Plan:', 'ಪ್ರಸ್ತುತ ಯೋಜನೆ:'],
  ['Current Plan', 'ಪ್ರಸ್ತುತ ಯೋಜನೆ'],
  ['New Plan', 'ಹೊಸ ಯೋಜನೆ'],
  ['Why the New Plan Gives Different Results:', 'ಹೊಸ ಯೋಜನೆಯು ಏಕೆ ವಿಭಿನ್ನ ಫಲಿತಾಂಶ ನೀಡುತ್ತದೆ:'],
  ['Important Note on Estimates', 'ಅಂದಾಜುಗಳ ಬಗ್ಗೆ ಮುಖ್ಯ ಸೂಚನೆ'],
  ['Real-Time 3D FarmTwin & Bidirectional Zone Control', 'ನೈಜ-ಸಮಯದ 3D ತೋಟದ ನಕ್ಷೆ ಮತ್ತು ವಲಯ ನಿಯಂತ್ರಣ'],
  ['Advanced Telemetry: 24h Soil Moisture & Temp', '24 ಗಂಟೆಗಳ ಮಣ್ಣಿನ ತೇವಾಂಶ ಮತ್ತು ತಾಪಮಾನ'],
  ['Simulated 24h sensor measurements (% VWC & °C)', 'ಮಾದರಿ 24 ಗಂಟೆಗಳ ಸೆನ್ಸಾರ್ ಮಾಹಿತಿ (% VWC & °C)'],
  ["Farm Money & Today's Crop Prices Snapshot (Demo)", 'ತೋಟದ ಹಣಕಾಸು ಮತ್ತು ಇಂದಿನ ಮಾರುಕಟ್ಟೆ ಬೆಲೆ (ಮಾದರಿ)'],
  ['Unread Alerts', 'ಓದದ ಸೂಚನೆಗಳು'],
  ['Photorealistic', 'ನೈಜ ನೋಟ'],
  ['NDVI Spectral', 'ಬೆಳೆ ಆರೋಗ್ಯ (NDVI)'],
  ['Moisture X-Ray', 'ಮಣ್ಣಿನ ತೇವಾಂಶ ಎಕ್ಸ್-ರೇ'],
  ['Night / Thermal', 'ರಾತ್ರಿ / ಉಷ್ಣ ನೋಟ'],
  ['Selected:', 'ಆಯ್ಕೆಮಾಡಲಾಗಿದೆ:'],
  ['Pump:', 'ಪಂಪ್:'],
  ['Updated:', 'ನವೀಕರಿಸಲಾಗಿದೆ:'],
  ['Kolar APMC', 'ಕೋಲಾರ APMC'],
  ['Bengaluru (Yeshwanthpur)', 'ಬೆಂಗಳೂರು (ಯಶವಂತಪುರ)'],
  ['Chikkaballapur Mandi', 'ಚಿಕ್ಕಬಳ್ಳಾಪುರ ಮಂಡಿ'],
  ['Mysuru APMC', 'ಮೈಸೂರು APMC'],
  ['Davangere Mandi', 'ದಾವಣಗೆರೆ ಮಂಡಿ'],
  ['Tomato (Hybrid)', 'ಟೊಮೆಟೊ (ಹೈಬ್ರಿಡ್)'],
  ['Onion (Red)', 'ಈರುಳ್ಳಿ (ಕೆಂಪು)'],
  ['/qtl', '/ಕ್ವಿಂಟಾಲ್'],
  ['k Liters', ' ಸಾವಿರ ಲೀಟರ್'],
  ['ACRES', 'ಎಕರೆ'],

  // Common Units & Words
  ['DEMO', 'ಡೆಮೊ'],
  ['Acres', 'ಎಕರೆ'],
  ['Acre', 'ಎಕರೆ'],
  ['Water Tank:', 'ನೀರಿನ ಟ್ಯಾಂಕ್:'],
  ['Tank:', 'ಟ್ಯಾಂಕ್:'],
  ['Full (Good)', 'ತುಂಬಿದೆ (ಚೆನ್ನಾಗಿದೆ)'],
  ['Full', 'ತುಂಬಿದೆ'],
  ['full', 'ತುಂಬಿದೆ'],
  ['Crop:', 'ಬೆಳೆ:'],
  ['Stage:', 'ಹಂತ:'],
  ['Field:', 'ಹೊಲ:'],
  ['Day ', 'ದಿನ '],
  ['Time ', 'ಸಮಯ '],
];

const PHRASE_MAP_HI: Array<[string, string]> = [
  // Farm & Field Names
  ['Sahyadri Precision Agro Estate', 'सह्याद्री प्रिसिजन एग्रो एस्टेट'],
  ['Kaveri Basin Organic Orchards', 'कावेरी बेसिन ऑर्गेनिक बागान'],
  ['Kaveri Delta Smart Paddy & Pulse Farm', 'कावेरी डेल्टा स्मार्ट धान और दाल फार्म'],
  ['Bengaluru Rural, Karnataka', 'बेंगलुरु ग्रामीण, कर्नाटक'],
  ['Bengaluru Rural', 'बेंगलुरु ग्रामीण'],
  ['Mysuru, Karnataka', 'मैसूरु, कर्नाटक'],
  ['Karnataka', 'कर्नाटक'],
  ['Zone A: Drip Irrigation — Hybrid Tomato', 'ज़ोन A: ड्रिप सिंचाई — हाइब्रिड टमाटर'],
  ['Zone B: Precision Cereal — Finger Millet (Ragi)', 'ज़ोन B: अनाज फसल — रागी'],
  ['Greenhouse Alpha: Hydroponic Bell Pepper', 'ग्रीनहाउस अल्फा: शिमला मिर्च (कैप्सिकम)'],
  ['Zone C: Pomegranate Block', 'ज़ोन C: अनार ब्लॉक'],
  ['Greenhouse Alpha', 'ग्रीनहाउस अल्फा'],
  ['Zone A', 'ज़ोन A'],
  ['Zone B', 'ज़ोन B'],
  ['Zone C', 'ज़ोन C'],

  // Crops & Growth Stages
  ['Tomato (Arka Rakshak F1)', 'टमाटर (अर्का रक्षक F1)'],
  ['Finger Millet (Ragi GPU-28)', 'रागी (GPU-28)'],
  ['Finger Millet (Ragi)', 'रागी'],
  ['Colored Capsicum (Bell Pepper)', 'रंगीन शिमला मिर्च (कैप्सिकम)'],
  ['Colored Capsicum', 'रंगीन शिमला मिर्च'],
  ['Pomegranate (Bhagwa)', 'अनार (भगवा)'],
  ['Pomegranate', 'अनार'],
  ['Paddy (Sona Masoori)', 'धान (सोना मसूरी)'],
  ['Flowering & Fruit Set', 'फूल और फल बनने की अवस्था'],
  ['Ear Head Emergence', 'बाली निकलने की अवस्था'],
  ['Vegetative Canopy & First Flush', 'वानस्पतिक वृद्धि और पहली तुड़ाई'],
  ['Fruit Maturation', 'फल पकने की अवस्था'],

  // 3D FarmTwin & 2D Map Strings
  ['Tap a field to see its details.', 'खेत का विवरण देखने के लिए उस पर टैप करें।'],
  ['(Simulated 3D Farm Map — synced with your fields and water pumps)', '(डेमो 3D खेत नक्शा — आपके खेतों और पानी के पंपों से जुड़ा हुआ)'],
  ['Switch to Simple 2D Map', 'सरल 2D नक्शे पर बदलें'],
  ['Switch to 3D Farm View', '3D खेत नक्शे पर बदलें'],
  ['Simple 2D Farm Map (Mobile & Low-Power Friendly)', 'सरल 2D खेत नक्शा (मोबाइल अनुकूल)'],
  ['Tap a field below to see its details', 'विवरण देखने के लिए नीचे किसी खेत पर टैप करें'],
  ['SELECTED FIELD DETAILS', 'चुने गए खेत का विवरण'],
  ['Water Condition', 'पानी की स्थिति'],
  ['Crop Health Map', 'फसल स्वास्थ्य नक्शा'],
  ['Soil Water Map', 'मिट्टी नमी नक्शा'],
  ['Normal View', 'सामान्य दृश्य'],
  ['Night View', 'रात्रि दृश्य'],
  ['Crop Health', 'फसल स्वास्थ्य'],
  ['Watering Status:', 'सिंचाई की स्थिति:'],
  ['Watering Status', 'सिंचाई की स्थिति'],
  ['Next Action:', 'अगला कदम:'],
  ['Recommended Next Action:', 'सुझाया गया अगला कदम:'],
  ['Water this field for 25–30 mins.', 'इस खेत में 25–30 मिनट पानी दें।'],
  ['Start watering for 25–30 minutes today.', 'आज 25–30 मिनट के लिए पानी देना शुरू करें।'],
  ['Soil has enough water. No watering needed right now.', 'मिट्टी में पर्याप्त पानी है। अभी सिंचाई की आवश्यकता नहीं है।'],
  ['Enough water in soil today.', 'आज मिट्टी में पर्याप्त पानी है।'],
  ['Reconnect field sensor first.', 'पहले खेत का सेंसर कनेक्ट करें।'],
  ['Start Watering (Simulated)', 'पानी शुरू करें'],
  ['Start Watering', 'पानी शुरू करें'],
  ['Stop Watering', 'पानी बंद करें'],
  ['Hide Controls', 'नियंत्रण छिपाएं'],
  ['Show Camera & Map Controls', 'कैमरा और नक्शा नियंत्रण दिखाएं'],
  ['Hide Camera & Map Controls', 'कैमरा और नक्शा नियंत्रण छिपाएं'],
  ['Camera:', 'कैमरा:'],
  ['Entire Farm', 'पूरा खेत'],
  ['My Fields', 'मेरे खेत'],
  ['Greenhouse', 'ग्रीनहाउस'],
  ['Irrigation', 'सिंचाई'],
  ['Equipment & Tank', 'उपकरण और टैंक'],
  ['Map View:', 'नक्शा दृश्य:'],
  ['· Watering', '· सिंचाई चालू'],
  ['Watering Now (ON)', 'सिंचाई चालू है'],
  ['Watering Now', 'सिंचाई चालू है'],
  ['Switched Off', 'बंद है'],
  ['Device Not Connected', 'उपकरण कनेक्ट नहीं है'],
  ['Needs Water', 'पानी चाहिए'],
  ['Water Good', 'पानी अच्छा है'],
  ['Needs Attention', 'ध्यान दें'],
  ['Healthy', 'स्वस्थ'],
  ['Good', 'अच्छा है'],

  // Dashboard Strings & Status Details
  ['Farmer: Ramesh Gowda', 'किसान: रमेश गौड़ा'],
  ['Add / Manage Fields', 'खेत जोड़ें / प्रबंधित करें'],
  ['View My Farm in 3D (Interactive Farm Map)', '3D में मेरा खेत देखें (इंटरैक्टिव नक्शा)'],
  ['Tap any field on the map or select a field on the right to check its crop and water condition.', 'फसल और पानी की स्थिति देखने के लिए नक्शे पर किसी भी खेत पर टैप करें।'],
  ['Open Water & Irrigation', 'पानी और सिंचाई खोलें'],
  ['Check Crop Health', 'फसल स्वास्थ्य जांचें'],
  ['View 7-Day Weather', '7-दिन का मौसम देखें'],
  ['Check Pumps & Sensors', 'पंप और सेंसर जांचें'],
  ['Start or stop watering', 'पानी चालू या बंद करें'],
  ['Upload a leaf photo', 'पत्ती की फोटो अपलोड करें'],
  ['Ask by voice or text', 'आवाज़ या टेक्स्ट से पूछें'],
  ['Interactive 3D map', 'इंटरैक्टिव 3D नक्शा'],
  ['Rain & spray forecast', 'बारिश और स्प्रे सलाह'],
  ['Clear explanations of what is happening on your farm today and what to do next.', 'आज आपके खेत में क्या हो रहा है और आगे क्या करना है, इसकी सरल जानकारी।'],
  ['Verified Observations vs. AI Advisory Clearly Separated', 'सेंसर डेटा और सलाह स्पष्ट रूप से अलग'],
  ['Light evening showers likely', 'शाम को हल्की बारिश की संभावना'],
  ['40% chance of light rain tomorrow evening (~5.5 mm).', 'कल शाम हल्की बारिश की 40% संभावना है (~5.5 मिमी)।'],
  ['Watering Zone B now', 'ज़ोन B में अभी सिंचाई चल रही है'],
  ['All 6 farm sensors and pumps are connected and working.', 'खेत के सभी 6 सेंसर और पंप कनेक्ट हैं और काम कर रहे हैं।'],
  ['Soil water is low (24.5%). Water tank is 82% full.', 'मिट्टी में नमी कम है (24.5%)। पानी का टैंक 82% भरा है।'],
  ['shows mild water stress during', 'में हल्की नमी की कमी दिख रही है:'],
  ['needs water', 'को पानी चाहिए'],
  ['Check ', 'जांचें: '],
  ['Water This Field Now', 'अभी इस खेत में पानी दें'],
  ['View Weather Forecast', 'मौसम पूर्वानुमान देखें'],
  ['Watering Page', 'सिंचाई पेज'],
  ['Water in Soil:', 'मिट्टी में पानी:'],
  ['Soil Water:', 'मिट्टी का पानी:'],
  ['Today’s Crop Prices (Mandi Sample)', 'आज के मंडी भाव (सैंपल)'],
  ['See All Prices', 'सभी भाव देखें'],
  ['My Farm’s Money (Summary)', 'मेरे खेत का पैसा (सारांश)'],
  ['Open Money & Market', 'पैसा और मंडी खोलें'],
  ['Recent Farm Alerts', 'हाल की खेत सूचनाएं'],
  ['View All', 'सभी देखें'],

  // Today's Suggestion full sentences
  ['Your Tomato (Arka Rakshak F1) field (Zone A) needs water today', 'आपके टमाटर (अर्का रक्षक F1) के खेत (ज़ोन A) में आज पानी की ज़रूरत है'],
  ['Water in the soil dropped to 24.5%, which is below the healthy target of 28% for Tomato (Arka Rakshak F1).', 'मिट्टी में पानी घटकर 24.5% रह गया है, जो टमाटर के स्वस्थ लक्ष्य 28% से कम है।'],
  ['This crop is currently in Flowering & Fruit Set (Day 76). Dry soil during flowering and fruit formation can cause flower drop and smaller fruits.', 'यह फसल वर्तमान में फूल और फल बनने की अवस्था (दिन 76) में है। इस समय सूखी मिट्टी से फूल गिर सकते हैं और फल छोटे रह सकते हैं।'],
  ['Run drip watering for 25 to 30 minutes this morning. Because light rain is possible tomorrow evening, avoid over-watering.', 'आज सुबह 25 से 30 मिनट के लिए ड्रिप सिंचाई चलाएं। कल शाम हल्की बारिश की संभावना है, इसलिए अधिक पानी न दें।'],
  ['Soil sensor reading: 24.5% water · Farm water tank: 82% full · Weather: 29.8°C (Simulated Demo Data).', 'मिट्टी सेंसर रीडिंग: 24.5% पानी · खेत पानी टैंक: 82% भरा है · मौसम: 29.8°C (डेमो डेटा)।'],
  ['High Confidence — Based on direct soil water threshold rules', 'उच्च भरोसा — सीधे मिट्टी नमी नियमों पर आधारित'],
  ['needs watering today', 'में आज पानी देने की ज़रूरत है'],
  ['Soil water in', 'मिट्टी की नमी'],
  ['dropped to', 'घटकर हो गई है:'],
  ['safe minimum is', 'सुरक्षित न्यूनतम स्तर'],
  ['The crop is in', 'फसल वर्तमान में'],
  ['Low water during flowering can reduce fruit size and yield.', 'फूल आने के समय पानी की कमी से फल का आकार और पैदावार घट सकती है।'],
  ['Start watering', 'पानी देना शुरू करें:'],
  ['for 25 to 30 minutes this morning.', 'आज सुबह 25 से 30 मिनट के लिए।'],
  ['Soil sensor reading:', 'मिट्टी सेंसर रीडिंग:'],
  ['Water tank level:', 'पानी टैंक का स्तर:'],
  ['High Confidence — Direct soil sensor reading (Simulated Demo Sensor)', 'उच्च भरोसा — सीधा मिट्टी सेंसर डेटा (डेमो सेंसर)'],
  ['Light rain expected tomorrow evening — check before heavy watering or spraying', 'कल शाम हल्की बारिश की संभावना — भारी सिंचाई या स्प्रे से पहले जांच लें'],
  ['Weather forecast shows a 40% chance of light evening showers (around 5.5 mm) tomorrow.', 'मौसम पूर्वानुमान में कल शाम हल्की बारिश (लगभग 5.5 मिमी) की 40% संभावना है।'],
  ['Spraying leaf nutrients or pesticides right before rain can wash away the spray and waste your money.', 'बारिश से ठीक पहले खाद या दवाई का छिड़काव करने से स्प्रे धुल सकता है और पैसा बर्बाद हो सकता है।'],
  ['Finish any urgent leaf care in the morning, and keep watering cycles short so rainwater does not waterlog the soil.', 'सुबह ही ज़रूरी छिड़काव पूरा करें और सिंचाई कम समय के लिए करें ताकि बारिश से खेत में जलभराव न हो।'],
  ['7-Day Weather Forecast (Simulated Demo Forecast for Bengaluru Rural)', '7-दिन का मौसम पूर्वानुमान (बेंगलुरु ग्रामीण डेमो)'],
  ['Moderate Confidence — Weather forecast advisory (Not guaranteed)', 'मध्यम भरोसा — मौसम पूर्वानुमान सलाह'],

  // Sub-views: Water, Weather, Crop Health, Ask AgriVerse, Money & Market
  ['Water, Fields & Farm Equipment (Simulated Demo)', 'पानी, खेत और उपकरण (डेमो)'],
  ['My Farms & Fields', 'मेरे खेत और ज़ोन'],
  ['Farm Sensors', 'खेत के सेंसर'],
  ['Before starting any pump, AgriVerse automatically checks that your field sensor is connected, the water tank has enough water (≥15%), and daily watering time is within safe limits.', 'किसी भी पंप को शुरू करने से पहले, अग्रिवर्स जांचता है कि खेत का सेंसर कनेक्ट है, पानी का टैंक ≥15% भरा है और दैनिक सिंचाई सुरक्षित सीमा में है।'],
  ['Emergency Stop All Pumps', 'सभी पंप तुरंत बंद करें (इमरजेंसी स्टॉप)'],
  ['Reset Emergency Stop (Allow Watering)', 'इमरजेंसी स्टॉप हटाएं (सिंचाई की अनुमति दें)'],
  ['Step 1', 'चरण 1'],
  ['Select a Field to Water', 'सिंचाई के लिए खेत चुनें'],
  ['Tap any field below to check its water level and control its pump.', 'पानी का स्तर देखने और पंप नियंत्रित करने के लिए नीचे किसी भी खेत पर टैप करें।'],
  ['Step 2 & Step 3 — Field Watering Control', 'चरण 2 और चरण 3 — खेत सिंचाई नियंत्रण'],
  ['Actual Command Status:', 'वास्तविक कमांड स्थिति:'],
  ['Stopped (Pump OFF)', 'बंद है (पंप ऑफ)'],
  ['Running (Simulated Pump ON)', 'चालू है (पंप ऑन)'],
  ['1. Field & Crop', '1. खेत और फसल'],
  ['Target:', 'लक्ष्य स्तर:'],
  ['Safe minimum: 15%', 'सुरक्षित न्यूनतम: 15%'],
  ['Ready & Connected', 'तैयार और कनेक्टेड'],
  ['Method: DRIP', 'विधि: ड्रिप सिंचाई'],
  ['Method: SPRINKLER', 'विधि: स्प्रिंकलर सिंचाई'],
  ['Simple Farm Weather Advice', 'सरल कृषि मौसम सलाह'],
  ['Plain-Language Farm Forecast', 'सरल भाषा में मौसम पूर्वानुमान'],
  ['Go to Water & Irrigation', 'पानी और सिंचाई पर जाएं'],
  ['Weather Data Source:', 'मौसम डेटा स्रोत:'],
  ['Simulated Demo Forecast for', 'डेमो मौसम पूर्वानुमान:'],
  ['DEMO WEATHER SAMPLE', 'डेमो मौसम सैंपल'],
  ['5 Key Questions Answered Simply', '5 मुख्य सवालों के सरल जवाब'],
  ['Plain-language answers to help you decide whether to water, spray, or harvest today.', 'आज पानी देना, स्प्रे करना या कटाई करना सही है या नहीं, इसके सरल जवाब।'],
  ['1. Rain Check', '1. बारिश की जांच'],
  ['Yes — Light Showers Tomorrow', 'हां — कल हल्की बारिश'],
  ['2. Watering Advice', '2. सिंचाई सलाह'],
  ['Short Watering Only', 'केवल कम समय सिंचाई करें'],
  ['3. Wind Safety', '3. हवा सुरक्षा'],
  ['No — Calm Breeze (11 km/h)', 'नहीं — शांत हवा (11 किमी/घंटा)'],
  ['4. Spraying Check', '4. छिड़काव (स्प्रे) जांच'],
  ['Spray Today Morning Only', 'केवल आज सुबह स्प्रे करें'],
  ['5. Heat Check', '5. गर्मी की जांच'],
  ['No Heat Warning (30.2°C)', 'कोई गर्मी चेतावनी नहीं (30.2°C)'],
  ['7-Day Simple Weather & Rain Forecast', '7-दिन का सरल मौसम और बारिश पूर्वानुमान'],
  ['Ask AgriVerse — Your Personal Farming Helper', 'अग्रिवर्स से पूछें — आपका निजी खेती सहायक'],
  ['Crop Health — Check Leaves & Plant Condition', 'फसल स्वास्थ्य — पत्ती और पौधे की जांच'],
  ['Your Farm Context', 'आपके खेत की जानकारी'],
  ['Selected Field', 'चुना गया खेत'],
  ['Should I water my tomato field today?', 'क्या मुझे आज अपने टमाटर के खेत में पानी देना चाहिए?'],
  ['Why are my leaves turning yellow?', 'मेरी फसल की पत्तियां पीली क्यों पड़ रही हैं?'],
  ['Will it rain tomorrow?', 'क्या कल बारिश होगी?'],
  ['How can I improve my crop yield?', 'मैं अपनी फसल की पैदावार कैसे बढ़ा सकता हूं?'],
  ["What is today's tomato market price?", 'आज टमाटर का मंडी भाव क्या है?'],
  ['How much money did I spend this month?', 'मैंने इस महीने कितना पैसा खर्च किया?'],
  ['Simple Farm Money & Profit Tracker', 'सरल खेत खर्च और मुनाफा ट्रैकर'],
  ["My Farm's Money", 'मेरे खेत का हिसाब'],
  ["Today's Crop Prices", 'आज के मंडी भाव'],
  ['Sell My Crop', 'मेरी फसल बेचें'],
  ['Planned Budget:', 'योजनाबद्ध बजट:'],
  ['Realized Cash Today:', 'आज की नकद आय:'],
  ['estimated future harvest (Not guaranteed)', 'अनुमानित भविष्य की फसल (अनुमान)'],

  // Additional Sub-view Phrases, simulator, market, schemes, alerts & labels
  ['Please enter both your registered email/farmer ID and mobile number.', 'कृपया अपना पंजीकृत ईमेल/किसान आईडी और मोबाइल नंबर दोनों दर्ज करें।'],
  ['3D Farm View & Crop Plan Comparison', '3D खेत दृश्य और फसल योजना तुलना'],
  ['& Compare Crop Plans', 'और फसल योजनाओं की तुलना करें'],
  ['Tap any field in the 3D or 2D map above to inspect its crop and water level, or compare two farming plans below.', 'फसल और पानी का स्तर देखने के लिए ऊपर 3D या 2D नक्शे में किसी भी खेत पर टैप करें, या नीचे दो खेती योजनाओं की तुलना करें।'],
  ['Save This Crop Plan', 'यह फसल योजना सहेजें'],
  ['Test a New Crop or Watering Plan', 'नई फसल या सिंचाई योजना आज़माएं'],
  ['Plan Name', 'योजना का नाम'],
  ['Crop Choice', 'फसल का चुनाव'],
  ['Watering Method', 'सिंचाई विधि'],
  ['Sensor-Guided Drip Watering', 'सेंसर आधारित ड्रिप सिंचाई'],
  ['Water-Saving Drip', 'पानी बचाने वाली ड्रिप'],
  ['Regular Timed Drip', 'नियमित समय ड्रिप'],
  ['Open Channel / Flood Watering', 'खुली नाली / बाढ़ सिंचाई'],
  ['Expected Weather', 'अनुमानित मौसम'],
  ['Normal Rain Season', 'सामान्य मानसून बारिश'],
  ['Low Rain / Dry Spell', 'कम बारिश / सूखा'],
  ['Heavy Unseasonal Rain', 'बेमौसम भारी बारिश'],
  ['Water Available', 'उपलब्ध पानी'],
  ['Seeds & Fertilizer (₹/Acre)', 'बीज और खाद (₹/एकड़)'],
  ['Workers & Electricity (₹/Acre)', 'मज़दूर और बिजली (₹/एकड़)'],
  ['Expected Harvest (Quintals/Acre)', 'अनुमानित पैदावार (क्विंटल/एकड़)'],
  ['Expected Market Price (₹/Qtl)', 'अनुमानित मंडी भाव (₹/क्विंटल)'],
  ['Saved Plans', 'सहेजी गई योजनाएं'],
  ['Tap to Load', 'लोड करने के लिए टैप करें'],
  ['ESTIMATED PLAN COMPARISON', 'अनुमानित योजना तुलना'],
  ['Current Plan vs. New Plan Comparison', 'वर्तमान योजना बनाम नई योजना तुलना'],
  ['Water Saved', 'बचाया गया पानी'],
  ['less water used', 'कम पानी का उपयोग'],
  ['Expected Profit Difference', 'अनुमानित मुनाफे का अंतर'],
  ['New Plan Profit:', 'नई योजना का मुनाफा:'],
  ['Minimum Safe Selling Price', 'न्यूनतम सुरक्षित बिक्री मूल्य'],
  ['Current Plan:', 'वर्तमान योजना:'],
  ['Current Plan', 'वर्तमान योजना'],
  ['New Plan', 'नई योजना'],
  ['Why the New Plan Gives Different Results:', 'नई योजना अलग परिणाम क्यों देती है:'],
  ['Important Note on Estimates', 'अनुमानों पर महत्वपूर्ण सूचना'],
  ['Real-Time 3D FarmTwin & Bidirectional Zone Control', 'रियल-टाइम 3D खेत नक्शा और ज़ोन नियंत्रण'],
  ['Advanced Telemetry: 24h Soil Moisture & Temp', '24 घंटे मिट्टी की नमी और तापमान'],
  ['Simulated 24h sensor measurements (% VWC & °C)', 'डेमो 24 घंटे सेंसर डेटा (% VWC & °C)'],
  ["Farm Money & Today's Crop Prices Snapshot (Demo)", 'खेत का पैसा और आज के मंडी भाव (डेमो)'],
  ['Unread Alerts', 'अपठित सूचनाएं'],
  ['Photorealistic', 'वास्तविक दृश्य'],
  ['NDVI Spectral', 'फसल स्वास्थ्य (NDVI)'],
  ['Moisture X-Ray', 'मिट्टी नमी एक्स-रे'],
  ['Night / Thermal', 'रात्रि / थर्मल दृश्य'],
  ['Selected:', 'चुना गया:'],
  ['Pump:', 'पंप:'],
  ['Updated:', 'अपडेट किया गया:'],
  ['Kolar APMC', 'कोलार APMC'],
  ['Bengaluru (Yeshwanthpur)', 'बेंगलुरु (यशवंतपुर)'],
  ['Chikkaballapur Mandi', 'चिकबल्लापुर मंडी'],
  ['Mysuru APMC', 'मैसूरु APMC'],
  ['Davangere Mandi', 'दावणगेरे मंडी'],
  ['Tomato (Hybrid)', 'टमाटर (हाइब्रिड)'],
  ['Onion (Red)', 'प्याज़ (लाल)'],
  ['/qtl', '/क्विंटल'],
  ['k Liters', ' हज़ार लीटर'],
  ['ACRES', 'एकड़'],

  // Common Units & Words
  ['DEMO', 'डेमो'],
  ['Acres', 'एकड़'],
  ['Acre', 'एकड़'],
  ['Water Tank:', 'पानी टैंक:'],
  ['Tank:', 'टैंक:'],
  ['Full (Good)', 'भरा है (अच्छा)'],
  ['Full', 'भरा है'],
  ['full', 'भरा है'],
  ['Crop:', 'फसल:'],
  ['Stage:', 'अवस्था:'],
  ['Field:', 'खेत:'],
  ['Day ', 'दिन '],
  ['Time ', 'समय '],
];

const SORTED_PHRASE_MAP_KN = [...PHRASE_MAP_KN].sort((a, b) => b[0].length - a[0].length);
const SORTED_PHRASE_MAP_HI = [...PHRASE_MAP_HI].sort((a, b) => b[0].length - a[0].length);

// Build exact forward and reverse maps combining both TRANSLATIONS and PHRASE_MAP_*
const EXACT_FORWARD_KN = new Map<string, string>();
const EXACT_FORWARD_HI = new Map<string, string>();
const EXACT_REVERSE_TO_EN = new Map<string, string>();
const REVERSE_PAIRS_KN: Array<[string, string]> = [];
const REVERSE_PAIRS_HI: Array<[string, string]> = [];

(Object.keys(TRANSLATIONS.en) as TranslationKey[]).forEach((key) => {
  const enVal = TRANSLATIONS.en[key];
  const knVal = TRANSLATIONS.kn[key];
  const hiVal = TRANSLATIONS.hi[key];
  if (enVal && knVal) {
    EXACT_FORWARD_KN.set(enVal, knVal);
    if (!EXACT_REVERSE_TO_EN.has(knVal)) {
      EXACT_REVERSE_TO_EN.set(knVal, enVal);
    }
    REVERSE_PAIRS_KN.push([knVal, enVal]);
  }
  if (enVal && hiVal) {
    EXACT_FORWARD_HI.set(enVal, hiVal);
    if (!EXACT_REVERSE_TO_EN.has(hiVal)) {
      EXACT_REVERSE_TO_EN.set(hiVal, enVal);
    }
    REVERSE_PAIRS_HI.push([hiVal, enVal]);
  }
});

PHRASE_MAP_KN.forEach(([enVal, knVal]) => {
  if (!EXACT_FORWARD_KN.has(enVal)) {
    EXACT_FORWARD_KN.set(enVal, knVal);
  }
  if (!EXACT_REVERSE_TO_EN.has(knVal)) {
    EXACT_REVERSE_TO_EN.set(knVal, enVal);
  }
  REVERSE_PAIRS_KN.push([knVal, enVal]);
});

PHRASE_MAP_HI.forEach(([enVal, hiVal]) => {
  if (!EXACT_FORWARD_HI.has(enVal)) {
    EXACT_FORWARD_HI.set(enVal, hiVal);
  }
  if (!EXACT_REVERSE_TO_EN.has(hiVal)) {
    EXACT_REVERSE_TO_EN.set(hiVal, enVal);
  }
  REVERSE_PAIRS_HI.push([hiVal, enVal]);
});

const SORTED_REVERSE_KN_TO_EN = [...REVERSE_PAIRS_KN].sort((a, b) => b[0].length - a[0].length);
const SORTED_REVERSE_HI_TO_EN = [...REVERSE_PAIRS_HI].sort((a, b) => b[0].length - a[0].length);

export function hasKannadaScript(text: string): boolean {
  return /[\u0C80-\u0CFF]/.test(text);
}

export function hasHindiScript(text: string): boolean {
  return /[\u0900-\u097F]/.test(text);
}

export function hasIndicScript(text: string): boolean {
  return /[\u0C80-\u0CFF\u0900-\u097F]/.test(text);
}

/**
 * Normalizes any Kannada or Hindi string (or mixed string) back to its pure English base.
 */
export function toEnglishBase(input: string): string {
  if (!input || !hasIndicScript(input)) return input;

  const trimmed = input.trim();
  const exactMatch = EXACT_REVERSE_TO_EN.get(trimmed);
  if (exactMatch) {
    const startIdx = input.indexOf(trimmed);
    const prefix = input.slice(0, startIdx);
    const suffix = input.slice(startIdx + trimmed.length);
    return `${prefix}${exactMatch}${suffix}`;
  }

  let result = input;
  if (hasKannadaScript(result)) {
    for (const [knPhrase, enPhrase] of SORTED_REVERSE_KN_TO_EN) {
      if (result.includes(knPhrase)) {
        result = result.split(knPhrase).join(enPhrase);
      }
    }
  }
  if (hasHindiScript(result)) {
    for (const [hiPhrase, enPhrase] of SORTED_REVERSE_HI_TO_EN) {
      if (result.includes(hiPhrase)) {
        result = result.split(hiPhrase).join(enPhrase);
      }
    }
  }
  return result;
}

function applyForwardPhraseMap(input: string, lang: 'kn' | 'hi'): string {
  const trimmed = input.trim();
  const exactMap = lang === 'kn' ? EXACT_FORWARD_KN : EXACT_FORWARD_HI;
  const exact = exactMap.get(trimmed);
  if (exact) {
    const startIdx = input.indexOf(trimmed);
    const prefix = input.slice(0, startIdx);
    const suffix = input.slice(startIdx + trimmed.length);
    return `${prefix}${exact}${suffix}`;
  }

  const map = lang === 'kn' ? SORTED_PHRASE_MAP_KN : SORTED_PHRASE_MAP_HI;
  let result = input;
  for (const [enPhrase, targetPhrase] of map) {
    if (result.includes(enPhrase)) {
      result = result.split(enPhrase).join(targetPhrase);
    }
  }
  return result;
}

/**
 * Converts any string (whether in English, Kannada, Hindi, or mixed) into the target language `lang`.
 * Never leaves words stuck in a previous language when switching `en <-> kn <-> hi` in any order.
 */
export function translateDynamicText(input: string, lang: AppLanguage): string {
  if (!input) return input;
  const enBase = toEnglishBase(input);
  if (lang === 'en') return enBase;
  return applyForwardPhraseMap(enBase, lang);
}

const originalTextNodeMap = new WeakMap<Text, { enText: string; lastTranslated: string }>();

/**
 * Automatically translates any remaining English DOM text nodes into Kannada (kn) or Hindi (hi)
 * and restores the exact original English text when switched back to 'en' or another language.
 */
export function useDomLanguageTranslator(lang: AppLanguage, activeView: string, experienceMode: string) {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const processNode = (root: Node) => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parent = node.parentElement;
          if (!parent) return NodeFilter.FILTER_REJECT;
          const tag = parent.tagName;
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') {
            return NodeFilter.FILTER_REJECT;
          }
          // Skip language selector dropdown options and native language pill buttons
          if (
            parent.closest(
              '[aria-label="Choose language"], [aria-label="Select Language"], [data-lang-switcher="true"]'
            )
          ) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        },
      });

      let current = walker.nextNode() as Text | null;
      while (current) {
        const val = current.nodeValue || '';
        if (val.trim().length > 0) {
          const existing = originalTextNodeMap.get(current);

          // Determine guaranteed pure-English base text (enBase)
          let enBase: string;
          if (!hasIndicScript(val)) {
            enBase = val;
          } else if (existing && !hasIndicScript(existing.enText) && val === existing.lastTranslated) {
            enBase = existing.enText;
          } else {
            enBase = toEnglishBase(val);
          }

          if (lang === 'en') {
            // In English mode, only update the node if it still has Kannada or Hindi characters
            if (hasIndicScript(val)) {
              current.nodeValue = enBase;
            }
            originalTextNodeMap.set(current, { enText: enBase, lastTranslated: enBase });
          } else if (lang === 'kn') {
            let target: string;
            if (hasKannadaScript(val) && !hasHindiScript(val)) {
              // Node is already in Kannada (rendered by React); translate any remaining English substrings
              target = applyForwardPhraseMap(val, 'kn');
            } else {
              // Node is in English or Hindi (previous language); translate from pure English base
              target = applyForwardPhraseMap(enBase, 'kn');
            }
            originalTextNodeMap.set(current, { enText: enBase, lastTranslated: target });
            if (target !== val) {
              current.nodeValue = target;
            }
          } else if (lang === 'hi') {
            let target: string;
            if (hasHindiScript(val) && !hasKannadaScript(val)) {
              // Node is already in Hindi (rendered by React); translate any remaining English substrings
              target = applyForwardPhraseMap(val, 'hi');
            } else {
              // Node is in English or Kannada (previous language); translate from pure English base
              target = applyForwardPhraseMap(enBase, 'hi');
            }
            originalTextNodeMap.set(current, { enText: enBase, lastTranslated: target });
            if (target !== val) {
              current.nodeValue = target;
            }
          }
        }
        current = walker.nextNode() as Text | null;
      }
    };

    processNode(document.body);

    const observer = new MutationObserver((mutations) => {
      observer.disconnect();
      for (const m of mutations) {
        if (m.type === 'childList') {
          m.addedNodes.forEach((n) => processNode(n));
        } else if (m.type === 'characterData' && m.target.parentElement) {
          processNode(m.target.parentElement);
        }
      }
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => observer.disconnect();
  }, [lang, activeView, experienceMode]);
}
