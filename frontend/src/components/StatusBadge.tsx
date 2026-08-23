import React from 'react';
import { ComplaintStatus } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Clock, CheckCircle2, AlertCircle } from 'lucide-react';

interface StatusBadgeProps {
  status: ComplaintStatus;
  className?: string;
  showIcon?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  className,
  showIcon = true,
}) => {
  const config = {
    Open: {
      bg: 'bg-sky-50 text-sky-700 border-sky-200 ring-sky-600/20',
      icon: Clock,
      label: 'Open',
    },
    'In Progress': {
      bg: 'bg-amber-50 text-amber-700 border-amber-200 ring-amber-600/20',
      icon: AlertCircle,
      label: 'In Progress',
    },
    Resolved: {
      bg: 'bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/20',
      icon: CheckCircle2,
      label: 'Resolved',
    },
  }[status] || {
    bg: 'bg-slate-50 text-slate-700 border-slate-200 ring-slate-600/20',
    icon: Clock,
    label: status,
  };

  const IconComponent = config.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ring-1 ring-inset',
        config.bg,
        className
      )}
    >
      {showIcon && <IconComponent className="w-3.5 h-3.5" />}
      <span>{config.label}</span>
    </span>
  );
};
