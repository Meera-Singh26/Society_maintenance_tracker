import React from 'react';
import { ComplaintStatusHistory } from '@/lib/types';
import { formatDate, formatRelative } from '@/lib/utils';
import { CheckCircle2, Clock, PlayCircle, UserCircle, MessageSquare } from 'lucide-react';

interface StatusTimelineProps {
  history: ComplaintStatusHistory[];
}

export const StatusTimeline: React.FC<StatusTimelineProps> = ({ history }) => {
  if (!history || history.length === 0) {
    return (
      <div className="text-sm text-slate-500 py-4 text-center">
        No status transitions recorded yet.
      </div>
    );
  }

  const getStatusIcon = (toStatus: string) => {
    switch (toStatus) {
      case 'Resolved':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'In Progress':
        return <PlayCircle className="w-4 h-4 text-amber-600" />;
      case 'Open':
      default:
        return <Clock className="w-4 h-4 text-sky-600" />;
    }
  };

  const getStatusBg = (toStatus: string) => {
    switch (toStatus) {
      case 'Resolved':
        return 'bg-emerald-100 border-emerald-300';
      case 'In Progress':
        return 'bg-amber-100 border-amber-300';
      case 'Open':
      default:
        return 'bg-sky-100 border-sky-300';
    }
  };

  return (
    <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
      {history.map((step, idx) => {
        const isLatest = idx === history.length - 1;
        return (
          <div key={step.id || idx} className="relative group">
            {/* Timeline node icon */}
            <div
              className={`absolute -left-6 top-0.5 flex items-center justify-center w-6 h-6 rounded-full border shadow-sm ${getStatusBg(
                step.to_status
              )} ${isLatest ? 'ring-2 ring-blue-400' : ''}`}
            >
              {getStatusIcon(step.to_status)}
            </div>

            {/* Event card */}
            <div className="bg-white rounded-lg p-3.5 border border-slate-200/80 shadow-xs hover:border-slate-300 transition-colors">
              <div className="flex flex-wrap items-center justify-between gap-1 mb-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-slate-900">
                    {step.from_status ? (
                      <>
                        <span className="text-slate-500">{step.from_status}</span>
                        <span className="text-slate-400 mx-1">→</span>
                        <span className="text-slate-900 font-bold">{step.to_status}</span>
                      </>
                    ) : (
                      <span>Created ({step.to_status})</span>
                    )}
                  </span>
                  {isLatest && (
                    <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded">
                      Current
                    </span>
                  )}
                </div>
                <div
                  className="text-xs text-slate-500"
                  title={formatDate(step.created_at)}
                >
                  {formatRelative(step.created_at)}
                </div>
              </div>

              {/* Actor details */}
              <div className="flex items-center gap-1.5 text-xs text-slate-600 mb-2">
                <UserCircle className="w-3.5 h-3.5 text-slate-400" />
                <span>
                  Actor: <strong className="text-slate-700">{step.actor?.name || 'System / Resident'}</strong>
                  {step.actor?.role && (
                    <span className="ml-1 text-slate-400">({step.actor.role})</span>
                  )}
                </span>
              </div>

              {/* Note */}
              {step.note ? (
                <div className="mt-2 text-xs bg-slate-50 border-l-2 border-blue-500 rounded-r p-2 text-slate-700 flex items-start gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-blue-500 shrink-0 mt-0.5" />
                  <div className="whitespace-pre-wrap">{step.note}</div>
                </div>
              ) : (
                <div className="text-[11px] text-slate-400 italic">No notes provided for this transition.</div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
