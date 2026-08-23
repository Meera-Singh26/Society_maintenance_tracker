'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Notice } from '@/lib/types';
import { NoticeCard } from '@/components/NoticeCard';
import { Bell, Loader2, AlertCircle, Inbox, Pin } from 'lucide-react';

export default function ResidentNoticesPage() {
  const [notices, setNotices] = useState<Notice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotices = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.notices.getNotices();
      setNotices(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load notices.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchNotices();
  }, []);

  const importantNotices = notices.filter((n) => n.is_important);
  const regularNotices = notices.filter((n) => !n.is_important);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-2 bg-amber-500/10 text-amber-600 rounded-lg">
              <Bell className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Society Notice Board
            </h1>
          </div>
          <p className="text-sm text-slate-500">
            Official announcements, scheduled maintenance, and society circulars
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : notices.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-3">
          <div className="w-14 h-14 bg-slate-100 rounded-full flex items-center justify-center mx-auto text-slate-400">
            <Inbox className="w-7 h-7" />
          </div>
          <h3 className="font-bold text-slate-800 text-base">No notices posted yet</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            When committee members post updates or maintenance alerts, they will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Important Notices Section */}
          {importantNotices.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-rose-700 flex items-center gap-1.5 px-1">
                <Pin className="w-3.5 h-3.5 fill-current" />
                <span>Important & Priority Announcements</span>
              </h2>
              <div className="space-y-4">
                {importantNotices.map((notice) => (
                  <NoticeCard key={notice.id} notice={notice} />
                ))}
              </div>
            </div>
          )}

          {/* Regular Notices Section */}
          {regularNotices.length > 0 && (
            <div className="space-y-3">
              {importantNotices.length > 0 && (
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 px-1 pt-2">
                  General Society Circulars
                </h2>
              )}
              <div className="space-y-4">
                {regularNotices.map((notice) => (
                  <NoticeCard key={notice.id} notice={notice} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
