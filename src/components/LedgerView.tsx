import React, { useState } from 'react';
import { 
  BookOpen, 
  Search, 
  Printer, 
  Plus, 
  User, 
  X, 
  FileText, 
  UserPlus, 
  Users, 
  Trash2, 
  Edit3, 
  AlertTriangle,
  Phone,
  Building2,
  FileSpreadsheet
} from 'lucide-react';
import { LedgerEntry, Party, PartyType, StoreSettings } from '../types';
import { formatCurrency, formatNumber, toPersianDigits, getCurrentJalaliDate } from '../utils/formatters';
import { 
  exportLedgerEntriesToExcel, 
  exportPartiesToExcel, 
  printPartiesReportPDF, 
  printLedgerEntriesPDF 
} from '../utils/exportUtils';

interface LedgerViewProps {
  ledger: LedgerEntry[];
  parties: Party[];
  settings: StoreSettings;
  selectedPartyId?: string;
  onRecordManualVoucher: (entry: Partial<LedgerEntry>) => void;
  onUpdateLedgerEntry?: (updatedEntry: LedgerEntry, oldEntry?: LedgerEntry) => void;
  onDeleteLedgerEntry?: (entryId: string) => void;
  onAddParty?: (party: Party, initialBalance?: number) => void;
  onUpdateParty?: (party: Party) => void;
  onDeleteParty?: (partyId: string) => void;
}

export const LedgerView: React.FC<LedgerViewProps> = ({
  ledger,
  parties,
  settings,
  selectedPartyId: initialPartyId,
  onRecordManualVoucher,
  onUpdateLedgerEntry,
  onDeleteLedgerEntry,
  onAddParty,
  onUpdateParty,
  onDeleteParty,
}) => {
  const [selectedPartyId, setSelectedPartyId] = useState<string>(initialPartyId || 'all');
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modals state
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [isAddPartyModalOpen, setIsAddPartyModalOpen] = useState(false);
  const [isManagePartiesModalOpen, setIsManagePartiesModalOpen] = useState(false);
  const [partyToDelete, setPartyToDelete] = useState<Party | null>(null);
  const [editingParty, setEditingParty] = useState<Party | null>(null);
  const [editingVoucher, setEditingVoucher] = useState<LedgerEntry | null>(null);
  const [voucherToDelete, setVoucherToDelete] = useState<LedgerEntry | null>(null);

  // Voucher form state
  const [voucherPartyId, setVoucherPartyId] = useState('');
  const [voucherType, setVoucherType] = useState<'debit' | 'credit'>('credit');
  const [voucherAmount, setVoucherAmount] = useState<number | ''>('');
  const [voucherDate, setVoucherDate] = useState(getCurrentJalaliDate());
  const [voucherDesc, setVoucherDesc] = useState('');
  const [voucherMethod, setVoucherMethod] = useState('حواله بانکی / کارت به کارت');

  // Party Form State
  const [partyName, setPartyName] = useState('');
  const [partyPhone, setPartyPhone] = useState('');
  const [partyType, setPartyType] = useState<PartyType>('customer');
  const [initialBalanceType, setInitialBalanceType] = useState<'zero' | 'debtor' | 'creditor'>('zero');
  const [partyInitialBalance, setPartyInitialBalance] = useState<number | ''>('');
  const [partyAddress, setPartyAddress] = useState('');
  const [partyNotes, setPartyNotes] = useState('');
  const [partyNationalId, setPartyNationalId] = useState('');

  // Manage Parties list filter
  const [partySearchTerm, setPartySearchTerm] = useState('');
  const [partyTypeFilter, setPartyTypeFilter] = useState<'all' | 'customer' | 'supplier' | 'both'>('all');

  const selectedParty = parties.find((p) => p.id === selectedPartyId);

  // Filter ledger entries
  const filteredLedger = ledger.filter((entry) => {
    if (selectedPartyId !== 'all' && entry.partyId !== selectedPartyId) return false;

    if (searchTerm) {
      const matchParty = entry.partyName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchDesc = entry.description.toLowerCase().includes(searchTerm.toLowerCase());
      const matchRef = entry.referenceId ? entry.referenceId.toLowerCase().includes(searchTerm.toLowerCase()) : false;
      return matchParty || matchDesc || matchRef;
    }

    return true;
  });

  // Calculate totals for currently viewed scope
  const totalDebit = filteredLedger.reduce((acc, e) => acc + e.debit, 0);
  const totalCredit = filteredLedger.reduce((acc, e) => acc + e.credit, 0);
  const netBalance = totalDebit - totalCredit;

  const handlePrintLedger = () => {
    window.print();
  };

  const resetPartyForm = () => {
    setPartyName('');
    setPartyPhone('');
    setPartyType('customer');
    setInitialBalanceType('zero');
    setPartyInitialBalance('');
    setPartyAddress('');
    setPartyNotes('');
    setPartyNationalId('');
    setEditingParty(null);
  };

  const handleOpenAddParty = () => {
    resetPartyForm();
    setIsAddPartyModalOpen(true);
  };

  const handleOpenEditParty = (party: Party) => {
    setEditingParty(party);
    setPartyName(party.name);
    setPartyPhone(party.phone || '');
    setPartyType(party.type);
    setPartyAddress(party.address || '');
    setPartyNotes(party.notes || '');
    setPartyNationalId(party.nationalId || '');
    setIsAddPartyModalOpen(true);
  };

  const handleSaveParty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partyName.trim()) return;

    if (editingParty) {
      if (onUpdateParty) {
        onUpdateParty({
          ...editingParty,
          name: partyName.trim(),
          phone: partyPhone.trim() || '—',
          type: partyType,
          address: partyAddress.trim() || undefined,
          notes: partyNotes.trim() || undefined,
          nationalId: partyNationalId.trim() || undefined,
        });
      }
    } else {
      let finalBalance = 0;
      if (initialBalanceType === 'debtor' && Number(partyInitialBalance) > 0) {
        finalBalance = Number(partyInitialBalance);
      } else if (initialBalanceType === 'creditor' && Number(partyInitialBalance) > 0) {
        finalBalance = -Number(partyInitialBalance);
      }

      const newParty: Party = {
        id: `party-${Date.now()}`,
        name: partyName.trim(),
        phone: partyPhone.trim() || '—',
        type: partyType,
        isCreditAllowed: true,
        creditLimit: 0,
        currentBalance: finalBalance,
        address: partyAddress.trim() || undefined,
        nationalId: partyNationalId.trim() || undefined,
        notes: partyNotes.trim() || undefined,
        createdAt: getCurrentJalaliDate(),
      };

      if (onAddParty) {
        onAddParty(newParty, finalBalance);
      }
      setSelectedPartyId(newParty.id);
    }

    setIsAddPartyModalOpen(false);
    resetPartyForm();
  };

  const handleConfirmDeleteParty = () => {
    if (!partyToDelete) return;
    
    if (onDeleteParty) {
      onDeleteParty(partyToDelete.id);
    }

    if (selectedPartyId === partyToDelete.id) {
      setSelectedPartyId('all');
    }

    setPartyToDelete(null);
  };

  const resetVoucherForm = () => {
    setEditingVoucher(null);
    setVoucherPartyId('');
    setVoucherType('credit');
    setVoucherAmount('');
    setVoucherDate(getCurrentJalaliDate());
    setVoucherDesc('');
    setVoucherMethod('حواله بانکی / کارت به کارت');
  };

  const handleOpenEditVoucher = (entry: LedgerEntry) => {
    setEditingVoucher(entry);
    setVoucherPartyId(entry.partyId);
    setVoucherType(entry.debit > 0 ? 'debit' : 'credit');
    setVoucherAmount(entry.debit > 0 ? entry.debit : entry.credit);
    setVoucherDate(entry.date);
    setVoucherDesc(entry.description || '');
    setVoucherMethod(entry.paymentMethod || 'حواله بانکی / کارت به کارت');
    setIsVoucherModalOpen(true);
  };

  const handleSubmitVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherPartyId || !voucherAmount || Number(voucherAmount) <= 0) return;

    const party = parties.find((p) => p.id === voucherPartyId);
    if (!party) return;

    const amount = Number(voucherAmount);
    const isDebit = voucherType === 'debit';

    if (editingVoucher) {
      const updatedEntry: LedgerEntry = {
        ...editingVoucher,
        date: voucherDate,
        partyId: party.id,
        partyName: party.name,
        description: voucherDesc || (isDebit ? 'سند بدهکاری دستی' : 'سند بستانکاری و واریز وجه'),
        debit: isDebit ? amount : 0,
        credit: !isDebit ? amount : 0,
        paymentMethod: voucherMethod,
      };

      if (onUpdateLedgerEntry) {
        onUpdateLedgerEntry(updatedEntry, editingVoucher);
      }
      setIsVoucherModalOpen(false);
      resetVoucherForm();
    } else {
      onRecordManualVoucher({
        date: voucherDate,
        partyId: party.id,
        partyName: party.name,
        type: 'manual_voucher',
        description: voucherDesc || (isDebit ? 'سند بدهکاری دستی' : 'سند بستانکاری و واریز وجه'),
        debit: isDebit ? amount : 0,
        credit: !isDebit ? amount : 0,
        paymentMethod: voucherMethod,
      });

      setIsVoucherModalOpen(false);
      resetVoucherForm();
    }
  };

  const filteredPartiesList = parties.filter((p) => {
    if (partyTypeFilter !== 'all' && p.type !== partyTypeFilter && p.type !== 'both') {
      return false;
    }
    if (partySearchTerm) {
      const matchName = p.name.toLowerCase().includes(partySearchTerm.toLowerCase());
      const matchPhone = p.phone ? p.phone.includes(partySearchTerm) : false;
      return matchName || matchPhone;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 bg-white border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm no-print">
        <div className="flex items-center gap-3.5">
          <div className="p-3.5 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 shadow-xs">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-black text-base sm:text-lg text-slate-900">دفتر معین و حساب‌های طرف‌حساب</h2>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-bold">
                {toPersianDigits(parties.length)} طرف‌حساب
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">مدیریت طرف‌های حساب، گردش بستانکاری، بدهکاری و مانده لحظه‌ای</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            id="btn-add-party-header"
            onClick={handleOpenAddParty}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer flex-1 sm:flex-initial active:scale-95"
          >
            <UserPlus className="w-4 h-4" />
            <span>افزودن طرف‌حساب</span>
          </button>

          <button
            id="btn-manage-parties-header"
            onClick={() => setIsManagePartiesModalOpen(true)}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 text-xs font-bold transition-colors cursor-pointer flex-1 sm:flex-initial"
          >
            <Users className="w-4 h-4" />
            <span>لیست و حذف طرف‌حساب‌ها</span>
          </button>

          <button
            onClick={() => {
              resetVoucherForm();
              setIsVoucherModalOpen(true);
            }}
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer flex-1 sm:flex-initial active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>ثبت سند دریافت/پرداخت</span>
          </button>

          <button
            onClick={() => exportLedgerEntriesToExcel(filteredLedger, selectedParty, settings)}
            title="خروجی گردش دفتر معین به اکسل"
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-all cursor-pointer flex-1 sm:flex-initial"
          >
            <FileSpreadsheet className="w-4 h-4 text-emerald-600" />
            <span>خروجی اکسل</span>
          </button>

          <button
            onClick={() => printLedgerEntriesPDF(filteredLedger, selectedParty, settings)}
            title="چاپ و خروجی PDF ریز گردش دفتر معین"
            className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer flex-1 sm:flex-initial shadow-xs"
          >
            <Printer className="w-4 h-4 text-slate-600" />
            <span>چاپ / PDF معین</span>
          </button>
        </div>
      </div>

      {/* Filter and Selection Card */}
      <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-4 shadow-sm no-print">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          
          {/* Party Dropdown */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-indigo-600" />
                <span>انتخاب طرف‌حساب (مشتری / تامین‌کننده):</span>
              </label>
              <button
                type="button"
                onClick={handleOpenAddParty}
                className="text-[11px] text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-0.5 cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>شخص جدید</span>
              </button>
            </div>
            
            <div className="flex gap-2">
              <select
                id="select-ledger-party"
                value={selectedPartyId}
                onChange={(e) => setSelectedPartyId(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
              >
                <option value="all">همه طرف‌حساب‌ها (دفتر کل)</option>
                {parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.type === 'customer' ? 'مشتری' : p.type === 'supplier' ? 'تامین‌کننده' : 'همکار'}) - مانده: {formatCurrency(p.currentBalance, settings.currency)}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setIsManagePartiesModalOpen(true)}
                title="مدیریت و حذف طرف‌حساب‌ها"
                className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer shrink-0"
              >
                <Users className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Search Term */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              <span>جستجو در شرح سند یا شماره فاکتور:</span>
            </label>
            <input
              type="text"
              placeholder="مثلا: فاکتور فروش یا شماره پیگیری..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
            />
          </div>

          {/* Party Summary Pill Box */}
          {selectedParty ? (
            <div className="bg-gradient-to-br from-slate-50 to-indigo-50/30 p-3.5 rounded-2xl border border-slate-200 flex flex-col justify-between text-xs space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">طرف حساب:</span>
                <span className="font-black text-slate-900 text-sm">{selectedParty.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">تلفن و نقش:</span>
                <div className="flex items-center gap-1.5 font-mono text-slate-700">
                  <span>{toPersianDigits(selectedParty.phone)}</span>
                  <span className="text-[10px] font-sans px-1.5 py-0.5 rounded bg-white border border-slate-200">
                    {selectedParty.type === 'customer' ? 'مشتری' : selectedParty.type === 'supplier' ? 'تامین‌کننده' : 'همکار'}
                  </span>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 font-medium">وضعیت مانده نهایی:</span>
                <span className={`font-black font-mono ${selectedParty.currentBalance > 0 ? 'text-rose-600' : selectedParty.currentBalance < 0 ? 'text-indigo-600' : 'text-emerald-600'}`}>
                  {selectedParty.currentBalance > 0 
                    ? `${formatCurrency(selectedParty.currentBalance, settings.currency)} (بدهکار به ما)`
                    : selectedParty.currentBalance < 0 
                      ? `${formatCurrency(Math.abs(selectedParty.currentBalance), settings.currency)} (بستانکار از ما)`
                      : 'تسویه و بی‌حساب'}
                </span>
              </div>

              {/* Action buttons inside card */}
              <div className="pt-2 border-t border-slate-200/80 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenEditParty(selectedParty)}
                  className="px-2 py-1 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Edit3 className="w-3 h-3 text-indigo-600" />
                  <span>ویرایش</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPartyToDelete(selectedParty)}
                  className="px-2 py-1 rounded-lg bg-white hover:bg-rose-50 text-rose-600 hover:text-rose-700 border border-rose-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>حذف طرف‌حساب</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200 flex flex-col justify-center items-center text-center text-xs text-slate-500">
              <Users className="w-5 h-5 text-slate-400 mb-1" />
              <span>دفتر کل کلیه حساب‌ها در حال نمایش است</span>
            </div>
          )}

        </div>

        {/* Financial Summary Bars */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 flex justify-between items-center text-xs">
            <span className="text-slate-600 font-medium">مجموع بدهکاری (گردش بدهکار):</span>
            <span className="font-bold font-mono text-slate-900 text-sm">{formatCurrency(totalDebit, settings.currency)}</span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 flex justify-between items-center text-xs">
            <span className="text-slate-600 font-medium">مجموع بستانکاری (گردش بستانکار):</span>
            <span className="font-bold font-mono text-slate-900 text-sm">{formatCurrency(totalCredit, settings.currency)}</span>
          </div>

          <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 flex justify-between items-center text-xs">
            <span className="text-slate-600 font-medium">مانده تفاضلی این بازه:</span>
            <span className={`font-bold font-mono text-sm ${netBalance > 0 ? 'text-rose-600' : netBalance < 0 ? 'text-indigo-600' : 'text-emerald-600'}`}>
              {formatCurrency(Math.abs(netBalance), settings.currency)} {netBalance > 0 ? '(بدهکار)' : netBalance < 0 ? '(بستانکار)' : '(تسویه)'}
            </span>
          </div>
        </div>

      </div>

      {/* Ledger Table */}
      <div id="printable-ledger" className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
        
        {/* Printable Header - Visible when printing */}
        <div className="hidden print:block p-6 border-b border-slate-300 text-slate-900 bg-white">
          <div className="flex justify-between items-start">
            <div>
              <h2 className="text-xl font-bold">{settings.storeName}</h2>
              <p className="text-xs text-slate-600">گزارش صورت‌حساب دفتر معین تفصیلی</p>
            </div>
            <div className="text-left text-xs">
              <div>تاریخ گزارش: {toPersianDigits(getCurrentJalaliDate())}</div>
              {selectedParty && <div>طرف‌حساب: {selectedParty.name}</div>}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-700 font-bold">
                <th className="py-3.5 px-3 w-12 text-center">ردیف</th>
                <th className="py-3.5 px-3">تاریخ</th>
                <th className="py-3.5 px-4">طرف حساب</th>
                <th className="py-3.5 px-3">شماره سند / فاکتور</th>
                <th className="py-3.5 px-4">شرح سند</th>
                <th className="py-3.5 px-3 text-left">بدهکار ({settings.currency === 'toman' ? 'تومان' : 'ریال'})</th>
                <th className="py-3.5 px-3 text-left">بستانکار ({settings.currency === 'toman' ? 'تومان' : 'ریال'})</th>
                <th className="py-3.5 px-3 text-left">مانده حساب</th>
                <th className="py-3.5 px-3 text-center no-print">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-800">
              {filteredLedger.map((entry, idx) => (
                <tr key={entry.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 text-center text-slate-400 font-mono">{toPersianDigits(idx + 1)}</td>
                  
                  <td className="py-3 px-3 font-mono text-slate-500">
                    {toPersianDigits(entry.date)}
                  </td>

                  <td className="py-3 px-4 font-bold text-slate-900">
                    {entry.partyName}
                  </td>

                  <td className="py-3 px-3 font-mono text-slate-600">
                    {entry.referenceId ? toPersianDigits(entry.referenceId) : '-'}
                  </td>

                  <td className="py-3 px-4 text-slate-800 font-medium">
                    <div>{entry.description}</div>
                    {entry.paymentMethod && (
                      <span className="text-[10px] text-slate-400">روش: {entry.paymentMethod}</span>
                    )}
                  </td>

                  <td className="py-3 px-3 text-left font-mono font-bold text-rose-600">
                    {entry.debit > 0 ? formatNumber(entry.debit) : '-'}
                  </td>

                  <td className="py-3 px-3 text-left font-mono font-bold text-emerald-600">
                    {entry.credit > 0 ? formatNumber(entry.credit) : '-'}
                  </td>

                  <td className="py-3 px-3 text-left font-mono font-bold">
                    <span className={entry.balanceAfter > 0 ? 'text-rose-600' : entry.balanceAfter < 0 ? 'text-indigo-600' : 'text-emerald-600'}>
                      {formatCurrency(Math.abs(entry.balanceAfter), settings.currency, false)}
                      <span className="text-[10px] mr-1 font-sans">
                        {entry.balanceAfter > 0 ? 'بد' : entry.balanceAfter < 0 ? 'بس' : 'بی‌حساب'}
                      </span>
                    </span>
                  </td>

                  <td className="py-3 px-3 text-center no-print">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        onClick={() => handleOpenEditVoucher(entry)}
                        className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-600 text-amber-700 hover:text-white border border-amber-200 hover:border-amber-600 transition-all text-xs cursor-pointer shadow-2xs"
                        title="ویرایش سند در معین"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>

                      <button
                        onClick={() => setVoucherToDelete(entry)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 hover:border-rose-600 transition-all text-xs cursor-pointer shadow-2xs"
                        title="حذف سند از معین"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredLedger.length === 0 && (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    هیچ سندی برای این طرف‌حساب ثبت نشده است.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 1. ADD / EDIT PARTY MODAL */}
      {isAddPartyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-lg w-full p-6 text-slate-900 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  {editingParty ? <Edit3 className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">
                    {editingParty ? 'ویرایش اطلاعات طرف‌حساب' : 'افزودن طرف‌حساب جدید'}
                  </h3>
                  <p className="text-xs text-slate-500">تعریف مشخصات مشتری، تامین‌کننده یا همکار</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsAddPartyModalOpen(false);
                  resetPartyForm();
                }}
                className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveParty} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">نام و نام خانوادگی / شرکت *</label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: آقای علیزاده یا گلخانه مرکزی"
                    value={partyName}
                    onChange={(e) => setPartyName(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">شماره تماس / همراه</label>
                  <input
                    type="text"
                    placeholder="مثال: ۰۹۱۲۳۴۵۶۷۸۹"
                    value={partyPhone}
                    onChange={(e) => setPartyPhone(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  />
                </div>
              </div>

              {/* Party Type */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">نقش طرف‌حساب</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setPartyType('customer')}
                    className={`py-2 px-3 text-xs rounded-xl font-bold transition-all cursor-pointer ${
                      partyType === 'customer'
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-300 shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    مشتری (خریدار)
                  </button>

                  <button
                    type="button"
                    onClick={() => setPartyType('supplier')}
                    className={`py-2 px-3 text-xs rounded-xl font-bold transition-all cursor-pointer ${
                      partyType === 'supplier'
                        ? 'bg-amber-50 text-amber-700 border border-amber-300 shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    تامین‌کننده (فروشنده)
                  </button>

                  <button
                    type="button"
                    onClick={() => setPartyType('both')}
                    className={`py-2 px-3 text-xs rounded-xl font-bold transition-all cursor-pointer ${
                      partyType === 'both'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    همکار (دوطرفه)
                  </button>
                </div>
              </div>

              {/* Initial Balance (Only for new parties) */}
              {!editingParty && (
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                  <label className="block text-xs font-bold text-slate-800">مانده حساب اولیه (افتتاح حساب)</label>
                  
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setInitialBalanceType('zero');
                        setPartyInitialBalance('');
                      }}
                      className={`py-1.5 text-xs rounded-xl font-bold transition-all cursor-pointer ${
                        initialBalanceType === 'zero'
                          ? 'bg-white text-slate-900 border border-indigo-400 shadow-xs'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      بی‌حساب (صفر)
                    </button>

                    <button
                      type="button"
                      onClick={() => setInitialBalanceType('debtor')}
                      className={`py-1.5 text-xs rounded-xl font-bold transition-all cursor-pointer ${
                        initialBalanceType === 'debtor'
                          ? 'bg-rose-50 text-rose-700 border border-rose-300 shadow-xs'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      بدهکار به ما
                    </button>

                    <button
                      type="button"
                      onClick={() => setInitialBalanceType('creditor')}
                      className={`py-1.5 text-xs rounded-xl font-bold transition-all cursor-pointer ${
                        initialBalanceType === 'creditor'
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-300 shadow-xs'
                          : 'bg-slate-100 text-slate-600 border border-slate-200'
                      }`}
                    >
                      بستانکار از ما
                    </button>
                  </div>

                  {initialBalanceType !== 'zero' && (
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                        مبلغ مانده اولیه ({settings.currency === 'toman' ? 'تومان' : 'ریال'}) *
                      </label>
                      <input
                        type="number"
                        required
                        min="1"
                        placeholder="مبلغ مانده اولیه..."
                        value={partyInitialBalance}
                        onChange={(e) => setPartyInitialBalance(e.target.value ? Number(e.target.value) : '')}
                        className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 shadow-xs"
                      />
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">کد ملی / شناسه اقتصادی</label>
                  <input
                    type="text"
                    placeholder="اختیاری..."
                    value={partyNationalId}
                    onChange={(e) => setPartyNationalId(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">یادداشت / توضیحات</label>
                  <input
                    type="text"
                    placeholder="توضیحات اختیاری..."
                    value={partyNotes}
                    onChange={(e) => setPartyNotes(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500 shadow-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">آدرس دقیق</label>
                <input
                  type="text"
                  placeholder="آدرس، استان، شهر، خیابان..."
                  value={partyAddress}
                  onChange={(e) => setPartyAddress(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 shadow-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddPartyModalOpen(false);
                    resetPartyForm();
                  }}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer active:scale-95"
                >
                  {editingParty ? 'بروزرسانی طرف‌حساب' : 'ذخیره طرف‌حساب'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. MANAGE & DELETE PARTIES MODAL */}
      {isManagePartiesModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-2xl w-full p-6 text-slate-900 shadow-2xl my-8">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="p-3 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">مدیریت و حذف طرف‌های حساب</h3>
                  <p className="text-xs text-slate-500">لیست کلیه مشتریان، تامین‌کنندگان و همکاران تعریف‌شده</p>
                </div>
              </div>
              <button
                onClick={() => setIsManagePartiesModalOpen(false)}
                className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Filter and Search inside modal */}
            <div className="space-y-3 mb-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3" />
                  <input
                    type="text"
                    placeholder="جستجوی نام یا شماره تماس..."
                    value={partySearchTerm}
                    onChange={(e) => setPartySearchTerm(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pr-9 pl-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>

                <div className="flex gap-1.5">
                  <button
                    onClick={() => setPartyTypeFilter('all')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      partyTypeFilter === 'all'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    همه ({toPersianDigits(parties.length)})
                  </button>
                  <button
                    onClick={() => setPartyTypeFilter('customer')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      partyTypeFilter === 'customer'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    مشتریان
                  </button>
                  <button
                    onClick={() => setPartyTypeFilter('supplier')}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      partyTypeFilter === 'supplier'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    تامین‌کنندگان
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-xs text-slate-500">
                  تعداد یافته‌شده: {toPersianDigits(filteredPartiesList.length)} طرف‌حساب
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsManagePartiesModalOpen(false);
                    handleOpenAddParty();
                  }}
                  className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>+ افزودن طرف‌حساب جدید</span>
                </button>
              </div>
            </div>

            {/* Parties List */}
            <div className="max-h-80 overflow-y-auto space-y-2 border border-slate-200 rounded-2xl p-2 bg-slate-50/50">
              {filteredPartiesList.map((p) => (
                <div
                  key={p.id}
                  className="bg-white p-3 rounded-xl border border-slate-200/80 hover:border-indigo-300 transition-all flex items-center justify-between gap-3 shadow-2xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-extrabold text-xs sm:text-sm text-slate-900">{p.name}</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-md font-semibold bg-slate-100 text-slate-600">
                        {p.type === 'customer' ? 'مشتری' : p.type === 'supplier' ? 'تامین‌کننده' : 'همکار'}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 text-[11px] text-slate-500 mt-1">
                      <span className="font-mono">{toPersianDigits(p.phone)}</span>
                      {p.address && <span className="truncate max-w-[150px]">{p.address}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-left font-mono">
                      <div className="text-[10px] text-slate-400 font-sans">مانده حساب:</div>
                      <div className={`font-black text-xs sm:text-sm ${
                        p.currentBalance > 0 ? 'text-rose-600' : p.currentBalance < 0 ? 'text-indigo-600' : 'text-emerald-600'
                      }`}>
                        {formatCurrency(Math.abs(p.currentBalance), settings.currency, false)}
                        <span className="text-[10px] font-sans mr-1">
                          {p.currentBalance > 0 ? 'بد' : p.currentBalance < 0 ? 'بس' : 'بی‌حساب'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 border-r border-slate-100 pr-2">
                      <button
                        title="مشاهده صورت‌حساب در دفتر معین"
                        onClick={() => {
                          setSelectedPartyId(p.id);
                          setIsManagePartiesModalOpen(false);
                        }}
                        className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-600 cursor-pointer transition-colors"
                      >
                        <BookOpen className="w-4 h-4" />
                      </button>

                      <button
                        title="ویرایش اطلاعات"
                        onClick={() => {
                          setIsManagePartiesModalOpen(false);
                          handleOpenEditParty(p);
                        }}
                        className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>

                      <button
                        title="حذف طرف‌حساب"
                        onClick={() => setPartyToDelete(p)}
                        className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {filteredPartiesList.length === 0 && (
                <div className="py-10 text-center text-slate-400 text-xs">
                  هیچ طرف‌حسابی با این مشخصات یافت نشد.
                </div>
              )}
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setIsManagePartiesModalOpen(false)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. DELETE CONFIRMATION MODAL */}
      {partyToDelete && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs">
          <div className="bg-white border border-rose-200 rounded-3xl max-w-md w-full p-6 text-slate-900 shadow-2xl">
            <div className="flex items-center gap-3.5 mb-4 text-rose-600">
              <div className="p-3 rounded-2xl bg-rose-100 text-rose-600">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900">حذف قطعی طرف‌حساب</h3>
                <p className="text-xs text-slate-500">آیا از حذف این شخص مطمئن هستید؟</p>
              </div>
            </div>

            <div className="p-4 bg-rose-50/70 rounded-2xl border border-rose-200/80 mb-4 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-600 font-medium">نام طرف‌حساب:</span>
                <span className="font-bold text-slate-900">{partyToDelete.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 font-medium">شماره تماس:</span>
                <span className="font-mono text-slate-700">{toPersianDigits(partyToDelete.phone)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600 font-medium">مانده حساب فعلی:</span>
                <span className="font-bold font-mono text-rose-600">
                  {formatCurrency(partyToDelete.currentBalance, settings.currency)}
                </span>
              </div>
              <p className="text-[11px] text-rose-700 pt-1 font-medium">
                * با حذف این طرف‌حساب، نام او از لیست طرف‌های حساب حذف خواهد شد.
              </p>
            </div>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPartyToDelete(null)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                id="btn-confirm-delete-party"
                onClick={handleConfirmDeleteParty}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer active:scale-95"
              >
                بله، طرف‌حساب حذف شود
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. MANUAL / EDIT VOUCHER MODAL */}
      {isVoucherModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 text-slate-900 shadow-2xl">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-2xl border ${editingVoucher ? 'bg-amber-50 text-amber-600 border-amber-100' : 'bg-indigo-50 text-indigo-600 border-indigo-100'}`}>
                  {editingVoucher ? <Edit3 className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-extrabold text-base text-slate-900">
                    {editingVoucher ? 'ویرایش سند دریافت / پرداخت' : 'ثبت سند دستی دریافت / پرداخت'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {editingVoucher ? 'اصلاح مبالغ، تاریخ و شرح سند در دفتر معین' : 'واریز به حساب، پرداخت نقد یا تخفیف'}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setIsVoucherModalOpen(false);
                  resetVoucherForm();
                }}
                className="p-2 rounded-xl bg-slate-100 text-slate-500 hover:text-slate-800 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitVoucher} className="space-y-3.5">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700">طرف‌حساب *</label>
                  {!editingVoucher && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsVoucherModalOpen(false);
                        handleOpenAddParty();
                      }}
                      className="text-[11px] text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-0.5 cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>تعریف طرف‌حساب جدید</span>
                    </button>
                  )}
                </div>
                <select
                  value={voucherPartyId}
                  onChange={(e) => setVoucherPartyId(e.target.value)}
                  required
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                >
                  <option value="">-- انتخاب شخص / طرف‌حساب --</option>
                  {parties.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.phone}) - مانده: {formatCurrency(p.currentBalance, settings.currency)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Debit / Credit choice */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">نوع سند</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setVoucherType('credit')}
                    className={`py-2 text-xs rounded-xl font-bold transition-all cursor-pointer ${
                      voucherType === 'credit'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-300 shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    دریافت وجه از طرف‌حساب (بستانکار)
                  </button>

                  <button
                    type="button"
                    onClick={() => setVoucherType('debit')}
                    className={`py-2 text-xs rounded-xl font-bold transition-all cursor-pointer ${
                      voucherType === 'debit'
                        ? 'bg-rose-50 text-rose-700 border border-rose-300 shadow-xs'
                        : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    پرداخت وجه / تحویل کالا (بدهکار)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">مبلغ ({settings.currency === 'toman' ? 'تومان' : 'ریال'}) *</label>
                  <input
                    type="number"
                    value={voucherAmount}
                    onChange={(e) => setVoucherAmount(e.target.value ? Number(e.target.value) : '')}
                    required
                    min="1"
                    placeholder="مبلغ سند..."
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">تاریخ سند</label>
                  <input
                    type="text"
                    value={voucherDate}
                    onChange={(e) => setVoucherDate(e.target.value)}
                    className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs sm:text-sm text-slate-900 font-mono focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 shadow-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">روش پرداخت / واریز</label>
                <input
                  type="text"
                  value={voucherMethod}
                  onChange={(e) => setVoucherMethod(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 shadow-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">شرح کامل سند</label>
                <input
                  type="text"
                  value={voucherDesc}
                  onChange={(e) => setVoucherDesc(e.target.value)}
                  placeholder="مثلا: بابت واریز تسویه فاکتور به شماره کارت..."
                  className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 shadow-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setIsVoucherModalOpen(false);
                    resetVoucherForm();
                  }}
                  className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className={`px-5 py-2.5 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer active:scale-95 ${
                    editingVoucher
                      ? 'bg-amber-600 hover:bg-amber-700'
                      : 'bg-indigo-600 hover:bg-indigo-700'
                  }`}
                >
                  {editingVoucher ? 'ذخیره تغییرات سند' : 'ثبت سند در دفتر معین'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. DELETE VOUCHER CONFIRMATION MODAL */}
      {voucherToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 text-slate-900 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="p-3 rounded-2xl bg-rose-50 border border-rose-100">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-extrabold text-base text-slate-900">حذف سند از دفتر معین</h3>
                <p className="text-xs text-slate-500">تاریخ سند: {toPersianDigits(voucherToDelete.date)}</p>
              </div>
            </div>

            <div className="bg-rose-50/60 border border-rose-100 p-4 rounded-2xl space-y-2 text-xs text-slate-700">
              <div className="flex justify-between">
                <span className="text-slate-500">طرف‌حساب:</span>
                <span className="font-bold text-slate-900">{voucherToDelete.partyName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">مبلغ سند:</span>
                <span className="font-bold font-mono text-slate-900">
                  {formatCurrency(voucherToDelete.debit > 0 ? voucherToDelete.debit : voucherToDelete.credit, settings.currency)}
                  <span className="text-[10px] mr-1 text-slate-500">
                    ({voucherToDelete.debit > 0 ? 'بدهکار' : 'بستانکار'})
                  </span>
                </span>
              </div>
              {voucherToDelete.description && (
                <div className="flex justify-between">
                  <span className="text-slate-500">شرح:</span>
                  <span className="font-medium text-slate-800 text-right">{voucherToDelete.description}</span>
                </div>
              )}
              <p className="text-rose-700 text-[11px] pt-1 border-t border-rose-200/60">
                توجه: با حذف این سند، مانده حساب طرف‌حساب و محاسبات دفتر معین به صورت خودکار اصلاح خواهد شد.
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setVoucherToDelete(null)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-bold cursor-pointer transition-colors"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={() => {
                  if (onDeleteLedgerEntry) {
                    onDeleteLedgerEntry(voucherToDelete.id);
                  }
                  setVoucherToDelete(null);
                }}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
              >
                <Trash2 className="w-4 h-4" />
                <span>تایید و حذف سند</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
