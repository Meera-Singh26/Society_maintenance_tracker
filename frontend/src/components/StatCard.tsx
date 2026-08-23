import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  title: string;
  value: number | string;
  icon: LucideIcon;
  subtitle?: string;
  color?: 'blue' | 'amber' | 'emerald' | 'red' | 'purple' | 'slate';
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon: Icon,
  subtitle,
  color = 'blue',
  className,
}) => {
  const colors = {
    blue: 'bg-blue-500/10 text-blue-600 border-blue-200/60',
    amber: 'bg-amber-500/10 text-amber-600 border-amber-200/60',
    emerald: 'bg-emerald-500/10 text-emerald-600 border-emerald-200/60',
    red: 'bg-rose-500/10 text-rose-600 border-rose-200/60',
    purple: 'bg-purple-500/10 text-purple-600 border-purple-200/60',
    slate: 'bg-slate-500/10 text-slate-600 border-slate-200/60',
  }[color];

  return (
    <div
      className={cn(
        'bg-white rounded-xl p-5 border border-slate-200/80 shadow-xs flex items-center justify-between hover:shadow-md transition-shadow',
        className
      )}
    >
      <div className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </p>
        <p className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          {value}
        </p>
        {subtitle && <p className="text-xs text-slate-400">{subtitle}</p>}
      </div>
      <div className={cn('p-3.5 rounded-xl border', colors)}>
        <Icon className="w-6 h-6" />
      </div>
    </div>
  );
};
