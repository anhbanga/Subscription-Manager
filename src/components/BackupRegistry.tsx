import React, { useState, useEffect } from "react";
import { AppAccount } from "../types.js";
import { api } from "../lib/api.js";
import { 
  Undo, 
  Trash2, 
  RefreshCw, 
  AlertTriangle, 
  Layers, 
  Calendar, 
  DollarSign
} from "lucide-react";

interface BackupRegistryProps {
  onRefreshApps: () => void;
}

export default function BackupRegistry({ onRefreshApps }: BackupRegistryProps) {
  const [backups, setBackups] = useState<AppAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [actionSuccess, setActionSuccess] = useState("");
  const [importing, setImporting] = useState(false);

  const fetchBackups = async () => {
    try {
      setLoading(true);
      const data = await api.get("/api/backup");
      setBackups(data);
    } catch (err: any) {
      console.error("Lỗi khi tải bản sao lưu:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBackups();
  }, []);

  const handleExportJSON = () => {
    try {
      setActionError("");
      setActionSuccess("");
      if (backups.length === 0) {
        setActionError("Không có dữ liệu sao lưu để xuất!");
        return;
      }
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backups, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `subscription_backups_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
      setActionSuccess("Đã xuất danh sách sao lưu thành công ra file JSON!");
    } catch (err: any) {
      setActionError("Lỗi xuất tập tin JSON: " + err.message);
    }
  };

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        setActionError("");
        setActionSuccess("");
        setImporting(true);
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        if (!Array.isArray(parsed)) {
          throw new Error("Dữ liệu sao lưu phải là một mảng (JSON Array).");
        }

        // Send to backend
        const res = await api.post("/api/backup/import", parsed);
        setActionSuccess(res.message || "Đã nhập thành công các bản sao lưu!");
        await fetchBackups();
        onRefreshApps();
      } catch (err: any) {
        setActionError("Lỗi đọc/nhập file JSON: " + err.message);
      } finally {
        setImporting(false);
        // Clear input value so same file can be selected again
        e.target.value = "";
      }
    };
    reader.readAsText(file);
  };

  const handleRestore = async (id: string) => {
    try {
      setActionError("");
      setActionSuccess("");
      await api.post(`/api/backup/${id}/restore`);
      setActionSuccess("Khôi phục sản phẩm thành công!");
      fetchBackups();
      onRefreshApps(); // Refresh the main app list in parent App.tsx
    } catch (err: any) {
      setActionError(err.message || "Không thể khôi phục tài khoản.");
    }
  };

  const handlePermanentDelete = async (id: string) => {
    try {
      setActionError("");
      setActionSuccess("");
      await api.delete(`/api/backup/${id}`);
      setActionSuccess("Đã xóa vĩnh viễn tài khoản đăng ký này khỏi hệ thống!");
      setConfirmDeleteId(null);
      fetchBackups();
    } catch (err: any) {
      setActionError(err.message || "Không thể xóa vĩnh viễn.");
    }
  };

  return (
    <div id="backup-registry-panel" className="space-y-4">
      {/* Alert Notices */}
      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-800 text-xs rounded font-medium text-left flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
          <span>{actionError}</span>
        </div>
      )}
      {actionSuccess && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-800 text-xs rounded font-medium text-left">
          ✅ {actionSuccess}
        </div>
      )}

      {/* Header Info */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 text-left shadow-sm space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-3">
          <div className="space-y-0.5 max-w-xl">
            <h2 className="text-sm font-black text-slate-800 uppercase tracking-tight flex items-center gap-1.5">
              <Trash2 className="w-4 h-4 text-red-500" />
              Mục Sao Lưu & Khôi Phục (Recycle Bin)
            </h2>
            <p className="text-xs text-slate-500">
              Danh sách các tài khoản đăng ký dịch vụ bạn đã xóa. Bạn có thể khôi phục chúng bất kỳ lúc nào hoặc xóa vĩnh viễn khỏi thiết bị lưu trữ.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Export JSON Button */}
            <button
              onClick={handleExportJSON}
              className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 rounded-md font-bold flex items-center gap-1 text-[11px] cursor-pointer transition select-none h-8 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Xuất toàn bộ bản sao lưu ra file JSON"
              disabled={backups.length === 0}
            >
              <svg className="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              <span>Xuất JSON</span>
            </button>

            {/* Import JSON Button */}
            <label
              className={`px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-md font-bold flex items-center gap-1 text-[11px] cursor-pointer transition select-none h-8 ${importing ? "opacity-70 pointer-events-none" : ""}`}
              title="Nhập và gộp các bản sao lưu từ file JSON"
            >
              <svg className="w-3.5 h-3.5 text-indigo-600 animate-bounce" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ animationDuration: '3s' }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              <span>{importing ? "Đang nhập..." : "Nhập JSON"}</span>
              <input 
                type="file" 
                accept=".json" 
                onChange={handleImportJSON} 
                className="hidden" 
                disabled={importing}
              />
            </label>

            {/* Refresh Button */}
            <button 
              onClick={fetchBackups}
              className="p-1.5 hover:bg-slate-100 rounded border border-slate-200 text-slate-600 transition h-8 cursor-pointer bg-white"
              title="Tải lại bản sao lưu"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded p-3 text-[11px] text-amber-800 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Lưu ý quan trọng:</strong> Khi ấn xóa vĩnh viễn khỏi Bản Sao Lưu, toàn bộ dữ liệu cấu hình, thông tin đăng nhập và lịch sử liên quan đến dịch vụ đó sẽ bị <strong>xóa toàn bộ và không thể khôi phục lại dưới mọi hình thức</strong>.
          </div>
        </div>
      </div>

      {loading ? (
        <div className="py-12 bg-white border border-slate-200 rounded-lg flex items-center justify-center">
          <RefreshCw className="w-6 h-6 text-indigo-500 animate-spin" />
        </div>
      ) : backups.length === 0 ? (
        <div className="py-12 bg-white border border-slate-200 rounded-lg text-center text-slate-400 space-y-2">
          <Layers className="w-8 h-8 mx-auto text-slate-350" />
          <p className="text-xs italic">Thư mục sao lưu trống. Chưa có tài khoản nào được lưu ở đây.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-[11px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-500 uppercase text-[9px] font-black border-b border-slate-200 select-none">
                  <th className="py-2.5 px-4">Dịch vụ / Danh mục</th>
                  <th className="py-2.5 px-4">Email đăng nhập chính</th>
                  <th className="py-2.5 px-4 font-right">Chi phí gốc</th>
                  <th className="py-2.5 px-4">Thời điểm xóa</th>
                  <th className="py-2.5 px-4 text-right">Khôi phục / Xóa vĩnh viễn</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {backups.map((app: any) => (
                  <tr key={app.id} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-sans">
                      <div className="font-extrabold text-slate-900 text-xs">{app.appName}</div>
                      <span className="text-[10px] bg-slate-150 px-1.5 py-0.5 rounded text-slate-600 font-semibold mt-1 inline-block uppercase">
                        {app.category}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-700 font-mono">
                      {app.accountEmail || "(Không có)"}
                    </td>
                    <td className="py-3 px-4 text-slate-900 font-extrabold">
                      ${typeof app.cost === 'number' ? app.cost.toFixed(2) : parseFloat(app.cost || 0).toFixed(2)} <span className="text-[9px] text-slate-400 font-medium">/ {app.interval || "monthly"}</span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 flex items-center gap-1 mt-1 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{app.deletedAt ? new Date(app.deletedAt).toLocaleString("vi-VN") : "Hấp hối"}</span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {confirmDeleteId === app.id ? (
                        <div className="inline-flex items-center gap-1 bg-red-50 border border-red-200 p-1 rounded animate-fadeIn">
                          <span className="text-[9px] text-red-700 font-extrabold whitespace-nowrap">Xóa vĩnh viễn?</span>
                          <button
                            onClick={() => handlePermanentDelete(app.id)}
                            className="px-1.5 py-0.5 bg-red-650 hover:bg-red-750 text-white rounded text-[9px] font-bold border-0 cursor-pointer"
                          >
                            Có
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-1.5 py-0.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded text-[9px] font-bold cursor-pointer"
                          >
                            Không
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => handleRestore(app.id)}
                            className="px-2.5 py-1 bg-blue-50 border border-blue-200 hover:bg-blue-100 text-blue-700 rounded-md font-bold flex items-center gap-1 cursor-pointer transition select-none"
                            title="Khôi phục tài khoản này về danh sách hoạt động"
                          >
                            <Undo className="w-3 h-3 text-blue-600" />
                            <span>Khôi phục</span>
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(app.id)}
                            className="px-2.5 py-1 bg-red-50 border border-red-200 hover:bg-red-100 text-red-600 rounded-md font-bold flex items-center gap-1 cursor-pointer transition select-none"
                            title="Xóa vĩnh viễn không thể khôi phục"
                          >
                            <Trash2 className="w-3 h-3 text-red-500" />
                            <span>Xóa vĩnh viễn</span>
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
