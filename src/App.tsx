import React, { useState, useEffect } from "react";
import { User, AppAccount, NotificationLog } from "./types.js";
import { api, getStoredToken, setStoredToken, clearStoredToken } from "./lib/api.js";
import ExpenseDashboard from "./components/ExpenseDashboard.js";
import AccountsList from "./components/AccountsList.js";
import SaaSAdminDashboard from "./components/SaaSAdminDashboard.js";
import SaaSPricing from "./components/SaaSPricing.js";
import SalesConsole from "./components/SalesConsole.js";
import BackupRegistry from "./components/BackupRegistry.js";
import { 
  DollarSign, 
  Layers, 
  Users, 
  Bell, 
  ShieldCheck, 
  User as UserIcon, 
  LogOut, 
  Key, 
  Plus, 
  Activity, 
  Calendar,
  Sparkles,
  RefreshCw,
  Mail,
  Home,
  CheckCircle2,
  Sliders,
  Sparkle,
  ShoppingBag,
  Trash2
} from "lucide-react";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [apps, setApps] = useState<AppAccount[]>([]);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [activeTab, setActiveTab] = useState<'expenses' | 'accounts' | 'admin' | 'pricing' | 'sales' | 'backup'>('expenses');
  
  // Auth state
  const [authEmail, setAuthEmail] = useState("");
  const [authError, setAuthError] = useState("");
  
  const [loading, setLoading] = useState(true);
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [selectedAppIdForSales, setSelectedAppIdForSales] = useState<string | null>(null);

  // Parse Stripe redirect query variables
  const handleStripeReturnAndLoad = async () => {
    try {
      setLoading(true);
      
      const searchParams = new URLSearchParams(window.location.search);
      const paymentStatus = searchParams.get("payment_status");
      const plan = searchParams.get("plan");
      const interval = searchParams.get("interval");
      const amount = searchParams.get("amount");

      // Validate session me first
      const authData = await api.get("/api/auth/me");
      setUser(authData.user);

      if (paymentStatus === "success" && plan && interval && amount) {
        // We returned from a successful Stripe checkout session! Upgrade user
        const simTxId = searchParams.get("simulated") === "true" 
          ? "cs_sim_checkout_" + Math.random().toString(36).substr(2, 9)
          : "cs_stripe_real_" + Math.random().toString(36).substr(2, 9);

        const res = await api.post("/api/stripe/complete-payment", {
          planName: plan,
          interval,
          amount,
          transactionId: simTxId
        });

        if (res.success && res.user) {
          setUser(res.user);
          // Clean parameters from URL address bar
          const cleanUrl = window.location.protocol + "//" + window.location.host + window.location.pathname;
          window.history.replaceState({ path: cleanUrl }, '', cleanUrl);

          setTimeout(() => {
            alert(`Nâng cấp tài khoản lên gói ${plan} (${interval}) thành công qua Stripe!`);
          }, 300);
        }
      }

      // Fetch supplementary metrics
      const appsData = await api.get("/api/apps");
      setApps(appsData);

      const notifsData = await api.get("/api/notifications");
      setNotifications(notifsData);

    } catch (err) {
      console.error("Lỗi khi tải dữ liệu khởi động: ", err);
      // Clear token if invalid session
      clearStoredToken();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    handleStripeReturnAndLoad();
  }, [refreshTrigger]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail) return;

    try {
      setLoading(true);
      setAuthError("");
      const res = await api.post("/api/auth/login", { email: authEmail });
      setStoredToken(res.token);
      setUser(res.user);
      
      // trigger secondary downloads
      setRefreshTrigger(prev => prev + 1);
    } catch (err: any) {
      setAuthError(err.message || "Đăng nhập thất bại");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemoUser = async (email: string) => {
    try {
      setLoading(true);
      setAuthError("");
      const res = await api.post("/api/auth/login", { email });
      setStoredToken(res.token);
      setUser(res.user);
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    clearStoredToken();
    setUser(null);
    setApps([]);
    setNotifications([]);
    setActiveTab("expenses");
  };

  // App account mutations
  const handleAddApp = async (newApp: Omit<AppAccount, "id" | "userId" | "createdAt">) => {
    try {
      await api.post("/api/apps", newApp);
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.error("Không thể đăng ký dịch vụ", err);
    }
  };

  const handleUpdateApp = async (id: string, updates: Partial<AppAccount>) => {
    try {
      await api.put(`/api/apps/${id}`, updates);
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.error("Không thể sửa tài khoản", err);
    }
  };

  const handleDeleteApp = async (id: string) => {
    try {
      await api.delete(`/api/apps/${id}`);
      setRefreshTrigger(prev => prev + 1);
    } catch (err) {
      console.error("Không thể xóa tài khoản", err);
    }
  };

  const handleNotificationsReadAll = async () => {
    try {
      await api.post("/api/notifications/read-all");
      const updated = await api.get("/api/notifications");
      setNotifications(updated);
    } catch (err) {
      console.error(err);
    }
  };

  if (loading && !user) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center text-slate-200">
        <RefreshCw className="w-10 h-10 text-indigo-500 animate-spin" />
        <span className="mt-4 text-xs font-semibold tracking-widest text-slate-400 capitalize">Đang khởi động hệ thống hóa đơn...</span>
      </div>
    );
  }

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased selection:bg-blue-600 selection:text-white">
      
      {/* Sign-In Gateway if no session found */}
      {!user ? (
        <div className="min-h-screen flex items-center justify-center p-4 bg-slate-100">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-lg shadow-sm p-6 space-y-5 relative">
            <div className="absolute top-0 left-0 right-0 h-1 bg-blue-600 rounded-t-lg" />
            
            <div className="space-y-1 text-center">
              <div className="inline-flex py-1 px-2.5 rounded bg-blue-50 border border-blue-100 text-blue-700 text-[10px] font-bold gap-1 mb-1 items-center uppercase tracking-wider">
                <Sparkle className="w-3.5 h-3.5 text-blue-600" /> Billing Engine Core v1.0
              </div>
              <h1 id="brand-header" className="text-xl font-bold text-slate-900 tracking-tight">SaaS Subscription Hub</h1>
              <p className="text-xs text-slate-500">
                Hệ thống quản lý tài khoản đăng ký người dùng con, liên kết chu kỳ gia hạn tự động và thanh toán bảo mật Stripe.
              </p>
            </div>

            <form onSubmit={handleLogin} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest block">Địa chỉ Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    required
                    type="email"
                    placeholder="name@example.com"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    className="w-full bg-white border border-slate-300 text-slate-900 pl-9 pr-4 py-1.5 rounded text-xs focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 h-9"
                  />
                </div>
                {authError && <p className="text-xs text-red-500">{authError}</p>}
              </div>

              <button
                type="submit"
                className="w-full py-2 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-semibold transition flex items-center justify-center gap-1.5 active:scale-95 shadow-sm cursor-pointer"
              >
                <Key className="w-3.5 h-3.5" /> Đăng nhập hệ thống
              </button>
            </form>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-slate-200"></div>
              <span className="flex-shrink mx-3 text-[9px] text-slate-400 font-bold uppercase tracking-widest">Trải nghiệm tiện ích mẫu</span>
              <div className="flex-grow border-t border-slate-200"></div>
            </div>

            {/* Quick-play pre-registered account profiles to bypass setup friction */}
            <div className="grid grid-cols-2 gap-3 pt-0.5">
              <button
                onClick={() => handleQuickDemoUser("demo@example.com")}
                className="py-1.5 px-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded text-left transition cursor-pointer"
              >
                <div className="text-[9px] uppercase font-bold text-slate-500">User Account</div>
                <div className="text-xs font-bold text-slate-900 truncate">Nguyễn Văn Demo</div>
                <div className="text-[9px] text-blue-600 mt-0.5 truncate font-medium">Gói Premium (15 App)</div>
              </button>

              <button
                onClick={() => handleQuickDemoUser("tranxuanbangnd99@gmail.com")}
                className="py-1.5 px-2.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded text-left transition cursor-pointer"
              >
                <div className="text-[9px] uppercase font-bold text-amber-600">SaaS Admin</div>
                <div className="text-xs font-bold text-slate-900 truncate">Trần Xuân Bằng</div>
                <div className="text-[9px] text-emerald-600 mt-0.5 truncate font-medium">SaaS Operator Control</div>
              </button>
            </div>

            <div className="bg-slate-50 p-3 border border-slate-200 rounded text-[11px] text-slate-600 leading-relaxed">
              💡 <strong>Lưu ý kiểm thử:</strong> Nhập email bất kỳ, hệ thống sẽ tự sinh tài khoản mới với cơ sở dữ liệu lưu trực tiếp vào đĩa. Nhập email của nhà phát triển <strong>tranxuanbangnd99@gmail.com</strong> để kích hoạt giao diện Quản trị viên SaaS của người quản trị doanh thu.
            </div>

          </div>
        </div>
      ) : (
        /* Normal Layout workspace if authenticated */
        <div className="flex flex-col min-h-screen">
          
          {/* Main Top Navbar Navigation Header */}
          <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
            <div className="w-full max-w-7xl mx-auto px-4.5 h-14 flex items-center justify-between">
              
              {/* Brand Logo Header */}
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded bg-blue-600 flex items-center justify-center shadow-sm">
                  <Activity className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h1 className="text-xs font-bold text-slate-900 tracking-tight leading-none">SaaS Subscription Hub</h1>
                  <span className="text-[9px] text-slate-500 font-semibold tracking-widest uppercase">Admin & Billing Controls</span>
                </div>
              </div>

              {/* Central Navigation Tabs Bar */}
              <nav className="hidden md:flex items-center gap-1">
                <button
                  onClick={() => setActiveTab('expenses')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer border-0 transition ${
                    activeTab === 'expenses' ? 'bg-slate-100 text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Home className="w-3.5 h-3.5 text-slate-500" />
                  Bảng Chi Phí
                </button>
                <button
                  onClick={() => setActiveTab('accounts')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer border-0 transition ${
                    activeTab === 'accounts' ? 'bg-slate-100 text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 text-slate-500" />
                  Danh Sách Ứng Dụng ({apps.length})
                </button>
                <button
                  onClick={() => setActiveTab('sales')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer border-0 transition ${
                    activeTab === 'sales' ? 'bg-blue-50 text-blue-700 border-0 font-bold shadow-xs' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-blue-600 animate-pulse" />
                  Kinh Doanh Cửa Hàng
                </button>

                <button
                  onClick={() => setActiveTab('backup')}
                  className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer border-0 transition ${
                    activeTab === 'backup' ? 'bg-red-50 text-red-700 font-bold' : 'text-slate-500 hover:text-red-600 hover:bg-red-50/50'
                  }`}
                >
                  <Trash2 className="w-3.5 h-3.5 text-red-500" />
                  Bản Sao Lưu
                </button>

                {/* Show Admin Dashboard tab ONLY if user has 'admin' privilege! */}
                {user.role === "admin" && (
                  <button
                    onClick={() => setActiveTab('admin')}
                    className={`px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5 cursor-pointer border transition ${
                      activeTab === 'admin' 
                        ? 'bg-amber-50 text-amber-800 border-amber-200 font-bold' 
                        : 'text-amber-750 hover:text-amber-850 hover:bg-amber-50/50 border-transparent'
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    Báo cáo Doanh Thu (Admin)
                  </button>
                )}
              </nav>

              {/* Utility user details controls */}
              <div className="flex items-center gap-2">
                
                {/* Simulated notifications alerts bell count indicator */}
                <div className="relative">
                  <button
                    onClick={() => setNotifDrawerOpen(!notifDrawerOpen)}
                    className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 hover:text-slate-900 rounded cursor-pointer relative"
                    title="Hộp thư thông báo"
                  >
                    <Bell className="w-3.5 h-3.5" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 rounded-full bg-red-500 text-[8px] font-extrabold w-3.5 h-3.5 flex items-center justify-center text-white scale-90 animate-pulse">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {/* Dropdown notifications list drawer */}
                  {notifDrawerOpen && (
                    <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded shadow-lg overflow-hidden z-50 animate-fadeIn">
                      <div className="bg-slate-50 p-2.5 flex items-center justify-between border-b border-slate-200">
                        <span className="text-xs font-bold text-slate-900">Tin báo hệ thống ({unreadCount})</span>
                        {unreadCount > 0 && (
                          <button 
                            onClick={handleNotificationsReadAll}
                            className="text-[10px] text-blue-600 hover:text-blue-750 bg-transparent font-bold border-0 cursor-pointer"
                          >
                            Đọc tất cả
                          </button>
                        )}
                      </div>
                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                        {notifications.length > 0 ? (
                           notifications.map((notif) => (
                            <div 
                              key={notif.id} 
                              className={`p-3 space-y-1 hover:bg-slate-50 transition cursor-pointer ${
                                !notif.read ? "bg-blue-50/30" : ""
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1 text-[10px]">
                                <span className="font-bold text-blue-600">#{notif.appName}</span>
                                <span className="text-slate-400 font-mono scale-90">{new Date(notif.sentAt).toLocaleTimeString()}</span>
                              </div>
                              <p className={`text-xs text-slate-900 font-semibold ${!notif.read ? 'font-bold text-blue-900' : ''}`}>
                                {notif.title}
                              </p>
                              <p className="text-[10px] text-slate-500 leading-relaxed">
                                {notif.message}
                              </p>
                            </div>
                          ))
                        ) : (
                          <div className="py-8 text-center text-xs text-slate-400">
                            Chưa có thông báo nào được ghi nhận.
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Profile Widget Badge */}
                <div className="flex items-center gap-2 px-2 h-8.5 bg-slate-50 rounded border border-slate-200 text-slate-700">
                  <UserIcon className="w-3.5 h-3.5 text-blue-600" />
                  <div className="hidden sm:block text-left text-[11px] leading-tight">
                    <p className="font-bold text-slate-900 truncate max-w-[120px]">{user.name}</p>
                    <span className="text-[9px] text-amber-700 font-semibold flex items-center gap-0.5">
                      VIP: {user.platformPlan}
                    </span>
                  </div>
                  
                  <button 
                    onClick={handleLogout}
                    className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-900 rounded bg-transparent border-0 cursor-pointer"
                    title="Đăng xuất"
                  >
                    <LogOut className="w-3 h-3" />
                  </button>
                </div>

              </div>
            </div>
          </header>

          {/* Quick Tab control navigation bar for responsive sizes */}
          <div className="md:hidden bg-white border-b border-slate-200 px-4 py-1.5 flex items-center justify-around gap-1 overflow-x-auto">
            <button
              onClick={() => setActiveTab('expenses')}
              className={`p-1.5 rounded text-xs font-semibold border-0 cursor-pointer shrink-0 ${activeTab === 'expenses' ? 'bg-slate-100 text-slate-950 font-bold' : 'text-slate-500'}`}
            >
              Phân tích
            </button>
            <button
              onClick={() => setActiveTab('accounts')}
              className={`p-1.5 rounded text-xs font-semibold border-0 cursor-pointer shrink-0 ${activeTab === 'accounts' ? 'bg-slate-100 text-slate-950 font-bold' : 'text-slate-500'}`}
            >
              Liên kết ({apps.length})
            </button>
            <button
              onClick={() => setActiveTab('sales')}
              className={`p-1.5 rounded text-xs font-semibold border-0 cursor-pointer shrink-0 ${activeTab === 'sales' ? 'bg-blue-100 text-blue-900 font-bold' : 'text-slate-500'}`}
            >
              Cửa Hàng
            </button>

            {user.role === "admin" && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`p-1.5 rounded text-xs font-semibold border-0 cursor-pointer shrink-0 ${activeTab === 'admin' ? 'bg-amber-100 text-amber-900 font-bold' : 'text-slate-600'}`}
              >
                Quản trị
              </button>
            )}
          </div>

          {/* Main workspace Container Layout */}
          <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-5 font-sans">
            
            {activeTab === 'expenses' && (
              <ExpenseDashboard 
                notifications={notifications} 
                setNotifications={setNotifications} 
                appsCount={apps.length} 
                onRefreshTriggered={() => setRefreshTrigger(prev => prev + 1)} 
              />
            )}

            {activeTab === 'accounts' && (
              <AccountsList 
                apps={apps} 
                onAdd={handleAddApp} 
                onUpdate={handleUpdateApp} 
                onDelete={handleDeleteApp} 
                onNavigateToSales={(appId) => {
                  setSelectedAppIdForSales(appId);
                  setActiveTab('sales');
                }}
              />
            )}

            {activeTab === 'sales' && (
              <SalesConsole 
                apps={apps} 
                onUpdate={handleUpdateApp} 
                selectedAppIdForSales={selectedAppIdForSales}
                clearSelectedAppIdForSales={() => setSelectedAppIdForSales(null)}
              />
            )}



            {activeTab === 'backup' && (
              <BackupRegistry 
                onRefreshApps={() => setRefreshTrigger(prev => prev + 1)} 
              />
            )}

            {activeTab === 'admin' && user.role === "admin" && (
              <SaaSAdminDashboard 
                appsCount={apps.length} 
                onRefreshTriggered={() => setRefreshTrigger(prev => prev + 1)} 
              />
            )}

          </main>

          {/* Humble descriptive corporate footer */}
          <footer className="bg-white border-t border-slate-200 py-4 mt-8">
            <div className="w-full max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[10px] text-slate-400 font-medium">
              <p>© 2026 SaaS Subscription Hub. Hệ thống hóa đơn và cảnh báo gia hạn tự động.</p>
              <div className="flex items-center gap-4">
                <span>Stripe Sandbox Certified</span>
                <span>Express Server Persistence Mode</span>
              </div>
            </div>
          </footer>

        </div>
      )}

    </div>
  );
}
