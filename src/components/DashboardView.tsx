import React from 'react';
import { useAgriVerse } from '../context/AgriVerseContext';
import { FarmTwin3DCanvas } from './FarmTwin3DCanvas';
import {
  calculateFinancialSummary,
  evaluateFarmerFarmStatus,
  buildTodaysFarmSuggestions,
} from '../utils/farmLogic';
import { formatIndianCurrency, formatLocalizedDate, t } from '../utils/i18n';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Droplets,
  Sprout,
  CloudSun,
  Cpu,
  AlertTriangle,
  CheckCircle2,
  Play,
  Square,
  Bot,
  FlaskConical,
  Layers,
  Calendar,
  User,
  MapPin,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

export const DashboardView: React.FC = () => {
  const {
    experienceMode,
    language,
    selectedFarm,
    farmFields,
    selectedField,
    setSelectedFieldId,
    devices,
    notifications,
    expenses,
    incomes,
    marketRecords,
    sensorHistory,
    setActiveView,
    triggerIrrigationCommand,
  } = useAgriVerse();

  const farmDevices = devices.filter((d) => d.farmId === selectedFarm.id);
  const unreadAlerts = notifications.filter((n) => !n.read);

  const farmerStatus = evaluateFarmerFarmStatus({
    farm: selectedFarm,
    fields: farmFields,
    devices: farmDevices,
    nextDayRainProbPct: 40,
  });

  const todaysSuggestions = buildTodaysFarmSuggestions({
    farm: selectedFarm,
    fields: farmFields,
    devices: farmDevices,
  });

  const financeSummary = calculateFinancialSummary(
    expenses.filter((e) => e.farmId === selectedFarm.id),
    incomes.filter((i) => i.farmId === selectedFarm.id),
    selectedFarm.cultivatedAreaAcres
  );

  const currentFieldHistory =
    sensorHistory[selectedField.id] || sensorHistory['field-zone-a'] || [];

  const getToneBadgeClasses = (tone: 'good' | 'warning' | 'critical') => {
    if (tone === 'good') return 'bg-emerald-100 text-emerald-950 border-emerald-300';
    if (tone === 'warning') return 'bg-amber-100 text-amber-950 border-amber-300';
    return 'bg-red-100 text-red-950 border-red-300';
  };

  return (
    <div className="space-y-6">
      {/* Welcoming Farmer Header (Section 5) */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-900">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200">
                <User className="w-3.5 h-3.5" />
                <span>Farmer: Ramesh Gowda</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-100 text-stone-700">
                <Calendar className="w-3.5 h-3.5" />
                <span>{formatLocalizedDate(language, '2026-10-30')}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-200">
                {t(language, 'demoBadge')}
              </span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">
              {t(language, 'greetingTitle')}
            </h1>

            <p className="text-sm text-stone-600 flex flex-wrap items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-800 shrink-0" />
              <span>
                <strong>{selectedFarm.name}</strong> ({selectedFarm.district}, {selectedFarm.state}) ·{' '}
                {selectedFarm.cultivatedAreaAcres} Acres · Water Tank: {selectedFarm.reservoirLevelPct}% full
              </span>
            </p>
          </div>

          {/* Sub-links for My Farm tasks */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('farms')}
              className="px-4 py-2.5 text-xs sm:text-sm font-bold text-stone-800 bg-[#FAF9F5] hover:bg-stone-100 border border-stone-300 rounded-xl transition-colors"
            >
              Add / Manage Fields
            </button>
            <button
              type="button"
              onClick={() => setActiveView('farmtwin')}
              className="px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-emerald-900 hover:bg-emerald-800 rounded-xl flex items-center gap-2 transition-colors"
            >
              <Layers className="w-4 h-4" />
              <span>{t(language, 'qaView3d')}</span>
            </button>
          </div>
        </div>
      </section>

      {/* 4 Main Farm Status Areas: Water, Crops, Weather, Equipment (Section 5) */}
      <section aria-label="Main Farm Status">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. WATER STATUS */}
          <div
            onClick={() => setActiveView('irrigation')}
            className="bg-white rounded-2xl border border-stone-200 p-5 hover:border-emerald-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-stone-700 flex items-center gap-2">
                  <Droplets className="w-5 h-5 text-emerald-800" />
                  <span>{t(language, 'statusWaterTitle')}</span>
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1 ${getToneBadgeClasses(
                    farmerStatus.water.tone
                  )}`}
                >
                  {farmerStatus.water.tone === 'good' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {farmerStatus.water.state === 'Good'
                      ? t(language, 'statusWaterGood')
                      : farmerStatus.water.state === 'Needs Water'
                      ? t(language, 'statusWaterNeeds')
                      : t(language, 'statusWaterTooMuch')}
                  </span>
                </span>
              </div>
              <div className="text-base font-bold text-stone-900 mt-3">
                {farmerStatus.water.headline}
              </div>
              <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">
                {farmerStatus.water.detail}
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-stone-100 text-xs font-bold text-emerald-900 flex items-center gap-1">
              <span>Open Water & Irrigation</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* 2. CROPS STATUS */}
          <div
            onClick={() => setActiveView('crop-health')}
            className="bg-white rounded-2xl border border-stone-200 p-5 hover:border-emerald-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-stone-700 flex items-center gap-2">
                  <Sprout className="w-5 h-5 text-emerald-800" />
                  <span>{t(language, 'statusCropsTitle')}</span>
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1 ${getToneBadgeClasses(
                    farmerStatus.crops.tone
                  )}`}
                >
                  {farmerStatus.crops.tone === 'good' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {farmerStatus.crops.state === 'Healthy'
                      ? t(language, 'statusCropsHealthy')
                      : farmerStatus.crops.state === 'Needs Attention'
                      ? t(language, 'statusCropsAttention')
                      : t(language, 'statusCropsProblem')}
                  </span>
                </span>
              </div>
              <div className="text-base font-bold text-stone-900 mt-3">
                {farmerStatus.crops.headline}
              </div>
              <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">
                {farmerStatus.crops.detail}
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-stone-100 text-xs font-bold text-emerald-900 flex items-center gap-1">
              <span>Check Crop Health</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* 3. WEATHER STATUS */}
          <div
            onClick={() => setActiveView('weather')}
            className="bg-white rounded-2xl border border-stone-200 p-5 hover:border-emerald-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-stone-700 flex items-center gap-2">
                  <CloudSun className="w-5 h-5 text-amber-700" />
                  <span>{t(language, 'statusWeatherTitle')}</span>
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1 ${getToneBadgeClasses(
                    farmerStatus.weather.tone
                  )}`}
                >
                  {farmerStatus.weather.tone === 'good' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {farmerStatus.weather.state === 'Good Conditions'
                      ? t(language, 'statusWeatherGood')
                      : farmerStatus.weather.state === 'Rain Expected'
                      ? t(language, 'statusWeatherRain')
                      : t(language, 'statusWeatherWarning')}
                  </span>
                </span>
              </div>
              <div className="text-base font-bold text-stone-900 mt-3">
                {farmerStatus.weather.headline}
              </div>
              <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">
                {farmerStatus.weather.detail}
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-stone-100 text-xs font-bold text-emerald-900 flex items-center gap-1">
              <span>View 7-Day Weather</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* 4. EQUIPMENT STATUS */}
          <div
            onClick={() => setActiveView(experienceMode === 'farmer' ? 'irrigation' : 'devices')}
            className="bg-white rounded-2xl border border-stone-200 p-5 hover:border-emerald-700 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-stone-700 flex items-center gap-2">
                  <Cpu className="w-5 h-5 text-emerald-800" />
                  <span>{t(language, 'statusEquipmentTitle')}</span>
                </span>
                <span
                  className={`px-2.5 py-1 rounded-full text-xs font-bold border flex items-center gap-1 ${getToneBadgeClasses(
                    farmerStatus.equipment.tone
                  )}`}
                >
                  {farmerStatus.equipment.tone === 'good' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {farmerStatus.equipment.state === 'Working'
                      ? t(language, 'statusEquipmentWorking')
                      : farmerStatus.equipment.state === 'Switched Off'
                      ? t(language, 'statusEquipmentOff')
                      : t(language, 'statusEquipmentDisconnected')}
                  </span>
                </span>
              </div>
              <div className="text-base font-bold text-stone-900 mt-3">
                {farmerStatus.equipment.headline}
              </div>
              <p className="text-xs sm:text-sm text-stone-600 mt-1 leading-relaxed">
                {farmerStatus.equipment.detail}
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-stone-100 text-xs font-bold text-emerald-900 flex items-center gap-1">
              <span>Check Pumps & Sensors</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>
        </div>
      </section>

      {/* Large, Obvious Quick Actions Bar (Section 5) */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5">
        <h2 className="text-base font-bold text-stone-900 mb-3">
          {t(language, 'quickActionsTitle')}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <button
            type="button"
            onClick={() => setActiveView('irrigation')}
            className="p-4 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white text-left transition-colors flex flex-col justify-between gap-2"
          >
            <Droplets className="w-6 h-6 text-emerald-200" />
            <div>
              <div className="text-sm font-bold">{t(language, 'qaWaterField')}</div>
              <div className="text-xs text-emerald-100 mt-0.5">Start or stop watering</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('crop-health')}
            className="p-4 rounded-xl bg-[#FAF9F5] hover:bg-emerald-50 border border-stone-300 text-stone-900 text-left transition-colors flex flex-col justify-between gap-2"
          >
            <FlaskConical className="w-6 h-6 text-emerald-800" />
            <div>
              <div className="text-sm font-bold">{t(language, 'qaCheckCrop')}</div>
              <div className="text-xs text-stone-600 mt-0.5">Upload a leaf photo</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('assistant')}
            className="p-4 rounded-xl bg-[#FAF9F5] hover:bg-emerald-50 border border-stone-300 text-stone-900 text-left transition-colors flex flex-col justify-between gap-2"
          >
            <Bot className="w-6 h-6 text-emerald-800" />
            <div>
              <div className="text-sm font-bold">{t(language, 'qaAskAi')}</div>
              <div className="text-xs text-stone-600 mt-0.5">Ask by voice or text</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('farmtwin')}
            className="p-4 rounded-xl bg-[#FAF9F5] hover:bg-emerald-50 border border-stone-300 text-stone-900 text-left transition-colors flex flex-col justify-between gap-2"
          >
            <Layers className="w-6 h-6 text-emerald-800" />
            <div>
              <div className="text-sm font-bold">{t(language, 'qaView3d')}</div>
              <div className="text-xs text-stone-600 mt-0.5">Interactive 3D map</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('weather')}
            className="p-4 rounded-xl bg-[#FAF9F5] hover:bg-emerald-50 border border-stone-300 text-stone-900 text-left transition-colors flex flex-col justify-between gap-2 col-span-2 sm:col-span-1"
          >
            <CloudSun className="w-6 h-6 text-amber-700" />
            <div>
              <div className="text-sm font-bold">{t(language, 'qaCheckWeather')}</div>
              <div className="text-xs text-stone-600 mt-0.5">Rain & spray forecast</div>
            </div>
          </button>
        </div>
      </section>

      {/* Today's Farm Advice ("Today's Suggestion") — 5-Part Structured Explanation (Section 5) */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-stone-900">
              {t(language, 'todaysSuggestion')}
            </h2>
            <p className="text-xs sm:text-sm text-stone-600">
              Clear explanations of what is happening on your farm today and what to do next.
            </p>
          </div>
          <span className="text-xs font-semibold text-stone-500">
            Verified Observations vs. AI Advisory Clearly Separated
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {todaysSuggestions.map((sug) => {
            const isVerified = sug.sourceKind === 'verified-observation';
            return (
              <div
                key={sug.id}
                className={`p-5 rounded-xl border flex flex-col justify-between gap-4 ${
                  isVerified
                    ? 'bg-emerald-50/40 border-emerald-200'
                    : 'bg-amber-50/40 border-amber-200'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-bold ${
                        isVerified
                          ? 'bg-emerald-100 text-emerald-950'
                          : 'bg-amber-100 text-amber-950'
                      }`}
                    >
                      {isVerified ? (
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>
                        {isVerified
                          ? t(language, 'verifiedObservation')
                          : t(language, 'aiSuggestionBadge')}
                      </span>
                    </span>
                  </div>

                  <h3 className="text-base font-bold text-stone-900">{sug.title}</h3>

                  {/* 5-Part Structured Explanation required by Section 5 */}
                  <div className="space-y-2 text-xs sm:text-sm text-stone-800 bg-white/90 p-3.5 rounded-xl border border-stone-200/80">
                    <div>
                      <strong className="text-stone-900">1. {t(language, 'whatDetected')}:</strong>{' '}
                      {sug.whatDetected}
                    </div>
                    <div>
                      <strong className="text-stone-900">2. {t(language, 'whyItMatters')}:</strong>{' '}
                      {sug.whyItMatters}
                    </div>
                    <div className="text-emerald-950 font-semibold">
                      <strong>3. {t(language, 'whatToDo')}:</strong> {sug.whatFarmerShouldDo}
                    </div>
                    <div className="text-xs text-stone-600 pt-1 border-t border-stone-100">
                      <strong>4. {t(language, 'supportingInfo')}:</strong> {sug.supportingData}
                    </div>
                    <div className="text-xs text-stone-600">
                      <strong>5. {t(language, 'confidenceLabel')}:</strong> {sug.confidenceLabel}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (sug.targetFieldId) setSelectedFieldId(sug.targetFieldId);
                      setActiveView(sug.targetView);
                    }}
                    className="px-4 py-2.5 rounded-xl bg-emerald-900 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 transition-colors"
                  >
                    <span>{sug.actionLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Split: Synchronized 3D Farm Map + Simple Field Overview & Watering Controls */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-stone-200 p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                {experienceMode === 'farmer'
                  ? 'View My Farm in 3D (Interactive Farm Map)'
                  : 'Real-Time 3D FarmTwin & Bidirectional Zone Control'}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                Tap any field on the map or select a field on the right to check its crop and water condition.
              </p>
            </div>
          </div>

          <FarmTwin3DCanvas
            fields={farmFields}
            selectedFieldId={selectedField.id}
            onSelectField={setSelectedFieldId}
            heightClass="h-[460px]"
          />
        </div>

        {/* Right Column: My Fields & Simple Watering Controls */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-stone-900">My Fields ({farmFields.length})</h2>
            <button
              type="button"
              onClick={() => setActiveView('irrigation')}
              className="text-xs font-bold text-emerald-900 hover:underline"
            >
              Watering Page
            </button>
          </div>

          <div className="space-y-3">
            {farmFields.map((field) => {
              const isSelected = field.id === selectedField.id;
              const isLowMoisture = field.soilMoistureVwcPct < field.moistureThresholdLowPct;
              return (
                <div
                  key={field.id}
                  onClick={() => setSelectedFieldId(field.id)}
                  className={`p-4 rounded-xl border-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50/70 border-emerald-700'
                      : 'bg-[#FAF9F5] border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-stone-900">{field.name}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                        isLowMoisture
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-emerald-100 text-emerald-900'
                      }`}
                    >
                      {isLowMoisture ? 'Needs Water' : 'Water Good'}
                    </span>
                  </div>
                  <div className="text-xs text-stone-700 mt-1">
                    <strong>Crop:</strong> {field.cropType} ({field.sizeAcres} Acres)
                  </div>
                  <div className="text-xs text-stone-600 mt-0.5">
                    <strong>Stage:</strong> {field.growthStage}
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-stone-200/80 flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-stone-800">
                      Water in Soil: <strong>{field.soilMoistureVwcPct}%</strong>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFieldId(field.id);
                        setActiveView('irrigation');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                        field.pumpActive
                          ? 'bg-amber-700 hover:bg-amber-800 text-white'
                          : 'bg-emerald-900 hover:bg-emerald-800 text-white'
                      }`}
                    >
                      {field.pumpActive ? (
                        <>
                          <Square className="w-3 h-3" />
                          <span>{t(language, 'stopWatering')}</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3 h-3" />
                          <span>{t(language, 'startWatering')}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Advanced Mode Extra Telemetry Row (Only shown when Advanced Mode is active, keeping Farmer Mode calm and uncluttered) */}
      {experienceMode === 'advanced' && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-2">
          <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-stone-900">
                  Advanced Telemetry: 24h Soil Moisture & Temp ({selectedField.zoneCode})
                </h3>
                <p className="text-xs text-stone-500">
                  Simulated 24h sensor measurements (% VWC & °C)
                </p>
              </div>
              <span className="text-xs font-mono text-stone-500">
                Updated: {selectedField.lastUpdated}
              </span>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={currentFieldHistory}
                  margin={{ top: 5, right: 10, left: -15, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                  <XAxis dataKey="timestamp" tick={{ fontSize: 11 }} stroke="#78716C" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#78716C" />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="soilMoistureVwcPct"
                    name="Soil Water (%)"
                    stroke="#047857"
                    fill="#10B981"
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="temperatureC"
                    name="Temp (°C)"
                    stroke="#B45309"
                    fill="#F59E0B"
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-stone-900">
                  Farm Money & Today's Crop Prices Snapshot (Demo)
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveView('finance')}
                  className="text-xs font-bold text-emerald-900 hover:underline"
                >
                  Open Money & Market
                </button>
              </div>

              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="p-3 rounded-xl bg-[#FAF9F5] border border-stone-200">
                  <div className="text-xs text-stone-500">Money Spent</div>
                  <div className="text-base font-bold font-mono text-stone-900 mt-1">
                    {formatIndianCurrency(financeSummary.totalActualExpensesInr)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF9F5] border border-stone-200">
                  <div className="text-xs text-stone-500">Money Earned</div>
                  <div className="text-base font-bold font-mono text-emerald-900 mt-1">
                    {formatIndianCurrency(financeSummary.recordedIncomeInr)}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF9F5] border border-stone-200">
                  <div className="text-xs text-stone-500">Unread Alerts</div>
                  <div className="text-base font-bold font-mono text-amber-800 mt-1">
                    {unreadAlerts.length}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {marketRecords.slice(0, 3).map((m) => (
                  <div
                    key={m.id}
                    className="p-2.5 rounded-lg bg-[#FAF9F5] border border-stone-200 flex items-center justify-between text-xs"
                  >
                    <span>
                      <strong>{m.crop}</strong> · {m.mandiName}
                    </span>
                    <span className="font-mono font-bold text-emerald-900">
                      ₹{m.modalPriceInr.toLocaleString('en-IN')}/qtl
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
