'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';
import { DashboardStats } from '@/lib/types';
import { StatCard } from '@/components/StatCard';
import {
  AlertTriangle,
  Clock,
  CheckCircle2,
  PlayCircle,
  Users,
  Bell,
  ClipboardList,
  ArrowUpRight,
  Loader2,
  AlertCircle,
  Layers,
  Settings as SettingsIcon,
} from 'lucide-react';
import { CATEGORY_COLORS } from '@/lib/constants';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.dashboard.getStats();
      setStats(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard statistics.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-center gap-2">
        <AlertCircle className="w-5 h-5 shrink-0" />
        <span>{error || 'Failed to load data.'}</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            Society Operations Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time complaint tracking, overdue alerts, and category analytics
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            href="/admin/complaints"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-600/20 transition-all"
          >
            <ClipboardList className="w-4 h-4" />
            <span>Manage Complaints</span>
          </Link>
          <Link
            href="/admin/settings"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all"
            title="Configure Overdue Threshold"
          >
            <SettingsIcon className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Complaints"
          value={stats.total_complaints}
          icon={ClipboardList}
          color="blue"
          subtitle="All filed issues"
        />

        <StatCard
          title="Overdue (Pending)"
          value={stats.overdue_complaints}
          icon={AlertTriangle}
          color="red"
          subtitle={`Exceeds ${stats.overdue_threshold_days}-day limit`}
          className={stats.overdue_complaints > 0 ? 'ring-2 ring-red-400/50 bg-red-50/20' : ''}
        />

        <StatCard
          title="In Progress"
          value={stats.in_progress_complaints}
          icon={PlayCircle}
          color="amber"
          subtitle="Active repairs"
        />

        <StatCard
          title="Resolved & Closed"
          value={stats.resolved_complaints}
          icon={CheckCircle2}
          color="emerald"
          subtitle="Successfully fixed"
        />
      </div>

      {/* Secondary Metrics & Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Status Distribution Breakdown */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
              Status Distribution
            </h2>
            <Link
              href="/admin/complaints"
              className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-0.5"
            >
              <span>View all</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {/* Open */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-sky-700 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> Open
                </span>
                <span className="text-slate-900">{stats.open_complaints}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-sky-500 h-2 rounded-full transition-all"
                  style={{
                    width: stats.total_complaints
                      ? `${(stats.open_complaints / stats.total_complaints) * 100}%`
                      : '0%',
                  }}
                />
              </div>
            </div>

            {/* In Progress */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-amber-700 flex items-center gap-1.5">
                  <PlayCircle className="w-3.5 h-3.5" /> In Progress
                </span>
                <span className="text-slate-900">{stats.in_progress_complaints}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-amber-500 h-2 rounded-full transition-all"
                  style={{
                    width: stats.total_complaints
                      ? `${(stats.in_progress_complaints / stats.total_complaints) * 100}%`
                      : '0%',
                  }}
                />
              </div>
            </div>

            {/* Resolved */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Resolved
                </span>
                <span className="text-slate-900">{stats.resolved_complaints}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-emerald-500 h-2 rounded-full transition-all"
                  style={{
                    width: stats.total_complaints
                      ? `${(stats.resolved_complaints / stats.total_complaints) * 100}%`
                      : '0%',
                  }}
                />
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-center text-xs">
            <div className="p-2 bg-slate-50 rounded-lg">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">
                Registered Flats
              </span>
              <span className="font-extrabold text-slate-800 text-sm">
                {stats.total_residents}
              </span>
            </div>
            <div className="p-2 bg-slate-50 rounded-lg">
              <span className="text-slate-400 block text-[10px] uppercase font-bold">
                Active Notices
              </span>
              <span className="font-extrabold text-slate-800 text-sm">
                {stats.total_notices}
              </span>
            </div>
          </div>
        </div>

        {/* Category Breakdown Bars */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-blue-600" />
              <span>Complaints by Category</span>
            </h2>
            <span className="text-xs text-slate-400">Total Volume</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {stats.by_category.map((item) => {
              const percentage = stats.total_complaints
                ? Math.round((item.count / stats.total_complaints) * 100)
                : 0;

              return (
                <div
                  key={item.category}
                  className="p-3 bg-slate-50/70 border border-slate-200/80 rounded-xl space-y-1.5"
                >
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-700">
                    <span>{item.category}</span>
                    <span className="font-bold text-slate-900">
                      {item.count}{' '}
                      <span className="text-[10px] text-slate-400 font-normal">
                        ({percentage}%)
                      </span>
                    </span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-blue-600 h-1.5 rounded-full"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
