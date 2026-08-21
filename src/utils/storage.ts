import { 
  Party, 
  Product, 
  Invoice, 
  LedgerEntry, 
  StockMovement, 
  StoreSettings,
  InvoiceItem
} from '../types';
import { getCurrentJalaliDate, getJalaliDueDate } from './formatters';

const STORAGE_KEYS = {
  PRODUCTS: 'hesab_products_clean_v2',
  PARTIES: 'hesab_parties_clean_v2',
  INVOICES: 'hesab_invoices_clean_v2',
  LEDGER: 'hesab_ledger_clean_v2',
  MOVEMENTS: 'hesab_movements_clean_v2',
  SETTINGS: 'hesab_settings_clean_v2',
};

export const defaultSettings: StoreSettings = {
  storeName: 'گل و گیاه شریفی',
  ownerName: 'شریفی',
  phone: '',
  mobile: '',
  address: '',
  taxRate: 0,
  currency: 'toman',
  cardNumber: '',
  shebaNumber: '',
  bankName: '',
  defaultCreditDays: 30,
  invoiceFooterNote: 'از خرید شما از گل و گیاه شریفی سپاسگزاریم.',
};

export const seedProducts: Product[] = [];
export const seedParties: Party[] = [];
export const seedInvoices: Invoice[] = [];
export const seedLedger: LedgerEntry[] = [];
export const seedStockMovements: StockMovement[] = [];

/**
 * Storage Helper Service
 */
export const StorageService = {
  getProducts(): Product[] {
    const raw = localStorage.getItem(STORAGE_KEYS.PRODUCTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify([]));
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  saveProducts(products: Product[]): void {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify(products));
  },

  getParties(): Party[] {
    const raw = localStorage.getItem(STORAGE_KEYS.PARTIES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.PARTIES, JSON.stringify([]));
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  saveParties(parties: Party[]): void {
    localStorage.setItem(STORAGE_KEYS.PARTIES, JSON.stringify(parties));
  },

  getInvoices(): Invoice[] {
    const raw = localStorage.getItem(STORAGE_KEYS.INVOICES);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify([]));
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  saveInvoices(invoices: Invoice[]): void {
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify(invoices));
  },

  getLedger(): LedgerEntry[] {
    const raw = localStorage.getItem(STORAGE_KEYS.LEDGER);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.LEDGER, JSON.stringify([]));
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  saveLedger(ledger: LedgerEntry[]): void {
    localStorage.setItem(STORAGE_KEYS.LEDGER, JSON.stringify(ledger));
  },

  getStockMovements(): StockMovement[] {
    const raw = localStorage.getItem(STORAGE_KEYS.MOVEMENTS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify([]));
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  saveStockMovements(movements: StockMovement[]): void {
    localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify(movements));
  },

  getSettings(): StoreSettings {
    const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    if (!raw) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(defaultSettings));
      return defaultSettings;
    }
    try {
      const parsed = JSON.parse(raw);
      if (!parsed.storeName) {
        parsed.storeName = defaultSettings.storeName;
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(parsed));
      }
      return parsed;
    } catch {
      return defaultSettings;
    }
  },

  saveSettings(settings: StoreSettings): void {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  },

  resetToDemo(): void {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.PARTIES, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.LEDGER, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(defaultSettings));
  },

  clearAll(): void {
    localStorage.setItem(STORAGE_KEYS.PRODUCTS, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.PARTIES, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.INVOICES, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.LEDGER, JSON.stringify([]));
    localStorage.setItem(STORAGE_KEYS.MOVEMENTS, JSON.stringify([]));
  },

  exportAllData(): string {
    const data = {
      products: this.getProducts(),
      parties: this.getParties(),
      invoices: this.getInvoices(),
      ledger: this.getLedger(),
      movements: this.getStockMovements(),
      settings: this.getSettings(),
      exportDate: new Date().toISOString(),
      version: '2.0.0'
    };
    return JSON.stringify(data, null, 2);
  },

  importData(jsonString: string): boolean {
    try {
      const data = JSON.parse(jsonString);
      if (Array.isArray(data.products)) this.saveProducts(data.products);
      if (Array.isArray(data.parties)) this.saveParties(data.parties);
      if (Array.isArray(data.invoices)) this.saveInvoices(data.invoices);
      if (Array.isArray(data.ledger)) this.saveLedger(data.ledger);
      if (Array.isArray(data.movements)) this.saveStockMovements(data.movements);
      if (data.settings && typeof data.settings === 'object') this.saveSettings(data.settings);
      return true;
    } catch (e) {
      console.error('Import error:', e);
      return false;
    }
  }
};
