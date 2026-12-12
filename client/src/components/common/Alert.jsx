import { AlertCircle, CheckCircle2, Info } from 'lucide-react';

const VARIANT_STYLES = {
  error: {
    container: 'bg-rose-50 border-rose-200 text-rose-800',
    icon: AlertCircle,
  },
  success: {
    container: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    icon: CheckCircle2,
  },
  info: {
    container: 'bg-teal-50 border-teal-200 text-teal-800',
    icon: Info,
  },
};

export default function Alert({ variant = 'error', message, className = '' }) {
  if (!message) return null;

  const config = VARIANT_STYLES[variant] || VARIANT_STYLES.error;
  const Icon = config.icon;

  return (
    <div
      role="alert"
      className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm ${config.container} ${className}`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
