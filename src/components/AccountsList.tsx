import React, { useState, useEffect } from "react";
import * as XLSX from "xlsx";
import { AppAccount, AppCategory, AppCategory as CategoryType, ServiceAccountDetails } from "../types.js";
import { 
  Plus, 
  Search, 
  Trash2, 
  Edit2, 
  X, 
  Calendar, 
  Mail, 
  DollarSign, 
  Layers, 
  CheckCircle, 
  Clock, 
  Check, 
  Save, 
  AlertTriangle,
  Key,
  Eye,
  EyeOff,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Copy,
  Lock,
  Globe,
  ShoppingBag
} from "lucide-react";

interface AccountsListProps {
  apps: AppAccount[];
  onAdd: (app: Omit<AppAccount, "id" | "userId" | "createdAt">) => Promise<void>;
  onUpdate: (id: string, updates: Partial<AppAccount>) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onNavigateToSales?: (appId: string) => void;
}

const CATEGORIES: AppCategory[] = ["Entertainment", "Productivity", "Development", "Utilities", "SaaS", "Other"];

export default function AccountsList({ apps, onAdd, onUpdate, onDelete, onNavigateToSales }: AccountsListProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Custom IFrame-Safe Delete Confirmation States
  const [confirmDeleteAppId, setConfirmDeleteAppId] = useState<string | null>(null);
  const [confirmDeleteSubId, setConfirmDeleteSubId] = useState<string | null>(null);

  // Expanded details state
  const [expandedAppId, setExpandedAppId] = useState<string | null>(null);
  const [tempServiceUrls, setTempServiceUrls] = useState<Record<string, string>>({});
  
  // Custom eye show/hide state
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
  const [visibleCookies, setVisibleCookies] = useState<Record<string, boolean>>({});
  const [visibleTokens, setVisibleTokens] = useState<Record<string, boolean>>({});
  
  // Copy success indicator
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // New credential input state (for adding from accordion)
  const [newSubEmail, setNewSubEmail] = useState("");
  const [newSubPass, setNewSubPass] = useState("");
  const [newSubCookie, setNewSubCookie] = useState("");
  const [newSubToken, setNewSubToken] = useState("");
  const [newSubNotes, setNewSubNotes] = useState("");

  // Sub-account editing state inside expanded panel
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [editSubEmail, setEditSubEmail] = useState("");
  const [editSubPass, setEditSubPass] = useState("");
  const [editSubCookie, setEditSubCookie] = useState("");
  const [editSubToken, setEditSubToken] = useState("");
  const [editSubNotes, setEditSubNotes] = useState("");

  // Form State for new registration
  const [appName, setAppName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [category, setCategory] = useState<AppCategory>("Entertainment");
  const [cost, setCost] = useState("");
  const [interval, setInterval] = useState<string>('monthly');
  const [customInterval, setCustomInterval] = useState<string>("");
  const [isCustomInterval, setIsCustomInterval] = useState<boolean>(false);
  const [autoRenew, setAutoRenew] = useState(true);
  const [nextBillingDate, setNextBillingDate] = useState("");
  const [notes, setNotes] = useState("");
  
  // New service registration initial credentials
  const [serviceUrl, setServiceUrl] = useState("");
  const [initialPassword, setInitialPassword] = useState("");
  const [initialCookie, setInitialCookie] = useState("");
  const [initialApiToken, setInitialApiToken] = useState("");

  // Segmented additions & Bulk import states for sub-accounts
  const [additionMode, setAdditionMode] = useState<'single' | 'bulk' | 'export'>('single');
  const [bulkSubText, setBulkSubText] = useState("");
  
  // Selection/checkbox for batch deletion of sub-accounts
  const [selectedSubIds, setSelectedSubIds] = useState<string[]>([]);

  // Edit State
  const [editAppName, setEditAppName] = useState("");
  const [editAccountEmail, setEditAccountEmail] = useState("");
  const [editCategory, setEditCategory] = useState<AppCategory>("Entertainment");
  const [editCost, setEditCost] = useState("");
  const [editInterval, setEditInterval] = useState<string>('monthly');
  const [customEditInterval, setCustomEditInterval] = useState<string>("");
  const [isCustomEditInterval, setIsCustomEditInterval] = useState<boolean>(false);
  const [editAutoRenew, setEditAutoRenew] = useState(true);
  const [editNextBillingDate, setEditNextBillingDate] = useState("");
  const [editNotes, setEditNotes] = useState("");

  // Excel State management for custom imports and exports
  const [showExcelPanel, setShowExcelPanel] = useState(false);
  const [excelActiveTab, setExcelActiveTab] = useState<'export' | 'import'>('export');
  const [exportSelectedIds, setExportSelectedIds] = useState<string[]>([]);
  const [importSelectedIds, setImportSelectedIds] = useState<string[]>([]);
  const [parsedImportApps, setParsedImportApps] = useState<any[]>([]);
  const [importStrategy, setImportStrategy] = useState<'overwrite' | 'merge'>('merge');
  const [excelError, setExcelError] = useState("");
  const [excelSuccess, setExcelSuccess] = useState("");
  const [isImportingProgress, setIsImportingProgress] = useState(false);

  // Auto-initialize export settings with all available service applications
  useEffect(() => {
    if (apps && apps.length > 0) {
      setExportSelectedIds(prev => {
        // Prevent clearing manually unchecked items if just a generic refresh
        if (prev.length > 0) return prev;
        return apps.map(a => a.id);
      });
    }
  }, [apps]);

  const handleExportExcel = () => {
    try {
      setExcelError("");
      setExcelSuccess("");
      
      const selectedApps = apps.filter(app => exportSelectedIds.includes(app.id));
      if (selectedApps.length === 0) {
        setExcelError("Vui lòng chọn ít nhất 1 dịch vụ để tải xuất khẩu!");
        return;
      }
      
      const wb = XLSX.utils.book_new();
      
      // 1. Create "TỔNG QUAN DỊCH VỤ" summary meta sheet
      const overviewData = selectedApps.map(app => ({
        "Tên Dịch Vụ": app.appName || "",
        "Danh Mục": app.category || "",
        "Mức Phí ($)": app.cost || 0,
        "Chu Kỳ": app.interval || "monthly",
        "Ngày Thanh Toán Kế Tiếp": app.nextBillingDate || "",
        "Tự Động Gia Hạn": app.autoRenew ? "BẬT" : "TẮT",
        "Liên Kết Website": app.serviceUrl || "",
        "Email Quản Trị": app.accountEmail || "",
        "Ghi Chú": app.notes || ""
      }));
      
      const wsOverview = XLSX.utils.json_to_sheet(overviewData);
      XLSX.utils.book_append_sheet(wb, wsOverview, "TỔNG QUAN DỊCH VỤ");
      
      // 2. Map separate sheet structures for individual service details
      const usedSheetNames = new Set<string>(["TỔNG QUAN DỊCH VỤ"]);
      
      selectedApps.forEach(app => {
        // Build Excel SheetJS safe names
        let rawSheetName = app.appName.replace(/[\\/?*\[\]]/g, "").substring(0, 31).trim() || "Dịch vụ";
        let sName = rawSheetName;
        let idx = 1;
        while (usedSheetNames.has(sName)) {
          sName = `${rawSheetName.substring(0, 25)} (${idx++})`;
        }
        usedSheetNames.add(sName);
        
        const subList = app.accountsList || [];
        const subSheetData = subList.map(sub => ({
          "Email tài khoản con": sub.emailOrUsername || "",
          "Mật khẩu": sub.password || "",
          "Cookie đăng nhập": sub.cookie || "",
          "API Token": sub.apiToken || "",
          "Giá bán sỉ lẻ": sub.price || 0,
          "Đang bán": sub.isForSale ? "Có" : "Không",
          "Trạng thái": sub.status || "available",
          "Ghi chú": sub.notes || ""
        }));
        
        const wsSub = XLSX.utils.json_to_sheet(subSheetData);
        XLSX.utils.book_append_sheet(wb, wsSub, sName);
      });
      
      XLSX.writeFile(wb, `SaaS_Hub_Export_${new Date().toISOString().split('T')[0]}.xlsx`);
      setExcelSuccess(`Đã xuất thành công ${selectedApps.length} dịch vụ ra Excel!`);
    } catch (err: any) {
      setExcelError("Lỗi xuất Excel: " + err.message);
    }
  };

  const handleExcelUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    setExcelError("");
    setExcelSuccess("");
    setParsedImportApps([]);
    
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = evt.target?.result;
        if (!data) return;
        const workbook = XLSX.read(data, { type: "array" });
        
        const parsedApps: any[] = [];
        
        // Load summary metadata if existing
        const overviewSheet = workbook.Sheets["TỔNG QUAN DỊCH VỤ"];
        let overviewRows: any[] = [];
        if (overviewSheet) {
          overviewRows = XLSX.utils.sheet_to_json(overviewSheet);
        }
        
        // Loop standard sheets
        workbook.SheetNames.forEach(sheetName => {
          if (sheetName === "TỔNG QUAN DỊCH VỤ") return;
          
          const matchRow = overviewRows.find((r: any) => {
            const rawName = r["Tên Dịch Vụ"] || r["Tên ứng dụng"] || r["Service Name"] || "";
            return rawName.toString().trim().toLowerCase() === sheetName.trim().toLowerCase();
          });
          
          const subSheet = workbook.Sheets[sheetName];
          const subRows: any[] = XLSX.utils.sheet_to_json(subSheet) || [];
          
          const accountsList = subRows.map(row => {
            const emailOrUsername = row["Email tài khoản con"] || row["Email"] || row["Email/Tài khoản"] || row["Tài khoản"] || row["Username"] || row["emailOrUsername"] || "";
            const password = row["Mật khẩu"] || row["Password"] || row["password"] || "";
            const cookie = row["Cookie đăng nhập"] || row["Cookie"] || row["cookie"] || "";
            const apiToken = row["API Token"] || row["API Key"] || row["Token"] || row["apiToken"] || "";
            const price = parseFloat(row["Giá bán sỉ lẻ"]) || parseFloat(row["Giá bán"]) || 0;
            const status = row["Trạng thái"] || row["Status"] || row["status"] || "available";
            
            let isForSale = false;
            const rawForSale = row["Đang bán"] || row["Kinh doanh"] || row["isForSale"];
            if (rawForSale) {
              const str = rawForSale.toString().toLowerCase().trim();
              isForSale = str === "có" || str === "yes" || str === "true" || str === "bật" || str === "y" || str === "1";
            }
            
            const notes = row["Ghi chú"] || row["Notes"] || row["notes"] || "";
            
            return {
              id: "sub_imp_" + Math.random().toString(36).substr(2, 9),
              emailOrUsername,
              password,
              cookie,
              apiToken,
              price,
              isForSale,
              status,
              notes
            };
          }).filter(acc => acc.emailOrUsername);
          
          let meta: any = {};
          if (matchRow) {
            const autoRenewRaw = matchRow["Tự Động Gia Hạn"] || matchRow["Auto Renew"] || matchRow["autoRenew"];
            let autoRenew = true;
            if (autoRenewRaw !== undefined) {
              const valStr = autoRenewRaw.toString().toLowerCase().trim();
              autoRenew = valStr === "bật" || valStr === "yes" || valStr === "true" || valStr === "on" || valStr === "1";
            }
            
            meta = {
              appName: matchRow["Tên Dịch Vụ"] || sheetName,
              category: matchRow["Danh Mục"] || "Entertainment",
              cost: parseFloat(matchRow["Mức Phí ($)"]) || parseFloat(matchRow["Mức Phí"]) || 0,
              interval: matchRow["Chu Kỳ"] || "monthly",
              nextBillingDate: matchRow["Ngày Thanh Toán Kế Tiếp"] || new Date().toISOString().split('T')[0],
              autoRenew,
              serviceUrl: matchRow["Liên Kết Website"] || "",
              notes: matchRow["Ghi Chú"] || ""
            };
          } else {
            meta = {
              appName: sheetName,
              category: "Entertainment" as AppCategory,
              cost: 0,
              interval: "monthly",
              nextBillingDate: new Date().toISOString().split('T')[0],
              autoRenew: true,
              serviceUrl: "",
              notes: "Nhập tự động từ Excel"
            };
          }
          
          parsedApps.push({
            idTemp: "temp_" + Math.random().toString(36).substr(2, 9),
            ...meta,
            accountsList
          });
        });
        
        // Fallback for overview rows without corresponding separate sheets
        overviewRows.forEach((r: any) => {
          const name = r["Tên Dịch Vụ"] || r["Tên ứng dụng"] || "";
          if (!name) return;
          const exists = parsedApps.some(p => p.appName.trim().toLowerCase() === name.toString().trim().toLowerCase());
          if (!exists) {
            const autoRenewRaw = r["Tự Động Gia Hạn"] || r["Auto Renew"];
            let autoRenew = true;
            if (autoRenewRaw !== undefined) {
              const valStr = autoRenewRaw.toString().toLowerCase().trim();
              autoRenew = valStr === "bật" || valStr === "yes" || valStr === "true";
            }
            parsedApps.push({
              idTemp: "temp_" + Math.random().toString(36).substr(2, 9),
              appName: name,
              category: r["Danh Mục"] || "Entertainment",
              cost: parseFloat(r["Mức Phí ($)"]) || 0,
              interval: r["Chu Kỳ"] || "monthly",
              nextBillingDate: r["Ngày Thanh Toán Kế Tiếp"] || new Date().toISOString().split('T')[0],
              autoRenew,
              serviceUrl: r["Liên Kết Website"] || "",
              notes: r["Ghi Chú"] || "",
              accountsList: []
            });
          }
        });
        
        if (parsedApps.length === 0) {
          throw new Error("Không tìm thấy dữ liệu SheetJS tương ứng!");
        }
        
        setParsedImportApps(parsedApps);
        setImportSelectedIds(parsedApps.map(p => p.idTemp));
        setExcelSuccess(`Đã tải thành công tệp Excel! Nhận diện ${parsedApps.length} dịch vụ chọn lọc.`);
      } catch (err: any) {
        setExcelError("Lỗi đọc Excel: " + err.message);
      } finally {
        e.target.value = "";
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleExecuteImport = async () => {
    try {
      setExcelError("");
      setExcelSuccess("");
      setIsImportingProgress(true);
      
      const appsToImport = parsedImportApps.filter(p => importSelectedIds.includes(p.idTemp));
      if (appsToImport.length === 0) {
        setExcelError("Cảnh báo: Bạn chưa lựa chọn dịch vụ nào để nạp dữ liệu.");
        setIsImportingProgress(false);
        return;
      }
      
      let added = 0;
      let updated = 0;
      
      for (const appImp of appsToImport) {
        const existingApp = apps.find(a => a.appName.trim().toLowerCase() === appImp.appName.trim().toLowerCase());
        
        if (existingApp) {
          if (importStrategy === "overwrite") {
            await onUpdate(existingApp.id, {
              category: appImp.category,
              cost: appImp.cost,
              interval: appImp.interval,
              nextBillingDate: appImp.nextBillingDate,
              autoRenew: appImp.autoRenew,
              serviceUrl: appImp.serviceUrl,
              notes: appImp.notes,
              accountEmail: appImp.accountEmail || (appImp.accountsList.length > 0 ? appImp.accountsList[0].emailOrUsername : ""),
              accountsList: appImp.accountsList
            });
          } else {
            const existingSubs = existingApp.accountsList || [];
            const mergedSubs = [...existingSubs];
            
            appImp.accountsList.forEach((impSub: any) => {
              const existingSubIdx = mergedSubs.findIndex(s => s.emailOrUsername.trim().toLowerCase() === impSub.emailOrUsername.trim().toLowerCase());
              if (existingSubIdx !== -1) {
                mergedSubs[existingSubIdx] = {
                  ...mergedSubs[existingSubIdx],
                  password: impSub.password || mergedSubs[existingSubIdx].password,
                  cookie: impSub.cookie || mergedSubs[existingSubIdx].cookie,
                  apiToken: impSub.apiToken || mergedSubs[existingSubIdx].apiToken,
                  notes: impSub.notes || mergedSubs[existingSubIdx].notes,
                  price: impSub.price || mergedSubs[existingSubIdx].price,
                  isForSale: impSub.isForSale !== undefined ? impSub.isForSale : mergedSubs[existingSubIdx].isForSale,
                  status: impSub.status || mergedSubs[existingSubIdx].status
                };
              } else {
                mergedSubs.push({
                  ...impSub,
                  id: "sub_imp_" + Math.random().toString(36).substr(2, 9)
                });
              }
            });
            
            await onUpdate(existingApp.id, {
              category: appImp.category || existingApp.category,
              cost: appImp.cost || existingApp.cost,
              interval: appImp.interval || existingApp.interval,
              nextBillingDate: appImp.nextBillingDate || existingApp.nextBillingDate,
              autoRenew: appImp.autoRenew !== undefined ? appImp.autoRenew : existingApp.autoRenew,
              serviceUrl: appImp.serviceUrl || existingApp.serviceUrl,
              notes: appImp.notes || existingApp.notes,
              accountEmail: existingApp.accountEmail || appImp.accountEmail || (mergedSubs.length > 0 ? mergedSubs[0].emailOrUsername : ""),
              accountsList: mergedSubs
            });
          }
          updated++;
        } else {
          await onAdd({
            appName: appImp.appName,
            accountEmail: appImp.accountEmail || (appImp.accountsList.length > 0 ? appImp.accountsList[0].emailOrUsername : ""),
            category: appImp.category,
            cost: appImp.cost,
            interval: appImp.interval,
            status: "active",
            autoRenew: appImp.autoRenew,
            nextBillingDate: appImp.nextBillingDate,
            notes: appImp.notes,
            serviceUrl: appImp.serviceUrl,
            accountsList: appImp.accountsList
          });
          added++;
        }
      }
      
      setExcelSuccess(`Giao dịch thành công! Đã thêm mới ${added} ứng dụng và gộp/nhập ${updated} ứng dụng.`);
      setParsedImportApps([]);
      setImportSelectedIds([]);
    } catch (err: any) {
      setExcelError("Lỗi nhập dữ liệu: " + err.message);
    } finally {
      setIsImportingProgress(false);
    }
  };

  const handleDownloadTemplate = () => {
    try {
      const wb = XLSX.utils.book_new();
      
      const extOverview = [
        {
          "Tên Dịch Vụ": "Netflix Premium UltraHD",
          "Danh Mục": "Entertainment",
          "Mức Phí ($)": 15.00,
          "Chu Kỳ": "monthly",
          "Ngày Thanh Toán Kế Tiếp": "2026-06-15",
          "Tự Động Gia Hạn": "BẬT",
          "Liên Kết Website": "https://netflix.com",
          "Email Quản Trị": "premium-account365@example.com",
          "Ghi Chú": "Bản phân phối chia sẻ dòng Netflix"
        },
        {
          "Tên Dịch Vụ": "Spotify Premium Duo",
          "Danh Mục": "Entertainment",
          "Mức Phí ($)": 8.50,
          "Chu Kỳ": "monthly",
          "Ngày Thanh Toán Kế Tiếp": "2026-06-20",
          "Tự Động Gia Hạn": "BẬT",
          "Liên Kết Website": "https://spotify.com",
          "Email Quản Trị": "spotify-premium-shared@example.com",
          "Ghi Chú": "Hệ thống nghe nhạc Spotify Family"
        }
      ];
      
      const wsOverview = XLSX.utils.json_to_sheet(extOverview);
      XLSX.utils.book_append_sheet(wb, wsOverview, "TỔNG QUAN DỊCH VỤ");
      
      const extNetflix = [
        {
          "Email tài khoản con": "netflix.slot1@gmail.com",
          "Mật khẩu": "pass123_netflix",
          "Cookie đăng nhập": "v_session_netflix_auth_cookie_token",
          "API Token": "api_prod_key_netflix_vip1",
          "Giá bán sỉ lẻ": 3.00,
          "Đang bán": "Có",
          "Trạng thái": "available",
          "Ghi chú": "Profile 1 - Nguyễn Văn A"
        },
        {
          "Email tài khoản con": "netflix.slot2@gmail.com",
          "Mật khẩu": "pass999_netflix",
          "Cookie đăng nhập": "",
          "API Token": "",
          "Giá bán sỉ lẻ": 3.00,
          "Đang bán": "Không",
          "Trạng thái": "sold",
          "Ghi chú": "Profile 2 - Đã mua bởi Trần Thị B"
        }
      ];
      const wsNetflix = XLSX.utils.json_to_sheet(extNetflix);
      XLSX.utils.book_append_sheet(wb, wsNetflix, "Netflix Premium UltraHD");
      
      const extSpotify = [
        {
          "Email tài khoản con": "spotify.slot1@gmail.com",
          "Mật khẩu": "pass_spotify_123",
          "Cookie đăng nhập": "",
          "API Token": "",
          "Giá bán sỉ lẻ": 1.50,
          "Đang bán": "Có",
          "Trạng thái": "available",
          "Ghi chú": "Slot Premium khả dụng"
        }
      ];
      const wsSpotify = XLSX.utils.json_to_sheet(extSpotify);
      XLSX.utils.book_append_sheet(wb, wsSpotify, "Spotify Premium Duo");
      
      XLSX.writeFile(wb, "SaaS_Hub_Import_Template.xlsx");
      setExcelSuccess("Đã tải tệp tin Excel mẫu thành công!");
    } catch (err: any) {
      setExcelError("Lỗi mẫu: " + err.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appName || !cost || !nextBillingDate) return;

    // Bundle initial account details if provided
    const initialAccountsList: ServiceAccountDetails[] = [];
    if (accountEmail) {
      initialAccountsList.push({
        id: "sub_init_" + Math.random().toString(36).substr(2, 9),
        emailOrUsername: accountEmail,
        password: initialPassword || "",
        cookie: initialCookie || "",
        apiToken: initialApiToken || "",
        notes: notes || "Tài khoản khởi tạo ban đầu"
      });
    }

    const finalInterval = isCustomInterval ? customInterval : interval;

    await onAdd({
      appName,
      accountEmail,
      category,
      cost: parseFloat(cost),
      interval: finalInterval,
      status: "active",
      autoRenew,
      nextBillingDate,
      notes: notes || undefined,
      serviceUrl: serviceUrl || "",
      accountsList: initialAccountsList
    });

    // Reset Form
    setAppName("");
    setAccountEmail("");
    setCategory("Entertainment");
    setCost("");
    setInterval("monthly");
    setCustomInterval("");
    setIsCustomInterval(false);
    setAutoRenew(true);
    setNextBillingDate("");
    setNotes("");
    setServiceUrl("");
    setInitialPassword("");
    setInitialCookie("");
    setInitialApiToken("");
    setShowAddForm(false);
  };

  const startEdit = (app: AppAccount) => {
    setEditingId(app.id);
    setEditAppName(app.appName);
    setEditAccountEmail(app.accountEmail);
    setEditCategory(app.category);
    setEditCost(app.cost.toString());
    
    if (['monthly', 'quarterly', 'yearly', 'daily', 'lifetime'].includes(app.interval)) {
      setEditInterval(app.interval);
      setCustomEditInterval("");
      setIsCustomEditInterval(false);
    } else {
      setEditInterval("custom");
      setCustomEditInterval(app.interval);
      setIsCustomEditInterval(true);
    }
    
    setEditAutoRenew(app.autoRenew);
    setEditNextBillingDate(app.nextBillingDate);
    setEditNotes(app.notes || "");
  };

  const saveEdit = async (id: string) => {
    if (!editAppName || !editCost || !editNextBillingDate) return;

    const finalEditInterval = isCustomEditInterval ? customEditInterval : editInterval;

    await onUpdate(id, {
      appName: editAppName,
      accountEmail: editAccountEmail,
      category: editCategory,
      cost: parseFloat(editCost),
      interval: finalEditInterval,
      autoRenew: editAutoRenew,
      nextBillingDate: editNextBillingDate,
      notes: editNotes || undefined
    });

    setEditingId(null);
  };

  const toggleAutoRenewDirectly = async (app: AppAccount) => {
    await onUpdate(app.id, { autoRenew: !app.autoRenew });
  };

  const getEffectiveAccounts = (app: AppAccount): ServiceAccountDetails[] => {
    if (app.accountsList && app.accountsList.length > 0) {
      return app.accountsList;
    }
    if (app.accountEmail) {
      return [
        {
          id: "fallback-" + app.id,
          emailOrUsername: app.accountEmail,
          password: "",
          cookie: "",
          apiToken: "",
          notes: app.notes || "Tài khoản mặc định hệ thống"
        }
      ];
    }
    return [];
  };

  const handleServiceUrlChange = (appId: string, val: string) => {
    setTempServiceUrls(prev => ({ ...prev, [appId]: val }));
  };

  const saveServiceUrl = async (appId: string) => {
    const url = tempServiceUrls[appId] ?? "";
    await onUpdate(appId, { serviceUrl: url });
    alert("Đã lưu trang dịch vụ liên kết thành công!");
  };

  const togglePassVisibility = (id: string) => {
    setVisiblePasswords(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleCookieVisibility = (id: string) => {
    setVisibleCookies(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleTokenVisibility = (id: string) => {
    setVisibleTokens(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopy = async (id: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch (e) {
      console.error(e);
    }
  };

  const startSubEdit = (acc: ServiceAccountDetails) => {
    setEditingSubId(acc.id);
    setEditSubEmail(acc.emailOrUsername);
    setEditSubPass(acc.password || "");
    setEditSubCookie(acc.cookie || "");
    setEditSubToken(acc.apiToken || "");
    setEditSubNotes(acc.notes || "");
  };

  const handleSaveSubAccount = async (appId: string, subId: string) => {
    const app = apps.find(a => a.id === appId);
    if (!app) return;

    const list = getEffectiveAccounts(app);
    const updatedList = list.map(item => {
      if (item.id === subId) {
        return {
          ...item,
          emailOrUsername: editSubEmail,
          password: editSubPass,
          cookie: editSubCookie,
          apiToken: editSubToken,
          notes: editSubNotes
        };
      }
      return item;
    });

    await onUpdate(appId, {
      accountsList: updatedList,
      accountEmail: updatedList.length > 0 ? updatedList[0].emailOrUsername : app.accountEmail
    });

    setEditingSubId(null);
  };

  const handleDeleteSubAccount = async (appId: string, subId: string) => {
    const app = apps.find(a => a.id === appId);
    if (!app) return;

    if (!window.confirm("Bạn có chắc chắn muốn xóa thông tin đăng nhập này?")) return;

    const list = getEffectiveAccounts(app);
    const updatedList = list.filter(item => item.id !== subId);

    await onUpdate(appId, {
      accountsList: updatedList,
      accountEmail: updatedList.length > 0 ? updatedList[0].emailOrUsername : ""
    });
  };

  const handleAddSubAccount = async (appId: string) => {
    if (!newSubEmail) {
      alert("Vui lòng nhập Tên đăng nhập hoặc E-mail!");
      return;
    }

    const app = apps.find(a => a.id === appId);
    if (!app) return;

    const list = getEffectiveAccounts(app);
    const newSub: ServiceAccountDetails = {
      id: "sub_" + Math.random().toString(36).substr(2, 9),
      emailOrUsername: newSubEmail,
      password: newSubPass,
      cookie: newSubCookie,
      apiToken: newSubToken,
      notes: newSubNotes
    };

    const updatedList = [...list, newSub];

    await onUpdate(appId, {
      accountsList: updatedList,
      accountEmail: updatedList[0].emailOrUsername
    });

    // Reset fields
    setNewSubEmail("");
    setNewSubPass("");
    setNewSubCookie("");
    setNewSubToken("");
    setNewSubNotes("");
  };

  const handleBulkAddSubAccounts = async (appId: string) => {
    if (!bulkSubText.trim()) {
      alert("Vui lòng nhập nội dung tài khoản cần thêm hàng loạt!");
      return;
    }

    const app = apps.find(a => a.id === appId);
    if (!app) return;

    const list = getEffectiveAccounts(app);
    const lines = bulkSubText.split("\n");
    const newSubs: ServiceAccountDetails[] = [];

    lines.forEach(line => {
      const trimmed = line.trim();
      if (!trimmed) return;

      const parts = trimmed.split("|");
      const emailOrUsername = parts[0]?.trim() || "";
      if (!emailOrUsername) return;

      newSubs.push({
        id: "sub_" + Math.random().toString(36).substr(2, 9),
        emailOrUsername,
        password: parts[1]?.trim() || "",
        cookie: parts[2]?.trim() || "",
        apiToken: parts[3]?.trim() || "",
        notes: parts[4]?.trim() || "Nhập hàng loạt"
      });
    });

    if (newSubs.length === 0) {
      alert("Không tìm thấy dữ liệu hợp lệ trong khung nhập hàng loạt!");
      return;
    }

    const updatedList = [...list, ...newSubs];

    await onUpdate(appId, {
      accountsList: updatedList,
      accountEmail: updatedList[0].emailOrUsername
    });

    setBulkSubText("");
    alert(`Đã nhập hàng loạt thành công ${newSubs.length} tài khoản cho ${app.appName}!`);
  };

  const handleBatchDeleteSubAccounts = async (appId: string) => {
    if (selectedSubIds.length === 0) return;
    if (!window.confirm(`Bạn có chắc chắn muốn xóa ${selectedSubIds.length} tài khoản con đã chọn?`)) return;

    const app = apps.find(a => a.id === appId);
    if (!app) return;

    const list = getEffectiveAccounts(app);
    const updatedList = list.filter(item => !selectedSubIds.includes(item.id));

    await onUpdate(appId, {
      accountsList: updatedList,
      accountEmail: updatedList.length > 0 ? updatedList[0].emailOrUsername : ""
    });

    setSelectedSubIds([]);
  };

  const handleDeleteAllSubAccounts = async (appId: string) => {
    if (!window.confirm("CẢNH BÁO: Bạn có chắc chắn muốn xóa SẠCH TOÀN BỘ tài khoản con của dịch vụ này?")) return;

    const app = apps.find(a => a.id === appId);
    if (!app) return;

    await onUpdate(appId, {
      accountsList: [],
      accountEmail: ""
    });

    setSelectedSubIds([]);
  };

  const filteredApps = apps.filter(app => {
    const matchesSearch = app.appName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          app.accountEmail.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === "All" || app.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-4">
      
      {/* Header Search Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 w-full sm:max-w-lg">
          <div className="relative w-full">
            <Search className="absolute left-2.5 top-2 w-3.5 h-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Tìm kiếm ứng dụng, email đăng nhập..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white border border-slate-200 text-slate-800 focus:ring-1 focus:ring-blue-500 pl-8 pr-3 py-1.5 rounded text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-white border border-slate-200 text-slate-700 font-semibold px-2 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="All">Tất cả danh mục</option>
            {CATEGORIES.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap gap-2 items-center shrink-0">
          {/* Excel Management Panel Toggle */}
          <button
            onClick={() => {
              setShowExcelPanel(!showExcelPanel);
              if (showAddForm) setShowAddForm(false);
            }}
            className={`px-3 py-1.5 border hover:bg-slate-50 text-slate-700 rounded text-xs font-bold flex items-center justify-center gap-1.5 transition duration-150 active:scale-95 cursor-pointer ${
              showExcelPanel 
                ? 'bg-slate-100 border-slate-300 ring-2 ring-slate-100 text-slate-900' 
                : 'bg-white border-slate-200'
            }`}
          >
            <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            Nhập/Xuất Excel 📊
          </button>

          {/* New subscription registrations button */}
          <button
            onClick={() => {
              setShowAddForm(!showAddForm);
              if (showExcelPanel) setShowExcelPanel(false);
            }}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold flex items-center justify-center gap-1.5 transition duration-150 active:scale-95 border-0 cursor-pointer"
          >
            {showAddForm ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            {showAddForm ? "Đóng Form" : "Đăng ký dịch vụ mới"}
          </button>
        </div>
      </div>

      {/* Excel Management Collapsible Drawer Panel */}
      {showExcelPanel && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm text-left space-y-4 animate-fadeIn">
          
          {/* Panel title details */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-150 pb-3 gap-2">
            <div className="space-y-0.5">
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-1.5 font-sans">
                <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                Hệ Thống Nhập / Xuất Excel Cho Thuê Tài Khoản
              </h3>
              <p className="text-[11px] text-slate-500 font-medium font-sans">
                Xuất hoặc nhập hàng loạt danh sách các dịch vụ đăng ký kèm toàn bộ danh sách tài khoản con/chia sẻ dưới dạng tệp Excel chuyên biệt (mỗi dịch vụ/tên ứng dụng là một Sheet riêng).
              </p>
            </div>

            {/* Excel Tabs */}
            <div className="inline-flex rounded-lg p-0.5 bg-slate-100 text-xs gap-0.5 border border-slate-200 self-start sm:self-auto shrink-0 select-none">
              <button
                type="button"
                onClick={() => {
                  setExcelActiveTab('export');
                  setExcelError("");
                  setExcelSuccess("");
                }}
                className={`px-3 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                  excelActiveTab === 'export'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-850'
                }`}
              >
                📤 Xuất dữ liệu (Export)
              </button>
              <button
                type="button"
                onClick={() => {
                  setExcelActiveTab('import');
                  setExcelError("");
                  setExcelSuccess("");
                }}
                className={`px-3 py-1 rounded-md text-[11px] font-bold cursor-pointer transition ${
                  excelActiveTab === 'import'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-850'
                }`}
              >
                📥 Nhập dữ liệu (Import)
              </button>
            </div>
          </div>

          {/* Alert logs success or errors */}
          {excelError && (
            <div className="bg-red-50 border border-red-200 text-red-800 text-[11px] p-3 rounded flex items-start gap-1.5 animate-fadeIn font-sans">
              <span className="shrink-0 mt-0.5 font-bold">⚠️ Lỗi:</span>
              <span>{excelError}</span>
            </div>
          )}
          {excelSuccess && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] p-3 rounded flex items-start gap-1.5 animate-fadeIn font-sans">
              <span className="shrink-0 mt-0.5 font-bold">✅ Thành công:</span>
              <span>{excelSuccess}</span>
            </div>
          )}

          {/* EXPORT CONTENT SECTION */}
          {excelActiveTab === 'export' && (
            <div className="space-y-4 animate-fadeIn">
              <div className="bg-amber-50/50 border border-amber-200 rounded p-3 text-[11px] text-amber-800 leading-relaxed space-y-1">
                <span className="font-bold flex items-center gap-1">💡 Hướng dẫn cấu trúc xuất tệp Excel:</span>
                <p>Nút bên dưới sẽ tạo ra một file Excel (.xlsx) với cấu trúc trang tính tiêu chuẩn:</p>
                <ul className="list-disc list-inside space-y-0.5 ml-1 pl-1 text-[10.5px]">
                  <li>Sheet đầu tiên mang tên <strong>"TỔNG QUAN DỊCH VỤ"</strong>: Chứa thông tin cấu hình giá/phí, ngày gia hạn, chu kỳ, đường link của từng gói...</li>
                  <li>Mỗi một tựa dịch vụ đăng ký tiếp theo (ví dụ: <em>Netflix Premium, Spotify, YouTube...</em>) sẽ có một <strong>Sheet riêng biệt trùng tên dịch vụ</strong> lưu trữ đầy đủ tài khoản con của riêng ứng dụng đó nâng cao tính bảo mật.</li>
                </ul>
              </div>

              {/* Service Applications Selection List */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 text-xs border-b border-slate-100 pb-2">
                  <span className="font-bold text-slate-700">Chọn danh sách dịch vụ muốn xuất khẩu ({exportSelectedIds.length} / {apps.length} đã chọn)</span>
                  
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setExportSelectedIds(apps.map(a => a.id))}
                      className="text-[10px] text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 px-2 py-0.5 rounded border border-slate-200 cursor-pointer font-semibold transition"
                    >
                      Chọn tất cả
                    </button>
                    <button
                      type="button"
                      onClick={() => setExportSelectedIds([])}
                      className="text-[10px] text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 px-2 py-0.5 rounded border border-slate-200 cursor-pointer font-semibold transition"
                    >
                      Bỏ chọn hết
                    </button>
                  </div>
                </div>

                {apps.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 italic text-center">Bạn chưa có ứng dụng hay dịch vụ nào được cấu tạo để xuất excel.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto p-1.5 border border-slate-100 rounded-lg bg-slate-50/50">
                    {apps.map(app => (
                      <label 
                        key={app.id} 
                        className={`flex items-start gap-2 bg-white border rounded p-2 text-xs font-semibold cursor-pointer select-none transition hover:border-slate-350 ${
                          exportSelectedIds.includes(app.id) 
                            ? 'border-emerald-300 ring-2 ring-emerald-50/55' 
                            : 'border-slate-200'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={exportSelectedIds.includes(app.id)}
                          onChange={() => {
                            if (exportSelectedIds.includes(app.id)) {
                              setExportSelectedIds(exportSelectedIds.filter(id => id !== app.id));
                            } else {
                              setExportSelectedIds([...exportSelectedIds, app.id]);
                            }
                          }}
                          className="mt-0.5 accent-emerald-600 rounded cursor-pointer size-3.5"
                        />
                        <div className="space-y-0.5 text-left">
                          <span className="text-slate-900 block truncate max-w-[200px]" title={app.appName}>{app.appName}</span>
                          <span className="text-[10.5px] text-slate-400 font-mono italic block leading-none">
                            {app.accountsList?.length || 0} tk con - ${(app.cost || 0).toFixed(2)} / {app.interval}
                          </span>
                        </div>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              {/* Major Action Panel Buttons */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-2 border-t border-slate-150 pt-3">
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded font-bold text-xs cursor-pointer transition inline-flex items-center justify-center gap-1"
                >
                  <svg className="w-4 h-4 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3M3 17V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
                  </svg>
                  Tải File Mẫu (.XLSX)
                </button>
                
                <button
                  type="button"
                  onClick={handleExportExcel}
                  disabled={apps.length === 0 || exportSelectedIds.length === 0}
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white border-0 rounded font-bold text-xs cursor-pointer shadow-sm transition inline-flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-55 disabled:cursor-not-allowed"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  Xuất File Excel (.XLSX)
                </button>
              </div>

            </div>
          )}

          {/* IMPORT CONTENT SECTION */}
          {excelActiveTab === 'import' && (
            <div className="space-y-4 animate-fadeIn">
              
              {parsedImportApps.length === 0 ? (
                /* Choose file box stage */
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-slate-300 hover:border-indigo-400 bg-slate-50/60 rounded-xl p-8 flex flex-col items-center justify-center text-center group cursor-pointer transition duration-150 relative">
                    <svg className="w-10 h-10 text-slate-400 group-hover:text-indigo-500 transition duration-150 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                    </svg>
                    
                    <div className="space-y-1">
                      <p className="text-xs font-bold text-slate-700 group-hover:text-slate-900">Tải tệp tin Excel đăng ký dịch vụ</p>
                      <p className="text-[10.5px] text-slate-400 font-medium">Hỗ trợ định dạng file .xlsx có cấu trúc Tổng quan và Danh sách trang tính con</p>
                    </div>

                    <input
                      type="file"
                      accept=".xlsx"
                      onChange={handleExcelUpload}
                      className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    />
                  </div>

                  <div className="flex items-center justify-between p-3.5 bg-slate-50 rounded-lg border border-slate-200">
                    <div className="space-y-1 rounded-sm">
                      <p className="text-[11px] font-bold text-slate-700 text-left leading-tight">Chưa có file cấu hình để nhập?</p>
                      <p className="text-[10px] text-slate-400 text-left">Tải tệp tin mẫu với định dạng đã chuẩn hóa sẵn cấu trúc cột để nạp thử nghiệm.</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadTemplate}
                      className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded text-[10px] font-bold cursor-pointer transition shrink-0"
                    >
                      Tải file Excel mẫu 📋
                    </button>
                  </div>
                </div>
              ) : (
                /* Preview parsed upload stage */
                <div className="space-y-4 animate-fadeIn">
                  
                  {/* Select Import Strategy mode */}
                  <div className="p-3.5 rounded-lg border border-indigo-100 bg-indigo-50/40 text-[11.5px] space-y-2 text-left">
                    <span className="font-bold text-indigo-900 block">🛠️ Tùy chọn phương thức nhập:</span>
                    
                    <div className="flex flex-col sm:flex-row gap-3">
                      <label className="flex items-start gap-2 bg-white border border-indigo-150 p-2.5 rounded-md cursor-pointer select-none flex-1 transition hover:bg-indigo-50/20">
                        <input
                          type="radio"
                          name="importStrategy"
                          checked={importStrategy === "merge"}
                          onChange={() => setImportStrategy("merge")}
                          className="mt-0.5 accent-indigo-600 cursor-pointer w-4 h-4"
                        />
                        <div className="space-y-0.5">
                          <span className="font-bold text-slate-800 text-[11px]">Cập nhật / Gộp (Merge) &ndash; Khuyến nghị</span>
                          <span className="text-[10.5px] text-slate-500 block leading-tight">
                            Giữ lại thông tin tài khoản con hiện có. Chỉ tải nạp thêm các tài khoản con mới chưa có, cập nhật mật khẩu/cookie mới nếu email trùng lặp.
                          </span>
                        </div>
                      </label>

                      <label className="flex items-start gap-2 bg-white border border-red-150 p-2.5 rounded-md cursor-pointer select-none flex-1 transition hover:bg-red-50/20">
                        <input
                          type="radio"
                          name="importStrategy"
                          checked={importStrategy === "overwrite"}
                          onChange={() => setImportStrategy("overwrite")}
                          className="mt-0.5 accent-red-600 cursor-pointer w-4 h-4"
                        />
                        <div className="space-y-0.5">
                          <span className="font-bold text-slate-850 text-[11px] text-red-700">Xóa và Ghi Đè (Overwrite)</span>
                          <span className="text-[10.5px] text-slate-500 block leading-tight">
                            Xóa trắng hoàn toàn toàn bộ tài khoản con/slot của dịch vụ hiện có trong máy và ghi đè mới tinh bằng đúng danh sách trong file Excel đang nhập.
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Selector of which PARSED service app to import */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs border-b border-slate-100 pb-2 gap-3 font-semibold text-slate-705">
                      <span>Lựa chọn gói dịch vụ muốn nạp ({importSelectedIds.length} / {parsedImportApps.length} dịch vụ)</span>
                      
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setImportSelectedIds(parsedImportApps.map(p => p.idTemp))}
                          className="text-[10px] text-slate-600 hover:text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded cursor-pointer transition select-none"
                        >
                          Chọn tất cả
                        </button>
                        <button
                          type="button"
                          onClick={() => setImportSelectedIds([])}
                          className="text-[10px] text-slate-600 hover:text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded cursor-pointer transition select-none"
                        >
                          Bỏ chọn hết
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1.5 border border-slate-200 rounded bg-slate-50/50">
                      {parsedImportApps.map(pApp => {
                        const isMatchExisted = apps.some(a => a.appName.trim().toLowerCase() === pApp.appName.trim().toLowerCase());
                        
                        return (
                          <label 
                            key={pApp.idTemp}
                            className={`flex items-start gap-2 bg-white border rounded p-2.5 text-xs font-semibold cursor-pointer select-none hover:border-slate-350 transition ${
                              importSelectedIds.includes(pApp.idTemp)
                                ? 'border-indigo-350 ring-2 ring-indigo-50/40'
                                : 'border-slate-200'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={importSelectedIds.includes(pApp.idTemp)}
                              onChange={() => {
                                if (importSelectedIds.includes(pApp.idTemp)) {
                                  setImportSelectedIds(importSelectedIds.filter(id => id !== pApp.idTemp));
                                } else {
                                  setImportSelectedIds([...importSelectedIds, pApp.idTemp]);
                                }
                              }}
                              className="mt-0.5 accent-indigo-600 cursor-pointer w-3.5 h-3.5"
                            />
                            <div className="space-y-1 text-left w-full">
                              <div className="flex items-center justify-between gap-1 w-full">
                                <span className="text-slate-900 font-bold truncate max-w-[150px]" title={pApp.appName}>{pApp.appName}</span>
                                {isMatchExisted ? (
                                  <span className="text-[9px] bg-amber-50 text-amber-705 border border-amber-200 font-extrabold px-1 py-0.5 rounded uppercase leading-none shrink-0 scale-90">
                                    Cập nhật gộp
                                  </span>
                                ) : (
                                  <span className="text-[9px] bg-emerald-50 text-emerald-750 border border-emerald-150 font-extrabold px-1.5 py-0.5 rounded uppercase leading-none shrink-0 scale-90">
                                    Mới hoàn toàn
                                  </span>
                                )}
                              </div>
                              <span className="text-[10.5px] text-slate-400 block font-mono">
                                {pApp.accountsList?.length || 0} tk con &bull; ${(pApp.cost || 0).toFixed(2)}/{pApp.interval}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Actions Confirmation */}
                  <div className="flex items-center justify-between border-t border-slate-150 pt-3">
                    <button
                      type="button"
                      onClick={() => {
                        setParsedImportApps([]);
                        setImportSelectedIds([]);
                        setExcelError("");
                        setExcelSuccess("");
                      }}
                      className="px-3.5 py-1.5 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded font-bold text-xs cursor-pointer transition select-none"
                    >
                      ❌ Hủy xem trước / Tải lại file
                    </button>
                    
                    <button
                      type="button"
                      onClick={handleExecuteImport}
                      disabled={isImportingProgress || importSelectedIds.length === 0}
                      className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded font-bold text-xs cursor-pointer border-0 shadow-sm transition inline-flex items-center gap-1.5 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      {isImportingProgress ? "Đang tiến hành nhập..." : `Xác Nhận Nhập ${importSelectedIds.length} Dịch Vụ 🚀`}
                    </button>
                  </div>

                </div>
              )}

            </div>
          )}

        </div>
      )}

      {/* Add Subscription Form Expansion Card */}
      {showAddForm && (
        <div className="bg-white border border-slate-200 rounded p-4 shadow-sm animate-fadeIn">
          <h3 className="text-xs font-bold text-slate-900 mb-3.5 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-blue-600" />
            Nhập thông tin tài khoản dịch vụ số của bạn
          </h3>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Tên Ứng Dụng</label>
              <input
                required
                type="text"
                placeholder="Ví dụ: Disney+, Netflix, AWS..."
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                className="w-full bg-white border border-slate-200 text-slate-800 px-2.5 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-medium"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 font-sans">Email tài khoản đăng nhập</label>
              <input
                type="email"
                placeholder="username@gmail.com"
                value={accountEmail}
                onChange={(e) => setAccountEmail(e.target.value)}
                className="w-full bg-white border border-slate-200 text-slate-800 px-2.5 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-medium"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Phân loại danh mục</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as AppCategory)}
                className="w-full bg-white border border-slate-200 text-slate-800 px-2.5 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-medium"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-slate-400" /> Mức Phí (USD)
              </label>
              <input
                required
                type="number"
                step="0.01"
                placeholder="10.99"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="w-full bg-white border border-slate-200 text-slate-800 px-2.5 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-mono font-medium"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Chu kỳ gia hạn</label>
              <div className="space-y-1.5 font-medium">
                <select
                  value={isCustomInterval ? "custom" : interval}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "custom") {
                      setIsCustomInterval(true);
                      setCustomInterval("");
                    } else {
                      setIsCustomInterval(false);
                      setInterval(val);
                    }
                  }}
                  className="w-full bg-white border border-slate-200 text-slate-800 px-2.5 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-medium"
                >
                  <option value="daily">Hàng ngày (Daily)</option>
                  <option value="monthly">Theo tháng (Monthly)</option>
                  <option value="quarterly">Theo quý (Quarterly)</option>
                  <option value="yearly">Theo năm (Yearly)</option>
                  <option value="lifetime">Trọn đời (Lifetime)</option>
                  <option value="custom">✍️ Tự định nghĩa (Custom)...</option>
                </select>
                {isCustomInterval && (
                  <input
                    type="text"
                    required
                    placeholder="Ví dụ: '7 ngày', '14 ngày', '6 tháng'"
                    value={customInterval}
                    onChange={(e) => setCustomInterval(e.target.value)}
                    className="w-full bg-white border border-blue-300 text-slate-800 px-2.5 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Ngày Thanh Toán Kế Tiếp</label>
              <input
                required
                type="date"
                value={nextBillingDate}
                onChange={(e) => setNextBillingDate(e.target.value)}
                className="w-full bg-white border border-slate-200 text-slate-800 px-2.5 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-medium"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Ghi chú bổ sung</label>
              <input
                type="text"
                placeholder="Mật khẩu phụ, thẻ thanh toán liên kết, ghi nhớ..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-white border border-slate-200 text-slate-800 px-2.5 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-medium"
              />
            </div>

            <div className="md:col-span-3 border-t border-slate-150 pt-3 mt-1.5">
              <span className="text-[10px] font-bold text-blue-600 block mb-2 uppercase tracking-wide">
                🔑 THÔNG TIN ĐĂNG NHẬP & LIÊN KẾT BAN ĐẦU (TÙY CHỌN DÀNH CHO TÀI KHOẢN ĐẦU TIÊN)
              </span>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Link Website Dịch Vụ</label>
                  <input
                    type="url"
                    placeholder="https://netflix.com"
                    value={serviceUrl}
                    onChange={(e) => setServiceUrl(e.target.value)}
                    className="w-full bg-white border border-slate-200 text-slate-800 px-2.5 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Mật khẩu ban đầu</label>
                  <input
                    type="text"
                    placeholder="Nhập mật khẩu"
                    value={initialPassword}
                    onChange={(e) => setInitialPassword(e.target.value)}
                    className="w-full bg-white border border-slate-200 text-slate-800 px-2.5 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">Cookie đăng nhập</label>
                  <input
                    type="text"
                    placeholder="session_id=abc;..."
                    value={initialCookie}
                    onChange={(e) => setInitialCookie(e.target.value)}
                    className="w-full bg-white border border-slate-200 text-slate-800 px-2.5 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-medium"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 uppercase mb-1">API đăng nhập / Token</label>
                  <input
                    type="text"
                    placeholder="sk-proj-..."
                    value={initialApiToken}
                    onChange={(e) => setInitialApiToken(e.target.value)}
                    className="w-full bg-white border border-slate-200 text-slate-800 px-2.5 py-1.5 rounded text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-medium"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 self-end h-8 px-1">
              <input
                type="checkbox"
                id="autoRenewNew"
                checked={autoRenew}
                onChange={(e) => setAutoRenew(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 bg-white focus:ring-0 cursor-pointer"
              />
              <label htmlFor="autoRenewNew" className="text-xs text-slate-700 font-bold select-none cursor-pointer">
                Tự động gia hạn thanh toán
              </label>
            </div>

            <div className="md:col-span-3 flex justify-end gap-2 pt-2 border-t border-slate-100 mt-1">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded text-xs cursor-pointer font-bold"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                className="px-4 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold cursor-pointer border-0"
              >
                Đăng ký dịch vụ
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Main Apps Table/List container */}
      <div className="bg-white border border-slate-200 rounded shadow-sm overflow-hidden animate-fadeIn">
        
        {/* Table Body */}
        {filteredApps.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-12 text-center">
            <Layers className="w-10 h-10 text-slate-350 mb-2" />
            <h4 className="text-sm font-bold text-slate-800">Không tìm thấy tài khoản ứng dụng con nào</h4>
            <p className="text-[11px] text-slate-500 mt-0.5">Vui lòng điều chỉnh bộ lọc hoặc bấm nút "Đăng ký dịch vụ mới" phía trên.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[10px] font-extrabold text-slate-505 uppercase tracking-widest bg-slate-50/75">
                  <th className="py-2.5 px-4">Tên dịch vụ / Email</th>
                  <th className="py-2.5 px-3">Danh mục</th>
                  <th className="py-2.5 px-3">Mức phí ($)</th>
                  <th className="py-2.5 px-3">Chu kỳ</th>
                  <th className="py-2.5 px-3">Ngày thanh toán kế tiếp</th>
                  <th className="py-2.5 px-3">Tự gia hạn</th>
                  <th className="py-2.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-150">
                {filteredApps.map((app) => {
                  const isEditing = editingId === app.id;

                  if (isEditing) {
                    return (
                      <tr key={app.id} className="bg-slate-50 animate-fadeIn">
                        <td className="py-2 px-4">
                          <div className="space-y-1">
                            <input
                              type="text"
                              value={editAppName}
                              onChange={(e) => setEditAppName(e.target.value)}
                              className="w-full bg-white border border-slate-200 text-slate-800 text-xs px-2 py-1 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-semibold"
                            />
                            <input
                              type="email"
                              value={editAccountEmail}
                              onChange={(e) => setEditAccountEmail(e.target.value)}
                              className="w-full bg-white border border-slate-200 text-slate-800 text-xs px-2 py-1 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 font-medium"
                            />
                          </div>
                        </td>
                        <td className="py-2 px-3">
                          <select
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value as AppCategory)}
                            className="bg-white border border-slate-200 text-slate-800 text-xs px-2 py-1 rounded focus:outline-none"
                          >
                            {CATEGORIES.map(cat => (
                              <option key={cat} value={cat}>{cat}</option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            step="0.01"
                            value={editCost}
                            onChange={(e) => setEditCost(e.target.value)}
                            className="w-20 bg-white border border-slate-200 text-slate-800 text-xs px-2 py-1 rounded font-mono font-medium focus:outline-none"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <div className="space-y-1">
                            <select
                              value={isCustomEditInterval ? "custom" : editInterval}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (val === "custom") {
                                  setIsCustomEditInterval(true);
                                  setCustomEditInterval("");
                                } else {
                                  setIsCustomEditInterval(false);
                                  setEditInterval(val);
                                }
                              }}
                              className="bg-white border border-slate-200 text-slate-800 text-xs px-2 py-1 rounded focus:outline-none"
                            >
                              <option value="daily">Hàng ngày</option>
                              <option value="monthly">Tháng</option>
                              <option value="quarterly">Quý</option>
                              <option value="yearly">Năm</option>
                              <option value="lifetime">Trọn đời</option>
                              <option value="custom">✍️ Tùy chọn...</option>
                            </select>
                            {isCustomEditInterval && (
                              <input
                                type="text"
                                required
                                placeholder="vd: '15 ngày'"
                                value={customEditInterval}
                                onChange={(e) => setCustomEditInterval(e.target.value)}
                                className="w-20 bg-white border border-blue-300 text-slate-850 px-2 py-1 rounded text-xs focus:outline-none"
                              />
                            )}
                          </div>
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="date"
                            value={editNextBillingDate}
                            onChange={(e) => setEditNextBillingDate(e.target.value)}
                            className="bg-white border border-slate-200 text-slate-800 text-xs px-2 py-1 rounded focus:outline-none font-medium"
                          />
                        </td>
                        <td className="py-2 px-3">
                          <input
                            type="checkbox"
                            checked={editAutoRenew}
                            onChange={(e) => setEditAutoRenew(e.target.checked)}
                            className="rounded bg-white border-slate-300 text-blue-600 focus:ring-0 cursor-pointer"
                          />
                        </td>
                        <td className="py-2 px-4 text-right">
                          <div className="flex justify-end gap-1">
                            <button
                              onClick={() => setEditingId(null)}
                              className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-[11px] font-bold border border-slate-200 cursor-pointer"
                            >
                              Hủy
                            </button>
                            <button
                              onClick={() => saveEdit(app.id)}
                              className="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-bold flex items-center gap-0.5 justify-center border-0 cursor-pointer"
                            >
                              <Save className="w-3 h-3" /> Lưu
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  }

                  const categoryStyle: Record<string, string> = {
                    "Entertainment": "bg-rose-50 text-rose-700 border border-rose-200",
                    "Productivity": "bg-blue-50 text-blue-700 border border-blue-200",
                    "Development": "bg-emerald-50 text-emerald-700 border border-emerald-200",
                    "Utilities": "bg-amber-50 text-amber-700 border border-amber-200",
                    "SaaS": "bg-purple-50 text-purple-700 border border-purple-200",
                    "Other": "bg-slate-100 text-slate-655 border border-slate-200"
                  };

                  return (
                    <React.Fragment key={app.id}>
                      <tr className="hover:bg-slate-50/55 transition duration-150">
                        <td className="py-2.5 px-4 font-sans">
                          <div className="flex flex-col">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-slate-900 leading-tight">{app.appName}</span>
                              {app.serviceUrl && (
                                <a
                                  href={app.serviceUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center text-blue-600 hover:text-blue-800 transition-colors"
                                  title={`Mở trang ${app.appName}`}
                                >
                                  <ExternalLink className="w-3 h-3 cursor-pointer shrink-0" />
                                </a>
                              )}
                              <span className="text-[9px] bg-blue-50 text-blue-700 px-1 py-0.2 rounded font-extrabold border border-blue-150/50">
                                {getEffectiveAccounts(app).length} TK
                              </span>
                            </div>
                            <span className="text-[10px] text-slate-505 flex items-center gap-1 mt-0.5 font-medium truncate max-w-[170px]">
                              <Mail className="w-3 h-3 text-slate-400 shrink-0" /> {app.accountEmail || "(Chưa có tài khoản)"}
                            </span>

                            {/* Storefront Retail Connection Links */}
                            {app.isForSale ? (
                              <button
                                onClick={() => {
                                  if (onNavigateToSales) {
                                    onNavigateToSales(app.id);
                                  }
                                }}
                                className="text-[9px] text-emerald-700 hover:text-emerald-950 font-extrabold flex items-center gap-1 mt-1.5 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-1.5 py-0.5 rounded cursor-pointer w-fit leading-none select-none"
                                title="Tài khoản sỉ này đang được bật kinh doanh phân phối. Click để quản lý CRM!"
                              >
                                <ShoppingBag className="w-2.5 h-2.5 text-emerald-500 shrink-0" />
                                <span>Đang kinh doanh • Quản lý CRM ↗</span>
                              </button>
                            ) : (
                              <button
                                onClick={async () => {
                                  // Auto commercialize & redirect
                                  let initialAccounts = app.accountsList || [];
                                  if (initialAccounts.length === 0) {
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
                                  } else {
                                    initialAccounts = initialAccounts.map(acc => ({
                                      ...acc,
                                      isForSale: acc.isForSale !== undefined ? acc.isForSale : true,
                                      price: acc.price !== undefined ? acc.price : parseFloat((app.cost).toFixed(2)) || 10.00,
                                      status: acc.status || "available"
                                    }));
                                  }
                                  await onUpdate(app.id, { isForSale: true, accountsList: initialAccounts });
                                  if (onNavigateToSales) {
                                    onNavigateToSales(app.id);
                                  }
                                }}
                                className="text-[9px] text-slate-500 hover:text-blue-700 font-bold flex items-center gap-1 mt-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded cursor-pointer w-fit leading-none select-none"
                                title="Bật kinh doanh phân phối sỉ lẻ cho tài khoản này."
                              >
                                <ShoppingBag className="w-2.5 h-2.5 text-slate-400 shrink-0 font-bold" />
                                <span>Bật kinh doanh phân phối...</span>
                              </button>
                            )}
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <span className={`${categoryStyle[app.category] || "bg-slate-100 text-slate-600"} text-[9px] font-bold px-1.5 py-0.5 rounded`}>
                            {app.category}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 font-mono text-xs font-bold text-slate-850">
                          ${app.cost.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-3 text-[11px] font-semibold text-slate-600">
                          {app.interval === "daily" ? "Hàng ngày" 
                            : app.interval === "lifetime" ? "Trọn đời" 
                            : app.interval === "monthly" ? "Hàng tháng" 
                            : app.interval === "quarterly" ? "Hàng quý" 
                            : app.interval === "yearly" ? "Hàng năm" 
                            : app.interval}
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-1 text-[11px] text-slate-700 font-medium">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>{new Date(app.nextBillingDate).toLocaleDateString()}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3">
                          <button
                            onClick={() => toggleAutoRenewDirectly(app)}
                            className={`text-[10px] px-2 py-0.5 rounded font-extrabold border cursor-pointer uppercase transition duration-150 ${
                              app.autoRenew 
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100" 
                                : "bg-slate-100 text-slate-605 border-slate-200 hover:bg-slate-200"
                            }`}
                          >
                            {app.autoRenew ? "Bật" : "Tắt"}
                          </button>
                        </td>
                         <td className="py-2.5 px-4 text-right">
                           {confirmDeleteAppId === app.id ? (
                             <div className="inline-flex items-center gap-1.5 bg-red-50 border border-red-200 p-1 rounded animate-fadeIn text-left">
                               <span className="text-[10px] text-red-700 font-extrabold whitespace-nowrap">Chắc chắn xóa?</span>
                               <button
                                 onClick={async () => {
                                   await onDelete(app.id);
                                   setConfirmDeleteAppId(null);
                                 }}
                                 className="px-1.5 py-0.5 bg-red-600 hover:bg-red-700 text-white border-0 rounded text-[10px] font-bold cursor-pointer transition"
                               >
                                 Có
                                </button>
                                <button
                                 onClick={() => setConfirmDeleteAppId(null)}
                                 className="px-1.5 py-0.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded text-[10px] font-bold cursor-pointer"
                                >
                                 Không
                                </button>
                             </div>
                           ) : (
                             <div className="flex justify-end gap-1.5">
                               <button
                                 onClick={() => setExpandedAppId(expandedAppId === app.id ? null : app.id)}
                                 className={`px-2 py-1.2 border rounded cursor-pointer gap-1 flex items-center text-[10px] font-bold transition-all duration-150 ${
                                   expandedAppId === app.id
                                     ? "bg-blue-600 border-blue-600 text-white"
                                     : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                                 }`}
                                 title="Xem các tài khoản & bảo mật thông tin"
                               >
                                 <Key className="w-3.5 h-3.5" />
                                 <span className="hidden sm:inline">Tài khoản</span>
                                 {expandedAppId === app.id ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                               </button>
                               <button
                                 onClick={() => startEdit(app)}
                                 className="p-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded hover:text-slate-900 cursor-pointer"
                                 title="Chỉnh sửa"
                                >
                                 <Edit2 className="w-3.5 h-3.5" />
                               </button>
                               {app.isForSale && app.accountsList && app.accountsList.length > 0 ? (
                                 <button
                                   onClick={() => alert("Không thể xóa tài khoản ứng dụng khi đang bật kinh doanh và có tài khoản sỉ/lẻ. Vui lòng xóa bớt tài khoản đã gán hoặc tắt trạng thái kinh doanh của dịch vụ này tại tab 'Kinh Doanh Cửa Hàng' trước khi thực hiện xóa.")}
                                   className="p-1 bg-slate-100 border border-slate-200 text-slate-400 rounded cursor-not-allowed"
                                   title="Đang bật kinh doanh (Không thể xóa)"
                                 >
                                   <Trash2 className="w-3.5 h-3.5" />
                                 </button>
                               ) : (
                                 <button
                                   onClick={() => setConfirmDeleteAppId(app.id)}
                                   className="p-1 bg-red-50 border border-red-200 hover:bg-red-100 text-red-600 rounded cursor-pointer btn-delete-app"
                                   title="Xóa dịch vụ"
                                 >
                                   <Trash2 className="w-3.5 h-3.5" />
                                 </button>
                               )}
                             </div>
                           )}
                         </td>
                      </tr>

                      {expandedAppId === app.id && (
                        <tr className="bg-slate-50/50">
                          <td colSpan={7} className="p-3 sm:p-4 border-b border-slate-200">
                            <div className="bg-white border border-slate-200 rounded p-4 shadow-sm space-y-4 animate-fadeIn text-left">
                              
                              {/* Top title bar & Edit/Access service Link */}
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                                <div className="flex items-center gap-2">
                                  <Key className="w-4 h-4 text-blue-600" />
                                  <h4 className="text-xs font-bold text-slate-900">Mật khẩu, Cookie & API đăng nhập của {app.appName}</h4>
                                </div>
                                <div className="flex flex-wrap items-center gap-2 w-full md:w-auto max-w-lg">
                                  <span className="text-[10px] uppercase font-bold text-slate-500 whitespace-nowrap">Link website:</span>
                                  <input
                                    type="url"
                                    placeholder="https://example.com"
                                    value={tempServiceUrls[app.id] ?? app.serviceUrl ?? ""}
                                    onChange={(e) => handleServiceUrlChange(app.id, e.target.value)}
                                    className="flex-1 md:w-48 bg-slate-50 border border-slate-200 text-slate-800 px-2 py-1 rounded text-xs focus:outline-none focus:border-blue-500"
                                  />
                                  <button
                                    onClick={() => saveServiceUrl(app.id)}
                                    className="px-2 py-1 bg-slate-100 border border-slate-200 hover:bg-slate-200 text-slate-700 font-bold rounded text-[10px] cursor-pointer"
                                  >
                                    Lưu link
                                  </button>
                                  {(app.serviceUrl || tempServiceUrls[app.id]) && (
                                    <a
                                      href={app.serviceUrl || tempServiceUrls[app.id]}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="px-2 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 text-[10px] font-bold rounded flex items-center gap-1 border border-blue-200 no-underline"
                                    >
                                      <ExternalLink className="w-3 h-3" /> Đi tới trang
                                    </a>
                                  )}
                                </div>
                              </div>

                              {/* Credentials Grid/Table list */}
                              <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Danh sách các tài khoản đăng ký</span>
                                  {getEffectiveAccounts(app).length > 0 && (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteAllSubAccounts(app.id)}
                                      className="text-[10px] text-red-600 hover:text-red-800 bg-red-50 hover:bg-red-100 border border-red-200 px-2.5 py-1 rounded cursor-pointer transition flex items-center gap-1 font-bold"
                                      title="Xóa SẠCH tất cả các tài khoản con của dịch vụ này"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                      Xóa toàn bộ
                                    </button>
                                  )}
                                </div>
                                
                                {(() => {
                                  const list = getEffectiveAccounts(app);
                                  if (list.length === 0) {
                                    return (
                                      <div className="py-4 text-center text-xs text-slate-400">
                                        Chưa có tài khoản đăng nhập nào được gán cho dịch vụ này.
                                      </div>
                                    );
                                  }
                                  
                                  const listSelectedIds = selectedSubIds.filter(id => list.some(item => item.id === id));
                                  const allSelected = list.length > 0 && list.every(item => selectedSubIds.includes(item.id));
                                  const toggleAll = () => {
                                    if (allSelected) {
                                      setSelectedSubIds(prev => prev.filter(id => !list.some(item => item.id === id)));
                                    } else {
                                      const toAdd = list.map(item => item.id).filter(id => !selectedSubIds.includes(id));
                                      setSelectedSubIds(prev => [...prev, ...toAdd]);
                                    }
                                  };

                                  return (
                                    <div className="space-y-2">
                                      {/* Batch selection active controls bar (Requirement 2) */}
                                      {listSelectedIds.length > 0 && (
                                        <div className="flex items-center justify-between p-2.5 bg-blue-50 border border-blue-200 rounded text-xs text-blue-900 font-medium">
                                          <div className="flex items-center gap-2">
                                            <AlertTriangle className="w-4 h-4 text-blue-600" />
                                            <span>Đã chọn <strong>{listSelectedIds.length} / {list.length}</strong> tài khoản con</span>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <button
                                              type="button"
                                              onClick={() => setSelectedSubIds(prev => prev.filter(id => !list.some(item => item.id === id)))}
                                              className="px-2 py-1 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded text-[11px] font-bold cursor-pointer"
                                            >
                                              Bỏ chọn
                                            </button>
                                            <button
                                              type="button"
                                              onClick={() => handleBatchDeleteSubAccounts(app.id)}
                                              className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-[11px] font-bold cursor-pointer border-0 inline-flex items-center gap-1 shadow-sm font-sans"
                                            >
                                              <Trash2 className="w-3.5 h-3.5" />
                                              Xóa đã chọn
                                            </button>
                                          </div>
                                        </div>
                                      )}

                                      <div className="overflow-x-auto border border-slate-150 rounded">
                                        <table className="w-full text-left border-collapse text-xs">
                                          <thead>
                                            <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                              <th className="py-2 px-3 w-10 select-none">
                                                <input
                                                  type="checkbox"
                                                  checked={allSelected}
                                                  onChange={toggleAll}
                                                  className="cursor-pointer rounded border-slate-300 text-blue-600 focus:ring-blue-500 font-sans"
                                                />
                                              </th>
                                              <th className="py-2 px-3">E-mail / Tên Đăng Nhập</th>
                                              <th className="py-2 px-3">Mật Khẩu</th>
                                              <th className="py-2 px-3">Cookie Đăng Nhập</th>
                                              <th className="py-2 px-3">API Token / Login API</th>
                                              <th className="py-2 px-3">Ghi Chú</th>
                                              <th className="py-2 px-3 text-right">Hành động</th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-slate-100 bg-white">
                                            {list.map(acc => {
                                              const isSubEditing = editingSubId === acc.id;
                                              if (isSubEditing) {
                                                return (
                                                  <tr key={acc.id} className="bg-blue-50/20">
                                                    <td className="py-2 px-3"></td>
                                                    <td className="py-2 px-2.5">
                                                    <input
                                                      type="text"
                                                      value={editSubEmail}
                                                      onChange={(e) => setEditSubEmail(e.target.value)}
                                                      className="w-full bg-white border border-slate-200 p-1.5 rounded font-medium focus:outline-none text-xs"
                                                      placeholder="E-mail hoặc username"
                                                    />
                                                  </td>
                                                  <td className="py-2 px-2.5">
                                                    <input
                                                      type="text"
                                                      value={editSubPass}
                                                      onChange={(e) => setEditSubPass(e.target.value)}
                                                      className="w-full bg-white border border-slate-200 p-1.5 rounded font-mono focus:outline-none text-xs"
                                                      placeholder="Mật khẩu"
                                                    />
                                                  </td>
                                                  <td className="py-2 px-2.5">
                                                    <input
                                                      type="text"
                                                      value={editSubCookie}
                                                      onChange={(e) => setEditSubCookie(e.target.value)}
                                                      className="w-full bg-white border border-slate-200 p-1.5 rounded font-mono focus:outline-none text-[11px]"
                                                      placeholder="cookie..."
                                                    />
                                                  </td>
                                                  <td className="py-2 px-2.5">
                                                    <input
                                                      type="text"
                                                      value={editSubToken}
                                                      onChange={(e) => setEditSubToken(e.target.value)}
                                                      className="w-full bg-white border border-slate-200 p-1.5 rounded font-mono focus:outline-none text-[11px]"
                                                      placeholder="API Token/Key"
                                                    />
                                                  </td>
                                                  <td className="py-2 px-2.5">
                                                    <input
                                                      type="text"
                                                      value={editSubNotes}
                                                      onChange={(e) => setEditSubNotes(e.target.value)}
                                                      className="w-full bg-white border border-slate-200 p-1.5 rounded focus:outline-none text-xs"
                                                      placeholder="Ghi chú"
                                                    />
                                                  </td>
                                                  <td className="py-2 px-2.5 text-right">
                                                    <div className="flex justify-end gap-1">
                                                      <button
                                                        onClick={() => setEditingSubId(null)}
                                                        className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold border-0 cursor-pointer"
                                                      >
                                                        Hủy
                                                      </button>
                                                      <button
                                                        onClick={() => handleSaveSubAccount(app.id, acc.id)}
                                                        className="px-2.5 py-1 bg-blue-600 text-white rounded text-[10px] font-bold border-0 hover:bg-blue-700 cursor-pointer flex items-center justify-center placeholder-slate-400"
                                                      >
                                                        Lưu
                                                      </button>
                                                    </div>
                                                  </td>
                                                </tr>
                                              );
                                            }

                                            return (
                                              <tr key={acc.id} className={`hover:bg-slate-50/50 transition-colors ${selectedSubIds.includes(acc.id) ? "bg-blue-50/10" : ""}`}>
                                                <td className="py-2.5 px-3">
                                                  <input
                                                    type="checkbox"
                                                    checked={selectedSubIds.includes(acc.id)}
                                                    onChange={(e) => {
                                                      if (e.target.checked) {
                                                        setSelectedSubIds(prev => [...prev, acc.id]);
                                                      } else {
                                                        setSelectedSubIds(prev => prev.filter(id => id !== acc.id));
                                                      }
                                                    }}
                                                    className="cursor-pointer rounded border-slate-300 text-blue-600 focus:ring-blue-500 font-sans"
                                                  />
                                                </td>
                                                <td className="py-2.5 px-3 font-semibold text-slate-800">
                                                  {acc.emailOrUsername}
                                                </td>
                                                <td className="py-2.5 px-3 font-mono">
                                                  <div className="flex items-center gap-1.5">
                                                    <span className="text-[11px] font-bold">{visiblePasswords[acc.id] ? (acc.password || "(Trống)") : "••••••••"}</span>
                                                    {acc.password && (
                                                      <>
                                                        <button
                                                          onClick={() => togglePassVisibility(acc.id)}
                                                          className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 cursor-pointer bg-transparent border-0"
                                                          title={visiblePasswords[acc.id] ? "Ẩn" : "Hiện"}
                                                        >
                                                          {visiblePasswords[acc.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                                        </button>
                                                        <button
                                                          onClick={() => handleCopy(acc.id + "-pass", acc.password || "")}
                                                          className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 cursor-pointer bg-transparent border-0"
                                                          title="Copy"
                                                        >
                                                          <Copy className="w-3.5 h-3.5" />
                                                        </button>
                                                        {copiedId === acc.id + "-pass" && <span className="text-[9px] text-green-600 font-bold ml-1">Copied!</span>}
                                                      </>
                                                    )}
                                                  </div>
                                                </td>
                                                <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 max-w-[130px] truncate" title={acc.cookie}>
                                                  <div className="flex items-center gap-1.5">
                                                    <span className="truncate max-w-[100px] text-[10px]">
                                                      {acc.cookie ? (visibleCookies[acc.id] ? acc.cookie : "cookie:••••") : "(Trống)"}
                                                    </span>
                                                    {acc.cookie && (
                                                      <>
                                                        <button
                                                          onClick={() => toggleCookieVisibility(acc.id)}
                                                          className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 cursor-pointer bg-transparent border-0"
                                                          title={visibleCookies[acc.id] ? "Ẩn" : "Hiện"}
                                                        >
                                                          {visibleCookies[acc.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                                        </button>
                                                        <button
                                                          onClick={() => handleCopy(acc.id + "-cookie", acc.cookie || "")}
                                                          className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 cursor-pointer bg-transparent border-0"
                                                          title="Copy"
                                                        >
                                                          <Copy className="w-3.5 h-3.5" />
                                                        </button>
                                                        {copiedId === acc.id + "-cookie" && <span className="text-[9px] text-green-600 font-bold ml-1">Copied!</span>}
                                                      </>
                                                    )}
                                                  </div>
                                                </td>
                                                <td className="py-2.5 px-3 font-mono text-[11px] text-slate-500 max-w-[130px] truncate" title={acc.apiToken}>
                                                  <div className="flex items-center gap-1.5">
                                                    <span className="truncate max-w-[100px] text-[10px]">
                                                      {acc.apiToken ? (visibleTokens[acc.id] ? acc.apiToken : "api:••••") : "(Trống)"}
                                                    </span>
                                                    {acc.apiToken && (
                                                      <>
                                                        <button
                                                          onClick={() => toggleTokenVisibility(acc.id)}
                                                          className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 cursor-pointer bg-transparent border-0"
                                                          title={visibleTokens[acc.id] ? "Ẩn" : "Hiện"}
                                                        >
                                                          {visibleTokens[acc.id] ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                                        </button>
                                                        <button
                                                          onClick={() => handleCopy(acc.id + "-token", acc.apiToken || "")}
                                                          className="p-1 hover:bg-slate-100 rounded text-slate-400 hover:text-slate-700 cursor-pointer bg-transparent border-0"
                                                          title="Copy"
                                                        >
                                                          <Copy className="w-3.5 h-3.5" />
                                                        </button>
                                                        {copiedId === acc.id + "-token" && <span className="text-[9px] text-green-600 font-bold ml-1">Copied!</span>}
                                                      </>
                                                    )}
                                                  </div>
                                                </td>
                                                <td className="py-2.5 px-3 text-slate-600 max-w-[110px] truncate" title={acc.notes}>
                                                  {acc.notes || "-"}
                                                </td>
                                                <td className="py-2.5 px-3 text-right">
                                                  {confirmDeleteSubId === acc.id ? (
                                                    <div className="inline-flex items-center gap-1 bg-red-50 border border-red-200 p-1 rounded animate-fadeIn text-left">
                                                      <span className="text-[9px] text-red-700 font-extrabold whitespace-nowrap">Xóa?</span>
                                                      <button
                                                        onClick={async () => {
                                                          const list = getEffectiveAccounts(app);
                                                          const updatedList = list.filter(item => item.id !== acc.id);
                                                          await onUpdate(app.id, {
                                                            accountsList: updatedList,
                                                            accountEmail: updatedList.length > 0 ? updatedList[0].emailOrUsername : ""
                                                          });
                                                          setConfirmDeleteSubId(null);
                                                        }}
                                                        className="px-1 py-0.5 bg-red-600 hover:bg-red-700 text-white border-0 rounded text-[9px] font-bold cursor-pointer transition"
                                                      >
                                                        Có
                                                      </button>
                                                      <button
                                                        onClick={() => setConfirmDeleteSubId(null)}
                                                        className="px-1 py-0.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded text-[9px] font-bold cursor-pointer font-sans"
                                                      >
                                                        Hủy
                                                      </button>
                                                    </div>
                                                  ) : (
                                                    <div className="flex justify-end gap-1.5">
                                                      <button
                                                        onClick={() => startSubEdit(acc)}
                                                        className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-slate-800 bg-transparent border-0 cursor-pointer"
                                                        title="Sửa"
                                                      >
                                                        <Edit2 className="w-3.5 h-3.5" />
                                                      </button>
                                                      <button
                                                        onClick={() => setConfirmDeleteSubId(acc.id)}
                                                        className="p-1 hover:bg-red-50 rounded text-red-500 hover:text-red-700 bg-transparent border-0 cursor-pointer"
                                                        title="Xóa"
                                                      >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                      </button>
                                                    </div>
                                                  )}
                                                </td>
                                              </tr>
                                            );
                                          })}
                                        </tbody>
                                      </table>
                                    </div>
                                    </div>
                                  );
                                })()}
                              </div>

                              {/* Add sub-account inline form with Single/Bulk tabs (Requirement 2) */}
                              <div className="bg-slate-50/75 p-4 rounded-lg border border-slate-150 space-y-3">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-200 pb-2 gap-2">
                                  <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest block font-sans">
                                    ⚙️ Quản lý tài khoản con (Nhập / Xuất dữ liệu)
                                  </span>
                                  {/* Tab segment selector */}
                                  <div className="inline-flex rounded-md p-0.5 bg-slate-200 text-xs gap-0.5 w-fit">
                                    <button
                                      type="button"
                                      onClick={() => setAdditionMode('single')}
                                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer transition ${
                                        additionMode === 'single'
                                          ? 'bg-white text-slate-900 shadow-xs'
                                          : 'text-slate-500 hover:text-slate-800'
                                      }`}
                                    >
                                      Nhập Từng Cái (Single)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setAdditionMode('bulk')}
                                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer transition ${
                                        additionMode === 'bulk'
                                          ? 'bg-white text-slate-900 shadow-xs'
                                          : 'text-slate-500 hover:text-slate-800'
                                      }`}
                                    >
                                      Nhập Hàng Loạt (Bulk Import) 📥
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setAdditionMode('export')}
                                      className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer transition ${
                                        additionMode === 'export'
                                          ? 'bg-white text-slate-900 shadow-xs'
                                          : 'text-slate-500 hover:text-slate-800'
                                      }`}
                                    >
                                      Xuất Hàng Loạt (Bulk Export) 📤
                                    </button>
                                  </div>
                                </div>

                                {additionMode === 'single' && (
                                  <div className="space-y-3 animate-fadeIn">
                                    <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
                                      <div>
                                        <label className="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Tên đăng nhập / E-mail</label>
                                        <input
                                          type="text"
                                          placeholder="vd: netflix.family@gmail.com"
                                          value={newSubEmail}
                                          onChange={(e) => setNewSubEmail(e.target.value)}
                                          className="w-full bg-white border border-slate-200 px-2 py-1.5 text-xs rounded focus:outline-none"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Mật khẩu</label>
                                        <input
                                          type="text"
                                          placeholder="Nhập mật khẩu"
                                          value={newSubPass}
                                          onChange={(e) => setNewSubPass(e.target.value)}
                                          className="w-full bg-white border border-slate-200 px-2 py-1.5 text-xs rounded focus:outline-none"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Cookie đăng nhập</label>
                                        <input
                                          type="text"
                                          placeholder="session_id=..."
                                          value={newSubCookie}
                                          onChange={(e) => setNewSubCookie(e.target.value)}
                                          className="w-full bg-white border border-slate-200 px-2 py-1.5 text-xs rounded focus:outline-none"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">API Token / key</label>
                                        <input
                                          type="text"
                                          placeholder="api_key_abc..."
                                          value={newSubToken}
                                          onChange={(e) => setNewSubToken(e.target.value)}
                                          className="w-full bg-white border border-slate-200 px-2 py-1.5 text-xs rounded focus:outline-none"
                                        />
                                      </div>
                                      <div>
                                        <label className="block text-[9px] font-bold text-slate-500 uppercase mb-0.5">Ghi chú riêng</label>
                                        <input
                                          type="text"
                                          placeholder="Thành viên 1, ..."
                                          value={newSubNotes}
                                          onChange={(e) => setNewSubNotes(e.target.value)}
                                          className="w-full bg-white border border-slate-200 px-2 py-1.5 text-xs rounded focus:outline-none"
                                        />
                                      </div>
                                    </div>
                                    <div className="flex justify-end gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleAddSubAccount(app.id)}
                                        className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-bold rounded text-[10px] cursor-pointer border-0 shadow-sm"
                                      >
                                        Thêm tài khoản con
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {additionMode === 'bulk' && (
                                  <div className="space-y-3 animate-fadeIn">
                                    <div className="bg-blue-50/50 rounded p-2.5 text-[10px] text-blue-800 border border-blue-150 leading-relaxed font-sans text-left">
                                      💡 <strong>Định dạng nhập dòng hàng loạt:</strong> Nhập mỗi dòng một tài khoản con. Ngăn cách bởi dấu gạch đứng (<code>|</code>).
                                      <span className="block mt-1 font-mono text-[9px] text-slate-705 bg-white border p-1 rounded">
                                        Email|Mật khẩu|Cookie|API Token|Ghi chú
                                      </span>
                                      <span className="block mt-0.5">Ví dụ: <code>netflix.1@gmail.com|pass123|session=a1b2|api_xyz|Family Slot 1</code></span>
                                    </div>
                                    <div className="flex flex-col gap-1 text-left">
                                      <div className="flex items-center justify-between gap-2">
                                        <label className="block text-[9px] font-bold text-slate-500 uppercase">Dán danh sách tài khoản hoặc tải lên tập tin văn bản:</label>
                                        <label className="px-2 py-0.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded text-[10px] font-bold cursor-pointer transition select-none flex items-center gap-1">
                                          <svg className="w-3 h-3 text-indigo-600 animate-bounce" style={{ animationDuration: '3s' }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                          </svg>
                                          <span>Nhập từ file .TXT</span>
                                          <input 
                                            type="file" 
                                            accept=".txt" 
                                            onChange={(e) => {
                                              const file = e.target.files?.[0];
                                              if (!file) return;
                                              const reader = new FileReader();
                                              reader.onload = (event) => {
                                                const text = event.target?.result as string;
                                                if (text) {
                                                  setBulkSubText(text);
                                                }
                                              };
                                              reader.readAsText(file);
                                              e.target.value = "";
                                            }} 
                                            className="hidden" 
                                          />
                                        </label>
                                      </div>
                                      <textarea
                                        rows={4}
                                        placeholder="netflix.user1@gmail.com|passval1|session=a123|api_token1|Slot 1&#10;netflix.user2@gmail.com|passval2|session=b456|api_token2|Slot 2"
                                        value={bulkSubText}
                                        onChange={(e) => setBulkSubText(e.target.value)}
                                        className="w-full bg-white border border-slate-200 p-2 text-xs font-mono rounded focus:outline-none placeholder-slate-400"
                                      />
                                    </div>
                                    <div className="flex justify-end gap-1">
                                      <button
                                        type="button"
                                        onClick={() => handleBulkAddSubAccounts(app.id)}
                                        className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded text-[10px] cursor-pointer border-0 shadow-sm inline-flex items-center gap-1"
                                      >
                                        Nhập hàng loạt 🚀
                                      </button>
                                    </div>
                                  </div>
                                )}

                                {additionMode === 'export' && (
                                  <div className="space-y-3 animate-fadeIn text-left">
                                    <div className="bg-emerald-50/50 rounded p-2.5 text-[10px] text-emerald-800 border border-emerald-150 leading-relaxed font-sans">
                                      💡 <strong>Xuất danh sách tài khoản con:</strong> Dưới đây là toàn bộ tài khoản của dịch vụ này được định dạng theo cấu trúc gạch đứng (<code>|</code>) tương thích để nhập lại.
                                      <span className="block mt-1 font-mono text-[9px] text-slate-705 bg-white border p-1 rounded">
                                        Email|Mật khẩu|Cookie|API Token|Ghi chú
                                      </span>
                                    </div>
                                    
                                    {(() => {
                                      const list = getEffectiveAccounts(app);
                                      const formattedText = list.map(acc => {
                                        return [
                                          acc.emailOrUsername || "",
                                          acc.password || "",
                                          acc.cookie || "",
                                          acc.apiToken || "",
                                          acc.notes || ""
                                        ].join("|");
                                      }).join("\n");

                                      return (
                                        <div className="space-y-2">
                                          <textarea
                                            rows={5}
                                            readOnly
                                            value={formattedText || ""}
                                            className="w-full bg-slate-50 border border-slate-200 p-2 text-xs font-mono rounded focus:outline-none focus:ring-0 text-slate-700 select-all"
                                            placeholder="(Chưa có tài khoản con nào để xuất)"
                                            onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                                          />
                                          <div className="flex justify-end gap-2">
                                            <button
                                              type="button"
                                              disabled={list.length === 0}
                                              onClick={async () => {
                                                if (list.length === 0) return;
                                                try {
                                                  await navigator.clipboard.writeText(formattedText);
                                                  alert("Đã sao chép danh sách tài khoản con vào clipboard!");
                                                } catch (err) {
                                                  console.error(err);
                                                }
                                              }}
                                              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 font-bold rounded text-[10px] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                              📋 Sao chép clipboard
                                            </button>
                                            <button
                                              type="button"
                                              disabled={list.length === 0}
                                              onClick={() => {
                                                if (list.length === 0) return;
                                                const element = document.createElement("a");
                                                const file = new Blob([formattedText], {type: 'text/plain;charset=utf-8'});
                                                element.href = URL.createObjectURL(file);
                                                element.download = `sub_accounts_${app.appName.toLowerCase().replace(/\s+/g, '_')}.txt`;
                                                document.body.appendChild(element);
                                                element.click();
                                                document.body.removeChild(element);
                                              }}
                                              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded text-[10px] cursor-pointer border-0 shadow-sm inline-flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
                                            >
                                              📥 Tải file .TXT
                                            </button>
                                          </div>
                                        </div>
                                      );
                                    })()}
                                  </div>
                                )}
                              </div>

                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
}
