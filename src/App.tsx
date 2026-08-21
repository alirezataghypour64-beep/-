/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { StorageService } from './utils/storage';
import { 
  Party, 
  Product, 
  Invoice, 
  LedgerEntry, 
  StockMovement, 
  StoreSettings 
} from './types';
import { Navbar } from './components/Navbar';
import { DashboardView } from './components/DashboardView';
import { SalesView } from './components/SalesView';
import { PurchasesView } from './components/PurchasesView';
import { InventoryView } from './components/InventoryView';
import { LedgerView } from './components/LedgerView';
import { InvoicePrintModal } from './components/InvoicePrintModal';
import { SettingsModal } from './components/SettingsModal';
import { ReportsModal } from './components/ReportsModal';
import { MobileBottomNav } from './components/MobileBottomNav';
import { getCurrentJalaliDate } from './utils/formatters';

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  
  // Data states
  const [products, setProducts] = useState<Product[]>([]);
  const [parties, setParties] = useState<Party[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [settings, setSettings] = useState<StoreSettings>(StorageService.getSettings());

  // Modals state
  const [printableInvoice, setPrintableInvoice] = useState<Invoice | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isReportsOpen, setIsReportsOpen] = useState(false);
  const [isNewSaleOpen, setIsNewSaleOpen] = useState(false);
  const [ledgerPartyFilter, setLedgerPartyFilter] = useState<string>('all');

  // Load initial data
  const loadData = () => {
    setProducts(StorageService.getProducts());
    setParties(StorageService.getParties());
    setInvoices(StorageService.getInvoices());
    setLedger(StorageService.getLedger());
    setMovements(StorageService.getStockMovements());
    setSettings(StorageService.getSettings());
  };

  useEffect(() => {
    loadData();
  }, []);

  const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;

  // 1. CREATE SALES INVOICE (With automatic stock reduction & credit debtor balance updating)
  const handleCreateSaleInvoice = (newInvoice: Invoice) => {
    // 1.1 Update Product stock & add stock movements
    const updatedProducts = [...products];
    const newMovements: StockMovement[] = [];

    newInvoice.items.forEach((item) => {
      const prodIndex = updatedProducts.findIndex((p) => p.id === item.productId);
      if (prodIndex !== -1) {
        const prod = updatedProducts[prodIndex];
        const newStock = Math.max(0, prod.stock - item.quantity);
        updatedProducts[prodIndex] = { ...prod, stock: newStock };

        newMovements.push({
          id: `mov-${Date.now()}-${Math.random()}`,
          productId: prod.id,
          productTitle: prod.title,
          date: newInvoice.date,
          createdAt: new Date().toISOString(),
          type: 'out_sale',
          referenceId: newInvoice.invoiceNumber,
          quantity: -item.quantity,
          remainingStock: newStock,
          unitPrice: item.unitPrice,
          description: `فروش فاکتور ${newInvoice.invoiceNumber} به ${newInvoice.partyName}`,
        });
      }
    });

    // 1.2 Update Party Balance if credit sale
    const updatedParties = [...parties];
    const partyIndex = updatedParties.findIndex((p) => p.id === newInvoice.partyId);
    let partyBalanceAfter = 0;

    if (partyIndex !== -1) {
      const party = updatedParties[partyIndex];
      const newBalance = (party.currentBalance || 0) + newInvoice.creditAmount;
      partyBalanceAfter = newBalance;
      updatedParties[partyIndex] = {
        ...party,
        currentBalance: newBalance,
        lastCreditDate: newInvoice.creditAmount > 0 ? newInvoice.date : party.lastCreditDate,
      };
    }

    // 1.3 Add Ledger Entry
    const updatedLedger = [...ledger];
    if (newInvoice.creditAmount > 0) {
      updatedLedger.unshift({
        id: `led-${Date.now()}`,
        date: newInvoice.date,
        createdAt: new Date().toISOString(),
        partyId: newInvoice.partyId,
        partyName: newInvoice.partyName,
        type: 'sale_invoice',
        referenceId: newInvoice.invoiceNumber,
        description: `فاکتور فروش شماره ${newInvoice.invoiceNumber} (مانده نسیه)`,
        debit: newInvoice.creditAmount,
        credit: 0,
        balanceAfter: partyBalanceAfter,
        paymentMethod: newInvoice.paidAmount > 0 ? 'بخشی نقد + مانده نسیه' : 'تماماً نسیه',
      });
    }

    // 1.4 Save All
    const updatedInvoices = [newInvoice, ...invoices];
    const combinedMovements = [...newMovements, ...movements];

    setProducts(updatedProducts);
    setParties(updatedParties);
    setInvoices(updatedInvoices);
    setLedger(updatedLedger);
    setMovements(combinedMovements);

    StorageService.saveProducts(updatedProducts);
    StorageService.saveParties(updatedParties);
    StorageService.saveInvoices(updatedInvoices);
    StorageService.saveLedger(updatedLedger);
    StorageService.saveStockMovements(combinedMovements);
  };

  // 1.1 UPDATE SALES INVOICE (ویرایش فاکتور فروش و اصلاح موجودی و مانده حساب)
  const handleUpdateSaleInvoice = (updatedInvoice: Invoice) => {
    const oldInvoice = invoices.find((i) => i.id === updatedInvoice.id);
    if (!oldInvoice) return;

    let updatedProducts = [...products];

    // 1. Revert previous items stock
    oldInvoice.items.forEach((oldItem) => {
      const pIdx = updatedProducts.findIndex((p) => p.id === oldItem.productId);
      if (pIdx !== -1) {
        const prod = updatedProducts[pIdx];
        updatedProducts[pIdx] = { ...prod, stock: prod.stock + oldItem.quantity };
      }
    });

    // 2. Apply new items stock
    updatedInvoice.items.forEach((newItem) => {
      const pIdx = updatedProducts.findIndex((p) => p.id === newItem.productId);
      if (pIdx !== -1) {
        const prod = updatedProducts[pIdx];
        updatedProducts[pIdx] = { ...prod, stock: Math.max(0, prod.stock - newItem.quantity) };
      }
    });

    // 3. Adjust party balance
    let updatedParties = [...parties];
    if (oldInvoice.partyId === updatedInvoice.partyId) {
      const pIdx = updatedParties.findIndex((p) => p.id === updatedInvoice.partyId);
      if (pIdx !== -1) {
        const party = updatedParties[pIdx];
        const balanceDiff = updatedInvoice.creditAmount - oldInvoice.creditAmount;
        updatedParties[pIdx] = { ...party, currentBalance: (party.currentBalance || 0) + balanceDiff };
      }
    } else {
      // Old party reverted
      const oldIdx = updatedParties.findIndex((p) => p.id === oldInvoice.partyId);
      if (oldIdx !== -1) {
        const oldParty = updatedParties[oldIdx];
        updatedParties[oldIdx] = { ...oldParty, currentBalance: (oldParty.currentBalance || 0) - oldInvoice.creditAmount };
      }
      // New party applied
      const newIdx = updatedParties.findIndex((p) => p.id === updatedInvoice.partyId);
      if (newIdx !== -1) {
        const newParty = updatedParties[newIdx];
        updatedParties[newIdx] = { ...newParty, currentBalance: (newParty.currentBalance || 0) + updatedInvoice.creditAmount };
      }
    }

    // 4. Update Ledger Entry
    let updatedLedger = [...ledger];
    const ledgerIndex = updatedLedger.findIndex(
      (l) => l.referenceId === oldInvoice.invoiceNumber || (l.partyId === oldInvoice.partyId && l.type === 'sale_invoice' && l.date === oldInvoice.date)
    );

    if (updatedInvoice.creditAmount > 0) {
      const targetParty = updatedParties.find((p) => p.id === updatedInvoice.partyId);
      const entryData: LedgerEntry = {
        id: ledgerIndex !== -1 ? updatedLedger[ledgerIndex].id : `led-${Date.now()}`,
        date: updatedInvoice.date,
        createdAt: new Date().toISOString(),
        partyId: updatedInvoice.partyId,
        partyName: updatedInvoice.partyName,
        type: 'sale_invoice',
        referenceId: updatedInvoice.invoiceNumber,
        description: `فاکتور فروش شماره ${updatedInvoice.invoiceNumber} (ویرایش شده - مانده نسیه)`,
        debit: updatedInvoice.creditAmount,
        credit: 0,
        balanceAfter: targetParty?.currentBalance || 0,
        paymentMethod: updatedInvoice.paidAmount > 0 ? 'بخشی نقد + مانده نسیه' : 'تماماً نسیه',
      };

      if (ledgerIndex !== -1) {
        updatedLedger[ledgerIndex] = entryData;
      } else {
        updatedLedger.unshift(entryData);
      }
    } else if (ledgerIndex !== -1) {
      updatedLedger.splice(ledgerIndex, 1);
    }

    const updatedInvoices = invoices.map((inv) => (inv.id === updatedInvoice.id ? updatedInvoice : inv));

    setProducts(updatedProducts);
    setParties(updatedParties);
    setInvoices(updatedInvoices);
    setLedger(updatedLedger);

    StorageService.saveProducts(updatedProducts);
    StorageService.saveParties(updatedParties);
    StorageService.saveInvoices(updatedInvoices);
    StorageService.saveLedger(updatedLedger);
  };

  // 1.2 DELETE SALES INVOICE (ابطال و حذف فاکتور فروش)
  const handleDeleteSaleInvoice = (invoiceId: string) => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return;

    // Revert products stock
    const updatedProducts = [...products];
    inv.items.forEach((item) => {
      const pIdx = updatedProducts.findIndex((p) => p.id === item.productId);
      if (pIdx !== -1) {
        const prod = updatedProducts[pIdx];
        updatedProducts[pIdx] = { ...prod, stock: prod.stock + item.quantity };
      }
    });

    // Revert party balance
    const updatedParties = [...parties];
    const pIdx = updatedParties.findIndex((p) => p.id === inv.partyId);
    if (pIdx !== -1 && inv.creditAmount > 0) {
      const party = updatedParties[pIdx];
      updatedParties[pIdx] = { ...party, currentBalance: (party.currentBalance || 0) - inv.creditAmount };
    }

    // Remove ledger entry
    const updatedLedger = ledger.filter((l) => l.referenceId !== inv.invoiceNumber);
    const updatedInvoices = invoices.filter((i) => i.id !== invoiceId);

    setProducts(updatedProducts);
    setParties(updatedParties);
    setInvoices(updatedInvoices);
    setLedger(updatedLedger);

    StorageService.saveProducts(updatedProducts);
    StorageService.saveParties(updatedParties);
    StorageService.saveInvoices(updatedInvoices);
    StorageService.saveLedger(updatedLedger);
  };

  // 2. CREATE PURCHASE INVOICE (With stock increment & supplier payable updating)
  const handleCreatePurchaseInvoice = (newInvoice: Invoice) => {
    const updatedProducts = [...products];
    const newMovements: StockMovement[] = [];

    newInvoice.items.forEach((item) => {
      const prodIndex = updatedProducts.findIndex((p) => p.id === item.productId);
      if (prodIndex !== -1) {
        const prod = updatedProducts[prodIndex];
        const newStock = prod.stock + item.quantity;
        updatedProducts[prodIndex] = { 
          ...prod, 
          stock: newStock,
          purchasePrice: item.unitPrice || prod.purchasePrice 
        };

        newMovements.push({
          id: `mov-${Date.now()}-${Math.random()}`,
          productId: prod.id,
          productTitle: prod.title,
          date: newInvoice.date,
          createdAt: new Date().toISOString(),
          type: 'in_purchase',
          referenceId: newInvoice.invoiceNumber,
          quantity: item.quantity,
          remainingStock: newStock,
          unitPrice: item.unitPrice,
          description: `خرید فاکتور ${newInvoice.invoiceNumber} از ${newInvoice.partyName}`,
        });
      }
    });

    const updatedParties = [...parties];
    const partyIndex = updatedParties.findIndex((p) => p.id === newInvoice.partyId);
    let partyBalanceAfter = 0;

    if (partyIndex !== -1) {
      const party = updatedParties[partyIndex];
      // supplier balance: negative means we owe them
      const newBalance = (party.currentBalance || 0) - newInvoice.creditAmount;
      partyBalanceAfter = newBalance;
      updatedParties[partyIndex] = {
        ...party,
        currentBalance: newBalance,
      };
    }

    const updatedLedger = [...ledger];
    if (newInvoice.creditAmount > 0) {
      updatedLedger.unshift({
        id: `led-${Date.now()}`,
        date: newInvoice.date,
        createdAt: new Date().toISOString(),
        partyId: newInvoice.partyId,
        partyName: newInvoice.partyName,
        type: 'purchase_invoice',
        referenceId: newInvoice.invoiceNumber,
        description: `فاکتور خرید کالا شماره ${newInvoice.invoiceNumber} (بستانکار نسیه)`,
        debit: 0,
        credit: newInvoice.creditAmount,
        balanceAfter: partyBalanceAfter,
        paymentMethod: newInvoice.paidAmount > 0 ? 'بخشی نقد + مانده نسیه' : 'نسیه ',
      });
    }

    const updatedInvoices = [newInvoice, ...invoices];
    const combinedMovements = [...newMovements, ...movements];

    setProducts(updatedProducts);
    setParties(updatedParties);
    setInvoices(updatedInvoices);
    setLedger(updatedLedger);
    setMovements(combinedMovements);

    StorageService.saveProducts(updatedProducts);
    StorageService.saveParties(updatedParties);
    StorageService.saveInvoices(updatedInvoices);
    StorageService.saveLedger(updatedLedger);
    StorageService.saveStockMovements(combinedMovements);
  };

  // 2.1 UPDATE PURCHASE INVOICE (ویرایش فاکتور خرید و اصلاح موجودی و بستانکاری تامین‌کننده)
  const handleUpdatePurchaseInvoice = (updatedInvoice: Invoice) => {
    const oldInvoice = invoices.find((i) => i.id === updatedInvoice.id);
    if (!oldInvoice) return;

    let updatedProducts = [...products];

    // 1. Revert old items stock
    oldInvoice.items.forEach((oldItem) => {
      const pIdx = updatedProducts.findIndex((p) => p.id === oldItem.productId);
      if (pIdx !== -1) {
        const prod = updatedProducts[pIdx];
        updatedProducts[pIdx] = { ...prod, stock: Math.max(0, prod.stock - oldItem.quantity) };
      }
    });

    // 2. Apply new items stock
    updatedInvoice.items.forEach((newItem) => {
      const pIdx = updatedProducts.findIndex((p) => p.id === newItem.productId);
      if (pIdx !== -1) {
        const prod = updatedProducts[pIdx];
        updatedProducts[pIdx] = { 
          ...prod, 
          stock: prod.stock + newItem.quantity,
          purchasePrice: newItem.unitPrice || prod.purchasePrice 
        };
      }
    });

    // 3. Adjust supplier balance
    let updatedParties = [...parties];
    if (oldInvoice.partyId === updatedInvoice.partyId) {
      const pIdx = updatedParties.findIndex((p) => p.id === updatedInvoice.partyId);
      if (pIdx !== -1) {
        const party = updatedParties[pIdx];
        const balanceDiff = updatedInvoice.creditAmount - oldInvoice.creditAmount;
        // More credit means more we owe (more negative)
        updatedParties[pIdx] = { ...party, currentBalance: (party.currentBalance || 0) - balanceDiff };
      }
    } else {
      // Old supplier reverted (remove negative credit)
      const oldIdx = updatedParties.findIndex((p) => p.id === oldInvoice.partyId);
      if (oldIdx !== -1) {
        const oldParty = updatedParties[oldIdx];
        updatedParties[oldIdx] = { ...oldParty, currentBalance: (oldParty.currentBalance || 0) + oldInvoice.creditAmount };
      }
      // New supplier applied (add negative credit)
      const newIdx = updatedParties.findIndex((p) => p.id === updatedInvoice.partyId);
      if (newIdx !== -1) {
        const newParty = updatedParties[newIdx];
        updatedParties[newIdx] = { ...newParty, currentBalance: (newParty.currentBalance || 0) - updatedInvoice.creditAmount };
      }
    }

    // 4. Update Ledger Entry
    let updatedLedger = [...ledger];
    const ledgerIndex = updatedLedger.findIndex(
      (l) => l.referenceId === oldInvoice.invoiceNumber || (l.partyId === oldInvoice.partyId && l.type === 'purchase_invoice' && l.date === oldInvoice.date)
    );

    if (updatedInvoice.creditAmount > 0) {
      const targetParty = updatedParties.find((p) => p.id === updatedInvoice.partyId);
      const entryData: LedgerEntry = {
        id: ledgerIndex !== -1 ? updatedLedger[ledgerIndex].id : `led-${Date.now()}`,
        date: updatedInvoice.date,
        createdAt: new Date().toISOString(),
        partyId: updatedInvoice.partyId,
        partyName: updatedInvoice.partyName,
        type: 'purchase_invoice',
        referenceId: updatedInvoice.invoiceNumber,
        description: `فاکتور خرید کالا شماره ${updatedInvoice.invoiceNumber} (ویرایش شده - بستانکار نسیه)`,
        debit: 0,
        credit: updatedInvoice.creditAmount,
        balanceAfter: targetParty?.currentBalance || 0,
        paymentMethod: updatedInvoice.paidAmount > 0 ? 'بخشی نقد + مانده نسیه' : 'نسیه ',
      };

      if (ledgerIndex !== -1) {
        updatedLedger[ledgerIndex] = entryData;
      } else {
        updatedLedger.unshift(entryData);
      }
    } else if (ledgerIndex !== -1) {
      updatedLedger.splice(ledgerIndex, 1);
    }

    const updatedInvoices = invoices.map((inv) => (inv.id === updatedInvoice.id ? updatedInvoice : inv));

    setProducts(updatedProducts);
    setParties(updatedParties);
    setInvoices(updatedInvoices);
    setLedger(updatedLedger);

    StorageService.saveProducts(updatedProducts);
    StorageService.saveParties(updatedParties);
    StorageService.saveInvoices(updatedInvoices);
    StorageService.saveLedger(updatedLedger);
  };

  // 2.2 DELETE PURCHASE INVOICE (حذف فاکتور خرید)
  const handleDeletePurchaseInvoice = (invoiceId: string) => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return;

    // Revert products stock
    const updatedProducts = [...products];
    inv.items.forEach((item) => {
      const pIdx = updatedProducts.findIndex((p) => p.id === item.productId);
      if (pIdx !== -1) {
        const prod = updatedProducts[pIdx];
        updatedProducts[pIdx] = { ...prod, stock: Math.max(0, prod.stock - item.quantity) };
      }
    });

    // Revert supplier balance
    const updatedParties = [...parties];
    const pIdx = updatedParties.findIndex((p) => p.id === inv.partyId);
    if (pIdx !== -1 && inv.creditAmount > 0) {
      const party = updatedParties[pIdx];
      updatedParties[pIdx] = { ...party, currentBalance: (party.currentBalance || 0) + inv.creditAmount };
    }

    // Remove ledger entry
    const updatedLedger = ledger.filter((l) => l.referenceId !== inv.invoiceNumber);
    const updatedInvoices = invoices.filter((i) => i.id !== invoiceId);

    setProducts(updatedProducts);
    setParties(updatedParties);
    setInvoices(updatedInvoices);
    setLedger(updatedLedger);

    StorageService.saveProducts(updatedProducts);
    StorageService.saveParties(updatedParties);
    StorageService.saveInvoices(updatedInvoices);
    StorageService.saveLedger(updatedLedger);
  };

  // 3. RECORD QUICK DEBT PAYMENT / COLLECTION (تسویه طلب نسیه)
  const handleRecordDebtPayment = (
    partyId: string,
    amount: number,
    paymentMethod: string,
    description: string
  ) => {
    const updatedParties = [...parties];
    const partyIndex = updatedParties.findIndex((p) => p.id === partyId);
    if (partyIndex === -1) return;

    const party = updatedParties[partyIndex];
    const newBalance = (party.currentBalance || 0) - amount;
    updatedParties[partyIndex] = {
      ...party,
      currentBalance: newBalance,
    };

    const updatedLedger = [...ledger];
    updatedLedger.unshift({
      id: `led-${Date.now()}`,
      date: getCurrentJalaliDate(),
      createdAt: new Date().toISOString(),
      partyId: party.id,
      partyName: party.name,
      type: 'debt_collection',
      description: description || `دریافت وجه بابت تسویه بدهی نسیه`,
      debit: 0,
      credit: amount,
      balanceAfter: newBalance,
      paymentMethod,
    });

    setParties(updatedParties);
    setLedger(updatedLedger);
    StorageService.saveParties(updatedParties);
    StorageService.saveLedger(updatedLedger);
  };

  // 4. STOCK ADJUSTMENT (تعدیل موجودی و انبارگردانی)
  const handleStockAdjustment = (
    productId: string,
    quantity: number,
    type: 'in' | 'out',
    reason: string
  ) => {
    const updatedProducts = [...products];
    const prodIndex = updatedProducts.findIndex((p) => p.id === productId);
    if (prodIndex === -1) return;

    const prod = updatedProducts[prodIndex];
    const adjustmentQty = type === 'in' ? quantity : -quantity;
    const newStock = Math.max(0, prod.stock + adjustmentQty);
    updatedProducts[prodIndex] = { ...prod, stock: newStock };

    const newMov: StockMovement = {
      id: `mov-${Date.now()}`,
      productId: prod.id,
      productTitle: prod.title,
      date: getCurrentJalaliDate(),
      createdAt: new Date().toISOString(),
      type: 'manual_adjustment',
      quantity: adjustmentQty,
      remainingStock: newStock,
      unitPrice: prod.purchasePrice,
      description: `تعدیل انبار: ${reason}`,
    };

    const updatedMovements = [newMov, ...movements];

    setProducts(updatedProducts);
    setMovements(updatedMovements);
    StorageService.saveProducts(updatedProducts);
    StorageService.saveStockMovements(updatedMovements);
  };

  // 5. MANUAL LEDGER VOUCHER (ثبت، ویرایش و حذف اسناد دریافت و پرداخت دفتر معین)
  const handleRecordManualVoucher = (entry: Partial<LedgerEntry>) => {
    const updatedParties = [...parties];
    const partyIndex = updatedParties.findIndex((p) => p.id === entry.partyId);
    if (partyIndex === -1) return;

    const party = updatedParties[partyIndex];
    const delta = (entry.debit || 0) - (entry.credit || 0);
    const newBalance = (party.currentBalance || 0) + delta;
    updatedParties[partyIndex] = { ...party, currentBalance: newBalance };

    const newEntry: LedgerEntry = {
      id: `led-${Date.now()}`,
      date: entry.date || getCurrentJalaliDate(),
      createdAt: new Date().toISOString(),
      partyId: party.id,
      partyName: party.name,
      type: entry.type || 'manual_voucher',
      description: entry.description || 'سند حسابداری دستی',
      debit: entry.debit || 0,
      credit: entry.credit || 0,
      balanceAfter: newBalance,
      paymentMethod: entry.paymentMethod,
    };

    const updatedLedger = [newEntry, ...ledger];
    setParties(updatedParties);
    setLedger(updatedLedger);
    StorageService.saveParties(updatedParties);
    StorageService.saveLedger(updatedLedger);
  };

  const handleUpdateLedgerEntry = (updatedEntry: LedgerEntry, oldEntryInput?: LedgerEntry) => {
    const oldEntry = oldEntryInput || ledger.find((l) => l.id === updatedEntry.id);
    if (!oldEntry) return;

    let updatedParties = [...parties];

    if (oldEntry.partyId === updatedEntry.partyId) {
      const pIdx = updatedParties.findIndex((p) => p.id === updatedEntry.partyId);
      if (pIdx !== -1) {
        const party = updatedParties[pIdx];
        const oldDelta = (oldEntry.debit || 0) - (oldEntry.credit || 0);
        const newDelta = (updatedEntry.debit || 0) - (updatedEntry.credit || 0);
        const newBalance = (party.currentBalance || 0) - oldDelta + newDelta;
        updatedParties[pIdx] = { ...party, currentBalance: newBalance };
        updatedEntry.balanceAfter = newBalance;
      }
    } else {
      // Revert old party
      const oldIdx = updatedParties.findIndex((p) => p.id === oldEntry.partyId);
      if (oldIdx !== -1) {
        const oldParty = updatedParties[oldIdx];
        const oldDelta = (oldEntry.debit || 0) - (oldEntry.credit || 0);
        updatedParties[oldIdx] = { ...oldParty, currentBalance: (oldParty.currentBalance || 0) - oldDelta };
      }
      // Apply to new party
      const newIdx = updatedParties.findIndex((p) => p.id === updatedEntry.partyId);
      if (newIdx !== -1) {
        const newParty = updatedParties[newIdx];
        const newDelta = (updatedEntry.debit || 0) - (updatedEntry.credit || 0);
        const newBalance = (newParty.currentBalance || 0) + newDelta;
        updatedParties[newIdx] = { ...newParty, currentBalance: newBalance };
        updatedEntry.balanceAfter = newBalance;
      }
    }

    const updatedLedger = ledger.map((l) => (l.id === updatedEntry.id ? updatedEntry : l));

    setParties(updatedParties);
    setLedger(updatedLedger);
    StorageService.saveParties(updatedParties);
    StorageService.saveLedger(updatedLedger);
  };

  const handleDeleteLedgerEntry = (entryId: string) => {
    const entry = ledger.find((l) => l.id === entryId);
    if (!entry) return;

    let updatedParties = [...parties];
    const pIdx = updatedParties.findIndex((p) => p.id === entry.partyId);
    if (pIdx !== -1) {
      const party = updatedParties[pIdx];
      const delta = (entry.debit || 0) - (entry.credit || 0);
      updatedParties[pIdx] = { ...party, currentBalance: (party.currentBalance || 0) - delta };
    }

    const updatedLedger = ledger.filter((l) => l.id !== entryId);

    setParties(updatedParties);
    setLedger(updatedLedger);
    StorageService.saveParties(updatedParties);
    StorageService.saveLedger(updatedLedger);
  };

  // 6. PARTY MANAGEMENT (افزودن، ویرایش و حذف طرف‌حساب)
  const handleAddParty = (newParty: Party, initialBalance?: number) => {
    const balance = initialBalance || 0;
    const partyWithBalance: Party = {
      ...newParty,
      currentBalance: balance,
    };
    const updatedParties = [partyWithBalance, ...parties];
    setParties(updatedParties);
    StorageService.saveParties(updatedParties);

    if (balance !== 0) {
      const isDebit = balance > 0;
      const initialEntry: LedgerEntry = {
        id: `led-${Date.now()}`,
        date: getCurrentJalaliDate(),
        createdAt: new Date().toISOString(),
        partyId: partyWithBalance.id,
        partyName: partyWithBalance.name,
        type: 'manual_voucher',
        description: 'ثبت مانده حساب اولیه در افتتاح حساب',
        debit: isDebit ? balance : 0,
        credit: !isDebit ? Math.abs(balance) : 0,
        balanceAfter: balance,
        paymentMethod: 'مانده ابتدای دوره',
      };
      const updatedLedger = [initialEntry, ...ledger];
      setLedger(updatedLedger);
      StorageService.saveLedger(updatedLedger);
    }
  };

  const handleUpdateParty = (updatedParty: Party) => {
    const updated = parties.map((p) => (p.id === updatedParty.id ? updatedParty : p));
    setParties(updated);
    StorageService.saveParties(updated);
  };

  const handleDeleteParty = (partyId: string) => {
    const updated = parties.filter((p) => p.id !== partyId);
    setParties(updated);
    StorageService.saveParties(updated);
  };

  // Navigation handlers
  const handleNavigateToLedger = (partyId?: string) => {
    if (partyId) setLedgerPartyFilter(partyId);
    setActiveTab('ledger');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans" dir="rtl">
      
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        settings={settings}
        lowStockCount={lowStockCount}
        onOpenNewSale={() => {
          setActiveTab('sales');
          setIsNewSaleOpen(true);
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenReports={() => setIsReportsOpen(true)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24 sm:pb-8">
        {activeTab === 'dashboard' && (
          <DashboardView
            invoices={invoices}
            parties={parties}
            products={products}
            ledger={ledger}
            settings={settings}
            onNavigate={(tab, partyId) => {
              if (tab === 'ledger' && partyId) setLedgerPartyFilter(partyId);
              setActiveTab(tab);
            }}
            onOpenNewSale={() => {
              setActiveTab('sales');
              setIsNewSaleOpen(true);
            }}
            onPrintInvoice={(inv) => setPrintableInvoice(inv)}
            onOpenReports={() => setIsReportsOpen(true)}
          />
        )}

        {activeTab === 'sales' && (
          <SalesView
            invoices={invoices}
            parties={parties}
            products={products}
            settings={settings}
            onCreateInvoice={handleCreateSaleInvoice}
            onUpdateInvoice={handleUpdateSaleInvoice}
            onDeleteInvoice={handleDeleteSaleInvoice}
            onPrintInvoice={(inv) => setPrintableInvoice(inv)}
            onCancelInvoice={() => {}}
            isNewInvoiceOpen={isNewSaleOpen}
            setIsNewInvoiceOpen={setIsNewSaleOpen}
          />
        )}

        {activeTab === 'purchases' && (
          <PurchasesView
            invoices={invoices}
            parties={parties}
            products={products}
            settings={settings}
            onCreatePurchase={handleCreatePurchaseInvoice}
            onUpdatePurchase={handleUpdatePurchaseInvoice}
            onDeletePurchase={handleDeletePurchaseInvoice}
            onPrintInvoice={(inv) => setPrintableInvoice(inv)}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryView
            products={products}
            movements={movements}
            settings={settings}
            onAddProduct={(prod) => {
              const updated = [prod, ...products];
              setProducts(updated);
              StorageService.saveProducts(updated);
            }}
            onUpdateProduct={(prod) => {
              const updated = products.map((p) => (p.id === prod.id ? prod : p));
              setProducts(updated);
              StorageService.saveProducts(updated);
            }}
            onStockAdjustment={handleStockAdjustment}
          />
        )}

        {activeTab === 'ledger' && (
          <LedgerView
            ledger={ledger}
            parties={parties}
            settings={settings}
            selectedPartyId={ledgerPartyFilter}
            onRecordManualVoucher={handleRecordManualVoucher}
            onUpdateLedgerEntry={handleUpdateLedgerEntry}
            onDeleteLedgerEntry={handleDeleteLedgerEntry}
            onAddParty={handleAddParty}
            onUpdateParty={handleUpdateParty}
            onDeleteParty={handleDeleteParty}
          />
        )}
      </main>

      {/* Android Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        lowStockCount={lowStockCount}
        onOpenNewSale={() => {
          setActiveTab('sales');
          setIsNewSaleOpen(true);
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenReports={() => setIsReportsOpen(true)}
        settings={settings}
      />

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-3.5 text-center text-xs text-slate-500 no-print mt-auto shadow-xs hidden sm:block">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span className="font-medium text-slate-600">{settings.storeName} • نرم‌افزار یکپارچه حسابداری، فروش و انبارداری</span>
          <span className="font-mono text-slate-500">تاریخ امروز: {getCurrentJalaliDate()}</span>
        </div>
      </footer>

      {/* Comprehensive Reports & Exports Modal */}
      <ReportsModal
        isOpen={isReportsOpen}
        onClose={() => setIsReportsOpen(false)}
        invoices={invoices}
        products={products}
        parties={parties}
        ledger={ledger}
        settings={settings}
      />

      {/* Printable Invoice Modal */}
      {printableInvoice && (
        <InvoicePrintModal
          invoice={printableInvoice}
          settings={settings}
          onClose={() => setPrintableInvoice(null)}
        />
      )}

      {/* Settings & Backup Modal */}
      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          onSaveSettings={(newSet) => {
            setSettings(newSet);
            StorageService.saveSettings(newSet);
          }}
          onDataReset={loadData}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}

    </div>
  );
}
