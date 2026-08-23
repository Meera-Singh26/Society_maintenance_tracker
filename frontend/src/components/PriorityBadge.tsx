import React from 'react';
import { ComplaintPriority } from '@/lib/types';
import { cn } from '@/lib/utils';
import { ArrowDown, ArrowRight, ArrowUp } from 'lucide-react';

interface PriorityBadgeProps {
  priority: ComplaintPriority;
  className?: string;
  showIcon?: boolean;
}

export const PriorityBadge: React.FC<PriorityBadgeProps> = ({
  priority,
  className,
  showIcon = true,
}) => {
  const config = {
    Low: {
      bg: 'bg-slate-100 text-slate-700 border-slate-300',
      icon: ArrowDown,
      label: 'Low',
    },
    Medium: {
      bg: 'bg-blue-100 text-blue-800 border-blue-300',
      icon: ArrowRight,
      label: 'Medium',
    },
    High: {
      bg: 'bg-rose-100 text-rose-800 border-rose-300 font-bold',
      icon: ArrowUp,
      label: 'High',
    },
  }[priority] || {
    bg: 'bg-slate-100 text-slate-700 border-slate-300',
    icon: ArrowRight,
    label: priority,
  };

  const IconComponent = config.icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium border',
        config.bg,
        className
      )}
    >
      {showIcon && <IconComponent className="w-3 h-3" />}
      <span>{config.label}</span>
    </span>
  );
};
