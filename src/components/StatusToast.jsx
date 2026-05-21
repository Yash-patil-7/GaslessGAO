import React, { useEffect } from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";

export default function StatusToast({ message, type = "info", onClose, duration = 6000 }) {
  useEffect(() => {
    if (!message) return;

    const timer = setTimeout(() => {
      onClose();
    }, duration);

    return () => clearTimeout(timer);
  }, [message, duration, onClose]);

  if (!message) return null;

  const getTheme = () => {
    switch (type) {
      case "success":
        return {
          icon: <CheckCircle2 className="w-5 h-5 text-emerald-400" />,
          border: "border-emerald-500/20",
          bg: "bg-emerald-950/20",
          glow: "shadow-emerald-950/20"
        };
      case "error":
        return {
          icon: <AlertCircle className="w-5 h-5 text-rose-400" />,
          border: "border-rose-500/20",
          bg: "bg-rose-950/20",
          glow: "shadow-rose-950/20"
        };
      case "warning":
        return {
          icon: <AlertTriangle className="w-5 h-5 text-amber-400" />,
          border: "border-amber-500/20",
          bg: "bg-amber-950/20",
          glow: "shadow-amber-950/20"
        };
      case "info":
      default:
        return {
          icon: <Info className="w-5 h-5 text-blue-400" />,
          border: "border-blue-500/20",
          bg: "bg-blue-950/20",
          glow: "shadow-blue-950/20"
        };
    }
  };

  const theme = getTheme();

  return (
    <div className={`fixed bottom-6 right-6 z-50 glass-panel ${theme.bg} ${theme.border} ${theme.glow} shadow-2xl rounded-2xl p-4 max-w-sm flex items-start gap-3 border animate-in slide-in-from-bottom-5 duration-300`}>
      <div className="mt-0.5">{theme.icon}</div>
      <div className="flex-1">
        <p className="text-sm font-semibold text-white leading-snug">
          {message}
        </p>
      </div>
      <button 
        onClick={onClose}
        className="p-1 rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-colors duration-150"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
