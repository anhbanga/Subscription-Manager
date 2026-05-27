import React, { useState } from "react";
import { AppAccount, ServiceAccountDetails, AppCategory } from "../types.js";
import { 
  ShoppingBag, 
  TrendingUp, 
  Coins, 
  Users, 
  Copy, 
  Plus, 
  Trash2, 
  Edit2, 
  Sparkles, 
  ExternalLink, 
  Lock, 
  Check, 
  CheckCircle, 
  Clock, 
  ArrowRight, 
  Search, 
  Share2, 
  Eye, 
  EyeOff, 
  MessageSquareCode, 
  CreditCard, 
  Package,
  X,
  AlertTriangle,
  RefreshCw,
  Sparkle
} from "lucide-react";

interface SalesConsoleProps {
  apps: AppAccount[];
  onUpdate: (id: string, updates: Partial<AppAccount>) => Promise<void>;
  selectedAppIdForSales?: string | null;
  clearSelectedAppIdForSales?: () => void;
}

export default function SalesConsole({ apps, onUpdate, selectedAppIdForSales, clearSelectedAppIdForSales }: SalesConsoleProps) {
  const [salesViewMode, setSalesViewMode] = useState<"crm" | "storefront">("crm");
  const [searchTerm, setSearchTerm] = useState("");
  
  // Custom states for filtering and searching Sales/Transaction History per service
  const [historySearchQuery, setHistorySearchQuery] = useState("");
  const [historyAppFilter, setHistoryAppFilter] = useState("All");

  // Custom states for bulk actions and filtering
  const [slotFilters, setSlotFilters] = useState<Record<string, 'all' | 'available' | 'sold'>>({});
  const [inputModes, setInputModes] = useState<Record<string, 'single' | 'bulk'>>({});
  const [bulkInputText, setBulkInputText] = useState("");
  const [selectedSlotIds, setSelectedSlotIds] = useState<Record<string, string[]>>({});

  // Highlight / Auto select product when redirected from AccountsList
  React.useEffect(() => {
    if (selectedAppIdForSales) {
      const app = apps.find(a => a.id === selectedAppIdForSales);
      if (app) {
        setSearchTerm(app.appName);
        setActiveAppIdForSlots(app.id); // auto expand configuration slots
        setSalesViewMode("crm");
        setHistoryAppFilter(app.appName); // focus transactional records filter to this app
        
        // Clear redirection query so users can search other apps freely afterwards
        if (clearSelectedAppIdForSales) {
          clearSelectedAppIdForSales();
        }
      }
    }
  }, [selectedAppIdForSales, apps]);
  
  // Account editor section expand state (renamed variable kept back-compatible)
  const [activeAppIdForSlots, setActiveAppIdForSlots] = useState<string | null>(null);
  
  // Custom states for creating list accounts
  const [newSlotName, setNewSlotName] = useState(""); // mapping to emailOrUsername
  const [newSlotPassword, setNewSlotPassword] = useState(""); 
  const [newSlotPrice, setNewSlotPrice] = useState(10.00); 
  const [newSlotNotes, setNewSlotNotes] = useState("");
  
  // Handover copy template state (mapping back-compatible)
  const [handoverSlot, setHandoverSlot] = useState<{ app: AppAccount, slot: ServiceAccountDetails } | null>(null);
  const [copiedText, setCopiedText] = useState(false);

  // Expiry notification message creator
  const [reminderSlot, setReminderSlot] = useState<{ app: AppAccount, slot: ServiceAccountDetails } | null>(null);
  const [copiedReminder, setCopiedReminder] = useState(false);

  // Storefront Purchase checkout modal
  const [checkoutSlot, setCheckoutSlot] = useState<{ app: AppAccount, slot: ServiceAccountDetails } | null>(null);
  const [purchaseName, setPurchaseName] = useState("");
  const [purchaseEmail, setPurchaseEmail] = useState("");
  const [purchasePhone, setPurchasePhone] = useState("");
  const [purchaseMonths, setPurchaseMonths] = useState(1);
  const [paymentProcessing, setPaymentProcessing] = useState(false);

  // Inline inputs for editing an account's salesperson/renter details
  const [editingSlotId, setEditingSlotId] = useState<string | null>(null);
  const [editSlotName, setEditSlotName] = useState(""); // maps to emailOrUsername
  const [editSlotPassword, setEditSlotPassword] = useState("");
  const [editSlotPrice, setEditSlotPrice] = useState(0);
  const [editSlotStatus, setEditSlotStatus] = useState<"available" | "sold">("available");
  const [editBuyerName, setEditBuyerName] = useState("");
  const [editBuyerEmail, setEditBuyerEmail] = useState("");
  const [editBuyerPhone, setEditBuyerPhone] = useState("");
  const [editStartDate, setEditStartDate] = useState("");
  const [editEndDate, setEditEndDate] = useState("");
  const [editSlotNotes, setEditSlotNotes] = useState("");

  // Determine commercial apps
  const commercialApps = apps.filter(app => app.isForSale);

  // Calculate Metrics from commercial apps
  let totalCommercialExpense = 0; // Total cost of base memberships (prorated monthly)
  let totalCommercialRevenue = 0;  // Total income from sold accounts (monthly equivalent)
  let totalActiveRenters = 0;
  let totalAvailableSlotsCount = 0;
  let totalSoldSlotsCount = 0;

  apps.forEach(app => {
    // We only calculate base subscription expenses for apps where commercial mode is enabled
    if (app.isForSale) {
      const monthlyBaseCost = app.interval === "monthly" 
        ? app.cost 
        : app.interval === "quarterly" 
          ? app.cost / 3 
          : app.cost / 12;
      totalCommercialExpense += monthlyBaseCost;

      const accounts = app.accountsList || [];
      accounts.forEach(sub => {
        if (sub.isForSale !== false) { // count sub accounts open for sale
          if (sub.status === "sold") {
            totalCommercialRevenue += (sub.price || 0);
            totalActiveRenters++;
            totalSoldSlotsCount++;
          } else {
            totalAvailableSlotsCount++;
          }
        }
      });
    }
  });

  const netProfitMonthly = totalCommercialRevenue - totalCommercialExpense;
  const occupancyPercentage = (totalSoldSlotsCount + totalAvailableSlotsCount) > 0 
    ? Math.round((totalSoldSlotsCount / (totalSoldSlotsCount + totalAvailableSlotsCount)) * 100) 
    : 0;

  // Toggle commercial status of an app account
  const toggleAppCommercialMode = async (app: AppAccount) => {
    const isNowForSale = !app.isForSale;
    
    // Initialize default accounts list if enabling first time and list is empty
    let initialAccounts: ServiceAccountDetails[] = app.accountsList || [];
    if (isNowForSale && initialAccounts.length === 0) {
      initialAccounts = [
        { 
          id: "acc_" + Math.random().toString(36).substr(2, 9), 
          emailOrUsername: app.accountEmail || "premium-login@example.com", 
          password: "password123", 
          isForSale: true,
          price: parseFloat((app.cost).toFixed(2)) || 10.00,
          status: "available",
          notes: "Tài khoản kinh doanh chính"
        }
      ];
    } else if (isNowForSale) {
      // Backfill missing fields for existing accounts
      initialAccounts = initialAccounts.map(sub => ({
        ...sub,
        isForSale: sub.isForSale !== undefined ? sub.isForSale : true,
        price: sub.price !== undefined ? sub.price : parseFloat((app.cost).toFixed(2)) || 10.00,
        status: sub.status || "available"
      }));
    }

    await onUpdate(app.id, {
      isForSale: isNowForSale,
      accountsList: initialAccounts
    });
  };

  // Add individual account inside sales overlay
  const handleAddNewSlot = async (appId: string) => {
    if (!newSlotName) return;
    const app = apps.find(a => a.id === appId);
    if (!app) return;

    const currentAccounts = app.accountsList || [];
    const newAccount: ServiceAccountDetails = {
      id: "acc_" + Math.random().toString(36).substr(2, 9),
      emailOrUsername: newSlotName,
      password: newSlotPassword || "123456",
      price: newSlotPrice,
      isForSale: true,
      status: "available",
      notes: newSlotNotes || "Hỗ trợ 1 đổi 1"
    };

    await onUpdate(appId, {
      accountsList: [...currentAccounts, newAccount]
    });

    setNewSlotName("");
    setNewSlotPassword("");
    setNewSlotPrice(10.00);
    setNewSlotNotes("");
  };

  // Delete individual account
  const handleDeleteSlot = async (appId: string, slotId: string) => {
    const app = apps.find(a => a.id === appId);
    if (!app) return;

    const currentAccounts = app.accountsList || [];
    const targetSlot = currentAccounts.find(s => s.id === slotId);
    if (!targetSlot) return;

    // Check status to handle deletion accordingly (Requirement 3)
    if (targetSlot.status === 'sold') {
      if (!window.confirm("CẢNH BÁO: Đây là tài khoản ĐÃ BÁN. Hành động này sẽ XÓA HOÀN TOÀN tài khoản con này khỏi cả mục kinh doanh và danh sách ứng dụng chính. Toàn bộ thông tin sẽ được chuyển vào Bản Sao Lưu. Bạn chắc chắn muốn xóa?")) return;
      
      const updatedAccounts = currentAccounts.filter(s => s.id !== slotId);
      await onUpdate(appId, {
        accountsList: updatedAccounts
      });
      alert("Đã xóa vĩnh viễn tài khoản và chuyển vào Bản Sao Lưu!");
    } else {
      if (!window.confirm("Tài khoản chưa bán. Bạn có muốn gỡ tài khoản này khỏi mục Kinh Doanh Cửa Hàng và ĐƯA TRỞ LẠI trạng thái sẵn sàng kinh doanh bình thường trong Danh Sách Ứng Dụng chính không?")) return;
      
      const updatedAccounts = currentAccounts.map(s => {
        if (s.id === slotId) {
          return {
            ...s,
            isForSale: false,
            status: "available" as const,
            price: undefined
          };
        }
        return s;
      });
      await onUpdate(appId, {
        accountsList: updatedAccounts
      });
      alert("Đã gỡ khỏi quầy kinh doanh cửa hàng và chuyển về sẵn sàng kinh doanh!");
    }
  };

  // Bulk add accounts
  const handleBulkAddSlots = async (appId: string) => {
    if (!bulkInputText.trim()) return;
    const app = apps.find(a => a.id === appId);
    if (!app) return;

    const currentAccounts = app.accountsList || [];
    const lines = bulkInputText.split("\n");
    const newAccounts: ServiceAccountDetails[] = [];

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;

      // support formats: 
      // 1. email|password|price|notes
      // 2. email|password|price
      // 3. email|password
      // 4. email
      const parts = trimmed.split("|");
      const emailOrUsername = parts[0]?.trim() || "";
      if (!emailOrUsername) return;

      const password = parts[1]?.trim() || "123456";
      let price = newSlotPrice; // default price configured
      if (parts[2]) {
        const parsedPrice = parseFloat(parts[2].trim());
        if (!isNaN(parsedPrice)) {
          price = parsedPrice;
        }
      }
      const notes = parts[3]?.trim() || "Nhập hàng loạt";

      newAccounts.push({
        id: "acc_" + Math.random().toString(36).substr(2, 9),
        emailOrUsername,
        password,
        price,
        isForSale: true,
        status: "available",
        notes
      });
    });

    if (newAccounts.length === 0) return;

    await onUpdate(appId, {
      accountsList: [...currentAccounts, ...newAccounts]
    });

    setBulkInputText("");
    alert(`Đã nhập hàng loạt thành công ${newAccounts.length} tài khoản!`);
  };

  // Toggle single slot selection
  const toggleSlotSelection = (appId: string, slotId: string) => {
    setSelectedSlotIds(prev => {
      const current = prev[appId] || [];
      const updated = current.includes(slotId) 
        ? current.filter(id => id !== slotId) 
        : [...current, slotId];
      return { ...prev, [appId]: updated };
    });
  };

  // Toggle select all slots
  const toggleSelectAllSlots = (appId: string, visibleSlots: ServiceAccountDetails[]) => {
    const allVisibleIds = visibleSlots.map(s => s.id);
    setSelectedSlotIds(prev => {
      const current = prev[appId] || [];
      const isAllSelected = allVisibleIds.every(id => current.includes(id));
      const updated = isAllSelected 
        ? current.filter(id => !allVisibleIds.includes(id)) 
        : Array.from(new Set([...current, ...allVisibleIds]));
      return { ...prev, [appId]: updated };
    });
  };

  // Delete selected slots in batch
  const handleDeleteSelectedSlots = async (appId: string) => {
    const selected = selectedSlotIds[appId] || [];
    if (selected.length === 0) return;
    if (!window.confirm(`Bạn có chắc chắn muốn xóa ${selected.length} tài khoản đã chọn?`)) return;

    const app = apps.find(a => a.id === appId);
    if (!app) return;

    const currentAccounts = app.accountsList || [];
    const updatedAccounts = currentAccounts.map(s => {
      if (selected.includes(s.id)) {
        if (s.status === 'sold') {
          return null; // completely deleted
        } else {
          return {
            ...s,
            isForSale: false,
            status: "available" as const,
            price: undefined
          };
        }
      }
      return s;
    }).filter(Boolean) as ServiceAccountDetails[];

    await onUpdate(appId, {
      accountsList: updatedAccounts
    });

    setSelectedSlotIds(prev => ({ ...prev, [appId]: [] }));
  };

  // Delete all accounts from a service in batch
  const handleDeleteAllSlots = async (appId: string) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa TOÀN BỘ tài khoản của dịch vụ này?")) return;
    const app = apps.find(a => a.id === appId);
    if (!app) return;

    await onUpdate(appId, {
      accountsList: []
    });

    setSelectedSlotIds(prev => ({ ...prev, [appId]: [] }));
  };

  // Start edit account salesperson details
  const startEditingSlot = (sub: ServiceAccountDetails) => {
    setEditingSlotId(sub.id);
    setEditSlotName(sub.emailOrUsername);
    setEditSlotPassword(sub.password || "");
    setEditSlotPrice(sub.price || 10.00);
    setEditSlotStatus(sub.status || "available");
    setEditBuyerName(sub.buyerName || "");
    setEditBuyerEmail(sub.buyerEmail || "");
    setEditBuyerPhone(sub.buyerPhone || "");
    setEditStartDate(sub.startDate || new Date().toISOString().split('T')[0]);
    setEditEndDate(sub.endDate || new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString().split('T')[0]);
    setEditSlotNotes(sub.salesNotes || sub.notes || "");
  };

  // Save edit account salesperson details
  const saveSlotEdits = async (appId: string, slotId: string) => {
    const app = apps.find(a => a.id === appId);
    if (!app) return;

    const currentAccounts = app.accountsList || [];
    const oldSub = currentAccounts.find(s => s.id === slotId);
    const wasSold = oldSub?.status === "sold";
    const isNowSold = editSlotStatus === "sold";

    const updatedAccounts = currentAccounts.map(sub => {
      if (sub.id === slotId) {
        return {
          ...sub,
          emailOrUsername: editSlotName,
          password: editSlotPassword,
          price: editSlotPrice,
          status: editSlotStatus,
          isForSale: true,
          buyerName: editSlotStatus === "sold" ? editBuyerName : undefined,
          buyerEmail: editSlotStatus === "sold" ? editBuyerEmail : undefined,
          buyerPhone: editSlotStatus === "sold" ? editBuyerPhone : undefined,
          startDate: editSlotStatus === "sold" ? editStartDate : undefined,
          endDate: editSlotStatus === "sold" ? editEndDate : undefined,
          salesNotes: editSlotNotes,
          notes: editSlotNotes
        };
      }
      return sub;
    });

    let updatedSalesHistory = app.salesHistory || [];
    if (!wasSold && isNowSold) {
      // Create new sales history record
      const newRecord = {
        id: "sale_" + Math.random().toString(36).substr(2, 9),
        slotId: slotId,
        slotName: editSlotName, // Account login serves as identifier name
        buyerName: editBuyerName,
        buyerEmail: editBuyerEmail,
        buyerPhone: editBuyerPhone || undefined,
        price: editSlotPrice,
        startDate: editStartDate,
        endDate: editEndDate,
        soldAt: new Date().toISOString(),
        notes: `Nhân viên CRM cập nhật trực tiếp: ${editSlotNotes || "Bổ sung thủ công"}`
      };
      updatedSalesHistory = [newRecord, ...updatedSalesHistory];
    }

    await onUpdate(appId, { 
      accountsList: updatedAccounts,
      salesHistory: updatedSalesHistory 
    });
    setEditingSlotId(null);
  };

  // Automated credential formatted copy handover
  const triggerCopyHandover = (app: AppAccount, sub: ServiceAccountDetails) => {
    const email = sub.emailOrUsername;
    const password = sub.password || "🔐 (Liên hệ shop)";
    const cookie = sub.cookie || "";

    const textToCopy = `--- BÀN GIAO THÔNG TIN TÀI KHOẢN [${app.appName.toUpperCase()}] ---
🌐 Trang chủ dịch vụ: ${app.serviceUrl || "https://google.com"}
📧 Email đăng nhập: ${email}
🔑 Mật khẩu truy cập: ${password}
${cookie ? `🍪 Cookie đính kèm: ${cookie}\n` : ""}📌 Hướng dẫn sử dụng: ${sub.salesNotes || sub.notes || "Tài khoản bảo hành uy tín 1 đổi 1. Vui lòng không tự ý thay đổi mật khẩu."}
📅 Hạn thuê của khách hàng: ${sub.startDate ? new Date(sub.startDate).toLocaleDateString() : "(Trống)"} đến ${sub.endDate ? new Date(sub.endDate).toLocaleDateString() : "(Trống)"}
-----------------------------------------------
🙏 Cảm ơn quý khách đã tin tưởng và chọn mua dịch vụ tại cửa hàng chúng tôi!`;

    navigator.clipboard.writeText(textToCopy);
    setHandoverSlot({ app, slot: sub });
    setCopiedText(true);
    setTimeout(() => {
      setCopiedText(false);
    }, 2000);
  };

  // Expiry notification warning system copy script
  const triggerCopyReminder = (app: AppAccount, sub: ServiceAccountDetails) => {
    const textToCopy = `[HỆ THỐNG NHẮC HẠN AUTO] Kính gửi anh/chị ${sub.buyerName || "Khách hàng"},
Thông tin đăng ký thuê tài khoản [${sub.emailOrUsername}] thuộc dịch vụ [${app.appName}] của quý khách sắp hết thời hạn thuê vào ngày ${sub.endDate ? new Date(sub.endDate).toLocaleDateString() : "(Chưa có hạn)"}.
👉 Để tránh gián đoạn dịch vụ làm mất profiles/lưu trữ dữ liệu cá nhân, xin vui lòng chuyển khoản thanh toán gia hạn số tiền: $${(sub.price || 10).toFixed(2)} (hoặc quy đổi VND).
Xin chân thành cảm ơn sự đồng hành của thế giới khách hàng!`;

    navigator.clipboard.writeText(textToCopy);
    setReminderSlot({ app, slot: sub });
    setCopiedReminder(true);
    setTimeout(() => {
      setCopiedReminder(false);
    }, 2005);
  };

  // Store Checkout complete
  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutSlot || !purchaseName || !purchaseEmail) return;

    setPaymentProcessing(true);

    // Simulate Stripe payment wait time
    setTimeout(async () => {
      const { app, slot } = checkoutSlot; // slot is ServiceAccountDetails
      
      const startStr = new Date().toISOString().split('T')[0];
      const calculatedEnd = new Date();
      calculatedEnd.setMonth(calculatedEnd.getMonth() + purchaseMonths);
      const endStr = calculatedEnd.toISOString().split('T')[0];

      const currentAccounts = app.accountsList || [];
      const updatedAccounts = currentAccounts.map(s => {
        if (s.id === slot.id) {
          return {
            ...s,
            status: "sold" as const,
            buyerName: purchaseName,
            buyerEmail: purchaseEmail,
            buyerPhone: purchasePhone || undefined,
            startDate: startStr,
            endDate: endStr,
            notes: `Mua trực tuyến qua trang chủ cổng Stripe Sandbox (Kỳ thuê ${purchaseMonths} tháng)`,
            salesNotes: `Mua trực tuyến qua trang chủ cổng Stripe Sandbox (Kỳ thuê ${purchaseMonths} tháng)`
          };
        }
        return s;
      });

      // Create sales logging record
      const newSalesRecord = {
        id: "sale_" + Math.random().toString(36).substr(2, 9),
        slotId: slot.id,
        slotName: slot.emailOrUsername,
        buyerName: purchaseName,
        buyerEmail: purchaseEmail,
        buyerPhone: purchasePhone || undefined,
        price: (slot.price || 10) * purchaseMonths,
        startDate: startStr,
        endDate: endStr,
        soldAt: new Date().toISOString(),
        notes: `Khách tự thanh toán Stripe Sandbox (${purchaseMonths} tháng)`
      };
      
      const updatedSalesHistory = [newSalesRecord, ...(app.salesHistory || [])];

      await onUpdate(app.id, { 
        accountsList: updatedAccounts,
        salesHistory: updatedSalesHistory
      });

      setPaymentProcessing(false);
      setCheckoutSlot(null);
      
      // Reset inputs
      setPurchaseName("");
      setPurchaseEmail("");
      setPurchasePhone("");
      setPurchaseMonths(1);

      alert(`🎉 Cổng Stripe Sandbox: Giao dịch thanh toán $${((slot.price || 10) * purchaseMonths).toFixed(2)} thành công! Tài khoản [${slot.emailOrUsername}] hiện đã được bàn giao và lưu thông tin tự động vào CRM.`);
    }, 1500);
  };

  // Find users whose account is expiring in < 3 days
  const expiringBuyersList: { app: AppAccount, slot: ServiceAccountDetails, remainingDays: number }[] = [];
  apps.forEach(app => {
    if (app.isForSale && app.accountsList) {
      app.accountsList.forEach(sub => {
        if (sub.isForSale !== false && sub.status === "sold" && sub.endDate) {
          const expTime = new Date(sub.endDate).getTime();
          const curTime = new Date().getTime();
          const diffDays = Math.ceil((expTime - curTime) / (1000 * 3600 * 24));
          if (diffDays <= 3) {
            expiringBuyersList.push({ app, slot: sub, remainingDays: diffDays });
          }
        }
      });
    }
  });

  return (
    <div className="space-y-4 shadow-sm">
      
      {/* Dynamic Mode Switcher (Sellers Control vs Customers Storefront) */}
      <div className="bg-white border border-slate-200 rounded p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="space-y text-left">
          <div className="flex items-center gap-1.5">
            <ShoppingBag className="w-5 h-5 text-blue-600" />
            <h2 className="text-sm font-extrabold text-slate-900 uppercase tracking-tight">Kênh Phân Phối & Bán Tài Khoản SaaS</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Tiện ích nhân đôi: Biến các hóa đơn thành mô hình kinh doanh sinh lời. Thiết lập và quản lý tình trạng kinh doanh của từng tài khoản rồi phân phối đến người tiêu dùng lẻ.
          </p>
        </div>

        {/* Action Toggle Tab buttons */}
        <div className="flex bg-slate-100 p-1 rounded border border-slate-200">
          <button
            onClick={() => setSalesViewMode("crm")}
            className={`px-3.5 py-1.5 rounded text-xs font-bold transition flex items-center gap-1 cursor-pointer border-0 ${
              salesViewMode === "crm" 
                ? "bg-white text-blue-700 shadow-xs" 
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <TrendingUp className="w-3.5 h-3.5" /> Thống Kê & CRM
          </button>
          <button
            onClick={() => setSalesViewMode("storefront")}
            className={`px-3.5 py-1.5 rounded text-xs font-bold transition flex items-center gap-1 cursor-pointer border-0 ${
              salesViewMode === "storefront" 
                ? "bg-white text-blue-700 shadow-xs" 
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" /> Cửa Hàng Mockup (Khách có thể mua!)
          </button>
        </div>
      </div>

      {salesViewMode === "crm" ? (
        /* CRM / SELLER CONSOLE PANEL */
        <div className="space-y-4 bg-slate-50 border border-transparent rounded">
          
          {/* Seller Metrics Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
            
            <div className="bg-white border border-slate-200 rounded p-4 text-left">
              <span className="text-[10px] font-bold text-emerald-600 uppercase block tracking-wider">DOANH THU THUÊ (ƯỚC TÍNH)</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-lg font-bold text-slate-900">${totalCommercialRevenue.toFixed(2)}</span>
                <span className="text-[10px] text-slate-400 font-medium font-sans">/tháng</span>
              </div>
              <div className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-1.5">
                <TrendingUp className="w-3 h-3 text-emerald-500" />
                <span>Từ {totalActiveRenters} tk đã cho thuê</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded p-4 text-left">
              <span className="text-[10px] font-bold text-rose-600 uppercase block tracking-wider">CHI PHÍ ĐẦU VÀO GỐC</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-lg font-bold text-slate-900">${totalCommercialExpense.toFixed(2)}</span>
                <span className="text-[10px] text-slate-400 font-medium">/tháng</span>
              </div>
              <div className="text-[10px] text-slate-400 font-medium flex items-center gap-1 mt-1.5">
                <Package className="w-3 h-3 text-rose-500" />
                <span>Gốc tài khoản thuộc shop bán</span>
              </div>
            </div>

            <div className={`border rounded p-4 text-left ${netProfitMonthly >= 0 ? "bg-blue-50/40 border-blue-200 text-blue-900" : "bg-rose-50 border-rose-200 text-rose-900"}`}>
              <span className="text-[10px] font-bold uppercase block tracking-wider">LỢI NHUẬN THUẦN RÒNG</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-lg font-extrabold">${netProfitMonthly.toFixed(2)}</span>
                <span className="text-[10px] font-medium opacity-80">/tháng</span>
              </div>
              <div className="text-[10px] font-medium flex items-center gap-1 mt-1.5">
                <Coins className="w-3 h-3 text-blue-500" />
                <span>ROI: {totalCommercialExpense > 0 ? `${Math.round((netProfitMonthly / totalCommercialExpense) * 100)}%` : "0%"}</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded p-4 text-left">
              <span className="text-[10px] font-bold text-slate-500 uppercase block tracking-wider">TỔNG KHÁCH THUÊ</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-lg font-bold text-slate-900">{totalActiveRenters}</span>
                <span className="text-[10px] text-slate-400 font-medium">người</span>
              </div>
              <div className="text-[10px] text-slate-450 font-medium flex items-center gap-1 mt-1.5">
                <Users className="w-3 h-3 text-blue-500" />
                <span>Khách hàng đang sỉ & lẻ</span>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded p-4 text-left col-span-2 lg:col-span-1">
              <span className="text-[10px] font-bold text-slate-500 block uppercase tracking-wider">TỈ LỆ CÓ KHÁCH (FILL-RATE)</span>
              <div className="flex items-baseline gap-1 mt-1">
                <span className="text-lg font-bold text-slate-900">{occupancyPercentage}%</span>
              </div>
              {/* Simple progress bar */}
              <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2.5 overflow-hidden">
                <div 
                  className="bg-blue-600 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${occupancyPercentage}%` }}
                />
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            
            {/* Inventory Listing Console (Left side - Col span 2) */}
            <div className="lg:col-span-2 space-y-4">
              
              <div className="bg-white border border-slate-200 rounded shadow-xs p-4 text-left">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-150 mb-3 block">
                  <div className="space-y">
                    <h3 className="text-xs font-bold text-slate-900 uppercase">Danh Sách Kho Sản Phẩm / Quản Lý Bán Tài Khoản</h3>
                    <p className="text-[10px] text-slate-500">Tìm kiếm dịch vụ, cấu hình bật kinh doanh và quản lý tình trạng kinh doanh của từng tài khoản riêng lẻ.</p>
                  </div>
                  <div className="relative">
                    <Search className="absolute left-2.5 top-1.5 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Tìm tài khoản sỉ/lẻ..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="bg-slate-50 border border-slate-200 text-slate-800 text-xs px-2.5 py-1.2 rounded pl-8 focus:outline-none focus:ring-1 focus:ring-blue-500 w-full sm:w-48 font-medium"
                    />
                  </div>
                </div>

                <div className="divide-y divide-slate-150 max-h-[500px] overflow-y-auto pr-1">
                  {apps
                    .filter(app => app.appName.toLowerCase().includes(searchTerm.toLowerCase()) || app.accountEmail.toLowerCase().includes(searchTerm.toLowerCase()))
                    .map(app => {
                      const accountsList = app.accountsList || [];
                      const isProductForSale = !!app.isForSale;
                      const activeSoldSlots = accountsList.filter(s => s.isForSale !== false && s.status === "sold").length;
                      const totalSlots = accountsList.filter(s => s.isForSale !== false).length;

                      const currentFilter = slotFilters[app.id] || 'all';
                      const filteredAccounts = accountsList.filter(subItem => {
                        if (subItem.isForSale === false) {
                          return false;
                        }
                        if (currentFilter === 'available') {
                          return subItem.status === 'available';
                        }
                        if (currentFilter === 'sold') {
                          return subItem.status === 'sold';
                        }
                        return true;
                      });

                      return (
                        <div key={app.id} className="py-4 space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="text-left">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-black text-slate-900">{app.appName}</span>
                                <span className="text-[10px] bg-slate-100 text-slate-700 px-1.5 rounded font-bold border border-slate-200">
                                  Gốc: ${app.cost.toFixed(2)} / {app.interval === "monthly" ? "tháng" : "kỳ"}
                                </span>
                                {isProductForSale && (
                                  <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-150 px-1.5 py-0.2 rounded font-extrabold flex items-center gap-0.5 uppercase tracking-wide">
                                    <Sparkle className="w-2.5 h-2.5 text-emerald-500 shrink-0" /> Đang thương mại
                                  </span>
                                )}
                              </div>
                              <span className="text-[10px] text-slate-450 font-mono block mt-0.5">{app.accountEmail}</span>
                            </div>

                            {/* Enable products commerce switch button */}
                            <button
                              onClick={() => toggleAppCommercialMode(app)}
                              className={`text-[10px] px-2.5 py-1 rounded font-bold border cursor-pointer transition flex items-center justify-center gap-1 ${
                                isProductForSale 
                                  ? "bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100/50 animate-pulse" 
                                  : "bg-blue-600 text-white border-blue-600 hover:bg-blue-700"
                              }`}
                            >
                              {isProductForSale ? "Tắt Kinh Doanh" : "Bật Bán Lẻ Tài Khoản"}
                            </button>
                          </div>

                          {/* Render account-level information IF commercialized */}
                          {isProductForSale ? (
                            <div className="bg-slate-50 p-2.5 border border-slate-200 rounded space-y-2.5 text-left">
                              <div className="flex justify-between items-center bg-slate-100/50 px-2 py-1 rounded">
                                <span className="text-[10px] font-bold text-slate-650 uppercase">
                                  Đang mở bán: {totalSlots} tài khoản ({activeSoldSlots} đã bán, {totalSlots - activeSoldSlots} trống)
                                </span>
                                <button
                                  onClick={() => setActiveAppIdForSlots(activeAppIdForSlots === app.id ? null : app.id)}
                                  className="text-[10px] font-bold text-blue-600 hover:text-blue-800 cursor-pointer bg-none border-0"
                                >
                                  {activeAppIdForSlots === app.id ? "Thu gọn kho" : "⚙️ Quản lý & Thêm TK"}
                                </button>
                              </div>
                              {/* Accounts Management and Creation Panel */}
                              {activeAppIdForSlots === app.id && (
                                <div className="p-3 border border-blue-150 bg-blue-50/20 rounded-md mb-2 animate-fadeIn space-y-3">
                                  {/* Tab Selection for Add Mode: Single vs Bulk */}
                                  <div className="flex border-b border-blue-100 pb-1.5 gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setInputModes(prev => ({ ...prev, [app.id]: 'single' }))}
                                      className={`px-2 py-1 text-[10px] font-bold rounded cursor-pointer transition border-0 ${
                                        (inputModes[app.id] || 'single') === 'single'
                                          ? 'bg-blue-600 text-white'
                                          : 'text-blue-700 hover:bg-blue-105'
                                      }`}
                                    >
                                      Thêm Đơn Lẻ
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setInputModes(prev => ({ ...prev, [app.id]: 'bulk' }))}
                                      className={`px-2 py-1 text-[10px] font-bold rounded cursor-pointer transition border-0 ${
                                        (inputModes[app.id] || 'single') === 'bulk'
                                          ? 'bg-blue-600 text-white'
                                          : 'text-blue-700 hover:bg-blue-105'
                                      }`}
                                    >
                                      Nhập Hàng Loạt (Bulk Input)
                                    </button>
                                  </div>

                                  {(inputModes[app.id] || 'single') === 'single' ? (
                                    <div className="space-y-2">
                                      <span className="text-[9px] font-bold text-blue-800 block uppercase tracking-wider">🆕 Cấu hình tài khoản mở bán lẻ mới:</span>
                                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                        <input
                                          type="text"
                                          placeholder="Email / Tên đăng nhập"
                                          value={newSlotName}
                                          onChange={(e) => setNewSlotName(e.target.value)}
                                          className="bg-white border border-slate-200 rounded px-2 py-1 text-xs focus:outline-none placeholder:text-slate-400 text-slate-800"
                                        />
                                        <input
                                          type="text"
                                          placeholder="Mật khẩu truy cập"
                                          value={newSlotPassword}
                                          onChange={(e) => setNewSlotPassword(e.target.value)}
                                          className="bg-white border border-slate-200 rounded px-2 py-1 text-xs focus:outline-none placeholder:text-slate-400 text-slate-800"
                                        />
                                      </div>
                                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                        <div className="flex items-center gap-1">
                                          <span className="text-xs text-slate-400 font-bold">$</span>
                                          <input
                                            type="number"
                                            step="0.01"
                                            placeholder="Giá bán lẻ / tháng"
                                            value={newSlotPrice}
                                            onChange={(e) => setNewSlotPrice(parseFloat(e.target.value) || 0)}
                                            className="bg-white border border-slate-200 rounded px-2 py-1 text-xs focus:outline-none w-full text-slate-800"
                                          />
                                        </div>
                                        <input
                                          type="text"
                                          placeholder="Ghi chú (vd: Gói Pro, Cookie...)"
                                          value={newSlotNotes}
                                          onChange={(e) => setNewSlotNotes(e.target.value)}
                                          className="bg-white border border-slate-200 rounded px-2 py-1 text-xs focus:outline-none text-slate-800"
                                        />
                                        <button
                                          onClick={() => handleAddNewSlot(app.id)}
                                          className="px-2 py-1 bg-slate-800 hover:bg-slate-900 border-0 text-white rounded font-bold text-[10px] cursor-pointer"
                                        >
                                          Thêm tài khoản bán
                                        </button>
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="space-y-2 text-left">
                                      <span className="text-[9px] font-bold text-blue-800 block uppercase tracking-wider">⚡ Nhập tài khoản hàng loạt:</span>
                                      <p className="text-[9px] text-slate-500 leading-normal">
                                        Nhập mỗi tài khoản trên một dòng theo định dạng: <code className="bg-slate-100 px-1 py-0.5 rounded text-blue-600 font-mono font-bold">Email|Mật khẩu|Giá lẻ|Ghi chú</code> (Có thể bỏ trống giá/ghi chú sẽ lấy giá cấu hình ở dưới).
                                      </p>
                                      <textarea
                                        rows={4}
                                        placeholder="user1@example.com|pass123|5.00|Gói Ultra HD&#10;user2@example.com|pass456&#10;user3@example.com|pass789|4.50"
                                        value={bulkInputText}
                                        onChange={(e) => setBulkInputText(e.target.value)}
                                        className="w-full bg-white border border-slate-200 rounded p-2 text-xs font-mono focus:outline-none text-slate-805"
                                      />
                                      <div className="flex justify-between items-center gap-2">
                                        <div className="flex items-center gap-1">
                                          <span className="text-[10px] text-slate-500">Giá lẻ mặc định:</span>
                                          <input
                                            type="number"
                                            step="0.01"
                                            value={newSlotPrice}
                                            onChange={(e) => setNewSlotPrice(parseFloat(e.target.value) || 0)}
                                            className="w-16 bg-white border border-slate-200 rounded px-1.5 py-0.5 text-xs text-slate-800 focus:outline-none"
                                          />
                                        </div>
                                        <button
                                          onClick={() => handleBulkAddSlots(app.id)}
                                          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 border-0 text-white rounded font-bold text-[10px] cursor-pointer"
                                        >
                                          Nhập hàng loạt 🚀
                                        </button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* Segment Filters & Bulk Delete Action Header */}
                              {accountsList.length > 0 && (
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-slate-100 p-2 rounded border border-slate-200 text-xs text-slate-700 mb-2">
                                  {/* Left: Status Segment Filter */}
                                  <div className="flex items-center gap-1 bg-white p-0.5 rounded border border-slate-200">
                                    {(['all', 'available', 'sold'] as const).map(sOpt => {
                                      const label = sOpt === 'all' ? 'Tất cả' : sOpt === 'available' ? 'Sẵn bán' : 'Đã bán';
                                      const count = sOpt === 'all' 
                                        ? accountsList.length 
                                        : sOpt === 'available' 
                                          ? accountsList.filter(s => s.status !== "sold").length 
                                          : accountsList.filter(s => s.status === "sold").length;
                                      const activeOpt = slotFilters[app.id] || 'all';

                                      return (
                                        <button
                                          key={sOpt}
                                          type="button"
                                          onClick={() => setSlotFilters(prev => ({ ...prev, [app.id]: sOpt }))}
                                          className={`px-2 py-0.5 text-[9px] font-extrabold rounded-sm transition cursor-pointer border-0 ${
                                            activeOpt === sOpt 
                                              ? 'bg-slate-800 text-white shadow-xs font-bold' 
                                              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                                          }`}
                                        >
                                          {label} ({count})
                                        </button>
                                      );
                                    })}
                                  </div>

                                  {/* Right/Middle: Bulk Actions */}
                                  <div className="flex flex-wrap items-center gap-2">
                                    <label className="flex items-center gap-1 cursor-pointer select-none font-bold text-[10px] text-slate-600">
                                      <input
                                        type="checkbox"
                                        checked={
                                          filteredAccounts.length > 0 && 
                                          filteredAccounts.every(item => (selectedSlotIds[app.id] || []).includes(item.id))
                                        }
                                        onChange={() => toggleSelectAllSlots(app.id, filteredAccounts)}
                                        className="rounded text-blue-650 cursor-pointer"
                                      />
                                      <span>Chọn tất ({filteredAccounts.length})</span>
                                    </label>

                                    {(selectedSlotIds[app.id] || []).length > 0 && (
                                      <div className="flex items-center gap-1 bg-red-50 px-2 py-0.5 rounded border border-red-200 animate-fadeIn text-[10px]">
                                        <span className="text-red-700 font-extrabold">Đã chọn {(selectedSlotIds[app.id] || []).length}:</span>
                                        <button
                                          onClick={() => handleDeleteSelectedSlots(app.id)}
                                          className="text-red-600 hover:text-red-900 border-0 bg-transparent py-0 px-1 text-[10px] font-black cursor-pointer underline leading-none"
                                        >
                                          Xóa đã chọn 🗑️
                                        </button>
                                      </div>
                                    )}

                                    <button
                                      onClick={() => handleDeleteAllSlots(app.id)}
                                      className="text-slate-500 hover:text-red-600 border border-slate-200 hover:border-red-200 bg-white hover:bg-red-50 text-[10px] px-2 py-0.5 rounded cursor-pointer font-bold leading-none"
                                      title="Xóa toàn bộ tài khoản trong dịch vụ"
                                    >
                                      Xóa All ⚠️
                                    </button>
                                  </div>
                                </div>
                              )}

                              {/* Accounts List Summary Blocks */}
                              {filteredAccounts.length > 0 ? (
                                <div className="space-y-1.5">
                                  {filteredAccounts.map(subItem => {
                                    const isEditingThisSlot = editingSlotId === subItem.id;
                                    
                                    if (isEditingThisSlot) {
                                      return (
                                        <div key={subItem.id} className="bg-white p-3 border border-blue-300 rounded space-y-3.5 shadow-sm text-left">
                                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-xs">
                                            <div>
                                              <label className="block text-[8px] font-bold text-slate-500 uppercase">Email / Tên đăng nhập</label>
                                              <input
                                                type="text"
                                                value={editSlotName}
                                                onChange={(e) => setEditSlotName(e.target.value)}
                                                className="w-full bg-slate-50 border border-slate-200 px-2 py-1.2 rounded focus:outline-none font-bold text-slate-805"
                                              />
                                            </div>
                                            <div>
                                              <label className="block text-[8px] font-bold text-slate-500 uppercase">Mật khẩu</label>
                                              <input
                                                type="text"
                                                value={editSlotPassword}
                                                onChange={(e) => setEditSlotPassword(e.target.value)}
                                                className="w-full bg-slate-50 border border-slate-200 px-2 py-1.2 rounded focus:outline-none text-slate-805"
                                              />
                                            </div>
                                            <div>
                                              <label className="block text-[8px] font-bold text-slate-500 uppercase">Giá bán lẻ / tháng ($)</label>
                                              <input
                                                type="number"
                                                step="0.01"
                                                value={editSlotPrice}
                                                onChange={(e) => setEditSlotPrice(parseFloat(e.target.value) || 0)}
                                                className="w-full bg-slate-50 border border-slate-200 px-2 py-1.2 rounded focus:outline-none text-slate-800"
                                              />
                                            </div>
                                            <div>
                                              <label className="block text-[8px] font-bold text-slate-500 uppercase">Trạng thái kinh doanh</label>
                                              <select
                                                value={editSlotStatus}
                                                onChange={(e) => setEditSlotStatus(e.target.value as any)}
                                                className="w-full bg-slate-50 border border-slate-200 px-1 py-1 text-xs rounded text-slate-800"
                                              >
                                                <option value="available">Sẵn sàng bán (Available)</option>
                                                <option value="sold">Đã bán lẻ (Sold)</option>
                                              </select>
                                            </div>
                                            <div className="sm:col-span-2">
                                              <label className="block text-[8px] font-bold text-slate-500 uppercase">Ghi chú bàn giao / hướng dẫn</label>
                                              <input
                                                type="text"
                                                placeholder="vd: Tài khoản Premium, đổi pass hoàn tiền"
                                                value={editSlotNotes}
                                                onChange={(e) => setEditSlotNotes(e.target.value)}
                                                className="w-full bg-slate-50 border border-slate-200 px-2 py-1.2 rounded focus:outline-none text-slate-805"
                                              />
                                            </div>
                                          </div>

                                          {editSlotStatus === "sold" && (
                                            <div className="bg-blue-50/20 p-2 border border-slate-200 rounded space-y-2.5">
                                              <span className="text-[9px] font-semibold text-blue-800 block uppercase tracking-wider">Thông tin người mua tài khoản:</span>
                                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 text-[11px]">
                                                <div>
                                                  <label className="block text-[8px] text-slate-500 uppercase mb-0.5">Tên khách hàng</label>
                                                  <input type="text" value={editBuyerName} onChange={(e) => setEditBuyerName(e.target.value)} className="w-full bg-white border border-slate-200 px-2 py-1 rounded text-slate-800" />
                                                </div>
                                                <div>
                                                  <label className="block text-[8px] text-slate-500 uppercase mb-0.5">Email / Mạng xã hội</label>
                                                  <input type="email" value={editBuyerEmail} onChange={(e) => setEditBuyerEmail(e.target.value)} className="w-full bg-white border border-slate-200 px-2 py-1 rounded text-slate-800" />
                                                </div>
                                                <div>
                                                  <label className="block text-[8px] text-slate-500 uppercase mb-0.5">SĐT liên lạc</label>
                                                  <input type="text" value={editBuyerPhone} onChange={(e) => setEditBuyerPhone(e.target.value)} className="w-full bg-white border border-slate-200 px-2 py-1 rounded text-slate-800" />
                                                </div>
                                                <div>
                                                  <label className="block text-[8px] text-slate-500 uppercase mb-0.5">Ngày kích hoạt</label>
                                                  <input type="date" value={editStartDate} onChange={(e) => setEditStartDate(e.target.value)} className="w-full bg-white border border-slate-200 px-2 py-1 rounded text-slate-800" />
                                                </div>
                                                <div>
                                                  <label className="block text-[8px] text-slate-500 uppercase mb-0.5">Hạn thuê tiếp theo</label>
                                                  <input type="date" value={editEndDate} onChange={(e) => setEditEndDate(e.target.value)} className="w-full bg-white border border-slate-200 px-2 py-1 rounded text-slate-800" />
                                                </div>
                                              </div>
                                            </div>
                                          )}

                                          <div className="flex justify-end gap-1.5 pt-1 border-t border-slate-100">
                                            <button onClick={() => setEditingSlotId(null)} className="px-2.5 py-1 bg-slate-100 text-slate-700 text-[10px] font-bold rounded cursor-pointer border-0">Hủy</button>
                                            <button onClick={() => saveSlotEdits(app.id, subItem.id)} className="px-3 py-1 bg-blue-600 text-white text-[10px] font-bold rounded cursor-pointer border-0">Lưu thay đổi</button>
                                          </div>
                                        </div>
                                      );
                                    }

                                    const isSelected = (selectedSlotIds[app.id] || []).includes(subItem.id);
                                    return (
                                      <div key={subItem.id} className={`bg-white border text-left rounded p-2.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 hover:bg-slate-50/50 transition duration-155 ${
                                        isSelected ? "border-blue-300 bg-blue-50/5" : "border-slate-200"
                                      }`}>
                                        <div className="flex items-start gap-2.5 flex-1 w-full text-left">
                                          <input
                                            type="checkbox"
                                            checked={isSelected}
                                            onChange={() => toggleSlotSelection(app.id, subItem.id)}
                                            className="mt-1 shrink-0 rounded text-blue-600 cursor-pointer"
                                          />
                                          <div className="space-y text-left flex-1">
                                            <div className="flex items-center gap-1.5 flex-wrap text-left">
                                              <span className="text-xs font-bold text-slate-800">{subItem.emailOrUsername}</span>
                                              {subItem.password && <span className="text-[10px] text-slate-400 font-mono">({subItem.password})</span>}
                                              <span className="text-[10px] text-blue-600 font-mono font-bold">${(subItem.price || 10).toFixed(2)}/tháng</span>
                                              <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded border ${
                                                subItem.status === "sold" 
                                                  ? "bg-blue-50 text-blue-700 border-blue-200" 
                                                  : "bg-slate-105 text-slate-600 border-slate-200"
                                              }`}>
                                                {subItem.status === "sold" ? "Đã bán" : "Sẵn bán"}
                                              </span>
                                            </div>

                                            {/* Render Customer Buyer info if sold */}
                                            {subItem.status === "sold" ? (
                                              <div className="mt-1 flex flex-col gap-0.5 text-[10px] text-slate-500 font-medium text-left">
                                                <p className="font-bold text-slate-850">
                                                  👤 Khách: {subItem.buyerName || "(Trống)"} — {subItem.buyerEmail ? `📧 ${subItem.buyerEmail}` : ""} {subItem.buyerPhone ? `📞 ${subItem.buyerPhone}` : ""}
                                                </p>
                                                <p className="flex items-center gap-1">
                                                  <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                                                  <span>Thuê từ: {subItem.startDate ? new Date(subItem.startDate).toLocaleDateString() : "-"} đến <strong>{subItem.endDate ? new Date(subItem.endDate).toLocaleDateString() : "-"}</strong></span>
                                                </p>
                                                {(subItem.salesNotes || subItem.notes) && <p className="text-amber-700 text-[10px]">📌 {subItem.salesNotes || subItem.notes}</p>}
                                              </div>
                                            ) : (
                                              <p className="text-[10px] text-slate-450 mt-1 italic text-left">
                                                {subItem.notes || "Tài khoản mở bán lẻ. Khách hàng có thể tự mua hàng qua trang public storefront."}
                                              </p>
                                            )}
                                          </div>
                                        </div>

                                        {/* Action controls for each sold account */}
                                        <div className="flex flex-wrap items-center gap-1 justify-end shrink-0">
                                          {subItem.status === "sold" && (
                                            <>
                                              {/* Formatted credential handover copying tool */}
                                              <button
                                                onClick={() => triggerCopyHandover(app, subItem)}
                                                className="p-1 hover:bg-slate-100 text-slate-500 hover:text-slate-800 rounded cursor-pointer border border-slate-200 bg-white"
                                                title="Sao chép tin bàn giao tài khoản (Zalo/Messenger)"
                                              >
                                                <Copy className="w-3.5 h-3.5" />
                                              </button>
                                              {/* Check for expiry reminders */}
                                              <button
                                                onClick={() => triggerCopyReminder(app, subItem)}
                                                className="p-1 hover:bg-slate-100 text-slate-500 hover:text-amber-700 rounded cursor-pointer border border-slate-200 bg-white"
                                                title="Tạo tin nhắc hết hạn / đòi gia hạn tiền"
                                              >
                                                <MessageSquareCode className="w-3.5 h-3.5" />
                                              </button>
                                            </>
                                          )}
                                          <button
                                            onClick={() => startEditingSlot(subItem)}
                                            className="p-1 hover:bg-slate-100 text-slate-500 hover:text-blue-700 rounded cursor-pointer border border-slate-200 bg-white"
                                            title="Sửa thông tin bán / Khách hàng"
                                          >
                                            <Edit2 className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            onClick={() => handleDeleteSlot(app.id, subItem.id)}
                                            className="p-1 bg-red-50 hover:bg-red-100 text-red-500 hover:text-red-700 rounded cursor-pointer border border-red-200"
                                            title="Xóa tài khoản bán lẻ này"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <p className="text-xs text-slate-400 italic text-center py-2">Không tìm thấy tài khoản nào khớp với bộ lọc hoặc chưa có tài khoản nào được khởi tạo.</p>
                              )}

                            </div>
                          ) : (
                            <div className="bg-slate-150/10 p-4 border border-dashed rounded text-center text-xs text-slate-400 italic">
                              Dịch vụ đang hoạt động phục vụ gia hạn cá nhân, phi thương mại. Nhấp nút bật để kích hoạt kinh doanh tài khoản lẻ.
                            </div>
                          )}

                        </div>
                      );
                    })}
                </div>
              </div>

            </div>

            {/* Sidebar CRM widgets (Rent alerts, Instructions, Analytics charts) */}
            <div className="space-y-4">
              
              {/* Client Expiring Alerts list */}
              <div className="bg-white border border-slate-200 rounded p-4 text-left shadow-xs space-y-3">
                <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping" />
                  <h3 className="text-xs font-black text-slate-900 uppercase">Cảnh Báo Hết Hạn Phân Phối (≤ 3 Ngày)</h3>
                </div>

                {expiringBuyersList.length > 0 ? (
                  <div className="space-y-2.5 max-h-[220px] overflow-y-auto">
                    {expiringBuyersList.map(({ app, slot, remainingDays }) => (
                      <div key={slot.id} className="p-2 border border-amber-200 bg-amber-50/30 rounded text-[11px] space-y-1">
                        <div className="flex items-center justify-between font-bold">
                          <span className="text-slate-800">{slot.buyerName || "Khách ẩn danh"}</span>
                          <span className={`text-[9px] font-bold px-1 rounded ${remainingDays < 0 ? "bg-red-100 text-red-700" : remainingDays === 0 ? "bg-amber-100 text-amber-700" : "bg-blue-100 text-blue-700"}`}>
                            {remainingDays < 0 ? "Quá hạn" : remainingDays === 0 ? "Hết hôm nay" : `Còn ${remainingDays} ngày`}
                          </span>
                        </div>
                        <p className="text-slate-500 text-[10px] font-medium mt-0.5 italic">
                          Dịch vụ: <strong>{app.appName}</strong> ({slot.emailOrUsername})
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium font-sans">Hạn thanh toán: {slot.endDate ? new Date(slot.endDate).toLocaleDateString() : "-"}</p>
                        
                        <div className="pt-1 flex items-center justify-between">
                          <span className="text-[10px] text-blue-650 font-bold">${(slot.price || 10).toFixed(2)} / tháng</span>
                          <button
                            onClick={() => triggerCopyReminder(app, slot)}
                            className="text-[9px] text-blue-650 hover:text-blue-850 border-0 bg-transparent font-bold flex items-center gap-0.5 cursor-pointer"
                          >
                            <Copy className="w-2.5 h-2.5" /> Tạo tin nhắc nợ
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-slate-400 italic">
                    🎉 Hoàn hảo! Hiện không có tài khoản bán lẻ nào sắp đến hạn cần đòi tiền hoặc gia hạn.
                  </div>
                )}
              </div>

              {/* Instructions widget */}
              <div className="bg-white border border-slate-200 rounded p-4 text-left shadow-xs space-y-3">
                <h3 className="text-xs font-black text-slate-700 uppercase tracking-wider border-b border-slate-100 pb-2">HƯỚNG DẪN BÁN ACCOUNT</h3>
                <div className="text-[11px] text-slate-600 space-y-2.5 leading-relaxed font-sans">
                  <div className="flex gap-2">
                    <span className="text-blue-600 font-bold shrink-0">1.</span>
                    <p>Mua một dịch vụ chính Premium (sỉ) hoặc tài khoản dùng chung (Netflix, Canva, ChatGPT Plus).</p>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-blue-600 font-bold shrink-0">2.</span>
                    <p>Thêm các tài khoản hoặc cấu hình con của dịch vụ đó vào danh sách đăng ký bán.</p>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-blue-600 font-bold shrink-0">3.</span>
                    <p>Cập nhật trạng thái kinh doanh của riêng từng tài khoản tự động (Sẵn có / Đã bán), đặt giá bán lẻ ăn lợi nhuận chênh lệch.</p>
                  </div>
                  <div className="flex gap-2">
                    <span className="text-blue-600 font-bold shrink-0">4.</span>
                    <p>Sang tab <strong>Cửa Hàng Mockup</strong> để xem giao diện khách tự động đặt mua tài khoản qua Stripe Sandbox.</p>
                  </div>
                </div>
              </div>

              {/* LỊCH SỬ BÁN TÀI KHOẢN DỊCH VỤ */}
              <div className="bg-white border border-slate-200 rounded p-4 text-left shadow-xs space-y-3 font-sans">
                <div className="flex flex-col gap-1.5 border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-emerald-600" />
                    <h3 className="text-xs font-black text-slate-900 uppercase">Lịch Sử Giao Dịch Bán Hàng</h3>
                  </div>
                  <p className="text-[10px] text-slate-500">Thống kê mua lẻ theo từng tài khoản & tra cứu khách hàng.</p>
                </div>

                {/* Filters Row */}
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div>
                    <label className="block text-[8px] font-bold text-slate-500 uppercase mb-0.5">Dịch vụ</label>
                    <select
                      value={historyAppFilter}
                      onChange={(e) => setHistoryAppFilter(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-1.5 py-1 text-[11px] text-slate-700 outline-none focus:ring-1 focus:ring-blue-500 font-medium"
                    >
                      <option value="All">Tất cả ({apps.length})</option>
                      {apps.map(app => (
                        <option key={app.id} value={app.appName}>{app.appName}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[8px] font-bold text-slate-500 uppercase mb-0.5">Tìm khách</label>
                    <input
                      type="text"
                      placeholder="Email, tên..."
                      value={historySearchQuery}
                      onChange={(e) => setHistorySearchQuery(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded px-1.5 py-1 text-[11px] text-slate-700 outline-none focus:ring-1 focus:ring-blue-500 font-medium text-slate-800"
                    />
                  </div>
                </div>

                {(() => {
                  interface SalesRecordWithApp {
                    id: string;
                    slotId: string;
                    slotName: string;
                    buyerName: string;
                    buyerEmail: string;
                    buyerPhone?: string;
                    price: number;
                    startDate: string;
                    endDate: string;
                    soldAt: string;
                    notes?: string;
                    appName: string;
                  }

                  const allRecords: SalesRecordWithApp[] = [];
                  apps.forEach(app => {
                    if (app.salesHistory) {
                      app.salesHistory.forEach(record => {
                        allRecords.push({
                          ...record,
                          appName: app.appName
                        });
                      });
                    }
                  });

                  // Filter records
                  const filteredRecords = allRecords.filter(record => {
                    const matchesApp = historyAppFilter === "All" || record.appName === historyAppFilter;
                    const q = historySearchQuery.toLowerCase();
                    const matchesSearch = !q || 
                      record.buyerName.toLowerCase().includes(q) || 
                      record.buyerEmail.toLowerCase().includes(q) ||
                      (record.buyerPhone && record.buyerPhone.includes(q)) ||
                      (record.slotName && record.slotName.toLowerCase().includes(q)) ||
                      (record.notes && record.notes.toLowerCase().includes(q));
                    return matchesApp && matchesSearch;
                  });

                  // Calculate stats
                  const totalRevenueFiltered = filteredRecords.reduce((sum, r) => sum + r.price, 0);
                  const totalSoldCountFiltered = filteredRecords.length;

                  // Sort records descending by soldAt
                  filteredRecords.sort((a, b) => new Date(b.soldAt).getTime() - new Date(a.soldAt).getTime());

                  return (
                    <div className="space-y-3">
                      {/* Micro Stats Widget */}
                      <div className="grid grid-cols-2 gap-2 bg-emerald-50/50 rounded p-2 border border-emerald-100 text-slate-850">
                        <div className="text-center border-r border-emerald-100/50">
                          <span className="text-[8px] font-bold text-slate-500 uppercase block">Tổng Doanh Thu</span>
                          <span className="text-xs font-black text-emerald-700">${totalRevenueFiltered.toFixed(2)}</span>
                        </div>
                        <div className="text-center">
                          <span className="text-[8px] font-bold text-slate-500 uppercase block">Số Lượt Thuê</span>
                          <span className="text-xs font-black text-slate-800">{totalSoldCountFiltered} gdịch</span>
                        </div>
                      </div>

                      {filteredRecords.length > 0 ? (
                        <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
                          {filteredRecords.map((record) => (
                            <div key={record.id} className="p-2 border border-slate-150 bg-slate-50/50 rounded text-[11px] space-y-1.5">
                              <div className="flex justify-between items-center bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">
                                <span className="font-extrabold text-slate-700">{record.appName}</span>
                                <span className="text-[9px] font-medium text-slate-400">{new Date(record.soldAt).toLocaleString()}</span>
                              </div>
                              
                              <div className="grid grid-cols-2 gap-1 text-[10px]">
                                <div>
                                  <span className="text-slate-400 block">Tài khoản:</span>
                                  <strong className="text-slate-800 truncate block max-w-[100px]" title={record.slotName}>{record.slotName}</strong>
                                </div>
                                <div>
                                  <span className="text-slate-400 block">Khách thuê:</span>
                                  <strong className="text-slate-800 truncate block max-w-[80px]" title={record.buyerName}>{record.buyerName}</strong>
                                </div>
                                <div>
                                  <span className="text-slate-400 block">Doanh thu:</span>
                                  <strong className="text-emerald-700 font-extrabold">${record.price.toFixed(2)}</strong>
                                </div>
                                <div>
                                  <span className="text-slate-400 block">Hạn thuê:</span>
                                  <span className="text-slate-750 font-medium">
                                    {record.startDate ? new Date(record.startDate).toLocaleDateString("vi-VN") : "-"}
                                  </span>
                                </div>
                              </div>

                              {record.notes && (
                                <div className="text-[9px] bg-white p-1 rounded border border-slate-150 text-slate-400 italic font-medium">
                                  💡 {record.notes}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="py-6 text-center text-xs text-slate-400 italic bg-slate-50/50 rounded border border-dashed border-slate-200">
                          Chưa có giao dịch phù hợp bộ lọc.
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

            </div>

          </div>

        </div>
      ) : (
        /* COMMERCIAL STOREFRONT CLIENT VIEW */
        <div className="bg-white border border-slate-200 rounded text-left shadow-xs p-6 space-y-6">
          
          {/* Cover Banner */}
          <div className="bg-linear-to-r from-blue-750 to-indigo-800 text-white p-6 rounded-lg text-left relative overflow-hidden space-y-3 shadow-md" style={{ background: "linear-gradient(135deg, #1e3a8a 0%, #312e81 100%)" }}>
            <div className="absolute -right-10 -bottom-10 opacity-10 blur-0">
              <ShoppingBag className="w-48 h-48 text-white" />
            </div>
            
            <div className="space-y relative z-10">
              <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded font-black uppercase tracking-widest inline-block">MẪU GIAN HÀNG CÔNG CỘNG</span>
              <h2 className="text-lg md:text-xl font-bold tracking-tight">Cửa Hàng Phân Phối Account & SaaS</h2>
              <p className="text-xs opacity-90 max-w-2xl font-medium">
                Khách hàng truy cập gian hàng công cộng này, chọn mua tài khoản sẵn có và thanh toán tự động qua cổng Stripe Sandbox tiện lợi.
              </p>
            </div>
          </div>

          {/* Cards catalog of items for sale */}
          <div className="space-y col-span-full">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest border-b border-slate-150 pb-2">Danh sách tài khoản đang mở bán lẻ</h3>
            
            {commercialApps.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {commercialApps.map(app => {
                  const accounts = app.accountsList || [];
                  const availableAccounts = accounts.filter(s => s.isForSale !== false && s.status !== "sold");
                  const smallestPrice = availableAccounts.length > 0
                    ? Math.min(...availableAccounts.map(s => s.price || 10)) 
                    : (accounts[0]?.price || parseFloat((app.cost).toFixed(2)) || 10.00);

                  return (
                    <div key={app.id} className="bg-white border border-slate-200 hover:border-blue-400 rounded-lg p-5 shadow-xs hover:shadow-md transition duration-200 flex flex-col justify-between space-y-4">
                      
                      {/* Card Header name and pricing */}
                      <div className="space-y text-left">
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] uppercase font-bold text-slate-400">{app.category}</span>
                          <span className="text-xs bg-blue-50 text-blue-700 border border-blue-150 font-black px-2 py-0.5 rounded-full">
                            Còn {availableAccounts.length} tài khoản trống
                          </span>
                        </div>
                        <h4 className="text-sm font-extrabold text-slate-900 mt-1">{app.appName}</h4>
                        <div className="flex items-baseline mt-2 gap-1">
                          <span className="text-xl font-black text-blue-700">${smallestPrice.toFixed(2)}</span>
                          <span className="text-[11px] text-slate-400 font-medium">/ tháng</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-2 min-h-8 leading-relaxed">
                          {app.notes || `Dịch vụ tài khoản ${app.appName} chính hãng hoạt động ổn định bậc nhất, bảo hành bảo mật tuyệt hảo.`}
                        </p>
                      </div>

                      {/* Rendering lists of available sub-accounts on storefront */}
                      <div className="border-t border-slate-100 pt-3 space-y-2">
                        <span className="text-[9px] font-bold text-slate-500 block uppercase tracking-wider">Chọn tài khoản muốn mua:</span>
                        {accounts.length > 0 ? (
                          <div className="space-y-2 max-h-[160px] overflow-y-auto">
                            {accounts.map(subAcc => (
                              <div key={subAcc.id} className={`p-2 border rounded text-xs flex items-center justify-between transition ${
                                subAcc.status === "sold" 
                                  ? "bg-slate-50 border-slate-150 opacity-60 pointer-events-none" 
                                  : "bg-amber-50/10 border-amber-200 hover:bg-amber-50/30"
                              }`}>
                                <div className="text-left flex-1 min-w-0 pr-2">
                                  <span className="font-extrabold block text-slate-850 text-[11px] truncate" title={subAcc.emailOrUsername}>{subAcc.emailOrUsername}</span>
                                  <span className="text-[10px] text-slate-500">Giá: <strong className="text-blue-600">${(subAcc.price || 10).toFixed(2)}</strong>/tháng</span>
                                </div>
                                
                                {subAcc.status === "sold" ? (
                                  <span className="text-[9px] bg-slate-200 text-slate-500 font-extrabold px-1.5 py-0.5 rounded cursor-not-allowed">Đã Thuê</span>
                                ) : (
                                  <button
                                    onClick={() => setCheckoutSlot({ app, slot: subAcc })}
                                    className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 border-0 text-white rounded text-[10px] font-bold flex items-center gap-0.5 cursor-pointer shadow-xs active:scale-95 shrink-0"
                                  >
                                    <CreditCard className="w-3 h-3" /> Thuê Ngay
                                  </button>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <div className="text-xs text-slate-400 italic py-2 text-center">Chưa có tài khoản nào được mở bán cho cấu hình này.</div>
                        )}
                      </div>

                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="py-12 bg-slate-50 border border-slate-200 rounded-lg text-center text-slate-400 space-y-2">
                <Package className="w-8 h-8 mx-auto text-slate-350" />
                <p className="text-xs italic">Không có dịch vụ sỉ nào đang được mở kinh doanh bán lẻ.</p>
                <button
                  onClick={() => setSalesViewMode("crm")}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 font-bold border-0 text-white text-[10.5px] rounded cursor-pointer"
                >
                  Bật kinh doanh ngay
                </button>
              </div>
            )}
          </div>

        </div>
      )}

      {/* MODAL 1: PRESET AUTOMATION FOR HANDOVER DOCUMENT DETAILS COPY */}
      {handoverSlot && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 animate-fadeIn font-sans">
          <div className="bg-white border rounded-lg shadow-xl w-full max-w-md p-6 text-left relative space-y-4">
            <button 
              onClick={() => setHandoverSlot(null)}
              className="absolute top-4 right-4 p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 cursor-pointer bg-white border-0"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase">Đã Sao Chép Tin Bàn Giao!</h3>
                <p className="text-[10.5px] text-slate-500">Nội dung mẫu sau đã được nạp sẵn vào clipboard của bạn.</p>
              </div>
            </div>

            <pre className="bg-slate-950 text-emerald-400 font-mono text-[9px] p-4.5 rounded overflow-x-auto whitespace-pre-wrap max-h-60 leading-relaxed border border-slate-800">
              {`--- BÀN GIAO THÔNG TIN TÀI KHOẢN [${handoverSlot.app.appName.toUpperCase()}] ---
🌐 Trang chủ dịch vụ: ${handoverSlot.app.serviceUrl || "https://google.com"}
📧 Email đăng nhập: ${handoverSlot.slot.emailOrUsername}
🔑 Mật khẩu truy cập: ${handoverSlot.slot.password || "🔐 (Liên hệ shop)"}
${handoverSlot.slot.cookie ? `🍪 Cookie đính kèm: ${handoverSlot.slot.cookie}\n` : ""}📌 Hướng dẫn sử dụng: ${handoverSlot.slot.salesNotes || handoverSlot.slot.notes || "Vui lòng dùng đúng profile của bạn."}
📅 Hạn thuê của khách hàng: ${handoverSlot.slot.startDate ? new Date(handoverSlot.slot.startDate).toLocaleDateString() : "(Trống)"} đến ${handoverSlot.slot.endDate ? new Date(handoverSlot.slot.endDate).toLocaleDateString() : "(Trống)"}
-----------------------------------------------`}
            </pre>

            <div className="bg-slate-50 p-2.5 rounded text-[10.5px] text-slate-600 font-medium flex gap-1.5 items-start">
              💡 <span>Hãy mở ô chat Zalo hoặc Telegram của khách hàng và bấm <strong>Ctrl + V</strong> để gửi thông tin kích hoạt nhanh chóng.</span>
            </div>

            <div className="flex justify-end pt-1">
              <button
                onClick={() => setHandoverSlot(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded text-xs cursor-pointer border-0 w-full"
              >
                Tuyệt vời, Đóng lại
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: EXPIRY REMINDER DETAILS COPY */}
      {reminderSlot && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 animate-fadeIn font-sans">
          <div className="bg-white border rounded-lg shadow-xl w-full max-w-md p-6 text-left relative space-y-4">
            <button 
              onClick={() => setReminderSlot(null)}
              className="absolute top-4 right-4 p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 cursor-pointer bg-white border-0"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase">Tin đòi tiền đòi nợ đã Copy!</h3>
                <p className="text-[10.5px] text-slate-500">Mẫu tin nhắn nhắc hạn gia hạn tự động sắp gửi cho khách:</p>
              </div>
            </div>

            <pre className="bg-slate-950 text-amber-400 font-mono text-[9.5px] p-4 rounded overflow-x-auto whitespace-pre-wrap leading-relaxed border border-slate-850">
              {`[HỆ THỐNG NHẮC HẠN AUTO] Kính gửi anh/chị ${reminderSlot.slot.buyerName || "Khách hàng"},
Thông tin đăng ký thuê tài khoản [${reminderSlot.slot.emailOrUsername}] thuộc dịch vụ [${reminderSlot.app.appName}] sắp hết thời hạn thuê vào ngày ${reminderSlot.slot.endDate ? new Date(reminderSlot.slot.endDate).toLocaleDateString() : "(Trống)"}.
👉 Gia hạn để tránh bị đổi pass gián đoạn: $${(reminderSlot.slot.price || 10).toFixed(2)}.`}
            </pre>

            <button
              onClick={() => setReminderSlot(null)}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded text-xs cursor-pointer border-0 w-full"
            >
              Đã sao chép, đóng modal
            </button>
          </div>
        </div>
      )}

      {/* MODAL 3: PUBLIC STOREFRONT CHECKOUT SIMULATOR VIA STRIPE SANDBOX */}
      {checkoutSlot && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center p-4 z-50 animate-fadeIn font-sans">
          <div className="bg-white border border-slate-200 rounded-lg shadow-xl w-full max-w-md p-6 text-left relative space-y-4">
            
            <button 
              onClick={() => setCheckoutSlot(null)}
              className="absolute top-4 right-4 p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 cursor-pointer bg-white border-0"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="border-b border-slate-150 pb-2">
              <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-black uppercase tracking-wider">CỔNG TIẾN TRÌNH THANH TOÁN STRIPE v3</span>
              <h3 className="text-sm font-black text-slate-900 uppercase mt-1">Thuê Tài Khoản {checkoutSlot.app.appName}</h3>
            </div>

            <form onSubmit={handleCheckoutSubmit} className="space-y-4">
              
              {/* Product Info Summary Box */}
              <div className="bg-slate-50 border border-slate-200 p-3 rounded font-medium text-[11px] leading-relaxed space-y-1">
                <div>
                  <span className="text-slate-400">Dịch vụ chính:</span>
                  <strong className="text-slate-800"> {checkoutSlot.app.appName}</strong>
                </div>
                <div className="truncate">
                  <span className="text-slate-400 font-medium">Tài khoản thuê:</span>
                  <span className="text-slate-800 font-bold"> {checkoutSlot.slot.emailOrUsername}</span>
                </div>
                <div className="flex justify-between text-blue-700 font-black text-xs pt-1 border-t border-slate-200">
                  <span>Giá thuê gốc / tháng:</span>
                  <span>${(checkoutSlot.slot.price || 10).toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-3">
                
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Họ tên của bạn</label>
                  <input
                    required
                    type="text"
                    placeholder="Nhập tên của bạn"
                    value={purchaseName}
                    onChange={(e) => setPurchaseName(e.target.value)}
                    className="w-full bg-white border border-slate-300 text-slate-800 px-3 py-1.5 text-xs rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Email / Zalo liên hệ</label>
                    <input
                      required
                      type="email"
                      placeholder="name@example.com"
                      value={purchaseEmail}
                      onChange={(e) => setPurchaseEmail(e.target.value)}
                      className="w-full bg-white border border-slate-300 text-slate-800 px-3 py-1.5 text-xs rounded focus:outline-none h-8"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Số điện thoại</label>
                    <input
                      type="text"
                      placeholder="091xxx..."
                      value={purchasePhone}
                      onChange={(e) => setPurchasePhone(e.target.value)}
                      className="w-full bg-white border border-slate-300 text-slate-800 px-3 py-1.5 text-xs rounded focus:outline-none h-8"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Kỳ hạn thuê</label>
                    <select
                      value={purchaseMonths}
                      onChange={(e) => setPurchaseMonths(parseInt(e.target.value) || 1)}
                      className="w-full bg-white border border-slate-300 px-2 py-1.5 text-xs rounded text-slate-800"
                    >
                      <option value={1}>1 Tháng (Gia hạn sau)</option>
                      <option value={3}>3 Tháng (Trọn quý)</option>
                      <option value={6}>6 Tháng (Kỳ trung hạn)</option>
                      <option value={12}>12 Tháng (VIP cả năm)</option>
                    </select>
                  </div>
                  <div className="bg-blue-50/20 border border-blue-200/50 p-2 rounded flex flex-col justify-center text-right font-black text-blue-700">
                    <span className="text-[9px] uppercase opacity-70">Tổng thành tiền:</span>
                    <span className="text-sm font-extrabold">${((checkoutSlot.slot.price || 10) * purchaseMonths).toFixed(2)}</span>
                  </div>
                </div>

              </div>

              {/* Secure simulated credit credentials box */}
              <div className="bg-slate-50 border border-slate-200 p-2.5 rounded text-[10px] text-slate-500 font-medium space-y-1">
                <span className="font-extrabold block text-slate-800">🔒 Cổng Sandbox Tích Hợp Stripe v3.0: Không mất chi phí thực.</span>
                <p>Khách hàng chỉ việc điền thông tin và bấm "Thành toán". Hệ thống sẽ trừ tiền thẻ ảo mô phỏng và bàn giao tài khoản ngay lập tức!</p>
              </div>

              <div className="flex gap-2 justify-end pt-1">
                <button
                  type="button"
                  disabled={paymentProcessing}
                  onClick={() => setCheckoutSlot(null)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded cursor-pointer border-0 text-xs"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={paymentProcessing}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded cursor-pointer border-0 flex items-center justify-center gap-1.5 shadow-sm active:scale-95 disabled:bg-blue-400 text-xs"
                >
                  {paymentProcessing ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      Đang kết nối Stripe...
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" /> Đồng Ý Thanh Toán
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
