import React, { useState, useEffect } from "react";
import { api } from "../lib/api.js";
import { Transaction, User } from "../types.js";
import { 
  Users, 
  DollarSign, 
  TrendingUp, 
  Activity, 
  Trash2, 
  CheckCircle, 
  Clock, 
  ShieldAlert, 
  RefreshCw,
  RefreshCw as ResetIcon
} from "lucide-react";

interface SaaSStats {
  totalSubscribers: number;
  mrr: number;
  totalRevenue: number;
  growthData: { name: string; revenue: number; subscribers: number }[];
  transactions: Transaction[];
  users: User[];
}

interface SaaSAdminDashboardProps {
  onRefreshTriggered: () => void;
  appsCount: number;
}

export default function SaaSAdminDashboard({ onRefreshTriggered, appsCount }: SaaSAdminDashboardProps) {
  const [stats, setStats] = useState<SaaSStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);

  const fetchAdminStats = async () => {
    try {
      setLoading(true);
      const data = await api.get("/api/admin/revenue-stats");
      setStats(data);
    } catch (err) {
      console.error("Lỗi khi tải thông tin quản trị viên", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminStats();
  }, [appsCount]);

  const resetDatabase = async () => {
    if (!window.confirm("Bạn có chắc chắn muốn cài đặt lại toàn bộ cơ sở dữ liệu về dữ liệu thiết lập mẫu ban đầu? Tất cả bổ sung tùy biến sẽ được dọn sạch.")) return;
    try {
      setResetting(true);
      await api.post("/api/admin/reset-db");
      onRefreshTriggered();
      await fetchAdminStats();
      alert("Cơ sở dữ liệu đã được nạp lại mặc định thành công!");
    } catch (err) {
      console.error("Lỗi khi reset database", err);
    } finally {
      setResetting(false);
    }
  };

  if (loading && !stats) {
    return (
      <div className="flex justify-center items-center h-64">
        <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
        <span className="ml-3 text-gray-500 font-medium">Đang tải báo cáo doanh thu thời gian thực...</span>
      </div>
    );
  }

  // Draw clean vector SVG spline representation for the trends graph
  const renderSVGChart = () => {
    if (!stats || stats.growthData.length === 0) return null;
    const maxVal = Math.max(...stats.growthData.map(d => d.revenue), 1000);
    const height = 180;
    const width = 500;
    const padding = 35;
    
    // Calculate SVG coordinates
    const points = stats.growthData.map((d, i) => {
      const x = padding + (i / (stats.growthData.length - 1)) * (width - 2 * padding);
      const y = height - padding - (d.revenue / maxVal) * (height - 2 * padding);
      return { x, y, name: d.name, val: d.revenue };
    });

    const pathData = points.reduce((acc, p, i) => {
      return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
    }, "");

    return (
      <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4.5">
        <div className="flex items-center justify-between mb-3 px-1">
          <span className="text-sm font-bold text-white flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            Biểu Đồ Doanh Thu Lũy Kế
          </span>
          <span className="text-xs text-slate-400">Đơn vị: USD (Thống kê thời gian thực)</span>
        </div>
        <div className="relative w-full overflow-hidden">
          <svg className="w-full h-auto" viewBox={`0 0 ${width} ${height}`}>
            {/* Grid Lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
              const y = padding + ratio * (height - 2 * padding);
              const gridVal = maxVal * (1 - ratio);
              return (
                <g key={idx}>
                  <line 
                    x1={padding} 
                    y1={y} 
                    x2={width - padding} 
                    y2={y} 
                    stroke="#1e293b" 
                    strokeWidth="1" 
                    strokeDasharray="4 4" 
                  />
                  <text 
                    x={padding - 5} 
                    y={y + 3} 
                    fill="#64748b" 
                    fontSize="9px" 
                    textAnchor="end"
                    fontFamily="monospace"
                  >
                    ${Math.round(gridVal)}
                  </text>
                </g>
              );
            })}

            {/* Area under line */}
            {points.length > 0 && (
              <path
                d={`${pathData} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`}
                fill="url(#area-gradient)"
                opacity="0.15"
              />
            )}

            {/* Gradient definition */}
            <defs>
              <linearGradient id="area-gradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#d97706" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Spline Line */}
            <path
              d={pathData}
              fill="none"
              stroke="#d97706"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* Interactive Nodes */}
            {points.map((p, idx) => (
              <g key={idx} className="cursor-pointer group">
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="5"
                  fill="#1e293b"
                  stroke="#d97706"
                  strokeWidth="2.5"
                />
                <circle
                  cx={p.x}
                  cy={p.y}
                  r="9"
                  fill="#d97706"
                  opacity="0"
                  className="hover:opacity-20 transition-opacity duration-150"
                />
                <text
                  x={p.x}
                  y={height - padding + 15}
                  fill="#94a3b8"
                  fontSize="9px"
                  textAnchor="middle"
                  fontFamily="sans-serif"
                >
                  {p.name}
                </text>
                <text
                  x={p.x}
                  y={p.y - 10}
                  fill="#ffffff"
                  fontSize="9px"
                  fontWeight="bold"
                  textAnchor="middle"
                  className="opacity-0 group-hover:opacity-100 transition-opacity duration-150 bg-slate-900"
                >
                  ${p.val}
                </text>
              </g>
            ))}
          </svg>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* KPI Overviews */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Metric 1 */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4.5 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-widest">Doanh thu định kỳ tháng (MRR)</span>
            <div className="text-2.5xl font-extrabold text-amber-500">
              ${stats?.mrr.toFixed(2) || "0.00"}
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1">
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span>SaaS Monthly Recurring Revenue</span>
            </div>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/50">
            <DollarSign className="w-6 h-6 text-amber-500" />
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4.5 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-widest">Người dùng Premium/Elite</span>
            <div className="text-2.5xl font-extrabold text-white">
              {stats?.totalSubscribers || 0}
            </div>
            <div className="text-[11px] text-slate-400">
              Thứ hạng đăng ký trả tiền thành công
            </div>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/50">
            <Users className="w-6 h-6 text-blue-400" />
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4.5 flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400 uppercase tracking-widest">Tổng Thu Lũy Kế</span>
            <div className="text-2.5xl font-extrabold text-white">
              ${stats?.totalRevenue.toFixed(2) || "0.00"}
            </div>
            <div className="text-[11px] text-slate-400 flex items-center gap-1 text-emerald-400">
              <span>+14.2% so với tháng trước</span>
            </div>
          </div>
          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/50">
            <TrendingUp className="w-6 h-6 text-emerald-400" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        
        {/* Trend Spline Chart */}
        <div className="lg:col-span-3 space-y-3">
          {renderSVGChart()}

          {/* SaaS Users Subscribed Register */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4.5 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-400" />
              Sổ Danh Sách Khách Hàng Nền Tảng
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase pb-2">
                    <th className="py-2.5">Họ & Tên / Email</th>
                    <th className="py-2.5">Gói Đăng Ký</th>
                    <th className="py-2.5">Chu kỳ</th>
                    <th className="py-2.5">Khu vực Trạng Thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/40">
                  {stats?.users.map((user_u) => (
                    <tr key={user_u.id} className="hover:bg-slate-800/10">
                      <td className="py-2.5 pr-2">
                        <div className="flex flex-col">
                          <span className="font-semibold text-white">{user_u.name}</span>
                          <span className="text-[10px] text-slate-400">{user_u.email}</span>
                        </div>
                      </td>
                      <td className="py-2.5 pr-2">
                        <span className={`px-2 py-0.5 rounded font-mono font-bold ${
                          user_u.platformPlan === "Enterprise" ? "bg-purple-950 text-purple-400 border border-purple-900/30" :
                          user_u.platformPlan === "Premium" ? "bg-amber-950 text-amber-400 border border-amber-900/40" :
                          user_u.platformPlan === "Basic" ? "bg-blue-950 text-blue-400 border border-blue-900/40" :
                          "bg-slate-800 text-slate-300"
                        }`}>
                          {user_u.platformPlan}
                        </span>
                      </td>
                      <td className="py-2.5 pr-2 text-slate-300 font-medium capitalize">
                        {user_u.planInterval}
                      </td>
                      <td className="py-2.5">
                        <span className={`px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                          user_u.planStatus === 'active' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                        }`}>
                          {user_u.planStatus === 'active' ? "Active" : "Unpaid"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Billing transactions logs */}
        <div className="lg:col-span-2 space-y-4">
          
          <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4.5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-emerald-400 animate-pulse" />
                Lịch Sử Hóa Đơn Khách Hàng (Stripe Pay)
              </h3>
            </div>

            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {stats?.transactions && stats.transactions.length > 0 ? (
                stats.transactions.map((tx) => (
                  <div key={tx.id} className="bg-slate-950/40 border border-slate-850 rounded-lg p-3 space-y-1.5 text-xs hover:border-slate-800 transition duration-150">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white">{tx.userName}</span>
                      <span className="font-mono font-bold text-emerald-400 text-sm">${tx.amount}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>{tx.planName} ({tx.interval})</span>
                      <span>{new Date(tx.createdAt).toLocaleDateString()}</span>
                    </div>
                    <div className="flex items-center gap-1.5 pt-1.5 border-t border-slate-800/40 text-[10px] text-slate-400 justify-between">
                      <span className="font-mono truncate max-w-[150px]">ID: {tx.stripePaymentId}</span>
                      <span className="text-emerald-500 bg-emerald-950 px-1 rounded font-semibold flex items-center gap-0.5">
                        <CheckCircle className="w-3 h-3" /> Thành công
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12 text-slate-500">
                  Chưa có giao dịch hóa đơn phát sinh.
                </div>
              )}
            </div>
          </div>

          {/* Reinitialize DB Box */}
          <div className="bg-slate-900/40 border border-red-900/20 rounded-xl p-4 text-center space-y-2.5">
            <h4 className="text-xs font-bold text-red-400 flex items-center justify-center gap-1.5">
              <ShieldAlert className="w-4 h-4 text-amber-500" /> Khu Vực Thiết Lập Lại
            </h4>
            <p className="text-[11px] text-slate-400">
              Muốn dọn dẹp các tài khoản rác đã đăng ký để kiểm duyệt tính hoàn thiện một cách nguyên bản? Chạy nạp lại dữ liệu khởi động gốc:
            </p>
            <button
              disabled={resetting}
              onClick={resetDatabase}
              className="w-full py-1.5 bg-red-950/40 hover:bg-red-900 border border-red-900/40 hover:border-red-900 text-red-200 text-xs font-medium rounded-lg transition active:scale-95 flex items-center justify-center gap-1"
            >
              <ResetIcon className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
              {resetting ? "Đang thiết lập lại..." : "Reset Dữ Liệu Khởi Động"}
            </button>
          </div>

        </div>

      </div>

    </div>
  );
}
