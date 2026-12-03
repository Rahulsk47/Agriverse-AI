import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Farm,
  Field,
  Device,
  DeviceStatus,
  IrrigationSchedule,
  AuditEvent,
  FarmNotification,
  FarmScenario,
  MarketRecord,
  MarketplaceListing,
  BuyerInquiry,
  ExpenseRecord,
  IncomeRecord,
  GovernmentScheme,
  EquipmentRentalItem,
  SensorReadingPoint,
  ChatMessage,
  ViewModule,
  CommandExecutionState,
} from '../types/agriverse';
import {
  INITIAL_FARMS,
  INITIAL_FIELDS,
  INITIAL_DEVICES,
  INITIAL_SCHEDULES,
  INITIAL_AUDIT_LOGS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SCENARIOS,
  INITIAL_MARKET_RECORDS,
  INITIAL_MARKETPLACE_LISTINGS,
  INITIAL_BUYER_INQUIRIES,
  INITIAL_EXPENSES,
  INITIAL_INCOMES,
  INITIAL_SCHEMES,
  INITIAL_EQUIPMENT_RENTALS,
  INITIAL_SENSOR_HISTORY,
  INITIAL_CHAT_HISTORY,
} from '../data/demoSeedData';
import { validateIrrigationCommand, buildAuditEvent } from '../utils/farmLogic';
import { AppLanguage, ExperienceMode, ThemeMode } from '../utils/i18n';
import { auth } from '../lib/firebase';
import { setAuthTokens, setDemoSessionMode } from '../lib/apiClient';
import { authService, UserProfile } from '../services/authService';
import { farmService } from '../services/farmService';
import { fieldService } from '../services/fieldService';
import { deviceService } from '../services/deviceService';
import { sensorService } from '../services/sensorService';
import { irrigationService } from '../services/irrigationService';
import { financeService } from '../services/financeService';
import { notificationService } from '../services/notificationService';

export interface FieldCommandState {
  state: CommandExecutionState;
  message: string;
  commandId: string;
  updatedAt: string;
}

interface AgriVerseContextType {
  // Experience Mode, Language & Theme Mode (Farmer Mode default, persisted in localStorage)
  experienceMode: ExperienceMode;
  setExperienceMode: (mode: ExperienceMode) => void;
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  toggleThemeMode: () => void;

  // Navigation & Auth/Demo state
  activeView: ViewModule;
  setActiveView: (view: ViewModule) => void;
  isDemoMode: boolean;
  isAuthenticated: boolean;
  currentUserProfile: UserProfile | null;
  signInWithAccount: (params: { email: string; phone?: string; password?: string }) => Promise<void>;
  signOutAccount: () => Promise<void>;
  enterDemoMode: () => void;
  resetDemoData: () => void;

  // Selected Farm & Field (Synchronized across 3D FarmTwin & Dashboards)
  selectedFarmId: string;
  setSelectedFarmId: (id: string) => void;
  selectedFieldId: string;
  setSelectedFieldId: (id: string) => void;
  selectedFarm: Farm;
  selectedField: Field;

  // Core Entities
  farms: Farm[];
  fields: Field[];
  farmFields: Field[];
  devices: Device[];
  schedules: IrrigationSchedule[];
  auditLogs: AuditEvent[];
  notifications: FarmNotification[];
  scenarios: FarmScenario[];
  marketRecords: MarketRecord[];
  marketplaceListings: MarketplaceListing[];
  buyerInquiries: BuyerInquiry[];
  expenses: ExpenseRecord[];
  incomes: IncomeRecord[];
  schemes: GovernmentScheme[];
  equipmentRentals: EquipmentRentalItem[];
  sensorHistory: Record<string, SensorReadingPoint[]>;
  chatMessages: ChatMessage[];
  setChatMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  fieldCommandStates: Record<string, FieldCommandState>;

  // Actions
  createFarm: (farm: Omit<Farm, 'id' | 'createdAt' | 'emergencyStopActive'>) => Farm;
  createField: (field: Omit<Field, 'id' | 'lastUpdated' | 'pumpRuntimeTodayMin'>) => Field;
  triggerIrrigationCommand: (params: {
    fieldId: string;
    action: 'START_PUMP' | 'STOP_PUMP';
    durationMinutes?: number;
    actor?: string;
  }) => { allowed: boolean; reason: string; commandId: string; executionState: CommandExecutionState };
  toggleFarmEmergencyStop: (farmId: string) => void;
  setDeviceStatus: (deviceId: string, status: DeviceStatus) => void;
  addSchedule: (sched: Omit<IrrigationSchedule, 'id' | 'lastRunStatus'>) => void;
  toggleScheduleEnabled: (schedId: string) => void;
  saveScenario: (scenario: Omit<FarmScenario, 'id'>) => FarmScenario;
  addExpense: (exp: Omit<ExpenseRecord, 'id'>) => void;
  updateExpense: (exp: ExpenseRecord) => void;
  deleteExpense: (id: string) => void;
  addIncome: (inc: Omit<IncomeRecord, 'id'>) => void;
  addMarketplaceListing: (listing: Omit<MarketplaceListing, 'id' | 'inquiriesCount' | 'status'>) => void;
  addBuyerInquiry: (inq: Omit<BuyerInquiry, 'id' | 'timestamp' | 'status'>) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
}

const PREFS_STORAGE_KEY = 'agriverse_ai_prefs_v2';
const DEMO_STORAGE_KEY = 'agriverse_ai_demo_sandbox_v2';

const AgriVerseContext = createContext<AgriVerseContextType | null>(null);

export const AgriVerseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const getInitialView = (): ViewModule => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'dashboard';
      const v = params.get('view') as ViewModule;
      if (v) return v;
    }
    return 'landing';
  };

  const loadPref = <T,>(key: string, fallback: T): T => {
    try {
      const raw = localStorage.getItem(`${PREFS_STORAGE_KEY}_${key}`);
      if (raw) return JSON.parse(raw) as T;
    } catch {
      // ignore storage errors
    }
    return fallback;
  };

  const [experienceMode, setExperienceMode] = useState<ExperienceMode>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const m = params.get('mode');
      if (m === 'advanced' || m === 'farmer') return m;
    }
    return loadPref<ExperienceMode>('experienceMode', 'farmer');
  });

  const [language, setLanguage] = useState<AppLanguage>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const l = params.get('lang') as AppLanguage;
      if (l === 'kn' || l === 'en' || l === 'hi') return l;
    }
    return loadPref<AppLanguage>('language', 'en');
  });

  const [themeMode, setThemeMode] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const th = params.get('theme') as ThemeMode;
      if (th === 'light' || th === 'dark') return th;
    }
    return loadPref<ThemeMode>('themeMode', 'light');
  });

  const toggleThemeMode = useCallback(() => {
    setThemeMode((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', themeMode === 'dark');
      document.documentElement.lang = language;
    }
  }, [themeMode, language]);

  const [activeView, setActiveView] = useState<ViewModule>(getInitialView);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(true);
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return true;
    }
    return false;
  });

  const [farms, setFarms] = useState<Farm[]>(INITIAL_FARMS);
  const [fields, setFields] = useState<Field[]>(INITIAL_FIELDS);
  const [devices, setDevices] = useState<Device[]>(INITIAL_DEVICES);
  const [schedules, setSchedules] = useState<IrrigationSchedule[]>(INITIAL_SCHEDULES);
  const [auditLogs, setAuditLogs] = useState<AuditEvent[]>(INITIAL_AUDIT_LOGS);
  const [notifications, setNotifications] = useState<FarmNotification[]>(INITIAL_NOTIFICATIONS);
  const [scenarios, setScenarios] = useState<FarmScenario[]>(INITIAL_SCENARIOS);
  const [marketRecords] = useState<MarketRecord[]>(INITIAL_MARKET_RECORDS);
  const [marketplaceListings, setMarketplaceListings] = useState<MarketplaceListing[]>(
    INITIAL_MARKETPLACE_LISTINGS
  );
  const [buyerInquiries, setBuyerInquiries] = useState<BuyerInquiry[]>(INITIAL_BUYER_INQUIRIES);
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(INITIAL_EXPENSES);
  const [incomes, setIncomes] = useState<IncomeRecord[]>(INITIAL_INCOMES);
  const [schemes] = useState<GovernmentScheme[]>(INITIAL_SCHEMES);
  const [equipmentRentals] = useState<EquipmentRentalItem[]>(INITIAL_EQUIPMENT_RENTALS);
  const [sensorHistory, setSensorHistory] =
    useState<Record<string, SensorReadingPoint[]>>(INITIAL_SENSOR_HISTORY);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(INITIAL_CHAT_HISTORY);
  const [fieldCommandStates, setFieldCommandStates] = useState<Record<string, FieldCommandState>>({
    'field-zone-b': {
      state: 'running',
      message: 'Watering is currently running (Simulated Pump ON)',
      commandId: 'CMD-M28FA9-8192',
      updatedAt: '06:15 IST',
    },
  });

  const [selectedFarmId, setSelectedFarmId] = useState<string>(farms[0]?.id || 'farm-sahyadri');
  const [selectedFieldId, setSelectedFieldId] = useState<string>(
    fields[0]?.id || 'field-zone-a'
  );

  // Hydrate farm data from Google Cloud SQL PostgreSQL via backend APIs
  const hydrateFarmWorkspaceFromBackend = useCallback(async () => {
    try {
      const remoteFarms = await farmService.listFarms();
      if (remoteFarms && remoteFarms.length > 0) {
        setFarms(remoteFarms);
        const primaryFarmId = remoteFarms[0].id;
        const [
          allFieldsArrays,
          farmDevices,
          farmSchedules,
          farmExpenses,
          farmIncomes,
          farmNotifs,
          farmLogs,
        ] = await Promise.all([
          Promise.all(remoteFarms.map((f) => fieldService.listFields(f.id))),
          deviceService.listDevices(primaryFarmId),
          irrigationService.listSchedules(primaryFarmId),
          financeService.listExpenses(primaryFarmId),
          financeService.listIncomes(primaryFarmId),
          notificationService.listNotifications(primaryFarmId),
          notificationService.listActivityLogs(primaryFarmId),
        ]);

        const flatFields = allFieldsArrays.flat();
        if (flatFields.length > 0) setFields(flatFields);
        if (farmDevices.length > 0) setDevices(farmDevices);
        if (farmSchedules.length > 0) setSchedules(farmSchedules);
        if (farmExpenses.length > 0) setExpenses(farmExpenses);
        if (farmIncomes.length > 0) setIncomes(farmIncomes);
        if (farmNotifs.length > 0) setNotifications(farmNotifs);
        if (farmLogs.length > 0) setAuditLogs(farmLogs);
      }
    } catch {
      // Keep local fallback state if offline
    }
  }, []);

  // Listen to Firebase Auth state changes for real user session restoration
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const token = await firebaseUser.getIdToken();
          setDemoSessionMode(false);
          setAuthTokens(token, firebaseUser.refreshToken);
          const profile = await authService.getProfile();
          setCurrentUserProfile(profile);
          setIsDemoMode(false);
          setIsAuthenticated(true);
          await hydrateFarmWorkspaceFromBackend();
        } catch {
          // Fallback if token sync fails
        }
      }
    });
    return () => unsubscribe();
  }, [hydrateFarmWorkspaceFromBackend]);

  useEffect(() => {
    hydrateFarmWorkspaceFromBackend();
  }, [hydrateFarmWorkspaceFromBackend]);

  // Persist ONLY UI preferences (experienceMode, language, themeMode) in localStorage.
  // Business data is persisted in Google Cloud SQL PostgreSQL via backend APIs.
  useEffect(() => {
    try {
      localStorage.setItem(`${PREFS_STORAGE_KEY}_experienceMode`, JSON.stringify(experienceMode));
      localStorage.setItem(`${PREFS_STORAGE_KEY}_language`, JSON.stringify(language));
      localStorage.setItem(`${PREFS_STORAGE_KEY}_themeMode`, JSON.stringify(themeMode));
    } catch {
      // ignore quota errors
    }
  }, [experienceMode, language, themeMode]);

  const selectedFarm = farms.find((f) => f.id === selectedFarmId) || farms[0];
  const farmFields = fields.filter((f) => f.farmId === selectedFarm.id);
  const selectedField =
    farmFields.find((f) => f.id === selectedFieldId) || farmFields[0] || fields[0];

  const signInWithAccount = useCallback(
    async (params: { email: string; phone?: string; password?: string }) => {
      const authRes = await authService.login(params);
      setCurrentUserProfile(authRes.profile);
      setIsDemoMode(false);
      setIsAuthenticated(true);
      await hydrateFarmWorkspaceFromBackend();
      setActiveView('dashboard');
    },
    [hydrateFarmWorkspaceFromBackend]
  );

  const signOutAccount = useCallback(async () => {
    await authService.logout();
    setCurrentUserProfile(null);
    setIsDemoMode(true);
    setIsAuthenticated(false);
    setActiveView('landing');
  }, []);

  const enterDemoMode = useCallback(() => {
    setDemoSessionMode(true);
    setIsDemoMode(true);
    setIsAuthenticated(true);
    setActiveView('dashboard');
  }, []);

  const resetDemoData = useCallback(() => {
    // Only resets local Demo Mode sandbox state; never deletes real farmer records in Cloud SQL
    Object.keys(localStorage).forEach((k) => {
      if (k.startsWith(DEMO_STORAGE_KEY)) localStorage.removeItem(k);
    });
    setFarms(INITIAL_FARMS);
    setFields(INITIAL_FIELDS);
    setDevices(INITIAL_DEVICES);
    setSchedules(INITIAL_SCHEDULES);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setScenarios(INITIAL_SCENARIOS);
    setMarketplaceListings(INITIAL_MARKETPLACE_LISTINGS);
    setBuyerInquiries(INITIAL_BUYER_INQUIRIES);
    setExpenses(INITIAL_EXPENSES);
    setIncomes(INITIAL_INCOMES);
    setSensorHistory(INITIAL_SENSOR_HISTORY);
    setChatMessages(INITIAL_CHAT_HISTORY);
    setSelectedFarmId(INITIAL_FARMS[0].id);
    setSelectedFieldId(INITIAL_FIELDS[0].id);
    setFieldCommandStates({
      'field-zone-b': {
        state: 'running',
        message: 'Watering is currently running (Simulated Pump ON)',
        commandId: 'CMD-M28FA9-8192',
        updatedAt: '06:15 IST',
      },
    });
  }, []);

  const createFarm = useCallback(
    (farmData: Omit<Farm, 'id' | 'createdAt' | 'emergencyStopActive'>) => {
      const tempFarm: Farm = {
        ...farmData,
        id: `farm-${Date.now()}`,
        emergencyStopActive: false,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setFarms((prev) => [...prev, tempFarm]);
      setSelectedFarmId(tempFarm.id);
      const audit = buildAuditEvent({
        actor: isDemoMode ? 'Farmer Operator (Demo)' : currentUserProfile?.fullName || 'Farmer Owner',
        action: `CREATE_FARM (${tempFarm.name})`,
        targetResource: tempFarm.name,
        validationOutcome: 'passed',
        executionStatus: 'executed',
        commandId: `CMD-FRM-${Date.now().toString(36).toUpperCase()}`,
        details: `Registered ${tempFarm.totalAreaAcres} acres in ${tempFarm.district}, ${tempFarm.state}.`,
      });
      setAuditLogs((prev) => [audit, ...prev]);
      farmService
        .createFarm(farmData)
        .then((persistedFarm) => {
          setFarms((prev) => prev.map((f) => (f.id === tempFarm.id ? persistedFarm : f)));
          setSelectedFarmId((curr) => (curr === tempFarm.id ? persistedFarm.id : curr));
        })
        .catch(() => {});
      return tempFarm;
    },
    [isDemoMode, currentUserProfile]
  );

  const createField = useCallback(
    (fieldData: Omit<Field, 'id' | 'lastUpdated' | 'pumpRuntimeTodayMin'>) => {
      const tempField: Field = {
        ...fieldData,
        id: `field-${Date.now()}`,
        pumpRuntimeTodayMin: 0,
        lastUpdated: 'Just now',
      };
      setFields((prev) => [...prev, tempField]);
      setSelectedFieldId(tempField.id);

      setSensorHistory((prev) => ({
        ...prev,
        [tempField.id]: [
          {
            timestamp: '06:00',
            soilMoistureVwcPct: tempField.soilMoistureVwcPct - 1.5,
            temperatureC: 24.0,
            humidityPct: 70,
            waterLevelPct: 80,
          },
          {
            timestamp: '12:00',
            soilMoistureVwcPct: tempField.soilMoistureVwcPct,
            temperatureC: tempField.ambientTempC,
            humidityPct: tempField.humidityPct,
            waterLevelPct: 80,
          },
        ],
      }));

      const newDevice: Device = {
        id: `dev-${Date.now()}`,
        farmId: tempField.farmId,
        fieldId: tempField.id,
        name: `${tempField.zoneCode} Soil & Valve Sensor`,
        type: 'soil-sensor',
        status: 'online',
        batteryPct: 100,
        signalRssiDbm: -62,
        firmwareVersion: 'v3.2.0-tls',
        lastSeen: 'Just now',
        lastMeasurement: `${tempField.soilMoistureVwcPct}% VWC · ${tempField.ambientTempC}°C`,
        mqttTopic: `agriverse/${tempField.farmId}/${tempField.id}/telemetry`,
      };
      setDevices((prev) => [...prev, newDevice]);

      const audit = buildAuditEvent({
        actor: isDemoMode ? 'Farmer Operator (Demo)' : currentUserProfile?.fullName || 'Farmer Owner',
        action: `CREATE_FIELD (${tempField.name})`,
        targetResource: tempField.zoneCode,
        validationOutcome: 'passed',
        executionStatus: 'executed',
        commandId: `CMD-FLD-${Date.now().toString(36).toUpperCase()}`,
        details: `Created ${tempField.sizeAcres} acre plot for ${tempField.cropType} (${tempField.irrigationMethod}).`,
      });
      setAuditLogs((prev) => [audit, ...prev]);

      fieldService
        .createField(tempField.farmId, fieldData)
        .then((persistedField) => {
          setFields((prev) => prev.map((f) => (f.id === tempField.id ? persistedField : f)));
          setSelectedFieldId((curr) => (curr === tempField.id ? persistedField.id : curr));
        })
        .catch(() => {});

      return tempField;
    },
    [isDemoMode, currentUserProfile]
  );

  const triggerIrrigationCommand = useCallback(
    (params: {
      fieldId: string;
      action: 'START_PUMP' | 'STOP_PUMP';
      durationMinutes?: number;
      actor?: string;
    }) => {
      const targetField = fields.find((f) => f.id === params.fieldId);
      if (!targetField) {
        return {
          allowed: false,
          reason: 'Field not found',
          commandId: 'ERR',
          executionState: 'failed' as CommandExecutionState,
        };
      }
      const targetFarm = farms.find((f) => f.id === targetField.farmId) || farms[0];
      const fieldDevices = devices.filter((d) => d.fieldId === targetField.id);
      const hasOfflineDevice = fieldDevices.some(
        (d) => d.status === 'offline' || d.status === 'fault'
      );

      const validation = validateIrrigationCommand({
        action: params.action,
        farm: targetFarm,
        field: targetField,
        fieldDevices,
        requestedDurationMin: params.durationMinutes || 30,
      });

      let execState: CommandExecutionState = 'failed';
      if (!validation.allowed) {
        execState = hasOfflineDevice ? 'device-not-connected' : 'failed';
      } else {
        execState = params.action === 'START_PUMP' ? 'running' : 'stopped';
      }

      setFieldCommandStates((prev) => ({
        ...prev,
        [targetField.id]: {
          state: execState,
          message: validation.reason,
          commandId: validation.commandId,
          updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      }));

      const audit = buildAuditEvent({
        actor: params.actor || 'Farmer Operator (Confirmed)',
        action: `${params.action === 'START_PUMP' ? 'Start Watering' : 'Stop Watering'} (${targetField.zoneCode})`,
        targetResource: `${targetField.name} Pump`,
        validationOutcome: validation.validationOutcome,
        executionStatus: validation.allowed ? 'simulated-ack' : 'rejected',
        commandId: validation.commandId,
        details: `[${isDemoMode ? 'SIMULATED DEMO' : 'VERIFIED COMMAND'}] ${validation.reason}`,
      });
      setAuditLogs((prev) => [audit, ...prev]);

      if (validation.allowed) {
        const isStarting = params.action === 'START_PUMP';
        setFields((prev) =>
          prev.map((f) => {
            if (f.id !== targetField.id) return f;
            const nextVwc = isStarting
              ? Math.min(62, Number((f.soilMoistureVwcPct + 4.5).toFixed(1)))
              : f.soilMoistureVwcPct;
            return {
              ...f,
              pumpActive: isStarting,
              soilMoistureVwcPct: nextVwc,
              pumpRuntimeTodayMin: isStarting
                ? f.pumpRuntimeTodayMin + (params.durationMinutes || 30)
                : f.pumpRuntimeTodayMin,
              lastUpdated: 'Just now (Simulated Command)',
            };
          })
        );

        const notif: FarmNotification = {
          id: `notif-${Date.now()}`,
          farmId: targetFarm.id,
          title: isStarting
            ? `Watering Started (Simulated): ${targetField.zoneCode}`
            : `Watering Stopped (Simulated): ${targetField.zoneCode}`,
          message: `${validation.commandId}: ${validation.reason}`,
          category: 'irrigation',
          severity: 'info',
          timestamp: 'Just now',
          read: false,
          linkedModule: 'irrigation',
          linkedRecordId: targetField.id,
        };
        setNotifications((prev) => [notif, ...prev]);
      }

      irrigationService
        .executeCommand({
          fieldId: params.fieldId,
          action: params.action,
          durationMinutes: params.durationMinutes,
          actorLabel: params.actor,
        })
        .then((res) => {
          if (res.updatedField) {
            setFields((prev) =>
              prev.map((f) => (f.id === res.updatedField.id ? res.updatedField : f))
            );
          }
        })
        .catch(() => {});

      return {
        allowed: validation.allowed,
        reason: validation.reason,
        commandId: validation.commandId,
        executionState: execState,
      };
    },
    [fields, farms, devices, isDemoMode]
  );

  const toggleFarmEmergencyStop = useCallback((farmId: string) => {
    setFarms((prev) =>
      prev.map((f) => {
        if (f.id !== farmId) return f;
        const nextState = !f.emergencyStopActive;
        if (nextState) {
          setFields((flds) =>
            flds.map((fl) => (fl.farmId === farmId ? { ...fl, pumpActive: false } : fl))
          );
        }
        const audit = buildAuditEvent({
          actor: 'Farmer Operator (Safety Override)',
          action: nextState ? 'ACTIVATE_EMERGENCY_STOP' : 'RESET_EMERGENCY_STOP',
          targetResource: f.name,
          validationOutcome: 'passed',
          executionStatus: 'simulated-ack',
          commandId: `CMD-ESTOP-${Date.now().toString(36).toUpperCase()}`,
          details: nextState
            ? 'All simulated pumps stopped immediately via fail-safe safety check.'
            : 'Emergency stop cleared; normal safety checks resumed.',
        });
        setAuditLogs((logs) => [audit, ...logs]);
        irrigationService.toggleEmergencyStop(farmId, nextState).catch(() => {});
        return { ...f, emergencyStopActive: nextState };
      })
    );
  }, []);

  const setDeviceStatus = useCallback((deviceId: string, status: DeviceStatus) => {
    deviceService.updateDeviceStatus(deviceId, status).catch(() => {});
    setDevices((prev) =>
      prev.map((d) => {
        if (d.id !== deviceId) return d;
        const updated = {
          ...d,
          status,
          lastSeen: status === 'online' ? 'Just now' : 'Not Connected (Simulated)',
        };

        if (status === 'offline' || status === 'fault') {
          setFields((flds) =>
            flds.map((f) => (f.id === d.fieldId ? { ...f, pumpActive: false } : f))
          );
          setFieldCommandStates((st) => ({
            ...st,
            [d.fieldId]: {
              state: 'device-not-connected',
              message: `Device "${d.name}" is not connected. Watering paused for safety.`,
              commandId: `CMD-DEV-${Date.now().toString(36).toUpperCase()}`,
              updatedAt: 'Just now',
            },
          }));
          const notif: FarmNotification = {
            id: `notif-dev-${Date.now()}`,
            farmId: d.farmId,
            title: `Sensor Not Connected: ${d.name}`,
            message: `${d.name} stopped responding. Local safety check paused automatic watering for this field until reconnected.`,
            category: 'device-offline',
            severity: 'critical',
            timestamp: 'Just now',
            read: false,
            linkedModule: 'devices',
            linkedRecordId: d.id,
          };
          setNotifications((n) => [notif, ...n]);
        } else {
          setFieldCommandStates((st) => ({
            ...st,
            [d.fieldId]: {
              state: 'stopped',
              message: `Device "${d.name}" reconnected and ready.`,
              commandId: `CMD-DEV-${Date.now().toString(36).toUpperCase()}`,
              updatedAt: 'Just now',
            },
          }));
        }

        const audit = buildAuditEvent({
          actor: 'Equipment Simulator (Demo)',
          action: `SET_DEVICE_STATE_${status.toUpperCase()}`,
          targetResource: d.name,
          validationOutcome: status === 'online' ? 'passed' : 'warning',
          executionStatus: 'simulated-ack',
          commandId: `CMD-DEV-${Date.now().toString(36).toUpperCase()}`,
          details: `Device "${d.name}" transitioned to ${status.toUpperCase()} state.`,
        });
        setAuditLogs((logs) => [audit, ...logs]);

        return updated;
      })
    );
  }, []);

  const addSchedule = useCallback(
    (sched: Omit<IrrigationSchedule, 'id' | 'lastRunStatus'>) => {
      const tempSched: IrrigationSchedule = {
        ...sched,
        id: `sched-${Date.now()}`,
        lastRunStatus: 'pending',
      };
      setSchedules((prev) => [tempSched, ...prev]);

      const audit = buildAuditEvent({
        actor: 'Farmer Operator (Demo)',
        action: `CREATE_IRRIGATION_SCHEDULE (${sched.fieldName})`,
        targetResource: sched.fieldName,
        validationOutcome: 'passed',
        executionStatus: 'simulated-ack',
        commandId: `CMD-SCH-${Date.now().toString(36).toUpperCase()}`,
        details: `Scheduled ${sched.durationMinutes} min at ${sched.startTime} on ${sched.daysOfWeek.join(', ')} (when soil water < ${sched.moistureTriggerBelowPct}%).`,
      });
      setAuditLogs((prev) => [audit, ...prev]);
      irrigationService
        .createSchedule(sched.farmId, sched)
        .then((persisted) => {
          setSchedules((prev) => prev.map((s) => (s.id === tempSched.id ? persisted : s)));
        })
        .catch(() => {});
    },
    []
  );

  const toggleScheduleEnabled = useCallback((schedId: string) => {
    setSchedules((prev) =>
      prev.map((s) => {
        if (s.id !== schedId) return s;
        const nextEnabled = !s.enabled;
        irrigationService.updateSchedule(schedId, { enabled: nextEnabled }).catch(() => {});
        return { ...s, enabled: nextEnabled };
      })
    );
  }, []);

  const saveScenario = useCallback((scenarioData: Omit<FarmScenario, 'id'>) => {
    const newScenario: FarmScenario = {
      ...scenarioData,
      id: `scen-${Date.now()}`,
    };
    setScenarios((prev) => [...prev, newScenario]);
    return newScenario;
  }, []);

  const addExpense = useCallback((exp: Omit<ExpenseRecord, 'id'>) => {
    const tempExp: ExpenseRecord = {
      ...exp,
      id: `exp-${Date.now()}`,
    };
    setExpenses((prev) => [tempExp, ...prev]);
    financeService
      .createExpense(exp.farmId, exp)
      .then((persisted) => {
        setExpenses((prev) => prev.map((e) => (e.id === tempExp.id ? persisted : e)));
      })
      .catch(() => {});
  }, []);

  const updateExpense = useCallback((updated: ExpenseRecord) => {
    setExpenses((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    financeService.updateExpense(updated.id, updated).catch(() => {});
  }, []);

  const deleteExpense = useCallback((id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    financeService.deleteExpense(id).catch(() => {});
  }, []);

  const addIncome = useCallback((inc: Omit<IncomeRecord, 'id'>) => {
    const tempInc: IncomeRecord = {
      ...inc,
      id: `inc-${Date.now()}`,
    };
    setIncomes((prev) => [tempInc, ...prev]);
    financeService
      .createIncome(inc.farmId, inc)
      .then((persisted) => {
        setIncomes((prev) => prev.map((i) => (i.id === tempInc.id ? persisted : i)));
      })
      .catch(() => {});
  }, []);

  const addMarketplaceListing = useCallback(
    (listing: Omit<MarketplaceListing, 'id' | 'inquiriesCount' | 'status'>) => {
      const newListing: MarketplaceListing = {
        ...listing,
        id: `lst-${Date.now()}`,
        status: 'Available',
        inquiriesCount: 0,
      };
      setMarketplaceListings((prev) => [newListing, ...prev]);
    },
    []
  );

  const addBuyerInquiry = useCallback(
    (inq: Omit<BuyerInquiry, 'id' | 'timestamp' | 'status'>) => {
      const newInq: BuyerInquiry = {
        ...inq,
        id: `inq-${Date.now()}`,
        timestamp: 'Just now (Simulated Inquiry)',
        status: 'New',
      };
      setBuyerInquiries((prev) => [newInq, ...prev]);
      setMarketplaceListings((prev) =>
        prev.map((l) =>
          l.id === inq.listingId
            ? { ...l, inquiriesCount: l.inquiriesCount + 1, status: 'Under Inquiry' }
            : l
        )
      );
    },
    []
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
    notificationService.markRead(id).catch(() => {});
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  // Expose sensorService for active field telemetry sync
  useEffect(() => {
    if (!selectedField?.id) return;
    sensorService
      .getSensorHistory(selectedField.id)
      .then((pts) => {
        if (pts && pts.length > 0) {
          setSensorHistory((prev) => ({ ...prev, [selectedField.id]: pts }));
        }
      })
      .catch(() => {});
  }, [selectedField?.id]);

  return (
    <AgriVerseContext.Provider
      value={{
        experienceMode,
        setExperienceMode,
        language,
        setLanguage,
        themeMode,
        setThemeMode,
        toggleThemeMode,
        activeView,
        setActiveView,
        isDemoMode,
        isAuthenticated,
        currentUserProfile,
        signInWithAccount,
        signOutAccount,
        enterDemoMode,
        resetDemoData,
        selectedFarmId,
        setSelectedFarmId,
        selectedFieldId,
        setSelectedFieldId,
        selectedFarm,
        selectedField,
        farms,
        fields,
        farmFields,
        devices,
        schedules,
        auditLogs,
        notifications,
        scenarios,
        marketRecords,
        marketplaceListings,
        buyerInquiries,
        expenses,
        incomes,
        schemes,
        equipmentRentals,
        sensorHistory,
        chatMessages,
        setChatMessages,
        fieldCommandStates,
        createFarm,
        createField,
        triggerIrrigationCommand,
        toggleFarmEmergencyStop,
        setDeviceStatus,
        addSchedule,
        toggleScheduleEnabled,
        saveScenario,
        addExpense,
        updateExpense,
        deleteExpense,
        addIncome,
        addMarketplaceListing,
        addBuyerInquiry,
        markNotificationRead,
        markAllNotificationsRead,
      }}
    >
      {children}
    </AgriVerseContext.Provider>
  );
};

export const useAgriVerse = () => {
  const ctx = useContext(AgriVerseContext);
  if (!ctx) throw new Error('useAgriVerse must be used within AgriVerseProvider');
  return ctx;
};
