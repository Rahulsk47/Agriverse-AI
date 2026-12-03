import React, { useState } from 'react';
import { useAgriVerse } from '../context/AgriVerseContext';
import { validateScheduleInput } from '../utils/farmLogic';
import { CommandExecutionState, DeviceStatus, Field, PumpMode } from '../types/agriverse';
import { t } from '../utils/i18n';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import {
  Plus,
  Cpu,
  Droplets,
  ShieldAlert,
  Play,
  Square,
  CheckCircle2,
  AlertOctagon,
  Clock,
  Activity,
  AlertTriangle,
  Wifi,
  WifiOff,
} from 'lucide-react';

export const FarmOSOperationsView: React.FC = () => {
  const {
    experienceMode,
    language,
    activeView,
    setActiveView,
    farms,
    selectedFarm,
    setSelectedFarmId,
    farmFields,
    selectedField,
    setSelectedFieldId,
    devices,
    schedules,
    auditLogs,
    sensorHistory,
    fieldCommandStates,
    createFarm,
    createField,
    triggerIrrigationCommand,
    toggleFarmEmergencyStop,
    setDeviceStatus,
    addSchedule,
    toggleScheduleEnabled,
  } = useAgriVerse();

  // Farm Creation Form State
  const [newFarmName, setNewFarmName] = useState('');
  const [newFarmDistrict, setNewFarmDistrict] = useState('');
  const [newFarmState, setNewFarmState] = useState('Karnataka');
  const [newFarmArea, setNewFarmArea] = useState('');
  const [farmFormError, setFarmFormError] = useState('');
  const [farmFormSuccess, setFarmFormSuccess] = useState('');

  // Field Creation Form State
  const [newFieldName, setNewFieldName] = useState('');
  const [newFieldZoneCode, setNewFieldZoneCode] = useState('');
  const [newFieldSize, setNewFieldSize] = useState('');
  const [newFieldCrop, setNewFieldCrop] = useState('');
  const [newFieldMethod, setNewFieldMethod] = useState<Field['irrigationMethod']>('drip');
  const [fieldFormError, setFieldFormError] = useState('');
  const [fieldFormSuccess, setFieldFormSuccess] = useState('');

  // Schedule Form State
  const [schedFieldId, setSchedFieldId] = useState(selectedField.id);
  const [schedStartTime, setSchedStartTime] = useState('06:00');
  const [schedDuration, setSchedDuration] = useState('45');
  const [schedMoistureTrigger, setSchedMoistureTrigger] = useState('28');
  const [schedDays, setSchedDays] = useState<string[]>(['Mon', 'Wed', 'Fri']);
  const [schedError, setSchedError] = useState('');
  const [schedSuccess, setSchedSuccess] = useState('');

  // Step 4 & Step 6: Confirmation Dialog & Live Command Status State
  const [confirmDialog, setConfirmDialog] = useState<{
    open: boolean;
    field: Field | null;
    action: 'START_PUMP' | 'STOP_PUMP';
    durationMin: number;
  }>({
    open: false,
    field: null,
    action: 'START_PUMP',
    durationMin: 30,
  });

  const [transientStatus, setTransientStatus] = useState<{
    fieldId: string;
    state: CommandExecutionState;
    label: string;
  } | null>(null);

  const [lastCommandFeedback, setLastCommandFeedback] = useState<{
    allowed: boolean;
    reason: string;
    commandId: string;
    executionState: CommandExecutionState;
  } | null>(null);

  const fieldsList = farmFields.length > 0 ? farmFields : [selectedField];
  const currentFieldHistory =
    sensorHistory[selectedField.id] || sensorHistory['field-zone-a'] || [];

  const selectedFieldDevices = devices.filter((d) => d.fieldId === selectedField.id);
  const offlineOrFaultDevice = selectedFieldDevices.find(
    (d) => d.status === 'offline' || d.status === 'fault'
  );
  const isSelectedFieldLowWater =
    selectedField.soilMoistureVwcPct < selectedField.moistureThresholdLowPct;
  const isSelectedFieldHighWater =
    selectedField.soilMoistureVwcPct > selectedField.moistureThresholdHighPct;

  const currentCmdState =
    transientStatus?.fieldId === selectedField.id
      ? transientStatus.state
      : fieldCommandStates[selectedField.id]?.state ||
        (offlineOrFaultDevice
          ? 'device-not-connected'
          : selectedField.pumpActive
          ? 'running'
          : 'stopped');

  const formatCommandStateBadge = (st: CommandExecutionState) => {
    switch (st) {
      case 'starting':
        return { label: 'Starting...', classes: 'bg-sky-100 text-sky-950 border-sky-300' };
      case 'waiting-for-device':
        return {
          label: 'Waiting for device...',
          classes: 'bg-amber-100 text-amber-950 border-amber-300',
        };
      case 'running':
        return {
          label: 'Running (Simulated Pump ON)',
          classes: 'bg-emerald-100 text-emerald-950 border-emerald-300',
        };
      case 'stopped':
        return {
          label: 'Stopped (Pump OFF)',
          classes: 'bg-stone-100 text-stone-800 border-stone-300',
        };
      case 'device-not-connected':
        return {
          label: 'Device Not Connected',
          classes: 'bg-red-100 text-red-950 border-red-300',
        };
      case 'failed':
        return {
          label: 'Failed / Blocked by Safety Check',
          classes: 'bg-red-100 text-red-950 border-red-300',
        };
      default:
        return { label: 'Ready', classes: 'bg-stone-100 text-stone-800 border-stone-300' };
    }
  };

  const handleConfirmWateringAction = () => {
    if (!confirmDialog.field) return;
    const targetField = confirmDialog.field;
    const action = confirmDialog.action;
    const durationMin = confirmDialog.durationMin;

    setConfirmDialog({ open: false, field: null, action: 'START_PUMP', durationMin: 30 });

    // Show Step 6 "Starting..." transition before final acknowledgement
    setTransientStatus({
      fieldId: targetField.id,
      state: action === 'START_PUMP' ? 'starting' : 'waiting-for-device',
      label: action === 'START_PUMP' ? 'Starting watering...' : 'Stopping pump...',
    });

    setTimeout(() => {
      const res = triggerIrrigationCommand({
        fieldId: targetField.id,
        action,
        durationMinutes: durationMin,
        actor: 'Farmer Confirmed Action (Simulated)',
      });
      setTransientStatus(null);
      setLastCommandFeedback(res);
    }, 220);
  };

  const handleCreateFarmSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFarmFormError('');
    setFarmFormSuccess('');
    const areaNum = parseFloat(newFarmArea);
    if (!newFarmName.trim() || !newFarmDistrict.trim()) {
      setFarmFormError('Farm name and district are required.');
      return;
    }
    if (Number.isNaN(areaNum) || areaNum <= 0 || areaNum > 5000) {
      setFarmFormError('Enter a valid total area in acres (0.5 to 5000).');
      return;
    }

    const created = createFarm({
      name: newFarmName.trim(),
      location: `${newFarmDistrict.trim()} Rural Belt`,
      district: newFarmDistrict.trim(),
      state: newFarmState.trim() || 'Karnataka',
      totalAreaAcres: areaNum,
      cultivatedAreaAcres: Number((areaNum * 0.85).toFixed(1)),
      soilType: 'Red Loam / Mixed Alluvial',
      waterSource: 'Borewell + Rainwater Harvesting Pond',
      reservoirLevelPct: 80,
    });

    setNewFarmName('');
    setNewFarmDistrict('');
    setNewFarmArea('');
    setFarmFormSuccess(`Created farm "${created.name}" and selected it.`);
  };

  const handleCreateFieldSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFieldFormError('');
    setFieldFormSuccess('');
    const sizeNum = parseFloat(newFieldSize);
    if (!newFieldName.trim() || !newFieldZoneCode.trim() || !newFieldCrop.trim()) {
      setFieldFormError('Field name, short code, and crop name are required.');
      return;
    }
    if (Number.isNaN(sizeNum) || sizeNum <= 0 || sizeNum > 500) {
      setFieldFormError('Enter a valid field size in acres (0.2 to 500).');
      return;
    }

    const created = createField({
      farmId: selectedFarm.id,
      name: newFieldName.trim(),
      zoneCode: newFieldZoneCode.trim(),
      sizeAcres: sizeNum,
      cropType: newFieldCrop.trim(),
      variety: 'Certified High-Yield',
      plantingDate: new Date().toISOString().split('T')[0],
      growthStage: 'Early Growth',
      irrigationMethod: newFieldMethod,
      soilMoistureVwcPct: 32.0,
      moistureThresholdLowPct: 26,
      moistureThresholdHighPct: 52,
      ambientTempC: 28.5,
      humidityPct: 64,
      nitrogenIndex: 80,
      ndviScore: 0.76,
      pumpActive: false,
      irrigationMode: 'auto',
      maxSafeRuntimeMin: 180,
      coordinates3D: [0, 0, 0],
    });

    setNewFieldName('');
    setNewFieldZoneCode('');
    setNewFieldSize('');
    setNewFieldCrop('');
    setFieldFormSuccess(`Added field "${created.name}" (${created.sizeAcres} Acres) to ${selectedFarm.name}.`);
  };

  const handleCreateScheduleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSchedError('');
    setSchedSuccess('');
    const targetF = fieldsList.find((f) => f.id === schedFieldId) || selectedField;
    const durNum = parseInt(schedDuration, 10);
    const trigNum = parseInt(schedMoistureTrigger, 10);

    const validation = validateScheduleInput({
      fieldId: targetF.id,
      startTime: schedStartTime,
      durationMinutes: durNum,
      moistureTriggerBelowPct: trigNum,
      daysOfWeek: schedDays,
    });

    if (!validation.valid) {
      setSchedError(validation.error || 'Please check your schedule settings.');
      return;
    }

    addSchedule({
      farmId: selectedFarm.id,
      fieldId: targetF.id,
      fieldName: targetF.name,
      startTime: schedStartTime,
      durationMinutes: durNum,
      daysOfWeek: schedDays,
      mode: 'auto' as PumpMode,
      moistureTriggerBelowPct: trigNum,
      enabled: true,
    });

    setSchedSuccess(`Saved watering schedule for ${targetF.name} (${durNum} mins at ${schedStartTime}).`);
  };

  const toggleDaySelection = (day: string) => {
    setSchedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const cmdBadge = formatCommandStateBadge(currentCmdState);

  return (
    <div className="space-y-6">
      {/* Header & Sub-Navigation across Water & Irrigation, My Fields, and Farm Sensors */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-bold text-emerald-800 uppercase">
            {experienceMode === 'farmer'
              ? 'Water, Fields & Farm Equipment (Simulated Demo)'
              : 'FARMOS REMOTE OPERATIONS & DETERMINISTIC SAFETY ENGINE'}
          </div>
          <h1 className="text-2xl font-bold text-stone-900 mt-0.5">
            {activeView === 'irrigation' && t(language, 'navWater')}
            {activeView === 'farms' && 'My Farms & Fields'}
            {activeView === 'devices' &&
              (experienceMode === 'farmer' ? 'Farm Sensors & Equipment' : 'IoT Sensor & Device Telemetry')}
          </h1>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-stone-100 rounded-xl self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setActiveView('irrigation')}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'irrigation'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            {t(language, 'navWater')}
          </button>
          <button
            type="button"
            onClick={() => setActiveView('farms')}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'farms'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            My Fields
          </button>
          <button
            type="button"
            onClick={() => setActiveView('devices')}
            className={`px-3.5 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeView === 'devices'
                ? 'bg-emerald-900 text-white shadow-xs'
                : 'text-stone-700 hover:text-stone-900'
            }`}
          >
            {experienceMode === 'farmer' ? 'Farm Sensors' : 'Sensors & Devices'}
          </button>
        </div>
      </div>

      {/* =====================================================================
          VIEW 1: WATER & IRRIGATION (Simple 7-Step Workflow — Section 6)
         ===================================================================== */}
      {activeView === 'irrigation' && (
        <div className="space-y-6">
          {/* Safety & Emergency Stop Banner */}
          <div
            className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              selectedFarm.emergencyStopActive
                ? 'bg-red-50 border-red-300'
                : 'bg-white border-stone-200'
            }`}
          >
            <div>
              <div className="text-xs font-bold text-stone-800 flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-700" />
                <span>
                  {t(language, 'safetyChecksLabel')} — Water Tank: {selectedFarm.reservoirLevelPct}% Full
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-600 mt-1">
                Before starting any pump, AgriVerse automatically checks that your field sensor is connected, the water tank has enough water (&ge;15%), and daily watering time is within safe limits.
              </p>
            </div>

            <button
              type="button"
              onClick={() => toggleFarmEmergencyStop(selectedFarm.id)}
              className={`px-4 py-3 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                selectedFarm.emergencyStopActive
                  ? 'bg-emerald-900 hover:bg-emerald-800 text-white'
                  : 'bg-red-600 hover:bg-red-700 text-white'
              }`}
            >
              {selectedFarm.emergencyStopActive
                ? 'Reset Emergency Stop (Allow Watering)'
                : 'Emergency Stop All Pumps'}
            </button>
          </div>

          {/* Command Status Feedback Banner */}
          {lastCommandFeedback && (
            <div
              role="status"
              className={`p-4 rounded-2xl border text-xs sm:text-sm flex items-start justify-between gap-4 ${
                lastCommandFeedback.allowed
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-red-50 border-red-300 text-red-900'
              }`}
            >
              <div className="flex items-start gap-3">
                {lastCommandFeedback.allowed ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0 mt-0.5" />
                ) : (
                  <AlertOctagon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-bold">
                    {lastCommandFeedback.allowed
                      ? 'Simulated Command Succeeded'
                      : 'Command Blocked by Safety Check'}{' '}
                    ({lastCommandFeedback.commandId})
                  </div>
                  <p className="mt-1">{lastCommandFeedback.reason}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setLastCommandFeedback(null)}
                className="text-xs font-bold underline shrink-0"
              >
                Close
              </button>
            </div>
          )}

          {/* STEP 1 & STEP 2 & STEP 3: Simple Field Selection + Clear Selected Field Watering Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Step 1: Select the Field */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
              <div>
                <span className="text-xs font-bold text-emerald-800 uppercase">Step 1</span>
                <h2 className="text-lg font-bold text-stone-900">Select a Field to Water</h2>
                <p className="text-xs text-stone-600">
                  Tap any field below to check its water level and control its pump.
                </p>
              </div>

              <div className="space-y-2.5">
                {fieldsList.map((field) => {
                  const isSel = field.id === selectedField.id;
                  const needsWater = field.soilMoistureVwcPct < field.moistureThresholdLowPct;
                  const fDevOffline = devices.some(
                    (d) => d.fieldId === field.id && (d.status === 'offline' || d.status === 'fault')
                  );
                  return (
                    <button
                      key={field.id}
                      type="button"
                      onClick={() => setSelectedFieldId(field.id)}
                      className={`w-full p-4 rounded-xl border-2 text-left transition-all ${
                        isSel
                          ? 'bg-emerald-50/80 border-emerald-700 shadow-xs'
                          : 'bg-[#FAF9F5] border-stone-200 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-stone-900">{field.name}</span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            fDevOffline
                              ? 'bg-red-100 text-red-900'
                              : field.pumpActive
                              ? 'bg-sky-100 text-sky-900'
                              : needsWater
                              ? 'bg-amber-100 text-amber-900'
                              : 'bg-emerald-100 text-emerald-900'
                          }`}
                        >
                          {fDevOffline
                            ? 'Not Connected'
                            : field.pumpActive
                            ? 'Watering Now'
                            : needsWater
                            ? 'Needs Water'
                            : 'Water Good'}
                        </span>
                      </div>
                      <div className="text-xs text-stone-600 mt-1">
                        Crop: <strong>{field.cropType}</strong> · Water in Soil:{' '}
                        <strong>{field.soilMoistureVwcPct}%</strong>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Step 2 & Step 3: Selected Field Watering Control Panel */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-6 flex flex-col justify-between space-y-5">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-4">
                  <div>
                    <span className="text-xs font-bold text-emerald-800 uppercase">
                      Step 2 & Step 3 — Field Watering Control
                    </span>
                    <h2 className="text-xl font-bold text-stone-900 mt-0.5">
                      {selectedField.name}
                    </h2>
                    <p className="text-xs sm:text-sm text-stone-600">
                      Crop: <strong>{selectedField.cropType}</strong> ({selectedField.growthStage})
                    </p>
                  </div>

                  {/* Step 6: Actual Simulated Command Status Badge */}
                  <div className="flex flex-col items-end">
                    <span className="text-[11px] font-semibold text-stone-500">
                      Actual Command Status:
                    </span>
                    <span
                      data-testid="command-lifecycle-status"
                      className={`mt-1 px-3 py-1 rounded-full text-xs font-bold border ${cmdBadge.classes}`}
                    >
                      {cmdBadge.label}
                    </span>
                  </div>
                </div>

                {/* 6 Clear Status Items Required by Section 6 Step 2 */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 text-xs sm:text-sm">
                  <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200">
                    <div className="text-xs text-stone-500">1. Field & Crop</div>
                    <div className="font-bold text-stone-900 mt-1">{selectedField.zoneCode}</div>
                    <div className="text-xs text-stone-600 mt-0.5">{selectedField.cropType}</div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200">
                    <div className="text-xs text-stone-500">2. {t(language, 'waterSoilCondition')}</div>
                    <div
                      className={`font-bold mt-1 flex items-center gap-1.5 ${
                        isSelectedFieldLowWater ? 'text-amber-800' : 'text-emerald-900'
                      }`}
                    >
                      {isSelectedFieldLowWater ? (
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {isSelectedFieldLowWater
                          ? 'Needs Water'
                          : isSelectedFieldHighWater
                          ? 'Too Much Water'
                          : 'Good'}{' '}
                        ({selectedField.soilMoistureVwcPct}%)
                      </span>
                    </div>
                    <div className="text-xs text-stone-600 mt-0.5">
                      Target: {selectedField.moistureThresholdLowPct}% to{' '}
                      {selectedField.moistureThresholdHighPct}%
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200">
                    <div className="text-xs text-stone-500">3. {t(language, 'waterTankLevel')}</div>
                    <div className="font-bold text-stone-900 mt-1">
                      {selectedFarm.reservoirLevelPct}% Full (Good)
                    </div>
                    <div className="text-xs text-stone-600 mt-0.5">
                      Safe minimum: 15%
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200">
                    <div className="text-xs text-stone-500">4. {t(language, 'pumpStatus')}</div>
                    <div
                      className={`font-bold mt-1 ${
                        offlineOrFaultDevice || selectedFarm.emergencyStopActive
                          ? 'text-red-700'
                          : 'text-emerald-900'
                      }`}
                    >
                      {selectedFarm.emergencyStopActive
                        ? 'Locked (Emergency Stop)'
                        : offlineOrFaultDevice
                        ? 'Device Not Connected'
                        : 'Ready & Connected'}
                    </div>
                    <div className="text-xs text-stone-600 mt-0.5">
                      Method: {selectedField.irrigationMethod.toUpperCase()}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200">
                    <div className="text-xs text-stone-500">5. {t(language, 'irrigationStatus')}</div>
                    <div className="font-bold text-stone-900 mt-1">
                      {selectedField.pumpActive ? 'Running (Watering Now)' : 'Stopped (Off)'}
                    </div>
                    <div className="text-xs text-stone-600 mt-0.5">
                      Updated: {selectedField.lastUpdated}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200">
                    <div className="text-xs text-stone-500">6. Watering Time Today</div>
                    <div className="font-bold text-stone-900 mt-1">
                      {selectedField.pumpRuntimeTodayMin} mins used
                    </div>
                    <div className="text-xs text-stone-600 mt-0.5">
                      Safe daily limit: {selectedField.maxSafeRuntimeMin} mins
                    </div>
                  </div>
                </div>

                {/* Offline device warning if disconnected */}
                {offlineOrFaultDevice && (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-900 flex items-center justify-between gap-3">
                    <div>
                      <strong>Warning: Sensor Not Connected ({offlineOrFaultDevice.name}).</strong>{' '}
                      For safety, AgriVerse will not start watering while the field sensor is disconnected.
                    </div>
                    <button
                      type="button"
                      onClick={() => setDeviceStatus(offlineOrFaultDevice.id, 'online')}
                      className="px-3 py-1.5 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold shrink-0"
                    >
                      Reconnect Sensor (Demo)
                    </button>
                  </div>
                )}
              </div>

              {/* Step 3: Large Start Watering & Stop Watering Action Buttons */}
              <div className="pt-4 border-t border-stone-200 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setConfirmDialog({
                      open: true,
                      field: selectedField,
                      action: 'START_PUMP',
                      durationMin: 30,
                    })
                  }
                  disabled={selectedField.pumpActive}
                  className={`flex-1 py-4 px-6 rounded-xl text-base font-bold flex items-center justify-center gap-2.5 transition-colors ${
                    selectedField.pumpActive
                      ? 'bg-stone-200 text-stone-500 cursor-not-allowed'
                      : 'bg-emerald-900 hover:bg-emerald-800 text-white shadow-sm'
                  }`}
                >
                  <Play className="w-5 h-5" />
                  <span>{t(language, 'startWatering')}</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setConfirmDialog({
                      open: true,
                      field: selectedField,
                      action: 'STOP_PUMP',
                      durationMin: 0,
                    })
                  }
                  className={`flex-1 py-4 px-6 rounded-xl text-base font-bold flex items-center justify-center gap-2.5 transition-colors ${
                    selectedField.pumpActive
                      ? 'bg-amber-700 hover:bg-amber-800 text-white shadow-sm'
                      : 'bg-stone-100 hover:bg-stone-200 text-stone-800 border border-stone-300'
                  }`}
                >
                  <Square className="w-5 h-5" />
                  <span>{t(language, 'stopWatering')}</span>
                </button>
              </div>
            </div>
          </div>

          {/* Step 4: Simple Confirmation Dialog Modal ("Do you want to start watering Field 1?") */}
          {confirmDialog.open && confirmDialog.field && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="confirm-irrigation-title"
              className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
            >
              <div className="bg-white rounded-2xl border border-stone-200 max-w-md w-full p-6 shadow-xl space-y-4">
                <div className="text-xs font-bold text-emerald-800 uppercase">
                  Step 4 — Confirm Watering Action (Simulated Demo)
                </div>
                <h3 id="confirm-irrigation-title" className="text-xl font-bold text-stone-900">
                  {confirmDialog.action === 'START_PUMP'
                    ? `Do you want to start watering ${confirmDialog.field.name}?`
                    : `Do you want to stop watering ${confirmDialog.field.name}?`}
                </h3>
                <div className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200 text-xs sm:text-sm text-stone-700 space-y-1">
                  <div>
                    <strong>Crop:</strong> {confirmDialog.field.cropType}
                  </div>
                  <div>
                    <strong>Water in the Soil:</strong> {confirmDialog.field.soilMoistureVwcPct}%
                  </div>
                  <div>
                    <strong>Water Tank Level:</strong> {selectedFarm.reservoirLevelPct}% Full
                  </div>
                </div>

                {confirmDialog.action === 'START_PUMP' && (
                  <div>
                    <label
                      htmlFor="confirm-duration-input"
                      className="block text-xs sm:text-sm font-bold text-stone-800"
                    >
                      How many minutes should we water? (5 to 180 mins)
                    </label>
                    <input
                      id="confirm-duration-input"
                      type="number"
                      min={5}
                      max={180}
                      value={confirmDialog.durationMin}
                      onChange={(e) =>
                        setConfirmDialog((prev) => ({
                          ...prev,
                          durationMin: parseInt(e.target.value, 10) || 30,
                        }))
                      }
                      className="mt-1.5 w-full px-3.5 py-2.5 text-base font-bold border border-stone-300 rounded-xl"
                    />
                  </div>
                )}

                <div className="pt-2 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setConfirmDialog({
                        open: false,
                        field: null,
                        action: 'START_PUMP',
                        durationMin: 30,
                      })
                    }
                    className="px-5 py-2.5 text-sm font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 rounded-xl"
                  >
                    No, Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmWateringAction}
                    className="px-5 py-2.5 text-sm font-bold text-white bg-emerald-900 hover:bg-emerald-800 rounded-xl"
                  >
                    {confirmDialog.action === 'START_PUMP'
                      ? 'Yes, Start Watering'
                      : 'Yes, Stop Watering'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Watering Schedule & Activity History */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Watering Schedule */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-emerald-800" />
                <span>Automatic Watering Schedule</span>
              </h2>
              <form onSubmit={handleCreateScheduleSubmit} className="space-y-3 text-xs sm:text-sm">
                <div>
                  <label htmlFor="sched-field-select" className="block font-bold text-stone-700">
                    Select Field
                  </label>
                  <select
                    id="sched-field-select"
                    value={schedFieldId}
                    onChange={(e) => setSchedFieldId(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 font-semibold border border-stone-300 rounded-xl bg-white"
                  >
                    {fieldsList.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.zoneCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <label htmlFor="sched-time-input" className="block font-bold text-stone-700">
                      Start Time
                    </label>
                    <input
                      id="sched-time-input"
                      type="text"
                      value={schedStartTime}
                      onChange={(e) => setSchedStartTime(e.target.value)}
                      placeholder="06:00"
                      className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label htmlFor="sched-duration-input" className="block font-bold text-stone-700">
                      Minutes
                    </label>
                    <input
                      id="sched-duration-input"
                      type="number"
                      value={schedDuration}
                      onChange={(e) => setSchedDuration(e.target.value)}
                      className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label htmlFor="sched-trigger-input" className="block font-bold text-stone-700">
                      If Water &lt; %
                    </label>
                    <input
                      id="sched-trigger-input"
                      type="number"
                      value={schedMoistureTrigger}
                      onChange={(e) => setSchedMoistureTrigger(e.target.value)}
                      className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-xl"
                    />
                  </div>
                </div>

                <div>
                  <span className="block font-bold text-stone-700 mb-1.5">Days of Week</span>
                  <div className="flex flex-wrap gap-1.5">
                    {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDaySelection(day)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                          schedDays.includes(day)
                            ? 'bg-emerald-900 text-white'
                            : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                        }`}
                      >
                        {day}
                      </button>
                    ))}
                  </div>
                </div>

                {schedError && (
                  <p className="text-xs text-red-600 font-bold" role="alert">
                    {schedError}
                  </p>
                )}
                {schedSuccess && (
                  <p className="text-xs text-emerald-800 font-bold" role="status">
                    {schedSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-3 px-4 bg-emerald-900 hover:bg-emerald-800 text-white text-sm font-bold rounded-xl transition-colors"
                >
                  Save Watering Schedule
                </button>
              </form>

              <div className="pt-4 border-t border-stone-200 space-y-2">
                <div className="text-xs font-bold text-stone-700">
                  Saved Schedules ({schedules.length})
                </div>
                {schedules.map((s) => (
                  <div
                    key={s.id}
                    className="p-3 rounded-xl bg-[#FAF9F5] border border-stone-200 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-stone-900">{s.fieldName}</div>
                      <div className="text-stone-600 mt-0.5">
                        {s.startTime} · {s.durationMinutes} mins · {s.daysOfWeek.join(', ')}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleScheduleEnabled(s.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                        s.enabled
                          ? 'bg-emerald-100 text-emerald-950'
                          : 'bg-stone-200 text-stone-700'
                      }`}
                    >
                      {s.enabled ? 'Active' : 'Paused'}
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Water Usage & Activity History (Farmer-friendly Audit Log) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-800" />
                  <span>
                    {experienceMode === 'farmer'
                      ? `${t(language, 'activityHistoryLabel')} & Watering Log`
                      : 'Immutable Command & Safety Interlock Audit Log'}
                  </span>
                </h2>
                <p className="text-xs text-stone-600 mt-0.5">
                  Every watering action and safety check is recorded below.
                </p>
              </div>

              <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                {auditLogs.map((log) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-xl bg-[#FAF9F5] border border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-stone-900">{log.action}</span>
                        <span
                          className={`px-2 py-0.5 rounded text-[11px] font-bold ${
                            log.validationOutcome === 'passed'
                              ? 'bg-emerald-100 text-emerald-950'
                              : log.validationOutcome === 'warning'
                              ? 'bg-amber-100 text-amber-950'
                              : 'bg-red-100 text-red-950'
                          }`}
                        >
                          {log.validationOutcome === 'passed'
                            ? 'Safety Check Passed'
                            : log.validationOutcome === 'warning'
                            ? 'Warning'
                            : 'Blocked for Safety'}
                        </span>
                      </div>
                      <p className="text-stone-600">{log.details}</p>
                    </div>
                    <div className="text-[11px] text-stone-500 shrink-0 font-mono">
                      <div>{log.commandId}</div>
                      <div>{log.timestamp.replace('T', ' ').slice(0, 19)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 2: MY FARMS & FIELDS MANAGEMENT
         ===================================================================== */}
      {activeView === 'farms' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Add New Farm */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5">
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-800" />
                <span>Add a New Farm</span>
              </h2>
              <form onSubmit={handleCreateFarmSubmit} className="mt-4 space-y-3 text-xs sm:text-sm">
                <div>
                  <label htmlFor="farm-name-input" className="block font-bold text-stone-700">
                    Farm Name
                  </label>
                  <input
                    id="farm-name-input"
                    type="text"
                    placeholder="e.g., Nandi Hills Organic Plot"
                    value={newFarmName}
                    onChange={(e) => setNewFarmName(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 border border-stone-300 rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="farm-district-input" className="block font-bold text-stone-700">
                      District
                    </label>
                    <input
                      id="farm-district-input"
                      type="text"
                      placeholder="e.g., Chikkaballapur"
                      value={newFarmDistrict}
                      onChange={(e) => setNewFarmDistrict(e.target.value)}
                      className="mt-1 w-full px-3 py-2.5 border border-stone-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label htmlFor="farm-area-input" className="block font-bold text-stone-700">
                      Total Area (Acres)
                    </label>
                    <input
                      id="farm-area-input"
                      type="number"
                      step="0.5"
                      placeholder="e.g., 14.5"
                      value={newFarmArea}
                      onChange={(e) => setNewFarmArea(e.target.value)}
                      className="mt-1 w-full px-3 py-2.5 border border-stone-300 rounded-xl"
                    />
                  </div>
                </div>
                {farmFormError && (
                  <p className="text-xs text-red-600 font-bold" role="alert">
                    {farmFormError}
                  </p>
                )}
                {farmFormSuccess && (
                  <p className="text-xs text-emerald-800 font-bold" role="status">
                    {farmFormSuccess}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full py-3 px-4 bg-emerald-900 hover:bg-emerald-800 text-white text-sm font-bold rounded-xl transition-colors"
                >
                  Save New Farm
                </button>
              </form>
            </div>

            {/* Add New Field */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-emerald-800" />
                  <span>Add a New Field to {selectedFarm.name}</span>
                </h2>
                <select
                  aria-label="Select Active Farm"
                  value={selectedFarm.id}
                  onChange={(e) => setSelectedFarmId(e.target.value)}
                  className="px-3 py-1.5 text-xs font-bold border border-stone-300 rounded-lg bg-[#FAF9F5]"
                >
                  {farms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <form onSubmit={handleCreateFieldSubmit} className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div>
                  <label htmlFor="field-name-input" className="block font-bold text-stone-700">
                    Field Name
                  </label>
                  <input
                    id="field-name-input"
                    type="text"
                    placeholder="e.g., West Block — Turmeric"
                    value={newFieldName}
                    onChange={(e) => setNewFieldName(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 border border-stone-300 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="field-zone-input" className="block font-bold text-stone-700">
                    Short Field Code
                  </label>
                  <input
                    id="field-zone-input"
                    type="text"
                    placeholder="e.g., Field 4 / Zone D"
                    value={newFieldZoneCode}
                    onChange={(e) => setNewFieldZoneCode(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 border border-stone-300 rounded-xl"
                  />
                </div>
                <div>
                  <label htmlFor="field-crop-input" className="block font-bold text-stone-700">
                    Crop Name
                  </label>
                  <input
                    id="field-crop-input"
                    type="text"
                    placeholder="e.g., Turmeric (Prathibha)"
                    value={newFieldCrop}
                    onChange={(e) => setNewFieldCrop(e.target.value)}
                    className="mt-1 w-full px-3 py-2.5 border border-stone-300 rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="field-size-input" className="block font-bold text-stone-700">
                      Area (Acres)
                    </label>
                    <input
                      id="field-size-input"
                      type="number"
                      step="0.2"
                      placeholder="e.g., 3.5"
                      value={newFieldSize}
                      onChange={(e) => setNewFieldSize(e.target.value)}
                      className="mt-1 w-full px-3 py-2.5 border border-stone-300 rounded-xl"
                    />
                  </div>
                  <div>
                    <label htmlFor="field-method-select" className="block font-bold text-stone-700">
                      Watering Type
                    </label>
                    <select
                      id="field-method-select"
                      value={newFieldMethod}
                      onChange={(e) => setNewFieldMethod(e.target.value as Field['irrigationMethod'])}
                      className="mt-1 w-full px-2.5 py-2.5 border border-stone-300 rounded-xl bg-white"
                    >
                      <option value="drip">Drip</option>
                      <option value="sprinkler">Sprinkler</option>
                      <option value="hydroponic-mist">Greenhouse Mist</option>
                      <option value="surface">Canal / Surface</option>
                    </select>
                  </div>
                </div>

                <div className="sm:col-span-2">
                  {fieldFormError && (
                    <p className="text-xs text-red-600 font-bold mb-2" role="alert">
                      {fieldFormError}
                    </p>
                  )}
                  {fieldFormSuccess && (
                    <p className="text-xs text-emerald-800 font-bold mb-2" role="status">
                      {fieldFormSuccess}
                    </p>
                  )}
                  <button
                    type="submit"
                    className="w-full py-3 px-4 bg-stone-900 hover:bg-stone-800 text-white text-sm font-bold rounded-xl transition-colors"
                  >
                    Add Field to My Farm
                  </button>
                </div>
              </form>
            </div>
          </div>

          {/* Field Cards & Soil Water History */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5">
            <h2 className="text-base font-bold text-stone-900">
              Fields in {selectedFarm.name} (Tap a field to view its readings)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
              {fieldsList.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setSelectedFieldId(f.id)}
                  className={`p-4 rounded-xl border-2 text-left transition-colors ${
                    f.id === selectedField.id
                      ? 'bg-emerald-50/70 border-emerald-700'
                      : 'bg-[#FAF9F5] border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                    <span>{f.zoneCode}</span>
                    <span>{f.sizeAcres} Acres</span>
                  </div>
                  <div className="text-sm font-bold text-stone-900 mt-1">{f.name}</div>
                  <div className="text-xs text-stone-600 mt-0.5">{f.cropType}</div>
                  <div className="mt-3 pt-2 border-t border-stone-200 flex items-center justify-between text-xs font-semibold text-stone-700">
                    <span>Soil Water: {f.soilMoistureVwcPct}%</span>
                    <span>Temp: {f.ambientTempC}°C</span>
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-6 pt-6 border-t border-stone-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-sm font-bold text-stone-900">
                    Latest Readings History: {selectedField.name}
                  </h3>
                  <p className="text-xs text-stone-500">
                    Planted: {selectedField.plantingDate} · Stage: {selectedField.growthStage}
                  </p>
                </div>
                <span className="text-xs text-stone-500">
                  Simulated Demo Readings ({selectedField.lastUpdated})
                </span>
              </div>

              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={currentFieldHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                    <XAxis dataKey="timestamp" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="soilMoistureVwcPct"
                      name="Water in Soil (%)"
                      stroke="#047857"
                      strokeWidth={2.5}
                    />
                    <Line
                      type="monotone"
                      dataKey="temperatureC"
                      name="Temperature (°C)"
                      stroke="#D97706"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 3: FARM SENSORS & EQUIPMENT STATUS (with Offline Test Simulator)
         ===================================================================== */}
      {activeView === 'devices' && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-emerald-800" />
                <span>
                  {experienceMode === 'farmer'
                    ? 'Farm Sensors & Pump Controllers'
                    : 'Connected Field Nodes & MQTT Telemetry State'}
                </span>
              </h2>
              <p className="text-xs sm:text-sm text-stone-600 mt-0.5">
                Check whether your soil sensors and water pumps are connected. In Demo Mode, you can test disconnecting a sensor to see how safety checks protect your farm.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {devices.map((dev) => {
              const isOnline = dev.status === 'online';
              return (
                <div
                  key={dev.id}
                  className={`p-4 rounded-xl border-2 flex flex-col justify-between gap-3 ${
                    isOnline
                      ? 'bg-[#FAF9F5] border-stone-200'
                      : 'bg-red-50/70 border-red-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-stone-900">{dev.name}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center gap-1 ${
                          isOnline
                            ? 'bg-emerald-100 text-emerald-950'
                            : 'bg-red-100 text-red-950'
                        }`}
                      >
                        {isOnline ? (
                          <Wifi className="w-3.5 h-3.5" />
                        ) : (
                          <WifiOff className="w-3.5 h-3.5" />
                        )}
                        <span>{isOnline ? 'Working / Connected' : 'Device Not Connected'}</span>
                      </span>
                    </div>

                    <div className="text-xs text-stone-600 mt-1.5">
                      <strong>Latest Reading:</strong> {dev.lastMeasurement}
                    </div>
                    <div className="text-xs text-stone-500 mt-0.5">
                      Battery: {dev.batteryPct}% · Last Seen: {dev.lastSeen}
                    </div>
                    {experienceMode === 'advanced' && (
                      <div className="text-[11px] font-mono text-stone-500 mt-1">
                        MQTT: {dev.mqttTopic} · RSSI: {dev.signalRssiDbm} dBm
                      </div>
                    )}
                  </div>

                  <div className="pt-2.5 border-t border-stone-200 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-stone-600">
                      Test Connection (Demo):
                    </span>
                    <div className="inline-flex items-center gap-1.5">
                      {(['online', 'offline', 'fault'] as DeviceStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setDeviceStatus(dev.id, st)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                            dev.status === st
                              ? st === 'online'
                                ? 'bg-emerald-800 text-white'
                                : 'bg-red-700 text-white'
                              : 'bg-white border border-stone-300 text-stone-700 hover:bg-stone-100'
                          }`}
                        >
                          {st === 'online'
                            ? 'Connected'
                            : st === 'offline'
                            ? 'Disconnect'
                            : 'Fault'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
