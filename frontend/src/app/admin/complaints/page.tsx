'use client';

import React, { useEffect, useState } from 'react';
import { api, getFullMediaUrl } from '@/lib/api';
import { Complaint, ComplaintCategory, ComplaintPriority, ComplaintStatus } from '@/lib/types';
import { COMPLAINT_CATEGORIES, COMPLAINT_PRIORITIES, COMPLAINT_STATUSES, CATEGORY_COLORS } from '@/lib/constants';
import { StatusBadge } from '@/components/StatusBadge';
import { PriorityBadge } from '@/components/PriorityBadge';
import { OverdueBadge } from '@/components/OverdueBadge';
import { StatusTimeline } from '@/components/StatusTimeline';
import { StatusUpdateModal } from '@/components/StatusUpdateModal';
import { formatDate, formatRelative } from '@/lib/utils';
import {
  Search,
  Filter,
  History,
  Image as ImageIcon,
  X,
  Loader2,
  AlertCircle,
  Clock,
  ArrowUpDown,
  CheckCircle,
  SlidersHorizontal,
  Home,
  User,
} from 'lucide-react';

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [isOverdueOnly, setIsOverdueOnly] = useState<boolean>(false);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  // Modals
  const [statusModalComplaint, setStatusModalComplaint] = useState<Complaint | null>(null);
  const [timelineComplaint, setTimelineComplaint] = useState<Complaint | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  const fetchComplaints = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.complaints.getAllComplaints({
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        category: categoryFilter || undefined,
        priority: priorityFilter || undefined,
        is_overdue_only: isOverdueOnly ? true : undefined,
        start_date: startDate ? new Date(startDate).toISOString() : undefined,
        end_date: endDate ? new Date(endDate).toISOString() : undefined,
      });
      setComplaints(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load complaints.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaints();
  }, [statusFilter, categoryFilter, priorityFilter, isOverdueOnly, startDate, endDate]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchComplaints();
  };

  const handlePriorityChange = async (complaintId: string, newPriority: ComplaintPriority) => {
    try {
      const updated = await api.complaints.updatePriority(complaintId, newPriority);
      setComplaints((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
    } catch (err: any) {
      alert(err.message || 'Failed to update priority');
    }
  };

  const handleStatusUpdated = (updated: Complaint) => {
    setComplaints((prev) =>
      prev.map((c) => (c.id === updated.id ? updated : c))
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Complaint Management
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Update lifecycle statuses, set priorities, and address overdue requests
          </p>
        </div>
        <button
          onClick={fetchComplaints}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors"
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
          <span>Refresh Data</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by title, description, resident name, or flat #..."
              className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-white bg-blue-600 hover:bg-blue-700 shadow-xs transition-colors"
          >
            Search
          </button>
        </form>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2 border-t border-slate-100 text-xs">
          {/* Status */}
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
            >
              <option value="">All Statuses</option>
              {COMPLAINT_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          {/* Category */}
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Category</label>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
            >
              <option value="">All Categories</option>
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Priority */}
          <div>
            <label className="block font-semibold text-slate-600 mb-1">Priority</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
            >
              <option value="">All Priorities</option>
              {COMPLAINT_PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div>
            <label className="block font-semibold text-slate-600 mb-1">From Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block font-semibold text-slate-600 mb-1">To Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-300 rounded-lg text-xs"
            />
          </div>

          {/* Overdue Checkbox */}
          <div className="flex flex-col justify-end">
            <label className="flex items-center gap-2 p-2 bg-rose-50 border border-rose-200 rounded-lg cursor-pointer hover:bg-rose-100/70 transition-colors">
              <input
                type="checkbox"
                checked={isOverdueOnly}
                onChange={(e) => setIsOverdueOnly(e.target.checked)}
                className="w-4 h-4 text-rose-600 rounded border-slate-300 focus:ring-rose-500"
              />
              <span className="font-bold text-rose-900 text-xs">Overdue Only</span>
            </label>
          </div>
        </div>
      </div>

      {/* Complaints Table / Cards */}
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        </div>
      ) : error ? (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-2">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : complaints.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500 text-sm">
          No complaints match the selected filters.
        </div>
      ) : (
        <div className="space-y-3">
          {complaints.map((c) => {
            const catStyle = CATEGORY_COLORS[c.category] || {
              bg: 'bg-slate-50',
              text: 'text-slate-700',
              border: 'border-slate-200',
            };
            const photoUrl = getFullMediaUrl(c.photo_url);
            const isResolved = c.status === 'Resolved';

            return (
              <div
                key={c.id}
                className={`bg-white rounded-xl border transition-all p-5 shadow-2xs hover:shadow-md ${
                  c.is_overdue
                    ? 'border-rose-300 bg-rose-50/20 ring-1 ring-rose-500/20'
                    : isResolved
                    ? 'border-slate-200 bg-slate-50/40 opacity-90'
                    : 'border-slate-200/80'
                }`}
              >
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  {/* Info Column */}
                  <div className="space-y-2 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {c.is_overdue && <OverdueBadge />}
                      <span
                        className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border ${catStyle.bg} ${catStyle.text} ${catStyle.border}`}
                      >
                        {c.category}
                      </span>
                      <StatusBadge status={c.status} />

                      {/* Resident Info Badge */}
                      <span className="inline-flex items-center gap-1 text-xs text-slate-600 bg-slate-100 px-2 py-0.5 rounded font-medium">
                        <Home className="w-3 h-3 text-slate-400" />
                        <span>Flat {c.resident?.flat_number || 'N/A'}</span>
                        <span className="text-slate-400">•</span>
                        <span>{c.resident?.name}</span>
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-base leading-snug">
                      {c.title}
                    </h3>

                    <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
                      {c.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400 pt-1">
                      <span title={formatDate(c.created_at)}>
                        Created: {formatDate(c.created_at, 'PPp')} ({formatRelative(c.created_at)})
                      </span>
                      {c.resolved_at && (
                        <span className="text-emerald-700 font-medium">
                          Resolved: {formatDate(c.resolved_at, 'PPp')}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Controls & Actions Column */}
                  <div className="flex flex-wrap lg:flex-col items-end gap-2 shrink-0 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                    {/* Priority Selector */}
                    <div className="flex items-center gap-1.5 text-xs">
                      <span className="font-semibold text-slate-500">Priority:</span>
                      <select
                        value={c.priority}
                        onChange={(e) =>
                          handlePriorityChange(c.id, e.target.value as ComplaintPriority)
                        }
                        disabled={isResolved}
                        className={`p-1.5 font-semibold text-xs rounded border bg-white ${
                          c.priority === 'High'
                            ? 'text-rose-700 border-rose-300'
                            : c.priority === 'Medium'
                            ? 'text-blue-700 border-blue-300'
                            : 'text-slate-700 border-slate-300'
                        }`}
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                      </select>
                    </div>

                    {/* Status Update Button */}
                    {!isResolved ? (
                      <button
                        onClick={() => setStatusModalComplaint(c)}
                        className="px-3.5 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors"
                      >
                        Update Status
                      </button>
                    ) : (
                      <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-lg border border-emerald-300">
                        Closed (Resolved)
                      </span>
                    )}

                    {/* Additional Details & Photo Buttons */}
                    <div className="flex items-center gap-2">
                      {photoUrl && (
                        <button
                          type="button"
                          onClick={() => setLightboxImage(photoUrl)}
                          className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                        >
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>Photo</span>
                        </button>
                      )}

                      <button
                        onClick={() => setTimelineComplaint(c)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-blue-600 hover:underline"
                      >
                        <History className="w-3.5 h-3.5" />
                        <span>History ({c.status_history.length})</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Status Update Modal */}
      <StatusUpdateModal
        complaint={statusModalComplaint}
        isOpen={!!statusModalComplaint}
        onClose={() => setStatusModalComplaint(null)}
        onSuccess={handleStatusUpdated}
      />

      {/* Status Timeline History Drawer/Modal */}
      {timelineComplaint && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h3 className="font-bold text-slate-900 text-base">
                    Full Lifecycle Audit History
                  </h3>
                  <StatusBadge status={timelineComplaint.status} />
                </div>
                <p className="text-xs text-slate-500 truncate max-w-[320px]">
                  {timelineComplaint.title} (Flat {timelineComplaint.resident?.flat_number || 'N/A'})
                </p>
              </div>
              <button
                onClick={() => setTimelineComplaint(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              <StatusTimeline history={timelineComplaint.status_history} />
            </div>

            <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                onClick={() => setTimelineComplaint(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs cursor-pointer"
        >
          <div className="relative max-w-3xl max-h-[90vh]">
            <button
              onClick={() => setLightboxImage(null)}
              className="absolute -top-10 right-0 text-white hover:text-slate-300 p-1 font-bold flex items-center gap-1 text-sm"
            >
              <X className="w-5 h-5" /> Close
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={lightboxImage}
              alt="Full Size Complaint Photo"
              className="max-h-[85vh] max-w-full rounded-xl object-contain shadow-2xl border border-white/20"
            />
          </div>
        </div>
      )}
    </div>
  );
}
