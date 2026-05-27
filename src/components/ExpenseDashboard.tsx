import React, { useState, useEffect } from "react";
import { api } from "../lib/api.js";
import { AppAccount, NotificationLog } from "../types.js";
import { 
  DollarSign, 
  Calendar, 
  Activity, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  RefreshCw, 
  Info,
  Layers,
  ChevronRight,
  TrendingDown
} from "lucide-react";

interface ExpenseStats {
  totalMonthlyExpenses: number;
  activeAccountsCount: number;
  upcomingPaymentsCount: number;
  categoryBreakdown: { name: string; value: number }[];
  timeline: {
    appName: string;
    cost: number;
    nextBillingDate: string;
    daysRemaining: number;
  }[];
}

interface ExpenseDashboardProps {
  onRefreshTriggered: () => void;
  appsCount: number;
  notifications: NotificationLog[];
  setNotifications: React.Dispatch<React.SetStateAction<NotificationLog[]>>;
}

export default function ExpenseDashboard({ onRefreshTriggered, appsCount, notifications, setNotifications }: ExpenseDashboardProps) {
  const [stats, setStats] = useState<ExpenseStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [simMessage, setSimMessage] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const data = await api.get("/api/user/expense-stats");
      setStats(data);
    } catch (err) {
      console.error("Lỗi khi tải thống kê chi phí", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [appsCount]);

  const runRenewalCheckSim = async () => {
    try {
      setSimulating(true);
      setSimMessage(null);
      const res = await api.post("/api/notifications/simulate-renewal-check");
      
      // reload notifications in the parent list
      const updatedNotifs = await api.get("/api/notifications");
      setNotifications(updatedNotifs);
      
      if (res.triggeredCount > 0) {
        setSimMessage(`Đã quét xong! Phát hiện và gửi ${res.triggeredCount} thông báo nhắc nhở gia hạn trước ngày thanh toán (thời hạn ≤ 3 ngày).`);
      } else {
        setSimMessage("Đã quét xong! Không có dịch vụ nào sắp cụ thể hóa ngày gia hạn trong vòng 3 ngày tới mà chưa được gửi nhắc nhở.");
      }
      onRefreshTriggered();
      fetchStats();
    } catch (e: any) {
      setSimMessage(`Lỗi giả lập gửi thông báo: ${e.message}`);
    } finally {
      setSimulating(false);
    }
  };

  const runAutoRenewSim = async () => {
    try {
      setSimulating(true);
      setSimMessage(null);
      const res = await api.post("/api/notifications/simulate-auto-renew");
      
      // Update notifications & triggers
      const updatedNotifs = await api.get("/api/notifications");
      setNotifications(updatedNotifs);

      setSimMessage(res.message);
      onRefreshTriggered();
      fetchStats();
    } catch (e: any) {
      setSimMessage(`Lỗi giả lập gia hạn tự động: ${e.message}`);
    } finally {
      setSimulating(false);
    }
  };

  if (loading && !stats) {
    return (
      <div className="flex justify-center items-center h-64">
        <RefreshCw className="w-8 h-8 text-blue-500 animate-spin" />
        <span className="ml-3 text-gray-500 font-medium">Đang tính toán phân tích chi phí...</span>
      </div>
    );
  }

  // Soft palette colors corresponding to category types
  const categoryColors: Record<string, string> = {
    "Entertainment": "#f43f5e", // Rose
    "Productivity": "#3b82f6", // Blue
    "Development": "#10b981", // Emerald
    "Utilities": "#f59e0b", // Amber
    "SaaS": "#8b5cf6", // Purple
    "Other": "#6b7280" // Gray
  };

  const totalSum = stats?.totalMonthlyExpenses || 0;

  // Render Category distribution in custom SVG ring!
  const renderSVGRing = () => {
    if (!stats || stats.categoryBreakdown.length === 0) {
      return (
        <div className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded border border-dashed border-slate-205">
          <Layers className="w-8 h-8 text-slate-300 mb-1.5" />
          <p className="text-xs text-slate-400">Chưa có thông tin danh mục chi phí</p>
        </div>
      );
    }

    let accumulatedAngle = 0;
    const radius = 55;
    const strokeWidth = 14;
    const center = 75;
    const circumference = 2 * Math.PI * radius;

    return (
      <div className="flex flex-col sm:flex-row items-center gap-4 justify-around p-3.5 bg-white rounded border border-slate-200">
        <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
          <svg width="130" height="130" viewBox="0 0 150 150" className="transform -rotate-90">
            {/* Background ring */}
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="transparent"
              stroke="#f1f5f9"
              strokeWidth={strokeWidth}
            />
            {/* Dynamic segments */}
            {stats.categoryBreakdown.map((item, idx) => {
              const ratio = item.value / totalSum;
              const strokeLength = ratio * circumference;
              const strokeOffset = circumference - strokeLength;
              const strokeDashArray = `${strokeLength} ${circumference}`;
              const strokeDashOffset = -accumulatedAngle;
              
              accumulatedAngle += strokeLength;

              return (
                <circle
                  key={idx}
                  cx={center}
                  cy={center}
                  r={radius}
                  fill="transparent"
                  stroke={categoryColors[item.name] || "#3b82f6"}
                  strokeWidth={strokeWidth}
                  strokeDasharray={strokeDashArray}
                  strokeDashoffset={strokeDashOffset}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Hàng Tháng</span>
            <span className="text-lg font-bold text-slate-900">${totalSum.toFixed(2)}</span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5 w-full">
          <span className="text-[10px] text-slate-400 font-bold tracking-wider uppercase mb-1">Cơ Cấu Chi Phí</span>
          {stats.categoryBreakdown.map((item, idx) => {
            const percentage = (item.value / totalSum) * 100;
            return (
              <div key={idx} className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5">
                  <span 
                    className="w-2.5 h-2.5 rounded-full" 
                    style={{ backgroundColor: categoryColors[item.name] }}
                  />
                  <span className="font-medium text-slate-700">{item.name}</span>
                </div>
                <div className="text-right flex items-center gap-1.5 font-mono">
                  <span className="text-slate-600 font-semibold">${item.value.toFixed(1)}</span>
                  <span className="text-[9px] font-bold text-slate-500 bg-slate-100 px-1 rounded">
                    {percentage.toFixed(0)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4 animate-fadeIn">
      
      {/* Simulation Toolbox Card */}
      <div className="bg-white border border-slate-200 rounded p-4 shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-[0.03]">
          <Activity className="w-24 h-24 text-slate-900" />
        </div>
        <div className="relative z-10 space-y-3.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h2 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                <span className="flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                Giả Lập Chu Kỳ Thanh Toán & Nhắc Lịch Khách Hàng
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                Kích hoạt hệ thống hậu đài để chạy quá trình tự động cập nhật chu kỳ hóa đơn và gửi thông báo kiểm duyệt.
              </p>
            </div>
            
            <div className="flex items-center gap-1.5 flex-wrap shrink-0">
              <button
                disabled={simulating}
                onClick={runRenewalCheckSim}
                className="px-3 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded text-[11px] font-bold flex items-center gap-1 transition active:scale-95 disabled:opacity-50 cursor-pointer border-0"
              >
                <Activity className="w-3.5 h-3.5" />
                Quét & Gửi Phản Hồi Nhắc Nhở
              </button>
              
              <button
                disabled={simulating}
                onClick={runAutoRenewSim}
                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold flex items-center gap-1 transition active:scale-95 disabled:opacity-50 cursor-pointer border-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${simulating ? 'animate-spin' : ''}`} />
                Gia Hạn Tự Động (Cron)
              </button>
            </div>
          </div>

          {/* Quick Informational note */}
          {simMessage ? (
            <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded p-2.5 text-xs flex items-start gap-2.5 animate-fadeIn font-medium">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>{simMessage}</div>
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 text-slate-600 rounded p-2.5 text-[11px] flex items-start gap-2 leading-relaxed">
              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
              <span>
                <strong>Hướng dẫn:</strong> Bấm nút <strong>&ldquo;Quét &amp; Gửi Phản Hồi Nhắc Nhở&rdquo;</strong> để kích hoạt thông báo cho các khoản chi phí sẽ đến hạn trong vòng 3 ngày tới. Bấm <strong>&ldquo;Gia Hạn Tự Động (Cron)&rdquo;</strong> để chạy tác vụ mô phỏng gia hạn tài khoản đã quá hạn thanh toán.
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Main KPI metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Metric 1 */}
        <div className="bg-white border border-slate-200 rounded p-3.5 flex items-center justify-between shadow-sm">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Tổng Chi Phí Hàng Tháng</span>
            <div className="text-xl font-bold text-slate-900 font-mono">
              ${stats?.totalMonthlyExpenses.toFixed(2) || "0.00"}
            </div>
            <div className="text-[10px] text-slate-500 font-medium flex items-center gap-1">
              <TrendingDown className="w-3 h-3 text-emerald-600" />
              <span>Quy đổi chi phí về giá trị tháng</span>
            </div>
          </div>
          <div className="p-2 bg-slate-50 rounded border border-slate-100">
            <DollarSign className="w-5 h-5 text-slate-700" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white border border-slate-200 rounded p-3.5 flex items-center justify-between shadow-sm">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Tài Khoản Liên Kết</span>
            <div className="text-xl font-bold text-slate-900 font-mono">
              {stats?.activeAccountsCount || 0}
            </div>
            <div className="text-[10px] text-slate-500 font-medium">
              Các gói dịch vụ số hỗ trợ quản lý
            </div>
          </div>
          <div className="p-2 bg-slate-50 rounded border border-slate-100">
            <Layers className="w-5 h-5 text-slate-700" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white border border-slate-200 rounded p-3.5 flex items-center justify-between shadow-sm">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Gia Hạn Gần Đây</span>
            <div className="text-xl font-bold text-slate-900 font-mono flex items-center gap-1.5">
              {stats?.upcomingPaymentsCount || 0}
              {stats && stats.upcomingPaymentsCount > 0 && (
                <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
              )}
            </div>
            <div className="text-[10px] text-slate-500 font-medium">
              Dịch vụ gia hạn trong vòng 7 ngày tới
            </div>
          </div>
          <div className="p-2 bg-slate-50 rounded border border-slate-100">
            <Calendar className="w-5 h-5 text-slate-700" />
          </div>
        </div>
      </div>

      {/* Breakdown SVG chart and upcoming reminder timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Ring Chart Breakdown Column */}
        <div className="lg:col-span-2 space-y-2">
          <div className="flex items-center justify-between px-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Phân Bổ Định Kỳ</span>
          </div>
          {renderSVGRing()}
        </div>

        {/* Billing Timeline Column */}
        <div className="lg:col-span-3 space-y-2">
          <div className="flex items-center justify-between px-1.5">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Lộ Trình Kỳ Thanh Toán</span>
            <span className="text-[10px] text-slate-450 font-medium">Sắp xếp theo hạn gần nhất</span>
          </div>
          
          <div className="bg-white rounded border border-slate-200 p-4 space-y-3.5 max-h-[350px] overflow-y-auto shadow-sm">
            {stats?.timeline && stats.timeline.length > 0 ? (
              <div className="relative border-l border-slate-200 pl-4 ml-1 space-y-4 py-0.5">
                {stats.timeline.map((item, idx) => {
                  const daysLeft = item.daysRemaining;
                  const isNear = daysLeft >= 0 && daysLeft <= 3;
                  const isPost = daysLeft < 0;

                  return (
                    <div key={idx} className="relative text-xs">
                      {/* Timeline Dot Indicator */}
                      <span className={`absolute -left-[23px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-white ${
                        isPost ? 'bg-red-500' : isNear ? 'bg-amber-500 animate-pulse' : 'bg-slate-400'
                      }`} />

                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5">
                          <h4 className="font-semibold text-slate-900 flex items-center gap-1.5">
                            {item.appName}
                            <span className="text-[11px] font-normal text-slate-500">(${item.cost})</span>
                          </h4>
                          <p className="text-[10px] text-slate-500 flex items-center gap-1 font-mono">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>Kỳ hạn tiếp theo: {new Date(item.nextBillingDate).toLocaleDateString()}</span>
                          </p>
                        </div>

                        <div>
                          {isPost ? (
                            <span className="text-[9px] font-bold bg-red-50 text-red-700 px-2 py-0.5 rounded border border-red-200">
                              Quá hạn
                            </span>
                          ) : isNear ? (
                            <span className="text-[9px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded border border-amber-200 flex items-center gap-0.5">
                              <AlertTriangle className="w-3 h-3 text-amber-600" />
                              Còn 3 ngày
                            </span>
                          ) : (
                            <span className="text-[9px] font-bold bg-slate-50 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                              Đang hoạt động
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <Calendar className="w-8 h-8 text-slate-300 mb-1.5" />
                <p className="text-xs font-semibold text-slate-700">Không có hóa đơn đăng ký nào được lên lịch</p>
                <p className="text-[10px] text-slate-400 mt-0.5">Lập danh sách tài khoản để kích hoạt lịch biểu.</p>
              </div>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
