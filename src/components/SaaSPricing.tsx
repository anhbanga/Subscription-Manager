import React, { useState } from "react";
import { User, PLATFORM_PLANS, PlanDetails } from "../types.js";
import { api } from "../lib/api.js";
import { 
  Check, 
  Sparkles, 
  ShieldCheck, 
  HelpCircle, 
  TrendingUp, 
  CreditCard, 
  ArrowRight, 
  Info, 
  ExternalLink, 
  DollarSign,
  X
} from "lucide-react";

interface SaaSPricingProps {
  user: User | null;
  onPlanUpgraded: (updatedUser: User) => void;
}

export default function SaaSPricing({ user, onPlanUpgraded }: SaaSPricingProps) {
  const [interval, setInterval] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  // Sandbox simulation overlay
  const [showSandboxModal, setShowSandboxModal] = useState(false);
  const [sandboxPlan, setSandboxPlan] = useState<PlanDetails | null>(null);
  const [cardName, setCardName] = useState("");
  const [cardNumber, setCardNumber] = useState("4242 4242 4242 4242");
  const [cardExpiry, setCardExpiry] = useState("12/28");
  const [cardCvc, setCardCvc] = useState("424");
  const [submittingSandbox, setSubmittingSandbox] = useState(false);

  const handleSubscribe = async (plan: PlanDetails) => {
    let amount = plan.priceMonthly;
    if (interval === 'quarterly') amount = plan.priceQuarterly;
    if (interval === 'yearly') amount = plan.priceYearly;

    if (plan.name === 'Basic') {
      try {
        setLoadingPlan('Basic');
        const simTxId = "free_basic_activation_" + Math.random().toString(36).substr(2, 9);
        const res = await api.post("/api/stripe/complete-payment", {
          planName: 'Basic',
          interval,
          amount: 0,
          transactionId: simTxId
        });
        if (res.success && res.user) {
          onPlanUpgraded(res.user);
          alert(`🎉 Kích hoạt gói dịch vụ Basic thành công hoàn toàn MIỄN PHÍ!`);
        }
      } catch (err) {
        console.error("Lỗi khi đăng ký gói Basic miễn phí", err);
      } finally {
        setLoadingPlan(null);
      }
      return;
    }

    try {
      setLoadingPlan(plan.name);
      
      const session = await api.post("/api/stripe/checkout", {
        planName: plan.name,
        interval,
        amount
      });

      if (session.mode === "real" && session.url) {
        // Redirect to real Stripe Checkout!
        window.location.href = session.url;
      } else {
        // Open the beautiful Simulated Sandbox Checkout interface!
        setSandboxPlan(plan);
        setCardName(user?.name || "Nguyễn Văn Demo");
        setShowSandboxModal(true);
      }
    } catch (err: any) {
      console.error("Lỗi khi kết nối thanh toán Stripe", err);
      // Fallback directly to sandbox if any backend error occurs
      setSandboxPlan(plan);
      setCardName(user?.name || "Nguyễn Văn Demo");
      setShowSandboxModal(true);
    } finally {
      setLoadingPlan(null);
    }
  };

  const executeSandboxPayment = async () => {
    if (!sandboxPlan) return;
    try {
      setSubmittingSandbox(true);
      
      let amount = sandboxPlan.priceMonthly;
      if (interval === 'quarterly') amount = sandboxPlan.priceQuarterly;
      if (interval === 'yearly') amount = sandboxPlan.priceYearly;

      const simTxId = "ch_sim_gateway_" + Math.random().toString(36).substr(2, 9);
      
      const res = await api.post("/api/stripe/complete-payment", {
        planName: sandboxPlan.name,
        interval,
        amount,
        transactionId: simTxId
      });

      if (res.success && res.user) {
        onPlanUpgraded(res.user);
        setShowSandboxModal(false);
        setSandboxPlan(null);
        alert(`Chúc mừng! Bạn đã nâng cấp thành viên lên gói ${sandboxPlan.name} (${interval}) thành công qua cổng thanh toán simulated Stripe!`);
      }
    } catch (err) {
      console.error(err);
      alert("Quá trình xử lý thanh toán simulated thất bại, thử lại.");
    } finally {
      setSubmittingSandbox(false);
    }
  };

  const getPlanPrice = (plan: PlanDetails) => {
    if (interval === 'monthly') return { price: plan.priceMonthly, label: 'tháng' };
    if (interval === 'quarterly') return { price: plan.priceQuarterly, label: 'quý' };
    return { price: plan.priceYearly, label: 'năm' };
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      
      {/* Dynamic Header */}
      <div className="text-center max-w-xl mx-auto space-y-2">
        <h2 className="text-xl font-extrabold text-slate-900 tracking-tight">Nâng Cấp Tài Khoản Hệ Thống (SaaS)</h2>
        <p className="text-xs text-slate-500 leading-relaxed">
          Mở khóa các tính năng và báo cáo thống kê chuyên sâu, mở rộng không giới hạn tài khoản con quản lý, và thụ hưởng hệ thống gửi thông báo/email thông cáo tự động hóa.
        </p>

        {/* Toggle Switches */}
        <div className="inline-flex items-center gap-0.5 bg-slate-100 border border-slate-200 p-0.5 rounded-md mt-2">
          <button
            onClick={() => setInterval('monthly')}
            className={`px-3 py-1 rounded text-xs font-bold cursor-pointer transition ${
              interval === 'monthly' ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Hàng tháng
          </button>
          <button
            onClick={() => setInterval('quarterly')}
            className={`px-3 py-1 rounded text-xs font-bold cursor-pointer transition ${
              interval === 'quarterly' ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Hàng quý
          </button>
          <button
            onClick={() => setInterval('yearly')}
            className={`px-3 py-1 rounded text-xs font-bold cursor-pointer transition ${
              interval === 'yearly' ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Hàng năm (-30%)
          </button>
        </div>
      </div>

      {/* Plans Packages List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {PLATFORM_PLANS.map((plan) => {
          const { price, label } = getPlanPrice(plan);
          const isCurrent = user?.platformPlan === plan.name;
          const isFeatured = plan.name === "Premium";

          return (
            <div 
              key={plan.name} 
              className={`bg-white rounded p-4 border relative flex flex-col justify-between shadow-sm transition ${
                isCurrent 
                  ? "border-emerald-600 ring-4 ring-emerald-500/5 bg-emerald-50/5" 
                  : isFeatured 
                    ? "border-blue-600 ring-4 ring-blue-500/5" 
                    : "border-slate-200"
              }`}
            >
              {isFeatured && (
                <span className="absolute -top-2.5 right-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white text-[9px] font-extrabold uppercase px-2 py-0.5 rounded tracking-wide flex items-center gap-0.5">
                  <Sparkles className="w-2.5 h-2.5" /> Phổ biến nhất
                </span>
              )}
              {isCurrent && (
                <span className="absolute -top-2.5 left-4 bg-emerald-600 text-white text-[9px] font-extrabold uppercase px-2 py-0.5 rounded tracking-wide flex items-center gap-0.5">
                  Gói bạn đang dùng
                </span>
              )}

              <div className="space-y-3">
                <div className="space-y-0.5">
                  <h3 className="text-sm font-extrabold text-slate-900">{plan.name}</h3>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-extrabold text-slate-900 font-mono">${price}</span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase">/ {label}</span>
                  </div>
                </div>

                <div className="space-y-1.5 pt-3 border-t border-slate-100">
                  {plan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-1.5 text-xs text-slate-600">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5 font-bold" />
                      <span className="leading-tight">{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 mt-4 border-t border-slate-100">
                <button
                  disabled={isCurrent || loadingPlan !== null}
                  onClick={() => handleSubscribe(plan)}
                  className={`w-full py-1.5 px-3 rounded text-xs font-bold transition flex items-center justify-center gap-1 cursor-pointer ${
                    isCurrent 
                      ? "bg-slate-100 text-slate-400 border border-slate-205 cursor-not-allowed" 
                      : isFeatured 
                        ? "bg-blue-600 hover:bg-blue-700 text-white shadow-xs active:scale-95 border-0" 
                        : "bg-slate-150 hover:bg-slate-200 text-slate-800 border border-slate-300 active:scale-95"
                  }`}
                >
                  {isCurrent ? "Đang sử dụng gói này" : loadingPlan === plan.name ? "Đang kết nối..." : "Tiến hành đăng ký"}
                  {!isCurrent && <ArrowRight className="w-3 h-3" />}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Stripe instructions guideline */}
      <div className="bg-white border border-slate-200 rounded p-3.5 flex items-start gap-2.5 text-xs text-slate-500 max-w-xl mx-auto shadow-sm">
        <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5 leading-relaxed">
          <span className="font-bold text-slate-700 block">Tương thích hoàn toàn Stripe Sandbox:</span>
          <p>
            Mở tệp tin <code className="text-slate-850 bg-slate-100 px-1 py-0.5 rounded border border-slate-200 font-mono text-[10px]">.env.example</code> và bật khóa <code className="text-slate-850 bg-slate-100 px-1 py-0.5 rounded border border-slate-200 font-mono text-[10px]">STRIPE_SECRET_KEY</code> của tài khoản Stripe Developer để hoàn chỉnh cổng thanh toán thực tế trực tuyến!
          </p>
        </div>
      </div>

      {/* Beautiful High-Contrast Simulated Stripe Payment Modal Layer */}
      {showSandboxModal && sandboxPlan && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white border border-slate-200 rounded w-full max-w-sm overflow-hidden shadow-2xl animate-scaleUp">
            
            {/* Header */}
            <div className="bg-slate-900 p-3.5 flex items-center justify-between text-white">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded bg-blue-600 flex items-center justify-center text-white font-extrabold text-xs">S</div>
                <div>
                  <h4 className="text-xs font-bold uppercase tracking-wider">Cổng Thử Nghiệm Stripe</h4>
                  <p className="text-[10px] text-blue-300 flex items-center gap-0.5">
                    <ShieldCheck className="w-3.5 h-3.5" /> Chế độ kiểm duyệt (Simulated Mock)
                  </p>
                </div>
              </div>
              <button 
                onClick={() => { setShowSandboxModal(false); setSandboxPlan(null); }}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Plan Price invoice summary */}
            <div className="bg-slate-50 p-3 border-b border-slate-200 flex justify-between items-center text-xs">
              <span className="text-slate-600">Gói chọn mua: <strong>{sandboxPlan.name}</strong> ({interval})</span>
              <span className="text-xs font-bold text-slate-900 font-mono">${getPlanPrice(sandboxPlan).price} USD</span>
            </div>

            {/* Payment Fields Form */}
            <div className="p-4 space-y-4">
              <div className="bg-blue-50 border border-blue-200 text-blue-800 rounded p-2 text-[10px] flex items-start gap-1.5 leading-relaxed font-semibold">
                <Info className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Hệ thống đang hoạt động ở chế độ Sandbox tự động. Bạn chỉ cần nhập thử nghiệm họ tên và bấm xác nhận để được nạp VIP ngay.
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Tên hiển thị trên thẻ</label>
                <input
                  type="text"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  className="w-full bg-white border border-slate-200 text-slate-800 text-xs px-2 py-1.5 rounded focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-medium"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Số thẻ Visa / Mastercard</label>
                <div className="relative">
                  <CreditCard className="absolute right-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full bg-white border border-slate-200 text-slate-800 text-xs px-2 py-1.5 rounded focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Ngày hết hạn</label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full bg-white border border-slate-200 text-slate-800 text-xs px-2 py-1.5 rounded focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono font-medium"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block">Mã bảo mật CVC</label>
                  <input
                    type="text"
                    value={cardCvc}
                    onChange={(e) => setCardCvc(e.target.value)}
                    className="w-full bg-white border border-slate-200 text-slate-800 text-xs px-2 py-1.5 rounded focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 font-mono font-medium"
                  />
                </div>
              </div>

              {/* Action Button */}
              <button
                disabled={submittingSandbox}
                onClick={executeSandboxPayment}
                className="w-full mt-1.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded text-xs font-bold transition flex items-center justify-center gap-1.5 hover:opacity-95 active:scale-95 disabled:opacity-50 border-0 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                {submittingSandbox ? "Đang kết nối cổng an toàn..." : `Xác nhận thanh toán $${getPlanPrice(sandboxPlan).price}`}
              </button>
            </div>

            {/* Footer warning */}
            <div className="bg-slate-50 p-2.5 text-center text-[9px] text-slate-400 border-t border-slate-150">
              Đây là trải nghiệm mô phỏng. Sẽ không phát sinh chi phí thật trên thẻ của bạn.
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
