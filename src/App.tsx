import React, { useState } from 'react';
import { AgriVerseProvider, useAgriVerse } from './context/AgriVerseContext';
import { LandingAndAuthView } from './components/LandingAndAuthView';
import { DashboardView } from './components/DashboardView';
import { FarmOSOperationsView } from './components/FarmOSOperationsView';
import { FarmTwinSimulatorView } from './components/FarmTwinSimulatorView';
import { KrishiMitraAndBioscienceView } from './components/KrishiMitraAndBioscienceView';
import { WeatherMarketAndMarketplaceView } from './components/WeatherMarketAndMarketplaceView';
import { FinanceServicesAndGovernanceView } from './components/FinanceServicesAndGovernanceView';
import { ViewModule } from './types/agriverse';
import { SUPPORTED_LANGUAGES, t, AppLanguage, useDomLanguageTranslator } from './utils/i18n';
import {
  Sprout,
  LayoutDashboard,
  MapPin,
  Cpu,
  Droplets,
  Layers,
  Bot,
  FlaskConical,
  CloudSun,
  TrendingUp,
  Store,
  Wallet,
  Building2,
  Bell,
  FileSpreadsheet,
  Menu,
  X,
  RotateCcw,
  Globe,
  Sliders,
  ChevronDown,
  ChevronUp,
  Sun,
  Moon,
} from 'lucide-react';

interface NavItem {
  id: ViewModule;
  label: string;
  group: string;
  icon: React.ElementType;
}

const ADVANCED_NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Command Dashboard', group: 'Overview', icon: LayoutDashboard },
  { id: 'farms', label: 'Farms & Fields', group: 'FarmOS Operations', icon: MapPin },
  { id: 'devices', label: 'Sensors & Devices', group: 'FarmOS Operations', icon: Cpu },
  { id: 'irrigation', label: 'Irrigation & Safety', group: 'FarmOS Operations', icon: Droplets },
  { id: 'farmtwin', label: '3D FarmTwin Simulator', group: 'Digital Twin & AI', icon: Layers },
  { id: 'assistant', label: 'Ask AgriVerse AI', group: 'Digital Twin & AI', icon: Bot },
  { id: 'crop-health', label: 'Crop Health & Bioscience', group: 'Digital Twin & AI', icon: FlaskConical },
  { id: 'weather', label: 'WeatherShield Risk', group: 'Climate & Commerce', icon: CloudSun },
  { id: 'market', label: 'MarketMind Mandis', group: 'Climate & Commerce', icon: TrendingUp },
  { id: 'marketplace', label: 'Buyer Marketplace', group: 'Climate & Commerce', icon: Store },
  { id: 'finance', label: 'FarmFinance Ledger', group: 'Economics & Services', icon: Wallet },
  { id: 'ruralconnect', label: 'RuralConnect Schemes', group: 'Economics & Services', icon: Building2 },
  { id: 'notifications', label: 'Notifications & Alerts', group: 'Governance', icon: Bell },
  { id: 'reports', label: 'Reports & Settings', group: 'Governance', icon: FileSpreadsheet },
];

const AgriVerseShell: React.FC = () => {
  const {
    experienceMode,
    setExperienceMode,
    language,
    setLanguage,
    themeMode,
    toggleThemeMode,
    activeView,
    setActiveView,
    farms,
    selectedFarm,
    setSelectedFarmId,
    selectedField,
    notifications,
    resetDemoData,
  } = useAgriVerse();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);

  useDomLanguageTranslator(language, activeView, experienceMode);

  if (activeView === 'landing' || activeView === 'auth') {
    return <LandingAndAuthView />;
  }

  const unreadCount = notifications.filter((n) => !n.read).length;

  // 6 Primary Farmer Mode Navigation Sections (Section 4 of Master Prompt)
  const farmerPrimaryNav: {
    id: ViewModule;
    matchViews: ViewModule[];
    label: string;
    subtitle: string;
    icon: React.ElementType;
  }[] = [
    {
      id: 'dashboard',
      matchViews: ['dashboard', 'farms', 'farmtwin'],
      label: t(language, 'navMyFarm'),
      subtitle: t(language, 'navMyFarmSub'),
      icon: Sprout,
    },
    {
      id: 'irrigation',
      matchViews: ['irrigation'],
      label: t(language, 'navWater'),
      subtitle: t(language, 'navWaterSub'),
      icon: Droplets,
    },
    {
      id: 'crop-health',
      matchViews: ['crop-health'],
      label: t(language, 'navCropHealth'),
      subtitle: t(language, 'navCropHealthSub'),
      icon: FlaskConical,
    },
    {
      id: 'weather',
      matchViews: ['weather'],
      label: t(language, 'navWeather'),
      subtitle: t(language, 'navWeatherSub'),
      icon: CloudSun,
    },
    {
      id: 'assistant',
      matchViews: ['assistant'],
      label: t(language, 'navAskAi'),
      subtitle: t(language, 'navAskAiSub'),
      icon: Bot,
    },
    {
      id: 'finance',
      matchViews: ['finance', 'market', 'marketplace'],
      label: t(language, 'navMoneyMarket'),
      subtitle: t(language, 'navMoneyMarketSub'),
      icon: Wallet,
    },
  ];

  // Secondary Farmer Menu Items ("More Services")
  const farmerMoreNav: { id: ViewModule; label: string; icon: React.ElementType }[] = [
    { id: 'farmtwin', label: t(language, 'nav3dFarm'), icon: Layers },
    { id: 'market', label: t(language, 'todaysCropPrices'), icon: TrendingUp },
    { id: 'marketplace', label: t(language, 'navMarketplace'), icon: Store },
    { id: 'ruralconnect', label: t(language, 'navSchemes'), icon: Building2 },
    { id: 'devices', label: t(language, 'navSensors'), icon: Cpu },
    { id: 'reports', label: t(language, 'navReports'), icon: FileSpreadsheet },
  ];

  const handleNavClick = (view: ViewModule) => {
    setActiveView(view);
    setMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF9F5] text-stone-900 flex flex-col lg:flex-row pb-20 lg:pb-0">
      {/* Desktop Sidebar Navigation */}
      <aside className="hidden lg:flex lg:w-[276px] lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-stone-200 z-20">
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveView('landing')}
            className="text-xl font-bold tracking-tight text-emerald-950 flex items-center gap-2 whitespace-nowrap"
          >
            <Sprout className="w-6 h-6 text-emerald-800 shrink-0" />
            <span>AgriVerse AI</span>
          </button>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900">
            DEMO
          </span>
        </div>

        {/* Mode Switcher inside Sidebar for quick visibility */}
        <div className="px-4 pt-3 pb-2 border-b border-stone-200 bg-[#FAF9F5]">
          <div className="text-[11px] font-semibold text-stone-600 mb-1.5">
            {t(language, 'experienceLevelLabel')}
          </div>
          <div
            role="group"
            aria-label="Select Experience Mode"
            className="grid grid-cols-2 gap-1 p-1 bg-stone-200/80 rounded-lg"
          >
            <button
              type="button"
              onClick={() => setExperienceMode('farmer')}
              className={`py-1.5 px-2 rounded-md text-xs font-bold transition-colors truncate ${
                experienceMode === 'farmer'
                  ? 'bg-emerald-900 text-white shadow-sm'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              {t(language, 'farmerMode')}
            </button>
            <button
              type="button"
              onClick={() => setExperienceMode('advanced')}
              className={`py-1.5 px-2 rounded-md text-xs font-bold transition-colors truncate ${
                experienceMode === 'advanced'
                  ? 'bg-stone-900 text-white shadow-sm'
                  : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              {t(language, 'advancedMode')}
            </button>
          </div>
        </div>

        {experienceMode === 'farmer' ? (
          /* FARMER MODE SIDEBAR: 6 Large, Easy-to-Understand Primary Sections + More Menu */
          <nav
            className="flex-1 overflow-y-auto px-3.5 py-4 space-y-2"
            aria-label="Farmer Primary Navigation"
          >
            <div className="px-2 text-xs font-bold text-stone-500 uppercase tracking-wider mb-1">
              {t(language, 'mainFarmingMenuLabel')}
            </div>
            {farmerPrimaryNav.map((item) => {
              const Icon = item.icon;
              const isActive = item.matchViews.includes(activeView);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-left transition-colors ${
                    isActive
                      ? 'bg-emerald-900 text-white shadow-sm'
                      : 'text-stone-800 hover:bg-stone-100'
                  }`}
                >
                  <div
                    className={`p-2 rounded-lg shrink-0 ${
                      isActive ? 'bg-emerald-800 text-white' : 'bg-emerald-50 text-emerald-900'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold truncate">{item.label}</div>
                    <div
                      className={`text-xs truncate ${
                        isActive ? 'text-emerald-100' : 'text-stone-500'
                      }`}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}

            {/* Collapsible More Services Menu */}
            <div className="pt-3 border-t border-stone-200">
              <button
                type="button"
                onClick={() => setMoreMenuOpen((prev) => !prev)}
                className="w-full flex items-center justify-between px-3 py-2 text-xs font-bold text-stone-600 hover:text-stone-900 rounded-lg hover:bg-stone-100"
              >
                <span>{t(language, 'moreMenu')}</span>
                {moreMenuOpen ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
              </button>

              {moreMenuOpen && (
                <div className="mt-1.5 space-y-1 pl-1">
                  {farmerMoreNav.map((sub) => {
                    const SubIcon = sub.icon;
                    const isSubActive = activeView === sub.id;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => handleNavClick(sub.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors ${
                          isSubActive
                            ? 'bg-emerald-100 text-emerald-950 font-bold'
                            : 'text-stone-700 hover:bg-stone-100'
                        }`}
                      >
                        <SubIcon className="w-4 h-4 text-emerald-800 shrink-0" />
                        <span className="truncate">{sub.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </nav>
        ) : (
          /* ADVANCED MODE SIDEBAR: Full Technical Modules */
          <nav
            className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
            aria-label="Advanced Workspace Navigation"
          >
            {[
              'Overview',
              'FarmOS Operations',
              'Digital Twin & AI',
              'Climate & Commerce',
              'Economics & Services',
              'Governance',
            ].map((groupName) => {
              const items = ADVANCED_NAV_ITEMS.filter((i) => i.group === groupName);
              return (
                <div key={groupName}>
                  <div className="px-2.5 text-[11px] font-mono text-stone-400 mb-1.5">
                    {groupName.toUpperCase()}
                  </div>
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeView === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleNavClick(item.id)}
                          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                            isActive
                              ? 'bg-stone-900 text-white'
                              : 'text-stone-700 hover:bg-stone-100 hover:text-stone-900'
                          }`}
                        >
                          <span className="flex items-center gap-2.5 truncate">
                            <Icon className="w-4 h-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.id === 'notifications' && unreadCount > 0 && (
                            <span
                              className={`font-mono text-[11px] px-1.5 py-0.2 rounded ${
                                isActive
                                  ? 'bg-stone-700 text-white'
                                  : 'bg-amber-100 text-amber-900'
                              }`}
                            >
                              {unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </nav>
        )}

        {/* Sidebar Footer: Active Farm & Reset Demo Data */}
        <div className="p-4 border-t border-stone-200 bg-[#FAF9F5] text-xs space-y-2">
          <div className="font-bold text-stone-900 truncate">{selectedFarm.name}</div>
          <div className="text-xs text-stone-600 truncate">
            {experienceMode === 'farmer'
              ? `Field: ${selectedField.zoneCode} (Soil Water: ${selectedField.soilMoistureVwcPct}%)`
              : `Active: ${selectedField.zoneCode} (${selectedField.soilMoistureVwcPct}% VWC)`}
          </div>
          <button
            type="button"
            onClick={resetDemoData}
            className="w-full py-2 px-3 bg-white hover:bg-stone-100 text-stone-800 border border-stone-300 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{t(language, 'resetDemo')}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[276px] flex flex-col min-w-0">
        {/* Top Header Bar: Farm Selector, Language Selector (Kannada/English/Hindi), Mode Toggle, Notifications */}
        <header className="sticky top-0 z-20 bg-white border-b border-stone-200 px-4 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle Navigation Menu"
              className="lg:hidden p-2.5 rounded-xl text-stone-800 bg-[#FAF9F5] border border-stone-300 hover:bg-stone-100"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <label htmlFor="header-farm-select" className="sr-only">
                {t(language, 'selectFarm')}
              </label>
              <select
                id="header-farm-select"
                aria-label="Select Active Farm"
                value={selectedFarm.id}
                onChange={(e) => setSelectedFarmId(e.target.value)}
                className="px-3 py-2 text-xs sm:text-sm font-bold bg-[#FAF9F5] border border-stone-300 rounded-xl text-stone-900 focus:outline-none focus:ring-2 focus:ring-emerald-700 max-w-[220px] sm:max-w-xs truncate"
              >
                {farms.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name} ({f.cultivatedAreaAcres} Acres)
                  </option>
                ))}
              </select>

              <span className="hidden xl:inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200">
                {t(language, 'demoBadge')}
              </span>
            </div>
          </div>

          {/* Right Controls: Language Selector, Farmer/Advanced Mode Switch, Alerts Bell, Public Home */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Language Selector (Kannada, English, Hindi) */}
            <div className="flex items-center gap-1 bg-[#FAF9F5] border border-stone-300 rounded-xl px-2.5 py-1.5">
              <Globe className="w-4 h-4 text-emerald-800 shrink-0" />
              <label htmlFor="header-language-select" className="sr-only">
                {t(language, 'languageLabel')}
              </label>
              <select
                id="header-language-select"
                aria-label="Select Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as AppLanguage)}
                className="text-xs sm:text-sm font-bold text-stone-900 bg-transparent focus:outline-none cursor-pointer"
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
              aria-label={themeMode === 'dark' ? t(language, 'lightMode') : t(language, 'darkMode')}
              className="px-3 py-2 rounded-xl text-xs sm:text-sm font-bold text-stone-800 bg-[#FAF9F5] hover:bg-stone-100 border border-stone-300 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              {themeMode === 'dark' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                  <span className="hidden sm:inline">{t(language, 'lightMode')}</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-stone-700 shrink-0" />
                  <span className="hidden sm:inline">{t(language, 'darkMode')}</span>
                </>
              )}
            </button>

            {/* Farmer Mode | Advanced Mode Toggle Button */}
            <button
              type="button"
              onClick={() =>
                setExperienceMode(experienceMode === 'farmer' ? 'advanced' : 'farmer')
              }
              aria-label="Switch between Farmer Mode and Advanced Mode"
              className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-bold border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                experienceMode === 'farmer'
                  ? 'bg-emerald-50 text-emerald-950 border-emerald-300 hover:bg-emerald-100'
                  : 'bg-stone-900 text-white border-stone-900 hover:bg-stone-800'
              }`}
            >
              <Sliders className="w-4 h-4 shrink-0" />
              <span>
                {experienceMode === 'farmer'
                  ? t(language, 'farmerMode')
                  : t(language, 'advancedMode')}
              </span>
            </button>

            {/* Notifications Bell Button */}
            <button
              type="button"
              onClick={() => setActiveView('notifications')}
              aria-label={`Notifications (${unreadCount} unread)`}
              className="px-3 py-2 text-xs sm:text-sm font-bold text-stone-800 bg-[#FAF9F5] hover:bg-stone-100 border border-stone-300 rounded-xl flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Bell className="w-4 h-4 text-amber-700 shrink-0" />
              <span className="hidden sm:inline">{t(language, 'notifications')}</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.5 text-xs font-bold bg-amber-200 text-amber-950 rounded-full">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveView('landing')}
              className="hidden md:inline-flex px-3 py-2 text-xs font-semibold text-stone-600 hover:text-stone-900 whitespace-nowrap shrink-0"
            >
              {t(language, 'publicHome')}
            </button>
          </div>
        </header>

        {/* Mobile Collapsible Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-white border-b border-stone-200 px-4 py-4 space-y-3 z-30 shadow-lg">
            <div className="flex items-center justify-between pb-2 border-b border-stone-200">
              <span className="text-xs font-bold text-stone-500 uppercase">
                {experienceMode === 'farmer' ? '6 Main Farming Sections' : 'All Modules'}
              </span>
              <button
                type="button"
                onClick={resetDemoData}
                className="text-xs font-semibold text-emerald-900 underline"
              >
                {t(language, 'resetDemo')}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {farmerPrimaryNav.map((item) => {
                const Icon = item.icon;
                const isActive = item.matchViews.includes(activeView);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex items-center gap-2.5 p-3 rounded-xl text-sm font-bold text-left ${
                      isActive
                        ? 'bg-emerald-900 text-white'
                        : 'bg-[#FAF9F5] text-stone-900 border border-stone-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-stone-200">
              <div className="text-xs font-bold text-stone-500 mb-2">
                {t(language, 'moreMenu')}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {farmerMoreNav.map((sub) => {
                  const SubIcon = sub.icon;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleNavClick(sub.id)}
                      className="flex items-center gap-2 p-2.5 rounded-lg text-xs font-semibold bg-stone-100 text-stone-800 text-left"
                    >
                      <SubIcon className="w-3.5 h-3.5 text-emerald-800 shrink-0" />
                      <span className="truncate">{sub.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeView === 'dashboard' && <DashboardView />}
          {(activeView === 'farms' || activeView === 'devices' || activeView === 'irrigation') && (
            <FarmOSOperationsView />
          )}
          {activeView === 'farmtwin' && <FarmTwinSimulatorView />}
          {(activeView === 'assistant' || activeView === 'crop-health') && (
            <KrishiMitraAndBioscienceView />
          )}
          {(activeView === 'weather' ||
            activeView === 'market' ||
            activeView === 'marketplace') && <WeatherMarketAndMarketplaceView />}
          {(activeView === 'finance' ||
            activeView === 'ruralconnect' ||
            activeView === 'notifications' ||
            activeView === 'reports') && <FinanceServicesAndGovernanceView />}
        </main>
      </div>

      {/* Mobile-First Bottom Navigation Bar (Visible on mobile/tablet screens for 1-tap access to all 6 sections) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-stone-200 px-1 py-1.5 grid grid-cols-6 gap-0.5 shadow-lg"
      >
        {farmerPrimaryNav.map((item) => {
          const Icon = item.icon;
          const isActive = item.matchViews.includes(activeView);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-1 rounded-lg transition-colors ${
                isActive
                  ? 'bg-emerald-900 text-white font-bold'
                  : 'text-stone-700 hover:bg-stone-100 font-medium'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="text-[10px] leading-tight mt-1 truncate max-w-full">
                {item.label.split(' ')[0]}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export function App() {
  return (
    <AgriVerseProvider>
      <AgriVerseShell />
    </AgriVerseProvider>
  );
}

export default App;
