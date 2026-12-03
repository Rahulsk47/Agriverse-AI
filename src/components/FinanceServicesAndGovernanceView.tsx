import React, { useState } from 'react';
import { useAgriVerse } from '../context/AgriVerseContext';
import { calculateFinancialSummary } from '../utils/farmLogic';
import { ExpenseCategory, ExpenseRecord } from '../types/agriverse';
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
import {
  Wallet,
  Plus,
  Edit3,
  Trash2,
  Building2,
  Tractor,
  Bell,
  FileSpreadsheet,
  RotateCcw,
  ExternalLink,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Store,
  IndianRupee,
} from 'lucide-react';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Seeds',
  'Fertilizer',
  'Labour',
  'Irrigation',
  'Energy',
  'Machinery',
  'Transport',
  'Other',
];

export const FinanceServicesAndGovernanceView: React.FC = () => {
  const {
    activeView,
    setActiveView,
    selectedFarm,
    selectedField,
    expenses,
    incomes,
    schemes,
    equipmentRentals,
    notifications,
    auditLogs,
    addExpense,
    updateExpense,
    deleteExpense,
    addIncome,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
    experienceMode,
    language,
  } = useAgriVerse();

  const t = getTranslation(language);
  const isFarmerMode = experienceMode === 'farmer';

  // Expense Form / Edit State
  const [activeEntryTab, setActiveEntryTab] = useState<'expense' | 'sale'>('expense');
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Fertilizer');
  const [expCrop, setExpCrop] = useState(selectedField.cropType || 'Tomato (Arka Rakshak F1)');
  const [expDesc, setExpDesc] = useState('');
  const [expEstimated, setExpEstimated] = useState('');
  const [expActual, setExpActual] = useState('');
  const [expDate, setExpDate] = useState('2026-10-29');
  const [expError, setExpError] = useState('');
  const [expSuccess, setExpSuccess] = useState('');
  const [cropFilter, setCropFilter] = useState('All');

  // Record Crop Sale State
  const [saleCrop, setSaleCrop] = useState(selectedField.cropType || 'Tomato (Arka Rakshak F1)');
  const [saleQty, setSaleQty] = useState('');
  const [salePricePerQtl, setSalePricePerQtl] = useState('');
  const [saleBuyer, setSaleBuyer] = useState('Kolar APMC Trader');
  const [saleDate, setSaleDate] = useState('2026-10-29');
  const [saleError, setSaleError] = useState('');
  const [saleSuccess, setSaleSuccess] = useState('');

  // Notifications Filter
  const [notifSeverityFilter, setNotifSeverityFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');

  // Rental Booking Feedback
  const [bookedEquipmentId, setBookedEquipmentId] = useState<string | null>(null);
  const [resetConfirmationMsg, setResetConfirmationMsg] = useState('');

  const allFarmExpenses = expenses.filter((e) => e.farmId === selectedFarm.id);
  const farmExpenses = allFarmExpenses.filter(
    (e) => cropFilter === 'All' || e.cropName === cropFilter
  );

  const farmIncomes = incomes.filter((i) => i.farmId === selectedFarm.id);
  const summary = calculateFinancialSummary(
    allFarmExpenses,
    farmIncomes,
    selectedFarm.cultivatedAreaAcres
  );

  const handleSaveExpenseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setExpError('');
    setExpSuccess('');

    const actNum = parseFloat(expActual);
    const estNum = expEstimated.trim() ? parseFloat(expEstimated) : actNum;

    if (!expDesc.trim()) {
      setExpError('Please enter what you spent money on.');
      return;
    }
    if (Number.isNaN(actNum) || actNum <= 0) {
      setExpError('Please enter a valid amount spent in ₹.');
      return;
    }

    if (editingExpenseId) {
      updateExpense({
        id: editingExpenseId,
        farmId: selectedFarm.id,
        fieldId: selectedField.id,
        cropName: expCrop,
        category: expCategory,
        description: expDesc.trim(),
        estimatedAmountInr: Number.isNaN(estNum) ? actNum : estNum,
        actualAmountInr: actNum,
        date: expDate,
      });
      setExpSuccess(`Updated expense "${expDesc.trim()}" (${formatIndianRupee(actNum)}).`);
      setEditingExpenseId(null);
    } else {
      addExpense({
        farmId: selectedFarm.id,
        fieldId: selectedField.id,
        cropName: expCrop,
        category: expCategory,
        description: expDesc.trim(),
        estimatedAmountInr: Number.isNaN(estNum) ? actNum : estNum,
        actualAmountInr: actNum,
        date: expDate,
      });
      setExpSuccess(`Saved expense "${expDesc.trim()}" (${formatIndianRupee(actNum)}).`);
    }

    setExpDesc('');
    setExpEstimated('');
    setExpActual('');
  };

  const handleRecordCropSaleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaleError('');
    setSaleSuccess('');

    const qtyNum = parseFloat(saleQty);
    const priceNum = parseFloat(salePricePerQtl);

    if (Number.isNaN(qtyNum) || qtyNum <= 0) {
      setSaleError('Enter a valid quantity sold in Quintals.');
      return;
    }
    if (Number.isNaN(priceNum) || priceNum <= 0) {
      setSaleError('Enter a valid selling price per Quintal in ₹.');
      return;
    }

    const totalSaleInr = Math.round(qtyNum * priceNum);
    addIncome({
      farmId: selectedFarm.id,
      cropName: saleCrop,
      quantityQuintals: qtyNum,
      pricePerQuintalInr: priceNum,
      totalAmountInr: totalSaleInr,
      status: 'Recorded Sale',
      buyerOrMandi: saleBuyer.trim() || 'Local Mandi Buyer',
      date: saleDate,
    });

    setSaleQty('');
    setSalePricePerQtl('');
    setSaleSuccess(
      `Recorded crop sale of ${qtyNum} Quintals of ${saleCrop} for ${formatIndianRupee(totalSaleInr)}.`
    );
  };

  const startEditExpense = (exp: ExpenseRecord) => {
    setActiveEntryTab('expense');
    setEditingExpenseId(exp.id);
    setExpCategory(exp.category);
    setExpCrop(exp.cropName);
    setExpDesc(exp.description);
    setExpEstimated(String(exp.estimatedAmountInr));
    setExpActual(String(exp.actualAmountInr));
    setExpDate(exp.date);
    setExpError('');
    setExpSuccess('');
  };

  // Group expenses by category for chart
  const categoryChartData = EXPENSE_CATEGORIES.map((cat) => {
    const items = farmExpenses.filter((e) => e.category === cat);
    return {
      category: cat,
      Planned: items.reduce((s, i) => s + i.estimatedAmountInr, 0),
      Spent: items.reduce((s, i) => s + i.actualAmountInr, 0),
    };
  }).filter((d) => d.Planned > 0 || d.Spent > 0);

  // Group expenses by Crop & by Month for Section 11
  const cropExpenseSummary = Array.from(new Set(allFarmExpenses.map((e) => e.cropName))).map(
    (crop) => {
      const total = allFarmExpenses
        .filter((e) => e.cropName === crop)
        .reduce((sum, item) => sum + item.actualAmountInr, 0);
      return { crop, total };
    }
  );

  const monthlySpendingSummary = Array.from(
    new Set(allFarmExpenses.map((e) => e.date.slice(0, 7)))
  )
    .sort()
    .map((monthKey) => {
      const total = allFarmExpenses
        .filter((e) => e.date.startsWith(monthKey))
        .reduce((sum, item) => sum + item.actualAmountInr, 0);
      return { monthKey, total };
    });

  const handleDownloadCsvReport = () => {
    const headers = ['Type,Date,Category_Or_Status,Crop,Description,Estimated_INR,Actual_Or_Total_INR'];
    const expRows = farmExpenses.map(
      (e) =>
        `Expense,${e.date},${e.category},"${e.cropName}","${e.description}",${e.estimatedAmountInr},${e.actualAmountInr}`
    );
    const incRows = farmIncomes.map(
      (i) =>
        `Income,${i.date},${i.status},"${i.cropName}","${i.buyerOrMandi}",0,${i.totalAmountInr}`
    );
    const csvContent = [...headers, ...expRows, ...incRows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agriverse_farm_report_${selectedFarm.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredNotifications = notifications.filter(
    (n) => notifSeverityFilter === 'all' || n.severity === notifSeverityFilter
  );

  return (
    <div className="space-y-6">
      {/* Top Sub-Navigation Header */}
      <div className="bg-white rounded-2xl border border-stone-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="text-xs font-mono text-emerald-800 uppercase">
            {activeView === 'finance'
              ? isFarmerMode
                ? 'Simple Farm Money & Profit Tracker'
                : 'FarmFinance Ledger & Crop Economics'
              : 'Government Schemes, Alerts & Farm Records'}
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-stone-900 mt-0.5">
            {activeView === 'finance' &&
              (isFarmerMode ? `${t.navMoney} — ${t.financeTitle}` : 'FarmFinance: Crop Economics, Expenses & Profitability')}
            {activeView === 'ruralconnect' &&
              (isFarmerMode ? 'Government Schemes & Tractor/Drone Rentals' : 'RuralConnect: Verified Schemes & CHC Equipment Rental')}
            {activeView === 'notifications' && 'Farm Alerts & Notifications'}
            {activeView === 'reports' &&
              (isFarmerMode ? 'Download Farm Reports & Reset Demo' : 'Reports, Data Export & System Settings')}
          </h1>
        </div>

        {/* Contextual Switcher */}
        {activeView === 'finance' ? (
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-stone-100 rounded-xl self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveView('finance')}
              className="px-3.5 py-2 text-xs font-bold rounded-lg bg-emerald-900 text-white shadow-sm flex items-center gap-1.5"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>{isFarmerMode ? "My Farm's Money" : 'FarmFinance'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('market')}
              className="px-3.5 py-2 text-xs font-bold rounded-lg text-stone-700 hover:text-stone-900 flex items-center gap-1.5"
            >
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{isFarmerMode ? "Today's Crop Prices" : 'MarketMind'}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('marketplace')}
              className="px-3.5 py-2 text-xs font-bold rounded-lg text-stone-700 hover:text-stone-900 flex items-center gap-1.5"
            >
              <Store className="w-3.5 h-3.5" />
              <span>{isFarmerMode ? 'Sell My Crop' : 'Buyer Marketplace'}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5 p-1 bg-stone-100 rounded-xl self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveView('finance')}
              className="px-3 py-1.5 text-xs font-semibold rounded-md text-stone-600 hover:text-stone-900"
            >
              {isFarmerMode ? "My Farm's Money" : 'FarmFinance'}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('ruralconnect')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'ruralconnect' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              {isFarmerMode ? 'Schemes & Rentals' : 'RuralConnect'}
            </button>
            <button
              type="button"
              onClick={() => setActiveView('notifications')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'notifications' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Alerts
            </button>
            <button
              type="button"
              onClick={() => setActiveView('reports')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'reports' ? 'bg-white text-stone-900 shadow-sm' : 'text-stone-600 hover:text-stone-900'
              }`}
            >
              Reports & Reset
            </button>
          </div>
        )}
      </div>

      {/* VIEW 1: MY FARM'S MONEY (SECTION 11 — SIMPLE FARMER FINANCE) */}
      {activeView === 'finance' && (
        <div className="space-y-6">
          {/* 4 Simple Financial Cards: Money Spent, Money Earned, Expected Profit (Estimated), Crop Expenses */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <div className="text-xs font-bold text-stone-500 uppercase">{t.moneySpent}</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-stone-900 mt-1">
                {formatIndianRupee(summary.totalActualExpensesInr)}
              </div>
              <div className="text-xs text-stone-500 mt-1 font-mono tabular-nums">
                Planned Budget: {formatIndianRupee(summary.totalEstimatedExpensesInr)}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <div className="text-xs font-bold text-stone-500 uppercase">{t.moneyEarned}</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-emerald-900 mt-1">
                {formatIndianRupee(summary.recordedIncomeInr)}
              </div>
              <div className="text-xs text-stone-600 mt-1">
                Realized Cash Today:{' '}
                <strong className={summary.realizedNetProfitInr >= 0 ? 'text-emerald-900' : 'text-red-700'}>
                  {summary.realizedNetProfitInr >= 0 ? '+' : '-'}
                  {formatIndianRupee(Math.abs(summary.realizedNetProfitInr))}
                </strong>
              </div>
            </div>

            <div className="bg-amber-50/70 rounded-2xl border border-amber-200 p-4 shadow-sm">
              <div className="text-xs font-bold text-amber-950 uppercase">{t.expectedProfit}</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-amber-900 mt-1">
                {summary.projectedFullSeasonNetInr >= 0 ? '+' : '-'}
                {formatIndianRupee(Math.abs(summary.projectedFullSeasonNetInr))}
              </div>
              <div className="text-[11px] text-amber-900 mt-1">
                Includes {formatIndianRupee(summary.projectedIncomeInr)} estimated future harvest (Not guaranteed)
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm">
              <div className="text-xs font-bold text-stone-500 uppercase">{t.cropExpenses}</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-stone-900 mt-1">
                {formatIndianRupee(summary.actualCostPerAcreInr)} / Acre
              </div>
              <div className="text-xs text-stone-600 mt-1">
                Across {selectedFarm.cultivatedAreaAcres} cultivated acres
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Add Expense OR Record Crop Sale */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2 p-1 bg-stone-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setActiveEntryTab('expense')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                    activeEntryTab === 'expense'
                      ? 'bg-emerald-900 text-white shadow-sm'
                      : 'text-stone-700 hover:text-stone-900'
                  }`}
                >
                  + {t.addExpenseBtn}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveEntryTab('sale')}
                  className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-colors ${
                    activeEntryTab === 'sale'
                      ? 'bg-emerald-900 text-white shadow-sm'
                      : 'text-stone-700 hover:text-stone-900'
                  }`}
                >
                  + {t.recordSaleBtn}
                </button>
              </div>

              {activeEntryTab === 'expense' ? (
                <form onSubmit={handleSaveExpenseSubmit} className="space-y-3 text-xs">
                  <div className="text-sm font-bold text-stone-900">
                    {editingExpenseId ? 'Edit Expense Entry' : 'Add a New Farm Expense'}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="exp-cat" className="block font-medium text-stone-700">
                        What type of expense?
                      </label>
                      <select
                        id="exp-cat"
                        value={expCategory}
                        onChange={(e) => setExpCategory(e.target.value as ExpenseCategory)}
                        className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg bg-white"
                      >
                        {EXPENSE_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="exp-crop" className="block font-medium text-stone-700">
                        For Which Crop?
                      </label>
                      <select
                        id="exp-crop"
                        value={expCrop}
                        onChange={(e) => setExpCrop(e.target.value)}
                        className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg bg-white"
                      >
                        <option value="Tomato (Arka Rakshak F1)">Tomato (Arka Rakshak F1)</option>
                        <option value="Finger Millet (Ragi)">Finger Millet (Ragi)</option>
                        <option value="Colored Capsicum (Bell Pepper)">Colored Capsicum (Bell Pepper)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="exp-desc" className="block font-medium text-stone-700">
                      Simple Description
                    </label>
                    <input
                      id="exp-desc"
                      type="text"
                      placeholder="e.g., Bought 2 bags NPK fertilizer / 4 weeding workers"
                      value={expDesc}
                      onChange={(e) => setExpDesc(e.target.value)}
                      className="mt-1 w-full px-3 py-2 border border-stone-300 rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label htmlFor="exp-act" className="block font-medium text-stone-700">
                        Money Spent (₹)
                      </label>
                      <input
                        id="exp-act"
                        type="number"
                        placeholder="12500"
                        value={expActual}
                        onChange={(e) => setExpActual(e.target.value)}
                        className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="exp-est" className="block font-medium text-stone-700">
                        Planned Budget (₹)
                      </label>
                      <input
                        id="exp-est"
                        type="number"
                        placeholder="Optional"
                        value={expEstimated}
                        onChange={(e) => setExpEstimated(e.target.value)}
                        className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="exp-date" className="block font-medium text-stone-700">
                        Date
                      </label>
                      <input
                        id="exp-date"
                        type="date"
                        value={expDate}
                        onChange={(e) => setExpDate(e.target.value)}
                        className="mt-1 w-full px-2 py-2 border border-stone-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  {expError && (
                    <p className="text-red-600 font-medium" role="alert">
                      {expError}
                    </p>
                  )}
                  {expSuccess && (
                    <p className="text-emerald-800 font-medium" role="status">
                      {expSuccess}
                    </p>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 px-4 bg-emerald-900 hover:bg-emerald-800 text-white font-bold rounded-xl transition-colors"
                    >
                      {editingExpenseId ? 'Save Updated Expense' : 'Save Expense'}
                    </button>
                    {editingExpenseId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingExpenseId(null);
                          setExpDesc('');
                          setExpEstimated('');
                          setExpActual('');
                        }}
                        className="py-2.5 px-3 bg-stone-100 hover:bg-stone-200 text-stone-700 font-semibold rounded-xl"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              ) : (
                <form onSubmit={handleRecordCropSaleSubmit} className="space-y-3 text-xs">
                  <div className="text-sm font-bold text-stone-900">
                    Record a Completed Crop Sale (Money Earned)
                  </div>
                  <div>
                    <label htmlFor="sale-crop" className="block font-medium text-stone-700">
                      Crop Sold
                    </label>
                    <select
                      id="sale-crop"
                      value={saleCrop}
                      onChange={(e) => setSaleCrop(e.target.value)}
                      className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg bg-white"
                    >
                      <option value="Tomato (Arka Rakshak F1)">Tomato (Arka Rakshak F1)</option>
                      <option value="Finger Millet (Ragi)">Finger Millet (Ragi)</option>
                      <option value="Colored Capsicum (Bell Pepper)">Colored Capsicum (Bell Pepper)</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="sale-qty" className="block font-medium text-stone-700">
                        Quantity Sold (Quintals)
                      </label>
                      <input
                        id="sale-qty"
                        type="number"
                        placeholder="e.g., 45"
                        value={saleQty}
                        onChange={(e) => setSaleQty(e.target.value)}
                        className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg font-mono"
                      />
                    </div>
                    <div>
                      <label htmlFor="sale-price" className="block font-medium text-stone-700">
                        Selling Price (₹ / Quintal)
                      </label>
                      <input
                        id="sale-price"
                        type="number"
                        placeholder="e.g., 1900"
                        value={salePricePerQtl}
                        onChange={(e) => setSalePricePerQtl(e.target.value)}
                        className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label htmlFor="sale-buyer" className="block font-medium text-stone-700">
                        Buyer or Mandi Name
                      </label>
                      <input
                        id="sale-buyer"
                        type="text"
                        value={saleBuyer}
                        onChange={(e) => setSaleBuyer(e.target.value)}
                        className="mt-1 w-full px-2.5 py-2 border border-stone-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label htmlFor="sale-date" className="block font-medium text-stone-700">
                        Sale Date
                      </label>
                      <input
                        id="sale-date"
                        type="date"
                        value={saleDate}
                        onChange={(e) => setSaleDate(e.target.value)}
                        className="mt-1 w-full px-2 py-2 border border-stone-300 rounded-lg font-mono"
                      />
                    </div>
                  </div>

                  {saleError && (
                    <p className="text-red-600 font-medium" role="alert">
                      {saleError}
                    </p>
                  )}
                  {saleSuccess && (
                    <p className="text-emerald-800 font-medium" role="status">
                      {saleSuccess}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 px-4 bg-emerald-900 hover:bg-emerald-800 text-white font-bold rounded-xl transition-colors"
                  >
                    Save Crop Sale Income
                  </button>
                </form>
              )}

              {/* Monthly & Crop-Wise Spending Breakdown */}
              <div className="pt-4 border-t border-stone-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#FAF9F5] border border-stone-200">
                  <div className="font-bold text-stone-800 mb-1.5">Crop-Wise Expenses</div>
                  <div className="space-y-1">
                    {cropExpenseSummary.map((item) => (
                      <div key={item.crop} className="flex items-center justify-between">
                        <span className="text-stone-600 truncate pr-2">{item.crop.split('(')[0]}</span>
                        <span className="font-mono font-bold text-stone-900">
                          {formatIndianRupee(item.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#FAF9F5] border border-stone-200">
                  <div className="font-bold text-stone-800 mb-1.5">Monthly Spending</div>
                  <div className="space-y-1">
                    {monthlySpendingSummary.map((item) => (
                      <div key={item.monthKey} className="flex items-center justify-between">
                        <span className="text-stone-600 font-mono">{item.monthKey}</span>
                        <span className="font-mono font-bold text-stone-900">
                          {formatIndianRupee(item.total)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Spending by Category Chart & Recorded Crop Sales */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 shadow-sm flex flex-col justify-between space-y-5">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-bold text-stone-900">
                    Planned Budget vs. Money Spent by Category (₹)
                  </h2>
                  <button
                    type="button"
                    onClick={handleDownloadCsvReport}
                    className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-stone-800 flex items-center gap-1.5"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Download CSV</span>
                  </button>
                </div>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" />
                      <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: '12px' }} />
                      <Bar dataKey="Planned" fill="#A8A29E" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="Spent" fill="#047857" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Recorded Sales & Expected Harvest List */}
              <div className="pt-4 border-t border-stone-200">
                <h3 className="text-xs font-bold text-stone-800 uppercase mb-2">
                  Money Earned & Expected Harvest Sales ({farmIncomes.length})
                </h3>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {farmIncomes.map((inc) => (
                    <div
                      key={inc.id}
                      className="p-3 rounded-xl bg-[#FAF9F5] border border-stone-200 flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-bold text-stone-900">
                          {inc.cropName} — {inc.quantityQuintals} Quintals @ {formatIndianRupee(inc.pricePerQuintalInr)}/Qtl
                        </div>
                        <div className="text-stone-500 mt-0.5">
                          {inc.buyerOrMandi} · {inc.date}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-sm text-emerald-950">
                          {formatIndianRupee(inc.totalAmountInr)}
                        </div>
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            inc.status === 'Recorded Sale'
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {inc.status === 'Recorded Sale' ? 'Money Received' : 'Estimated Future Harvest'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Expense Ledger Table with Edit & Delete Actions */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <h2 className="text-base font-bold text-stone-900">
                {t.cropExpenses} List ({farmExpenses.length} Entries)
              </h2>
              <select
                aria-label="Filter expenses by crop"
                value={cropFilter}
                onChange={(e) => setCropFilter(e.target.value)}
                className="px-3 py-1.5 text-xs font-semibold border border-stone-300 rounded-xl bg-[#FAF9F5]"
              >
                <option value="All">All Crops</option>
                <option value="Tomato (Arka Rakshak F1)">Tomato (Arka Rakshak F1)</option>
                <option value="Finger Millet (Ragi)">Finger Millet (Ragi)</option>
                <option value="Colored Capsicum (Bell Pepper)">Colored Capsicum (Bell Pepper)</option>
              </select>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-stone-200 text-stone-500">
                    <th className="py-2.5 px-3">Date & Type</th>
                    <th className="py-2.5 px-3">Crop</th>
                    <th className="py-2.5 px-3">Details</th>
                    <th className="py-2.5 px-3 text-right">Planned (₹)</th>
                    <th className="py-2.5 px-3 text-right">Money Spent (₹)</th>
                    <th className="py-2.5 px-3 text-right">Edit / Delete</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {farmExpenses.map((exp) => (
                    <tr key={exp.id} className="hover:bg-stone-50">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-stone-900">{exp.category}</div>
                        <div className="font-mono text-[11px] text-stone-500">{exp.date}</div>
                      </td>
                      <td className="py-2.5 px-3 text-stone-700">{exp.cropName}</td>
                      <td className="py-2.5 px-3 text-stone-800">{exp.description}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-stone-600">
                        {formatIndianRupee(exp.estimatedAmountInr)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-stone-900">
                        {formatIndianRupee(exp.actualAmountInr)}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditExpense(exp)}
                            aria-label={`Edit ${exp.description}`}
                            className="p-1.5 rounded bg-stone-100 hover:bg-stone-200 text-stone-700"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteExpense(exp.id)}
                            aria-label={`Delete ${exp.description}`}
                            className="p-1.5 rounded bg-red-50 hover:bg-red-100 text-red-700"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: RURALCONNECT (GOVERNMENT SCHEMES & EQUIPMENT RENTALS) */}
      {activeView === 'ruralconnect' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-sm">
            <div>
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Building2 className="w-4 h-4 text-emerald-800" />
                <span>Verified Central & State Agricultural Schemes Directory</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Includes source provenance, last-verified date, document checklists, and official portal links. Eligibility is verified by official government nodal agencies.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {schemes.map((sch) => (
                <div
                  key={sch.id}
                  className="p-4 rounded-xl border border-stone-200 bg-[#FAF9F5] flex flex-col justify-between"
                >
                  <div className="text-xs space-y-2.5">
                    <div className="flex items-center justify-between font-mono text-[11px] text-emerald-900">
                      <span>{sch.category}</span>
                      <span>Verified: {sch.lastVerifiedDate}</span>
                    </div>
                    <h3 className="text-sm font-bold text-stone-900">{sch.title}</h3>
                    <div className="text-[11px] text-stone-500">{sch.ministry}</div>
                    <p className="text-stone-700 leading-relaxed">{sch.summary}</p>

                    <div>
                      <strong className="text-stone-900">Required Documents:</strong>
                      <ul className="list-disc pl-4 mt-1 space-y-0.5 text-stone-600">
                        {sch.checklist.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-stone-200 flex items-center justify-between text-xs">
                    <span className="font-mono text-[11px] text-stone-500">{sch.sourceName}</span>
                    <a
                      href={sch.officialPortalUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-emerald-900 hover:underline flex items-center gap-1"
                    >
                      <span>Official Portal</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Custom Hiring Centre (CHC) Equipment Rentals */}
          <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-sm">
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <Tractor className="w-4 h-4 text-emerald-800" />
              <span>Rent Farm Machinery & Drones (Custom Hiring Centre)</span>
            </h2>

            {bookedEquipmentId && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-800" />
                <span>
                  Rental booking request recorded for {bookedEquipmentId}. Your local FPO centre will confirm the time slot.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {equipmentRentals.map((eq) => (
                <div
                  key={eq.id}
                  className="p-4 rounded-xl border border-stone-200 bg-[#FAF9F5] flex flex-col justify-between text-xs"
                >
                  <div>
                    <div className="flex items-center justify-between font-mono text-stone-500">
                      <span>{eq.category}</span>
                      <span className="text-emerald-900 font-semibold">{eq.availability}</span>
                    </div>
                    <h3 className="text-sm font-bold text-stone-900 mt-1">{eq.name}</h3>
                    <div className="text-stone-600 mt-0.5">
                      Provider: {eq.providerName} ({eq.district})
                    </div>
                    <p className="text-stone-500 mt-2">{eq.specifications}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-stone-200 flex items-center justify-between">
                    <div className="font-mono font-bold text-stone-900">
                      {formatIndianRupee(eq.rateInrPerHour)}/hr · {formatIndianRupee(eq.rateInrPerDay)}/day
                    </div>
                    <button
                      type="button"
                      onClick={() => setBookedEquipmentId(eq.name)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-white font-semibold"
                    >
                      Book Machine
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: NOTIFICATIONS & ALERTS */}
      {activeView === 'notifications' && (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
                <Bell className="w-4 h-4 text-emerald-800" />
                <span>Farm Alerts & Important Messages</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">
                Tap any alert button to open the related farm section directly.
              </p>
            </div>

            <div className="flex items-center gap-2">
              {(['all', 'critical', 'warning', 'info'] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setNotifSeverityFilter(sev)}
                  className={`px-2.5 py-1 rounded text-xs font-semibold ${
                    notifSeverityFilter === sev
                      ? 'bg-emerald-900 text-white'
                      : 'bg-stone-100 text-stone-700 hover:bg-stone-200'
                  }`}
                >
                  {sev.toUpperCase()}
                </button>
              ))}
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="px-3 py-1 rounded text-xs font-semibold bg-stone-900 text-white"
              >
                Mark All Read
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {filteredNotifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  n.read ? 'bg-[#FAF9F5] border-stone-200' : 'bg-white border-emerald-700'
                }`}
              >
                <div className="text-xs space-y-1">
                  <div className="flex items-center gap-2 font-mono">
                    <span
                      className={`font-bold ${
                        n.severity === 'critical'
                          ? 'text-red-600'
                          : n.severity === 'warning'
                          ? 'text-amber-700'
                          : 'text-emerald-800'
                      }`}
                    >
                      [{n.severity.toUpperCase()}]
                    </span>
                    <span className="text-stone-500">{n.category}</span>
                    <span>·</span>
                    <span className="text-stone-500">{n.timestamp}</span>
                    {!n.read && <span className="text-emerald-900 font-semibold">· NEW</span>}
                  </div>
                  <div className="text-sm font-bold text-stone-900">{n.title}</div>
                  <p className="text-stone-600">{n.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className="px-3 py-1.5 rounded-lg bg-stone-100 hover:bg-stone-200 text-xs font-semibold text-stone-700"
                    >
                      Mark Read
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      markNotificationRead(n.id);
                      setActiveView(n.linkedModule);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-semibold flex items-center gap-1"
                  >
                    <span>Open Section</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 4: REPORTS, DATA EXPORT & DEMO RESET SETTINGS */}
      {activeView === 'reports' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-sm">
            <h2 className="text-base font-bold text-stone-900">
              Download Farm Reports & System Connection Status
            </h2>
            <p className="text-xs text-stone-600">
              Download your farm expenses, crop sales, and watering history as a spreadsheet (CSV) for bank loans or FPO records.
            </p>

            <div className="p-4 rounded-xl bg-[#FAF9F5] border border-stone-200 flex items-center justify-between">
              <div className="text-xs">
                <div className="font-bold text-stone-900">
                  Complete Farm Report ({selectedFarm.name})
                </div>
                <div className="text-stone-500 mt-0.5">
                  Includes {allFarmExpenses.length} expenses, {farmIncomes.length} sales/harvest records, and {auditLogs.length} activity history entries.
                </div>
              </div>
              <button
                type="button"
                onClick={handleDownloadCsvReport}
                className="px-4 py-2 bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Download CSV Report</span>
              </button>
            </div>

            <div className="pt-4 border-t border-stone-200 space-y-2 text-xs">
              <div className="font-bold text-stone-900">System & Device Connection Status:</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-[#FAF9F5] border border-stone-200">
                  <div className="font-semibold text-stone-900">Farm Sensors & Water Pumps</div>
                  <div className="font-mono text-[11px] text-amber-800 mt-0.5">
                    Mode: Simulated Demo Equipment (Safe Training Mode)
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF9F5] border border-stone-200">
                  <div className="font-semibold text-stone-900">Ask AgriVerse Farming Helper</div>
                  <div className="font-mono text-[11px] text-emerald-800 mt-0.5">
                    Connected via /api/krishimitra/chat (Kannada, Hindi, English)
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF9F5] border border-stone-200">
                  <div className="font-semibold text-stone-900">Crop Science Databases</div>
                  <div className="font-mono text-[11px] text-emerald-800 mt-0.5">
                    PubChem & UniProt Live API + Offline Fallback
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#FAF9F5] border border-stone-200">
                  <div className="font-semibold text-stone-900">Saved Farm Data</div>
                  <div className="font-mono text-[11px] text-emerald-800 mt-0.5">
                    Saved in Browser Storage + Server Memory
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white rounded-2xl border border-stone-200 p-5 space-y-4 shadow-sm">
            <h2 className="text-base font-bold text-stone-900 flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-amber-700" />
              <span>Reset Demo Data</span>
            </h2>
            <p className="text-xs text-stone-600 leading-relaxed">
              All watering actions, added expenses, recorded crop sales, and language/mode settings are saved automatically. Click below if you want to reset the farm back to its starting demo state.
            </p>

            {resetConfirmationMsg && (
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
                {resetConfirmationMsg}
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                resetDemoData();
                setResetConfirmationMsg('Farm demo data has been reset to its starting state.');
              }}
              className="w-full py-2.5 px-4 bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All Demo Data</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
