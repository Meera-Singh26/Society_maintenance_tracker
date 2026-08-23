import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface OverdueBadgeProps {
  className?: string;
  thresholdDays?: number;
}

export const OverdueBadge: React.FC<OverdueBadgeProps> = ({
  className,
  thresholdDays = 3,
}) => {
  return (
    <span
      title={`This complaint has stayed Open past the ${thresholdDays}-day resolution threshold.`}
      className={cn(
        'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-600 text-white shadow-sm ring-2 ring-red-400/50 animate-pulse-subtle',
        className
      )}
    >
      <AlertTriangle className="w-3.5 h-3.5" />
      <span>OVERDUE</span>
    </span>
  );
};
