import React, { useState } from 'react';
import { useAgriVerse } from '../context/AgriVerseContext';
import { calculateBreakEvenPrice } from '../utils/farmLogic';
import { MarketplaceListing } from '../types/agriverse';
import { getTranslation, formatIndianRupee } from '../utils/i18n';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  CloudSun,
  CloudRain,
  Droplets,
  Wind,
  Sprout,
  Sun,
  TrendingUp,
  Store,
  Search,
  Calculator,
  Plus,
  MessageSquare,
  Wallet,
  CheckCircle2,
} from 'lucide-react';

const SIMULATED_7DAY_FORECAST = [
  { day: 'Thu Oct 29', tempMaxC: 30.2, tempMinC: 20.4, humidityPct: 58, rainProbPct: 15, rainMm: 0.0, windKmh: 11, condition: 'Partly Cloudy · Warm' },
  { day: 'Fri Oct 30', tempMaxC: 29.1, tempMinC: 20.8, humidityPct: 68, rainProbPct: 40, rainMm: 5.5, windKmh: 14, condition: 'Light Evening Showers' },
  { day: 'Sat Oct 31', tempMaxC: 28.4, tempMinC: 19.9, humidityPct: 72, rainProbPct: 55, rainMm: 8.2, windKmh: 16, condition: 'Scattered Rain' },
  { day: 'Sun Nov 01', tempMaxC: 29.5, tempMinC: 19.5, humidityPct: 64, rainProbPct: 20, rainMm: 1.0, windKmh: 10, condition: 'Mostly Sunny' },
  { day: 'Mon Nov 02', tempMaxC: 30.8, tempMinC: 20.1, humidityPct: 55, rainProbPct: 10, rainMm: 0.0, windKmh: 9, condition: 'Clear Sky' },
  { day: 'Tue Nov 03', tempMaxC: 31.0, tempMinC: 20.3, humidityPct: 53, rainProbPct: 10, rainMm: 0.0, windKmh: 11, condition: 'Clear & Warm' },
  { day: 'Wed Nov 04', tempMaxC: 30.4, tempMinC: 19.8, humidityPct: 57, rainProbPct: 15, rainMm: 0.0, windKmh: 10, condition: 'Ideal Harvest Weather' },
];

export const WeatherMarketAndMarketplaceView: React.FC = () => {
  const {
    activeView,
    setActiveView,
    selectedFarm,
    selectedField,
    marketRecords,
    marketplaceListings,
    buyerInquiries,
    addMarketplaceListing,
    addBuyerInquiry,
    experienceMode,
    language,
  } = useAgriVerse();

  const t = getTranslation(language);
  const isFarmerMode = experienceMode === 'farmer';

  // MarketMind Filters & Break-Even Calculator State
  const [marketSearch, setMarketSearch] = useState('');
  const [selectedCropFilter, setSelectedCropFilter] = useState('All');
  const [calcArea, setCalcArea] = useState<number>(selectedField.sizeAcres || 5.5);
  const [calcCostPerAcre, setCalcCostPerAcre] = useState<number>(38000);
  const [calcYieldPerAcre, setCalcYieldPerAcre] = useState<number>(95);
  const [calcTransportPerQtl, setCalcTransportPerQtl] = useState<number>(130);

  // Marketplace Filters & Listing Creation State
  const [listingSearch, setListingSearch] = useState('');
  const [newCropName, setNewCropName] = useState('');
  const [newVariety, setNewVariety] = useState('');
  const [newQty, setNewQty] = useState('');
  const [newUnit, setNewUnit] = useState<MarketplaceListing['unit']>('Quintals');
  const [newGrade, setNewGrade] = useState<MarketplaceListing['qualityGrade']>('Grade A - Standard');
  const [newPrice, setNewPrice] = useState('');
  const [newAvailDate, setNewAvailDate] = useState('2026-11-12');
  const [listingFormError, setListingFormError] = useState('');
  const [listingFormSuccess, setListingFormSuccess] = useState('');

  // Buyer Inquiry Modal State
  const [activeInquiryListing, setActiveInquiryListing] = useState<MarketplaceListing | null>(null);
  const [buyerNameInput, setBuyerNameInput] = useState('');
  const [buyerOrgInput, setBuyerOrgInput] = useState('');
  const [buyerOfferPrice, setBuyerOfferPrice] = useState('');
  const [buyerReqQty, setBuyerReqQty] = useState('');
  const [buyerMessage, setBuyerMessage] = useState('');
  const [inquiryError, setInquiryError] = useState('');

  const breakEvenResult = calculateBreakEvenPrice({
    areaAcres: calcArea,
    costPerAcreInr: calcCostPerAcre,
    expectedYieldQuintalsPerAcre: calcYieldPerAcre,
    transportAndMandiFeePerQuintalInr: calcTransportPerQtl,
  });

  const filteredMarkets = marketRecords.filter((m) => {
    const matchesCrop = selectedCropFilter === 'All' || m.crop === selectedCropFilter;
    const q = marketSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      m.crop.toLowerCase().includes(q) ||
      m.mandiName.toLowerCase().includes(q) ||
      m.district.toLowerCase().includes(q);
    return matchesCrop && matchesSearch;
  });

  const filteredListings = marketplaceListings.filter((l) => {
    const q = listingSearch.trim().toLowerCase();
    return (
      !q ||
      l.cropName.toLowerCase().includes(q) ||
      l.location.toLowerCase().includes(q) ||
      l.qualityGrade.toLowerCase().includes(q)
    );
  });

  const handleCreateListingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setListingFormError('');
    setListingFormSuccess('');
    const qtyNum = parseFloat(newQty);
    const priceNum = parseFloat(newPrice);

    if (!newCropName.trim()) {
      setListingFormError('Produce / crop name is required.');
      return;
    }
    if (Number.isNaN(qtyNum) || qtyNum <= 0) {
      setListingFormError('Enter a valid quantity greater than 0.');
      return;
    }
    if (Number.isNaN(priceNum) || priceNum <= 0) {
      setListingFormError('Enter a valid asking price in INR.');
      return;
    }

    addMarketplaceListing({
      farmerName: `Ramesh Gowda (${selectedFarm.name})`,
      farmId: selectedFarm.id,
      cropName: newCropName.trim(),
      variety: newVariety.trim() || 'Standard Graded',
      quantity: qtyNum,
      unit: newUnit,
      qualityGrade: newGrade,
      availableFromDate: newAvailDate,
      askingPriceInr: priceNum,
      location: `${selectedFarm.district}, ${selectedFarm.state}`,
    });

    setNewCropName('');
    setNewVariety('');
    setNewQty('');
    setNewPrice('');
    setListingFormSuccess(`Published crop sale listing for ${qtyNum} ${newUnit} of ${newCropName.trim()}.`);
  };

  const handleSendBuyerInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    setInquiryError('');
    if (!activeInquiryListing) return;

    const offerNum = parseFloat(buyerOfferPrice);
    const reqQtyNum = parseFloat(buyerReqQty);
    if (!buyerNameInput.trim() || !buyerOrgInput.trim()) {
      setInquiryError('Buyer name and organization are required.');
      return;
    }
    if (Number.isNaN(offerNum) || offerNum <= 0 || Number.isNaN(reqQtyNum) || reqQtyNum <= 0) {
      setInquiryError('Enter valid offered price and quantity.');
      return;
    }

    addBuyerInquiry({
      listingId: activeInquiryListing.id,
      cropName: activeInquiryListing.cropName,
      buyerName: buyerNameInput.trim(),
      buyerOrganization: buyerOrgInput.trim(),
      offeredPriceInr: offerNum,
      requestedQuantity: reqQtyNum,
      message: buyerMessage.trim() || 'Interested in farm-gate procurement.',
    });

    setActiveInquiryListing(null);
    setBuyerNameInput('');
    setBuyerOrgInput('');
    setBuyerOfferPrice('');
    setBuyerReqQty('');
    setBuyerMessage('');
  };

  return (
    <div className="space-y-6">
      {/* Top Sub-Navigation Banner */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="text-xs font-mono text-emerald-800 uppercase">
            {activeView === 'weather'
              ? isFarmerMode
                ? 'Simple Farm Weather Advice'
                : 'WeatherShield Microclimate & Risk Engine'
              : isFarmerMode
              ? 'Money & Market — Crop Prices & Direct Selling'
              : 'MarketMind APMC Mandi & Buyer Commerce'}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 mt-0.5">
            {activeView === 'weather' &&
              (isFarmerMode ? `${t.navWeather} — Plain-Language Farm Forecast` : 'WeatherShield: Microclimate & Crop-Risk Dashboard')}
            {activeView === 'market' &&
              (isFarmerMode ? "Today's Crop Prices (Mandi Rates)" : 'MarketMind: APMC Mandi Intelligence & Break-Even Calculator')}
            {activeView === 'marketplace' &&
              (isFarmerMode ? 'Sell My Crop Directly to Buyers' : 'Farmer-to-Buyer Direct Marketplace')}
          </h1>
        </div>

        {/* Contextual Switcher */}
        {activeView === 'weather' ? (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveView('irrigation')}
              className="px-3.5 py-2 text-xs font-bold rounded-xl bg-emerald-900 text-white hover:bg-emerald-800 transition-colors"
            >
              Go to Water & Irrigation
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-stone-100 rounded-xl self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveView('finance')}
              className="px-3.5 py-2 text-xs font-bold rounded-lg transition-colors text-stone-700 hover:text-stone-900 flex items-center gap-1.5"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>{isFarmerMode ? "My Farm's Money" : 'FarmFinance'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('market')}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'market' ? 'bg-emerald-900 text-white shadow-sm' : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              {isFarmerMode ? "Today's Crop Prices" : 'MarketMind'}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('marketplace')}
              className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'marketplace' ? 'bg-emerald-900 text-white shadow-sm' : 'text-stone-700 hover:text-stone-900'
              }`}
            >
              {isFarmerMode ? 'Sell My Crop' : 'Buyer Marketplace'}
            </button>
          </div>
        )}
      </div>

      {/* VIEW 1: WEATHER (SECTION 10 — 5 SIMPLE FARMER QUESTIONS + 7-DAY FORECAST) */}
      {activeView === 'weather' && (
        <div className="space-y-6">
          <div className="bg-amber-50/90 border border-amber-200 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-950">
            <div className="flex items-center gap-2">
              <CloudSun className="w-4 h-4 text-amber-700 shrink-0" />
              <span>
                <strong>Weather Data Source:</strong> Simulated Demo Forecast for {selectedFarm.district}, {selectedFarm.state} (Updated: 29 Oct 2026, 06:30 AM).
              </span>
            </div>
            <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 self-start sm:self-auto">
              DEMO WEATHER SAMPLE
            </span>
          </div>

          {/* 5 Simple Questions Farmers Care About */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
            <h2 className="text-base font-bold text-stone-900 mb-1">
              {t.weatherTitle}: 5 Key Questions Answered Simply
            </h2>
            <p className="text-xs text-stone-600 mb-4">
              Plain-language answers to help you decide whether to water, spray, or harvest today.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5">
              {/* Q1: Is it going to rain? */}
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-amber-900">1. Rain Check</span>
                    <CloudRain className="w-4 h-4 text-amber-700" />
                  </div>
                  <div className="text-sm font-bold text-stone-900 mt-1.5">{t.weatherRainQ}</div>
                  <div className="mt-2 inline-block px-2 py-0.5 rounded text-xs font-bold bg-amber-200/80 text-amber-950">
                    Yes — Light Showers Tomorrow
                  </div>
                  <p className="text-xs text-stone-700 mt-2 leading-relaxed">
                    Today is mostly dry (15% chance), but <strong>tomorrow evening has a 40% chance of light rain (~5.5 mm)</strong> and Saturday has 55% (~8.2 mm).
                  </p>
                </div>
              </div>

              {/* Q2: Should I water my crops? */}
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-emerald-900">2. Watering Advice</span>
                    <Droplets className="w-4 h-4 text-emerald-700" />
                  </div>
                  <div className="text-sm font-bold text-stone-900 mt-1.5">{t.weatherWaterQ}</div>
                  <div className="mt-2 inline-block px-2 py-0.5 rounded text-xs font-bold bg-emerald-200/80 text-emerald-950">
                    Short Watering Only
                  </div>
                  <p className="text-xs text-stone-700 mt-2 leading-relaxed">
                    <strong>Water dry fields (like North Plot Tomato) for 25–30 minutes today.</strong> Avoid heavy watering so the soil does not get waterlogged when rain arrives tomorrow.
                  </p>
                </div>
              </div>

              {/* Q3: Is there a strong wind warning? */}
              <div className="p-4 rounded-xl bg-[#FAF9F5] border border-stone-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-stone-600">3. Wind Safety</span>
                    <Wind className="w-4 h-4 text-emerald-700" />
                  </div>
                  <div className="text-sm font-bold text-stone-900 mt-1.5">{t.weatherWindQ}</div>
                  <div className="mt-2 inline-block px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-900">
                    No — Calm Breeze (11 km/h)
                  </div>
                  <p className="text-xs text-stone-700 mt-2 leading-relaxed">
                    Wind speed is gentle at <strong>11 to 16 km/h</strong>. There is no danger to greenhouse polyfilm, banana/trellis stakes, or tall crops.
                  </p>
                </div>
              </div>

              {/* Q4: Is the weather suitable for spraying? */}
              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-amber-900">4. Spraying Check</span>
                    <Sprout className="w-4 h-4 text-amber-700" />
                  </div>
                  <div className="text-sm font-bold text-stone-900 mt-1.5">{t.weatherSprayQ}</div>
                  <div className="mt-2 inline-block px-2 py-0.5 rounded text-xs font-bold bg-amber-200/80 text-amber-950">
                    Spray Today Morning Only
                  </div>
                  <p className="text-xs text-stone-700 mt-2 leading-relaxed">
                    Today morning is calm and dry for leaf spraying. <strong>Avoid spraying tomorrow afternoon or Saturday</strong> because evening rain may wash off the spray.
                  </p>
                </div>
              </div>

              {/* Q5: Is there a heat warning? */}
              <div className="p-4 rounded-xl bg-[#FAF9F5] border border-stone-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase text-stone-600">5. Heat Check</span>
                    <Sun className="w-4 h-4 text-emerald-700" />
                  </div>
                  <div className="text-sm font-bold text-stone-900 mt-1.5">{t.weatherHeatQ}</div>
                  <div className="mt-2 inline-block px-2 py-0.5 rounded text-xs font-bold bg-emerald-100 text-emerald-900">
                    No Heat Warning (30.2°C)
                  </div>
                  <p className="text-xs text-stone-700 mt-2 leading-relaxed">
                    Daytime temperatures stay between <strong>28.4°C and 31.0°C</strong>. Comfortable conditions for flowering crops and field workers.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
              <h2 className="text-base font-bold text-stone-900 mb-3">
                7-Day Simple Weather & Rain Forecast
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-500">
                      <th className="py-2.5 px-2">Day</th>
                      <th className="py-2.5 px-2">Weather</th>
                      <th className="py-2.5 px-2 text-right">Day / Night Temp</th>
                      <th className="py-2.5 px-2 text-right">Wind</th>
                      <th className="py-2.5 px-2 text-right">Rain Chance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {SIMULATED_7DAY_FORECAST.map((d) => (
                      <tr key={d.day} className="hover:bg-stone-50">
                        <td className="py-2.5 px-2 font-semibold text-stone-900">{d.day}</td>
                        <td className="py-2.5 px-2 text-stone-700">{d.condition}</td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                          {d.tempMaxC}°C / {d.tempMinC}°C
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-stone-600">
                          {d.windKmh} km/h
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-emerald-900 font-bold">
                          {d.rainProbPct}% ({d.rainMm} mm)
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-sm">
              <h2 className="text-base font-bold text-stone-900">
                Field-by-Field Weather Advice
              </h2>
              <div className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200">
                  <div className="font-bold text-stone-900">
                    Zone A: North Plot — Tomato (Flowering Stage)
                  </div>
                  <p className="text-stone-700 mt-1 leading-relaxed">
                    Because light evening rain is expected tomorrow (40% chance), run a shorter 25-minute morning watering today to relieve dry soil (24.5%) without over-wetting the roots.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200">
                  <div className="font-bold text-stone-900">
                    Zone B: East Terrace — Ragi (Grain Filling Stage)
                  </div>
                  <p className="text-stone-700 mt-1 leading-relaxed">
                    Soil already has good moisture (38.2%). Skip Saturday watering if Friday evening rain exceeds 5 mm.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <div className="font-bold text-emerald-950">
                    Best Days for Spraying & Harvesting
                  </div>
                  <p className="text-stone-700 mt-1 leading-relaxed">
                    Avoid leaf sprays on Friday afternoon and Saturday. Clear, dry weather returns from Monday Nov 2 to Wednesday Nov 4.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: TODAY'S CROP PRICES (MARKETMIND — SECTION 10) */}
      {activeView === 'market' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-emerald-800" />
                  <span>
                    {isFarmerMode
                      ? "Today's Crop Prices in Nearby Markets (₹ per Quintal)"
                      : 'Regional APMC Mandi Modal Prices (Demo Historical & Illustrative Samples)'}
                  </span>
                </h2>
                <p className="text-xs text-stone-600 mt-0.5">
                  Shows Crop Name, Market Name, Today&apos;s Price in ₹/Quintal, Update Date/Time, and Source Status (clearly labeled as Demo Historical Sample).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    aria-label="Search market records by crop or mandi"
                    placeholder="Search crop or market..."
                    value={marketSearch}
                    onChange={(e) => setMarketSearch(e.target.value)}
                    className="pl-8 pr-3 py-2 text-xs border border-stone-300 rounded-xl"
                  />
                </div>
                <select
                  aria-label="Filter by crop"
                  value={selectedCropFilter}
                  onChange={(e) => setSelectedCropFilter(e.target.value)}
                  className="px-3 py-2 text-xs font-semibold border border-stone-300 rounded-xl bg-[#FAF9F5]"
                >
                  <option value="All">All Crops</option>
                  <option value="Tomato">Tomato</option>
                  <option value="Finger Millet (Ragi)">Finger Millet (Ragi)</option>
                  <option value="Colored Capsicum">Colored Capsicum</option>
                  <option value="Pomegranate">Pomegranate</option>
                  <option value="Paddy (Sona Masoori)">Paddy (Sona Masoori)</option>
                </select>
              </div>
            </div>

            {filteredMarkets.length === 0 ? (
              <div className="py-8 text-center text-xs text-stone-500">
                No market records match your filter. Try clearing the search box.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-stone-500">
                      <th className="py-3 px-3">Crop Name</th>
                      <th className="py-3 px-3">Market Name (Mandi)</th>
                      <th className="py-3 px-3 text-right">Today&apos;s Price (₹ / Quintal)</th>
                      <th className="py-3 px-3 text-right">Min – Max Range</th>
                      <th className="py-3 px-3 text-right">Date & Time of Update</th>
                      <th className="py-3 px-3 text-right">Source of Information</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200">
                    {filteredMarkets.map((m) => (
                      <tr key={m.id} className="hover:bg-stone-50">
                        <td className="py-3 px-3">
                          <div className="font-bold text-stone-900 text-sm">{m.crop}</div>
                          <div className="text-[11px] text-stone-500">{m.variety}</div>
                        </td>
                        <td className="py-3 px-3">
                          <div className="font-semibold text-stone-800">{m.mandiName}</div>
                          <div className="text-[11px] text-stone-500">
                            {m.district}, {m.state}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums font-bold text-base text-emerald-900">
                          {formatIndianRupee(m.modalPriceInr)}/qtl
                        </td>
                        <td className="py-3 px-3 text-right font-mono tabular-nums text-stone-600">
                          {formatIndianRupee(m.minPriceInr)} – {formatIndianRupee(m.maxPriceInr)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-[11px] text-stone-700">
                          29 Oct 2026 · 11:00 AM
                        </td>
                        <td className="py-3 px-3 text-right">
                          <span className="inline-block px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-semibold text-[11px]">
                            Demo Sample (Not Live Feed)
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Break-Even Price Calculator & Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-sm">
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Calculator className="w-4 h-4 text-emerald-800" />
                <span>
                  {isFarmerMode
                    ? 'Minimum Price Needed for Profit (Calculator)'
                    : 'Interactive Break-Even Selling Price Calculator'}
                </span>
              </h2>
              <p className="text-xs text-stone-600">
                Check what price per quintal you must get at the market to cover all your farming and transport costs.
              </p>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label htmlFor="be-area" className="block font-medium text-stone-700">
                    Land Area (Acres)
                  </label>
                  <input
                    id="be-area"
                    type="number"
                    step="0.5"
                    value={calcArea}
                    onChange={(e) => setCalcArea(parseFloat(e.target.value) || 1)}
                    className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="be-cost" className="block font-medium text-stone-700">
                    Farming Cost per Acre (₹)
                  </label>
                  <input
                    id="be-cost"
                    type="number"
                    step="1000"
                    value={calcCostPerAcre}
                    onChange={(e) => setCalcCostPerAcre(parseFloat(e.target.value) || 0)}
                    className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="be-yield" className="block font-medium text-stone-700">
                    Expected Harvest (Quintals/Acre)
                  </label>
                  <input
                    id="be-yield"
                    type="number"
                    value={calcYieldPerAcre}
                    onChange={(e) => setCalcYieldPerAcre(parseFloat(e.target.value) || 1)}
                    className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="be-transport" className="block font-medium text-stone-700">
                    Transport & Market Fee (₹/Qtl)
                  </label>
                  <input
                    id="be-transport"
                    type="number"
                    value={calcTransportPerQtl}
                    onChange={(e) => setCalcTransportPerQtl(parseFloat(e.target.value) || 0)}
                    className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg font-mono"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#FAF9F5] border border-stone-200 grid grid-cols-3 gap-3 text-xs font-mono tabular-nums">
                <div>
                  <div className="text-stone-500">Total Cost</div>
                  <div className="text-sm font-bold text-stone-900 mt-0.5">
                    {formatIndianRupee(breakEvenResult.totalCostInr)}
                  </div>
                </div>
                <div>
                  <div className="text-stone-500">Total Harvest</div>
                  <div className="text-sm font-bold text-stone-900 mt-0.5">
                    {breakEvenResult.totalYieldQuintals} Qtl
                  </div>
                </div>
                <div>
                  <div className="text-stone-500">Minimum Safe Price</div>
                  <div className="text-base font-bold text-emerald-900 mt-0.5">
                    {formatIndianRupee(breakEvenResult.breakEvenPerQuintalInr)}/Qtl
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
              <h3 className="text-sm font-bold text-stone-900 mb-3">
                Price Comparison Across Markets (₹ / Quintal)
              </h3>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={filteredMarkets}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                    <XAxis dataKey="mandiName" tick={{ fontSize: 10 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="modalPriceInr" name="Today's Price (₹/Qtl)" fill="#047857" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: SELL MY CROP (FARMER-TO-BUYER MARKETPLACE) */}
      {activeView === 'marketplace' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Create Produce Listing Form */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-800" />
                <span>Post My Crop for Buyers</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                List your available harvest quantity and expected price so buyers can send you offers directly.
              </p>

              <form onSubmit={handleCreateListingSubmit} className="mt-4 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="lst-crop" className="block font-medium text-stone-700">
                      Crop Name
                    </label>
                    <input
                      id="lst-crop"
                      type="text"
                      placeholder="e.g., Hybrid Tomato"
                      value={newCropName}
                      onChange={(e) => setNewCropName(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="lst-variety" className="block font-medium text-stone-700">
                      Variety
                    </label>
                    <input
                      id="lst-variety"
                      type="text"
                      placeholder="e.g., Arka Rakshak"
                      value={newVariety}
                      onChange={(e) => setNewVariety(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="lst-qty" className="block font-medium text-stone-700">
                      Quantity
                    </label>
                    <input
                      id="lst-qty"
                      type="number"
                      placeholder="e.g., 60"
                      value={newQty}
                      onChange={(e) => setNewQty(e.target.value)}
                      className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg font-mono"
                    />
                  </div>
                  <div>
                    <label htmlFor="lst-unit" className="block font-medium text-stone-700">
                      Unit
                    </label>
                    <select
                      id="lst-unit"
                      value={newUnit}
                      onChange={(e) => setNewUnit(e.target.value as MarketplaceListing['unit'])}
                      className="mt-1 w-full px-2 py-2 border border-stone-300 rounded-lg bg-white"
                    >
                      <option value="Quintals">Quintals</option>
                      <option value="Tonnes">Tonnes</option>
                      <option value="Kg">Kg</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="lst-price" className="block font-medium text-stone-700">
                      Expected ₹/{newUnit}
                    </label>
                    <input
                      id="lst-price"
                      type="number"
                      placeholder="e.g., 1950"
                      value={newPrice}
                      onChange={(e) => setNewPrice(e.target.value)}
                      className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg font-mono"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="lst-grade" className="block font-medium text-stone-700">
                      Quality Grade
                    </label>
                    <select
                      id="lst-grade"
                      value={newGrade}
                      onChange={(e) => setNewGrade(e.target.value as MarketplaceListing['qualityGrade'])}
                      className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg bg-white"
                    >
                      <option value="Grade A - Standard">Grade A - Standard</option>
                      <option value="Grade A - Export">Grade A - Export</option>
                      <option value="Organic Certified">Organic Certified</option>
                      <option value="Grade B - Processing">Grade B - Processing</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="lst-date" className="block font-medium text-stone-700">
                      Available From
                    </label>
                    <input
                      id="lst-date"
                      type="date"
                      value={newAvailDate}
                      onChange={(e) => setNewAvailDate(e.target.value)}
                      className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg font-mono"
                    />
                  </div>
                </div>

                {listingFormError && (
                  <p className="text-xs text-red-600 font-medium" role="alert">
                    {listingFormError}
                  </p>
                )}
                {listingFormSuccess && (
                  <p className="text-xs text-emerald-800 font-medium flex items-center gap-1" role="status">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{listingFormSuccess}</span>
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 bg-emerald-900 hover:bg-emerald-800 text-white font-bold rounded-xl transition-colors"
                >
                  Publish Crop Listing
                </button>
              </form>
            </div>

            {/* Active Produce Listings & Buyer Inquiry Workflow */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <Store className="w-4 h-4 text-emerald-800" />
                  <span>Active Crop Listings ({filteredListings.length})</span>
                </h2>
                <input
                  type="text"
                  aria-label="Filter marketplace listings"
                  placeholder="Search crop or location..."
                  value={listingSearch}
                  onChange={(e) => setListingSearch(e.target.value)}
                  className="px-3 py-1.5 text-xs border border-stone-300 rounded-lg"
                />
              </div>

              <div className="space-y-3">
                {filteredListings.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-stone-200 bg-[#FAF9F5] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="text-xs">
                      <div className="flex items-center gap-2 font-mono text-stone-500">
                        <span>{item.qualityGrade}</span>
                        <span>·</span>
                        <span>Available: {item.availableFromDate}</span>
                        <span>·</span>
                        <span className="font-semibold text-emerald-900">{item.status}</span>
                      </div>
                      <div className="text-sm font-bold text-stone-900 mt-1">
                        {item.cropName} — {item.quantity} {item.unit}
                      </div>
                      <div className="text-stone-600 mt-0.5">
                        Farmer: {item.farmerName} · Location: {item.location}
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-end justify-between gap-2 shrink-0">
                      <div className="text-sm font-bold font-mono tabular-nums text-emerald-950">
                        {formatIndianRupee(item.askingPriceInr)} / {item.unit}
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveInquiryListing(item)}
                        className="px-3 py-1.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Send Buyer Offer ({item.inquiriesCount})</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Recorded Buyer Inquiries */}
              <div className="pt-4 border-t border-stone-200">
                <h3 className="text-xs font-bold text-stone-800 mb-2">
                  Buyer Offers Received ({buyerInquiries.length})
                </h3>
                <div className="space-y-2">
                  {buyerInquiries.map((inq) => (
                    <div key={inq.id} className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-xs">
                      <div className="flex items-center justify-between font-semibold text-stone-900">
                        <span>
                          {inq.buyerName} ({inq.buyerOrganization}) → {inq.cropName}
                        </span>
                        <span className="font-mono text-emerald-900">
                          Offer: {formatIndianRupee(inq.offeredPriceInr)}/Qtl for {inq.requestedQuantity} Qtl
                        </span>
                      </div>
                      <p className="text-stone-600 mt-1">{inq.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Buyer Inquiry Modal */}
          {activeInquiryListing && (
            <div
              role="dialog"
              aria-modal="true"
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            >
              <div className="bg-white rounded-2xl border border-stone-200 max-w-md w-full p-6 space-y-4">
                <div className="text-xs font-mono text-emerald-800">SEND BUYER OFFER</div>
                <h3 className="text-base font-bold text-stone-900">
                  Inquire About {activeInquiryListing.cropName} ({activeInquiryListing.quantity} {activeInquiryListing.unit})
                </h3>
                <form onSubmit={handleSendBuyerInquiry} className="space-y-3 text-xs">
                  <div>
                    <label htmlFor="inq-buyer-name" className="block font-medium text-stone-700">
                      Your Name
                    </label>
                    <input
                      id="inq-buyer-name"
                      type="text"
                      value={buyerNameInput}
                      onChange={(e) => setBuyerNameInput(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label htmlFor="inq-buyer-org" className="block font-medium text-stone-700">
                      Buyer Company / Mandi Trader Name
                    </label>
                    <input
                      id="inq-buyer-org"
                      type="text"
                      value={buyerOrgInput}
                      onChange={(e) => setBuyerOrgInput(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="inq-price" className="block font-medium text-stone-700">
                        Offered Price (₹)
                      </label>
                      <input
                        id="inq-price"
                        type="number"
                        value={buyerOfferPrice}
                        onChange={(e) => setBuyerOfferPrice(e.target.value)}
                        className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="inq-qty" className="block font-medium text-stone-700">
                        Quantity Needed
                      </label>
                      <input
                        id="inq-qty"
                        type="number"
                        value={buyerReqQty}
                        onChange={(e) => setBuyerReqQty(e.target.value)}
                        className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="inq-msg" className="block font-medium text-stone-700">
                      Pickup / Payment Note
                    </label>
                    <input
                      id="inq-msg"
                      type="text"
                      value={buyerMessage}
                      onChange={(e) => setBuyerMessage(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg"
                    />
                  </div>
                  {inquiryError && <p className="text-red-600 font-medium">{inquiryError}</p>}
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setActiveInquiryListing(null)}
                      className="px-4 py-2 bg-stone-100 rounded-lg font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 bg-emerald-900 text-white rounded-lg font-semibold"
                    >
                      Send Offer
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
