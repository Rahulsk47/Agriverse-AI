import React, { useState } from 'react';
import { useAgriVerse } from '../context/AgriVerseContext';
import { FarmTwin3DCanvas } from './FarmTwin3DCanvas';
import { SUPPORTED_LANGUAGES, getTranslation, AppLanguage } from '../utils/i18n';
import {
  Sprout,
  Droplets,
  Cpu,
  CloudSun,
  Wallet,
  ShieldCheck,
  ArrowRight,
  Lock,
  Play,
  Globe,
  Volume2,
  Sun,
  Moon,
} from 'lucide-react';

export const LandingAndAuthView: React.FC = () => {
  const {
    activeView,
    setActiveView,
    enterDemoMode,
    signInWithAccount,
    fields,
    selectedFieldId,
    setSelectedFieldId,
    language,
    setLanguage,
    experienceMode,
    setExperienceMode,
    themeMode,
    toggleThemeMode,
  } = useAgriVerse();

  const tr = getTranslation(language);

  const [email, setEmail] = useState('ramesh.gowda@sahyadriagro.in');
  const [phone, setPhone] = useState('+91 98450 77420');
  const [authError, setAuthError] = useState('');

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !phone.trim()) {
      setAuthError('Please enter both your registered email/farmer ID and mobile number.');
      return;
    }
    setAuthError('');
    try {
      await signInWithAccount({ email: email.trim(), phone: phone.trim() });
    } catch {
      enterDemoMode();
    }
  };

  if (activeView === 'auth') {
    return (
      <div className="min-h-screen bg-[#FAF9F5] text-stone-900 flex flex-col justify-between">
        {/* Top Bar Contract: 3 zones */}
        <header className="flex flex-wrap items-center justify-between gap-4 px-4 sm:px-6 py-4 border-b border-stone-200 bg-white">
          <button
            type="button"
            onClick={() => setActiveView('landing')}
            className="text-lg font-bold tracking-tight text-emerald-950 whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <span className="w-7 h-7 rounded-lg bg-emerald-900 text-white flex items-center justify-center text-xs font-bold">
              AV
            </span>
            <span>AgriVerse AI</span>
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600">
            <button
              type="button"
              onClick={() => setActiveView('landing')}
              className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
            >
              {tr.publicHome}
            </button>
            <button
              type="button"
              onClick={enterDemoMode}
              className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
            >
              {tr.landingOpenFarmBtn}
            </button>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {/* Language Converter Dropdown */}
            <div className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-stone-300 bg-[#FAF9F5]">
              <Globe className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
              <select
                aria-label="Choose language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="text-xs font-bold bg-transparent text-stone-900 focus:outline-none cursor-pointer"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            {/* Light Mode / Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleThemeMode}
              aria-label={themeMode === 'dark' ? tr.lightMode : tr.darkMode}
              className="px-3 py-1.5 rounded-xl border border-stone-300 bg-[#FAF9F5] hover:bg-stone-100 text-stone-800 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {themeMode === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>{tr.lightMode}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-stone-700 shrink-0" />
                  <span>{tr.darkMode}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={enterDemoMode}
              className="px-3.5 py-2 text-xs font-bold text-white bg-emerald-900 rounded-xl hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
            >
              {tr.landingOpenFarmBtn}
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-white rounded-2xl border border-stone-200 p-8 shadow-sm">
            <div className="text-xs font-mono text-emerald-800">{tr.authEyebrow}</div>
            <h1 className="text-2xl font-bold text-stone-900 mt-1">{tr.authTitle}</h1>
            <p className="text-sm text-stone-600 mt-1">{tr.authSubtitle}</p>

            <div className="mt-6 p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
              <div className="text-xs font-bold text-emerald-950">{tr.authDemoTitle}</div>
              <p className="text-xs text-stone-600 mt-1">{tr.authDemoDesc}</p>
              <button
                type="button"
                onClick={enterDemoMode}
                className="mt-3 w-full py-2.5 px-4 bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{tr.landingPrimaryCta}</span>
              </button>
            </div>

            <form onSubmit={handleSignInSubmit} className="mt-6 space-y-4 border-t border-stone-200 pt-6">
              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-stone-700">
                  {tr.authEmailLabel}
                </label>
                <input
                  id="auth-email"
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700"
                />
              </div>
              <div>
                <label htmlFor="auth-phone" className="block text-xs font-medium text-stone-700">
                  {tr.authPhoneLabel}
                </label>
                <input
                  id="auth-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-700 font-mono"
                />
              </div>

              {authError && (
                <p className="text-xs text-red-600 font-medium" role="alert">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>{tr.authSubmitBtn}</span>
              </button>
            </form>
          </div>
        </main>

        <footer className="px-6 py-4 border-t border-stone-200 text-xs text-stone-500 flex justify-between">
          <span>AgriVerse AI — {tr.landingHeroTitle}</span>
          <span>{tr.landingStat1Sub}</span>
        </footer>
      </div>
    );
  }

  // Public Landing Page (Fully Localized in English, Kannada, and Hindi + Light/Dark Mode)
  return (
    <div className="min-h-screen bg-[#FAF9F5] text-stone-900 flex flex-col">
      {/* Top Bar with Language Selector & Light/Dark Mode Toggle visible on all screen sizes */}
      <header className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 lg:px-12 py-3.5 border-b border-stone-200 bg-white sticky top-0 z-30">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="text-lg font-bold tracking-tight text-emerald-950 whitespace-nowrap shrink-0 flex items-center gap-2"
        >
          <span className="w-7 h-7 rounded-lg bg-emerald-900 text-white flex items-center justify-center text-xs font-bold">
            AV
          </span>
          <span>AgriVerse AI</span>
        </a>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-stone-600">
          <a href="#capabilities" className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0">
            {tr.landingNavFeatures}
          </a>
          <a href="#spatial-twin" className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0">
            {tr.landingNavMap}
          </a>
          <a href="#safety-architecture" className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0">
            {tr.landingNavSafety}
          </a>
          <button
            type="button"
            onClick={() => setActiveView('auth')}
            className="hover:text-stone-900 transition-colors whitespace-nowrap shrink-0"
          >
            {tr.landingNavSignIn}
          </button>
        </nav>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Language Selector (Visible on mobile AND desktop) */}
          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-stone-300 bg-[#FAF9F5]">
            <Globe className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
            <select
              aria-label="Choose language"
              value={language}
              onChange={(e) => setLanguage(e.target.value as AppLanguage)}
              className="text-xs font-bold bg-transparent text-stone-900 focus:outline-none cursor-pointer"
            >
              {SUPPORTED_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeLabel}
                </option>
              ))}
            </select>
          </div>

          {/* Light Mode / Dark Mode Toggle Button */}
          <button
            type="button"
            onClick={toggleThemeMode}
            aria-label={themeMode === 'dark' ? tr.lightMode : tr.darkMode}
            className="px-3 py-1.5 rounded-xl border border-stone-300 bg-[#FAF9F5] hover:bg-stone-100 text-stone-800 text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            {themeMode === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                <span>{tr.lightMode}</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-stone-700 shrink-0" />
                <span>{tr.darkMode}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={enterDemoMode}
            className="px-4 py-2 text-xs font-bold text-white bg-emerald-900 rounded-xl hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
          >
            {tr.landingOpenFarmBtn}
          </button>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Split Section with Interactive 3D FarmTwin Preview */}
        <section className="max-w-[1380px] mx-auto px-6 lg:px-12 pt-10 pb-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-center">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-900 bg-emerald-100/80 px-3 py-1 rounded-full self-start">
                <Volume2 className="w-3.5 h-3.5 shrink-0" />
                <span>{tr.landingHeroBadge}</span>
              </div>
              <h1
                className="text-3xl sm:text-4xl lg:text-[40px] font-bold tracking-tight text-stone-900 mt-3 leading-[1.2]"
                style={{ textWrap: 'balance' }}
              >
                {tr.landingHeroTitle}
              </h1>
              <p className="text-base text-stone-600 mt-4 leading-relaxed">
                {tr.landingHeroDesc}
              </p>

              {/* Quick Language Pill Bar right in the Hero so farmers can switch in 1 tap */}
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-stone-600">{tr.languageLabel}:</span>
                {SUPPORTED_LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    data-lang-switcher="true"
                    onClick={() => setLanguage(l.code)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold border transition-colors ${
                      language === l.code
                        ? 'bg-emerald-900 text-white border-emerald-900'
                        : 'bg-white text-stone-800 border-stone-300 hover:bg-stone-100'
                    }`}
                  >
                    {l.nativeLabel}
                  </button>
                ))}
              </div>

              {/* Experience Mode Preview Selector */}
              <div className="mt-4 p-3.5 rounded-xl bg-white border border-stone-200 flex items-center justify-between gap-3">
                <div className="text-xs">
                  <div className="font-bold text-stone-900">{tr.landingChooseModeTitle}</div>
                  <div className="text-stone-500 mt-0.5">
                    {experienceMode === 'farmer'
                      ? tr.landingFarmerModeDesc
                      : tr.landingAdvancedModeDesc}
                  </div>
                </div>
                <div className="flex items-center bg-stone-100 p-1 rounded-lg border border-stone-200 shrink-0">
                  <button
                    type="button"
                    onClick={() => setExperienceMode('farmer')}
                    className={`px-2.5 py-1 rounded text-xs font-bold ${
                      experienceMode === 'farmer' ? 'bg-emerald-900 text-white' : 'text-stone-600'
                    }`}
                  >
                    {tr.farmerMode}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExperienceMode('advanced')}
                    className={`px-2.5 py-1 rounded text-xs font-bold ${
                      experienceMode === 'advanced' ? 'bg-stone-900 text-white' : 'text-stone-600'
                    }`}
                  >
                    {tr.advancedMode}
                  </button>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={enterDemoMode}
                  className="px-5 py-3.5 text-sm font-bold text-white bg-emerald-900 hover:bg-emerald-800 rounded-xl flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-sm"
                >
                  <span>{tr.landingPrimaryCta}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('auth')}
                  className="px-5 py-3.5 text-sm font-semibold text-stone-800 bg-white border border-stone-300 hover:bg-stone-100 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  {tr.landingSecondaryCta}
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-stone-200 grid grid-cols-3 gap-4 text-xs text-stone-600">
                <div>
                  <div className="font-mono text-base font-bold text-stone-900 tabular-nums">
                    {tr.landingStat1Title}
                  </div>
                  <div className="mt-0.5">{tr.landingStat1Sub}</div>
                </div>
                <div>
                  <div className="font-mono text-base font-bold text-emerald-900 tabular-nums">
                    {tr.landingStat2Title}
                  </div>
                  <div className="mt-0.5">{tr.landingStat2Sub}</div>
                </div>
                <div>
                  <div className="font-mono text-base font-bold text-stone-900 tabular-nums">
                    {tr.landingStat3Title}
                  </div>
                  <div className="mt-0.5">{tr.landingStat3Sub}</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 flex flex-col" id="spatial-twin">
              <FarmTwin3DCanvas
                fields={fields}
                selectedFieldId={selectedFieldId}
                onSelectField={setSelectedFieldId}
                onWaterField={() => enterDemoMode()}
                heightClass="h-[460px] lg:h-[500px]"
              />
            </div>
          </div>
        </section>

        {/* Core Capabilities — 6 Simple Farmer Sections */}
        <section id="capabilities" className="bg-white border-y border-stone-200 py-16">
          <div className="max-w-[1380px] mx-auto px-6 lg:px-12">
            <div className="max-w-2xl">
              <div className="text-xs font-mono text-emerald-800">{tr.landingCapEyebrow}</div>
              <h2 className="text-2xl sm:text-3xl font-bold text-stone-900 mt-2">
                {tr.landingCapTitle}
              </h2>
              <p className="text-sm text-stone-600 mt-2">{tr.landingCapDesc}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-10">
              {[
                {
                  code: `1. ${tr.navMyFarm}`,
                  title: tr.landingMod1Title,
                  desc: tr.landingMod1Desc,
                  icon: Cpu,
                },
                {
                  code: `2. ${tr.navWater}`,
                  title: tr.landingMod2Title,
                  desc: tr.landingMod2Desc,
                  icon: Droplets,
                },
                {
                  code: `3. ${tr.navCropHealth}`,
                  title: tr.landingMod3Title,
                  desc: tr.landingMod3Desc,
                  icon: Sprout,
                },
                {
                  code: `4. ${tr.navWeather}`,
                  title: tr.landingMod4Title,
                  desc: tr.landingMod4Desc,
                  icon: CloudSun,
                },
                {
                  code: `5. ${tr.navAskAi}`,
                  title: tr.landingMod5Title,
                  desc: tr.landingMod5Desc,
                  icon: Volume2,
                },
                {
                  code: `6. ${tr.navMoneyMarket}`,
                  title: tr.landingMod6Title,
                  desc: tr.landingMod6Desc,
                  icon: Wallet,
                },
              ].map((mod) => {
                const Icon = mod.icon;
                return (
                  <div
                    key={mod.code}
                    className="p-6 rounded-2xl border border-stone-200 bg-[#FAF9F5] flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono text-emerald-800">
                        <span>{mod.code}</span>
                        <Icon className="w-4 h-4 text-emerald-800" />
                      </div>
                      <h3 className="text-base font-bold text-stone-900 mt-3">{mod.title}</h3>
                      <p className="text-sm text-stone-600 mt-2 leading-relaxed">{mod.desc}</p>
                    </div>
                    <div className="mt-5 pt-4 border-t border-stone-200/80">
                      <button
                        type="button"
                        onClick={enterDemoMode}
                        className="text-xs font-bold text-emerald-900 hover:text-emerald-700 flex items-center gap-1"
                      >
                        <span>{tr.landingOpenInFarmLink}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Deterministic Safety & Transparency Architecture */}
        <section id="safety-architecture" className="py-16 max-w-[1380px] mx-auto px-6 lg:px-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-white border border-stone-200 rounded-2xl p-8 shadow-sm">
            <div className="lg:col-span-7">
              <div className="text-xs font-mono text-emerald-800 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>{tr.landingSafetyEyebrow}</span>
              </div>
              <h2 className="text-2xl font-bold text-stone-900 mt-2">{tr.landingSafetyTitle}</h2>
              <p className="text-sm text-stone-600 mt-2 leading-relaxed">{tr.landingSafetyDesc}</p>
              <ul className="mt-4 space-y-2.5 text-sm text-stone-700">
                <li>{tr.landingSafetyBullet1}</li>
                <li>{tr.landingSafetyBullet2}</li>
                <li>{tr.landingSafetyBullet3}</li>
              </ul>
            </div>
            <div className="lg:col-span-5 bg-[#FAF9F5] p-6 rounded-xl border border-stone-200">
              <div className="text-xs font-mono text-stone-500">{tr.landingReadyEyebrow}</div>
              <div className="text-lg font-bold text-stone-900 mt-1">{tr.landingReadyTitle}</div>
              <p className="text-xs text-stone-600 mt-1">{tr.landingReadyDesc}</p>
              <button
                type="button"
                onClick={enterDemoMode}
                className="mt-5 w-full py-3.5 px-4 bg-emerald-900 hover:bg-emerald-800 text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <span>{tr.landingReadyBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-stone-200 px-6 lg:px-12 py-6 text-xs text-stone-500 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <span className="font-bold text-stone-800">AgriVerse AI</span> — “{tr.landingHeroTitle}”
        </div>
        <div className="flex items-center gap-6">
          <button type="button" onClick={enterDemoMode} className="hover:text-stone-900 font-semibold">
            {tr.landingOpenFarmBtn}
          </button>
          <button type="button" onClick={() => setActiveView('auth')} className="hover:text-stone-900">
            {tr.landingNavSignIn}
          </button>
        </div>
      </footer>
    </div>
  );
};
