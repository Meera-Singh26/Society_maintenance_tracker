'use client';

import React from 'react';
import { Notice } from '@/lib/types';
import { formatDate, formatRelative } from '@/lib/utils';
import { AlertCircle, Pin, Trash2, User } from 'lucide-react';

interface NoticeCardProps {
  notice: Notice;
  isAdmin?: boolean;
  onDelete?: (id: string) => void;
}

export const NoticeCard: React.FC<NoticeCardProps> = ({
  notice,
  isAdmin = false,
  onDelete,
}) => {
  return (
    <div
      className={`rounded-xl border transition-all ${
        notice.is_important
          ? 'bg-rose-50/40 border-rose-300 ring-2 ring-rose-500/20 shadow-md'
          : 'bg-white border-slate-200 shadow-xs hover:border-slate-300'
      }`}
    >
      <div className="p-5 sm:p-6">
        {/* Top Badges & Meta */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            {notice.is_important && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-600 text-white shadow-xs">
                <Pin className="w-3 h-3 fill-current" />
                <span>IMPORTANT NOTICE</span>
              </span>
            )}
            <span className="text-xs text-slate-500" title={formatDate(notice.created_at)}>
              Posted {formatRelative(notice.created_at)}
            </span>
          </div>

          {isAdmin && onDelete && (
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to delete this notice?')) {
                  onDelete(notice.id);
                }
              }}
              className="text-slate-400 hover:text-red-600 p-1 rounded-md transition-colors"
              title="Delete notice"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Title */}
        <h3
          className={`text-lg font-bold mb-2 ${
            notice.is_important ? 'text-rose-950' : 'text-slate-900'
          }`}
        >
          {notice.title}
        </h3>

        {/* Body */}
        <div
          className={`text-sm leading-relaxed whitespace-pre-wrap ${
            notice.is_important ? 'text-rose-900/90 font-medium' : 'text-slate-700'
          }`}
        >
          {notice.body}
        </div>

        {/* Footer info */}
        <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-slate-400" />
            <span>Posted by: {notice.author?.name || 'Society Admin'}</span>
          </div>
          <div>{formatDate(notice.created_at, 'PPP')}</div>
        </div>
      </div>
    </div>
  );
};
