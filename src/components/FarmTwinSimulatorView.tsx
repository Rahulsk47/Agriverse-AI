import React, { useState } from 'react';
import { useAgriVerse } from '../context/AgriVerseContext';
import { FarmTwin3DCanvas } from './FarmTwin3DCanvas';
import { compareFarmScenarios } from '../utils/farmLogic';
import { FarmScenario } from '../types/agriverse';
import { getTranslation, formatIndianRupee } from '../utils/i18n';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { Sliders, BookmarkPlus, AlertCircle, CheckCircle2, Droplets } from 'lucide-react';

export const FarmTwinSimulatorView: React.FC = () => {
  const {
    selectedFarm,
    farmFields,
    selectedField,
    setSelectedFieldId,
    scenarios,
    saveScenario,
    setActiveView,
    experienceMode,
    language,
  } = useAgriVerse();

  const t = getTranslation(language);
  const isFarmerMode = experienceMode === 'farmer';

  const baselineScenario = scenarios[0];

  const [proposedName, setProposedName] = useState(
    scenarios[1]?.name || 'Proposed: Sensor-Guided Drip Watering Plan'
  );
  const [proposedCrop, setProposedCrop] = useState(
    scenarios[1]?.cropType || 'Tomato (Arka Rakshak F1)'
  );
  const [proposedArea, setProposedArea] = useState<number>(scenarios[1]?.areaAcres || 5.5);
  const [proposedMethod, setProposedMethod] = useState<FarmScenario['irrigationScheduleType']>(
    scenarios[1]?.irrigationScheduleType || 'automated-sensor'
  );
  const [proposedWaterAvail, setProposedWaterAvail] = useState<number>(
    scenarios[1]?.waterAvailabilityPct || 82
  );
  const [proposedInputCost, setProposedInputCost] = useState<number>(
    scenarios[1]?.seedAndFertilizerCostPerAcre || 22500
  );
  const [proposedLabourCost, setProposedLabourCost] = useState<number>(
    scenarios[1]?.labourAndEnergyCostPerAcre || 14800
  );
  const [proposedYield, setProposedYield] = useState<number>(
    scenarios[1]?.expectedYieldQuintalsPerAcre || 118
  );
  const [proposedPrice, setProposedPrice] = useState<number>(
    scenarios[1]?.expectedMarketPricePerQuintal || 1850
  );
  const [proposedWeather, setProposedWeather] = useState<FarmScenario['weatherAssumption']>(
    scenarios[1]?.weatherAssumption || 'normal-monsoon'
  );
  const [savedNotice, setSavedNotice] = useState('');

  const liveProposedScenario: FarmScenario = {
    id: 'live-proposed',
    farmId: selectedFarm.id,
    name: proposedName,
    cropType: proposedCrop,
    areaAcres: proposedArea,
    irrigationScheduleType: proposedMethod,
    waterAvailabilityPct: proposedWaterAvail,
    seedAndFertilizerCostPerAcre: proposedInputCost,
    labourAndEnergyCostPerAcre: proposedLabourCost,
    expectedYieldQuintalsPerAcre: proposedYield,
    expectedMarketPricePerQuintal: proposedPrice,
    weatherAssumption: proposedWeather,
  };

  const comparison = compareFarmScenarios(baselineScenario, liveProposedScenario);

  const chartData = [
    {
      metric: 'Water Used (1000 L)',
      CurrentPlan: Math.round(comparison.baseline.totalWaterLiters / 1000),
      NewPlan: Math.round(comparison.proposed.totalWaterLiters / 1000),
    },
    {
      metric: 'Total Cost (₹ ’000)',
      CurrentPlan: Math.round(comparison.baseline.totalCostInr / 1000),
      NewPlan: Math.round(comparison.proposed.totalCostInr / 1000),
    },
    {
      metric: 'Sales Income (₹ ’000)',
      CurrentPlan: Math.round(comparison.baseline.grossRevenueInr / 1000),
      NewPlan: Math.round(comparison.proposed.grossRevenueInr / 1000),
    },
    {
      metric: 'Expected Profit (₹ ’000)',
      CurrentPlan: Math.round(comparison.baseline.netProfitInr / 1000),
      NewPlan: Math.round(comparison.proposed.netProfitInr / 1000),
    },
  ];

  const handleSaveScenario = () => {
    saveScenario({
      farmId: selectedFarm.id,
      name: proposedName.trim() || 'Custom Crop & Water Plan',
      cropType: proposedCrop,
      areaAcres: proposedArea,
      irrigationScheduleType: proposedMethod,
      waterAvailabilityPct: proposedWaterAvail,
      seedAndFertilizerCostPerAcre: proposedInputCost,
      labourAndEnergyCostPerAcre: proposedLabourCost,
      expectedYieldQuintalsPerAcre: proposedYield,
      expectedMarketPricePerQuintal: proposedPrice,
      weatherAssumption: proposedWeather,
    });
    setSavedNotice(`Saved plan "${proposedName}" to your farm plans.`);
  };

  const loadExistingScenario = (s: FarmScenario) => {
    setProposedName(s.name);
    setProposedCrop(s.cropType);
    setProposedArea(s.areaAcres);
    setProposedMethod(s.irrigationScheduleType);
    setProposedWaterAvail(s.waterAvailabilityPct);
    setProposedInputCost(s.seedAndFertilizerCostPerAcre);
    setProposedLabourCost(s.labourAndEnergyCostPerAcre);
    setProposedYield(s.expectedYieldQuintalsPerAcre);
    setProposedPrice(s.expectedMarketPricePerQuintal);
    setProposedWeather(s.weatherAssumption);
    setSavedNotice(`Loaded plan "${s.name}" for comparison.`);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="text-xs font-mono text-emerald-800 uppercase">
            {isFarmerMode ? '3D Farm View & Crop Plan Comparison' : 'FARMTWIN 3D SPATIAL ENGINE & WHAT-IF SCENARIO SIMULATOR'}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 mt-0.5">
            {isFarmerMode
              ? `${t.qaView3D} & Compare Crop Plans`
              : 'Digital Twin Visualizer & Agronomic Scenario Comparison'}
          </h1>
          <p className="text-xs text-stone-600 mt-1">
            {isFarmerMode
              ? 'Tap any field in the 3D or 2D map above to inspect its crop and water level, or compare two farming plans below.'
              : 'Inspect 3D NDVI spectral and soil moisture layers above, then compare baseline vs. proposed crop, water, and cost assumptions below.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveView('irrigation')}
            className="px-3.5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-bold rounded-xl flex items-center gap-1.5"
          >
            <Droplets className="w-4 h-4 text-emerald-800" />
            <span>{t.qaWaterField}</span>
          </button>
          <button
            type="button"
            onClick={handleSaveScenario}
            className="px-4 py-2.5 bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-bold rounded-xl flex items-center gap-2"
          >
            <BookmarkPlus className="w-4 h-4" />
            <span>{isFarmerMode ? 'Save This Crop Plan' : 'Save Proposed Scenario'}</span>
          </button>
        </div>
      </div>

      {savedNotice && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-800 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Full-Width 3D FarmTwin Spatial Visualizer */}
      <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
        <FarmTwin3DCanvas
          fields={farmFields}
          selectedFieldId={selectedField.id}
          onSelectField={setSelectedFieldId}
          onWaterField={() => setActiveView('irrigation')}
          heightClass="h-[460px]"
        />
      </div>

      {/* Scenario Parameters & Comparison Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Interactive What-If Scenario Controls */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-800" />
              <span>{isFarmerMode ? 'Test a New Crop or Watering Plan' : 'Adjust Proposed Scenario Parameters'}</span>
            </h2>
          </div>

          <div className="space-y-3">
            <div>
              <label htmlFor="scen-name-input" className="block text-xs font-medium text-stone-700">
                Plan Name
              </label>
              <input
                id="scen-name-input"
                type="text"
                value={proposedName}
                onChange={(e) => setProposedName(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-xs font-semibold border border-stone-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="scen-crop-select" className="block text-xs font-medium text-stone-700">
                  Crop Choice
                </label>
                <select
                  id="scen-crop-select"
                  value={proposedCrop}
                  onChange={(e) => setProposedCrop(e.target.value)}
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-stone-300 rounded-lg bg-white"
                >
                  <option value="Tomato (Arka Rakshak F1)">Tomato (Arka Rakshak F1)</option>
                  <option value="Finger Millet (Ragi GPU-28)">Finger Millet (Ragi GPU-28)</option>
                  <option value="Colored Capsicum (Bell Pepper)">Colored Capsicum (Bell Pepper)</option>
                  <option value="Pomegranate (Bhagwa)">Pomegranate (Bhagwa)</option>
                </select>
              </div>

              <div>
                <label htmlFor="scen-method-select" className="block text-xs font-medium text-stone-700">
                  Watering Method
                </label>
                <select
                  id="scen-method-select"
                  value={proposedMethod}
                  onChange={(e) =>
                    setProposedMethod(e.target.value as FarmScenario['irrigationScheduleType'])
                  }
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-stone-300 rounded-lg bg-white"
                >
                  <option value="automated-sensor">Sensor-Guided Drip Watering</option>
                  <option value="deficit-drip">Water-Saving Drip</option>
                  <option value="standard-drip">Regular Timed Drip</option>
                  <option value="flood-furrow">Open Channel / Flood Watering</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="scen-weather-select" className="block text-xs font-medium text-stone-700">
                  Expected Weather
                </label>
                <select
                  id="scen-weather-select"
                  value={proposedWeather}
                  onChange={(e) =>
                    setProposedWeather(e.target.value as FarmScenario['weatherAssumption'])
                  }
                  className="mt-1 w-full px-2.5 py-2 text-xs border border-stone-300 rounded-lg bg-white"
                >
                  <option value="normal-monsoon">Normal Rain Season</option>
                  <option value="drought-stress">Low Rain / Dry Spell</option>
                  <option value="unseasonal-rain">Heavy Unseasonal Rain</option>
                </select>
              </div>

              <div>
                <label htmlFor="scen-water-input" className="block text-xs font-medium text-stone-700">
                  Water Available ({proposedWaterAvail}%)
                </label>
                <input
                  id="scen-water-input"
                  type="range"
                  min={40}
                  max={100}
                  value={proposedWaterAvail}
                  onChange={(e) => setProposedWaterAvail(parseInt(e.target.value, 10))}
                  className="mt-2 w-full accent-emerald-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="scen-input-cost" className="block text-xs font-medium text-stone-700">
                  Seeds & Fertilizer (₹/Acre)
                </label>
                <input
                  id="scen-input-cost"
                  type="number"
                  step={500}
                  value={proposedInputCost}
                  onChange={(e) => setProposedInputCost(parseInt(e.target.value, 10) || 0)}
                  className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono border border-stone-300 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="scen-labour-cost" className="block text-xs font-medium text-stone-700">
                  Workers & Electricity (₹/Acre)
                </label>
                <input
                  id="scen-labour-cost"
                  type="number"
                  step={500}
                  value={proposedLabourCost}
                  onChange={(e) => setProposedLabourCost(parseInt(e.target.value, 10) || 0)}
                  className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono border border-stone-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="scen-yield-input" className="block text-xs font-medium text-stone-700">
                  Expected Harvest (Quintals/Acre)
                </label>
                <input
                  id="scen-yield-input"
                  type="number"
                  value={proposedYield}
                  onChange={(e) => setProposedYield(parseFloat(e.target.value) || 0)}
                  className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono border border-stone-300 rounded-lg"
                />
              </div>

              <div>
                <label htmlFor="scen-price-input" className="block text-xs font-medium text-stone-700">
                  Expected Market Price (₹/Qtl)
                </label>
                <input
                  id="scen-price-input"
                  type="number"
                  step={50}
                  value={proposedPrice}
                  onChange={(e) => setProposedPrice(parseInt(e.target.value, 10) || 0)}
                  className="mt-1 w-full px-2.5 py-1.5 text-xs font-mono border border-stone-300 rounded-lg"
                />
              </div>
            </div>
          </div>

          {/* Saved Scenarios List */}
          <div className="pt-4 border-t border-stone-200">
            <div className="text-xs font-bold text-stone-800 mb-2">
              Saved Plans ({scenarios.length}) — Tap to Load
            </div>
            <div className="space-y-1.5">
              {scenarios.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => loadExistingScenario(s)}
                  className="w-full p-2.5 rounded-lg bg-[#FAF9F5] hover:bg-stone-100 border border-stone-200 text-left text-xs flex items-center justify-between"
                >
                  <span className="font-semibold text-stone-900 truncate">{s.name}</span>
                  <span className="font-mono text-[11px] text-stone-500 shrink-0 ml-2">
                    {s.irrigationScheduleType}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Baseline vs Proposed Comparison Deltas, Chart & Uncertainty Notes */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 space-y-5 shadow-sm">
          <div>
            <div className="text-xs font-mono text-stone-500">
              ESTIMATED PLAN COMPARISON · {baselineScenario.areaAcres} ACRES
            </div>
            <h2 className="text-base font-bold text-stone-900 mt-0.5">
              Current Plan vs. New Plan Comparison
            </h2>
          </div>

          {/* 3-Column Delta Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200">
              <div className="text-xs text-stone-500">Water Saved</div>
              <div className="text-lg font-bold font-mono tabular-nums text-emerald-900 mt-1">
                {comparison.deltas.waterSavedLiters >= 0 ? '-' : '+'}
                {Math.abs(Math.round(comparison.deltas.waterSavedLiters / 1000)).toLocaleString('en-IN')}k Liters
              </div>
              <div className="text-[11px] text-stone-600 mt-0.5 font-mono">
                {comparison.deltas.waterSavedPct}% less water used
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200">
              <div className="text-xs text-stone-500">Expected Profit Difference</div>
              <div
                className={`text-lg font-bold font-mono tabular-nums mt-1 ${
                  comparison.deltas.profitDifferenceInr >= 0 ? 'text-emerald-900' : 'text-amber-700'
                }`}
              >
                {comparison.deltas.profitDifferenceInr >= 0 ? '+' : '-'}
                {formatIndianRupee(Math.abs(comparison.deltas.profitDifferenceInr))}
              </div>
              <div className="text-[11px] text-stone-600 mt-0.5 font-mono">
                New Plan Profit: {formatIndianRupee(comparison.proposed.netProfitInr)}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200">
              <div className="text-xs text-stone-500">Minimum Safe Selling Price</div>
              <div className="text-lg font-bold font-mono tabular-nums text-stone-900 mt-1">
                {formatIndianRupee(comparison.proposed.breakEvenPriceInr)}/qtl
              </div>
              <div className="text-[11px] text-stone-600 mt-0.5 font-mono">
                Current Plan: {formatIndianRupee(comparison.baseline.breakEvenPriceInr)}/qtl
              </div>
            </div>
          </div>

          {/* Comparison Bar Chart */}
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                <XAxis dataKey="metric" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="CurrentPlan" name="Current Plan" fill="#78716C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="NewPlan" name="New Plan" fill="#047857" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Why this scenario performs differently */}
          <div className="p-4 rounded-xl bg-[#FAF9F5] border border-stone-200 space-y-2">
            <div className="text-xs font-bold text-stone-900">
              Why the New Plan Gives Different Results:
            </div>
            <ul className="space-y-1.5 text-xs text-stone-700 list-disc pl-4">
              {comparison.explanation.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          {/* Prominent Assumptions & Uncertainty Disclosure */}
          <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
            <div className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Important Note on Estimates</span>
            </div>
            <ul className="space-y-1 text-xs text-amber-900 list-disc pl-4">
              {comparison.uncertaintyNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
