'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import {
  Building2,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Bell,
  AlertTriangle,
  History,
  ArrowRight,
  UserCheck,
} from 'lucide-react';

export default function HomePage() {
  const { user, isAdmin, isResident, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && user) {
      if (isAdmin) {
        router.push('/admin/dashboard');
      } else if (isResident) {
        router.push('/resident/complaints');
      }
    }
  }, [user, isAdmin, isResident, isLoading, router]);

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-850 to-slate-900 text-white py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-blue-500/10 text-blue-400 border border-blue-500/20">
            <Building2 className="w-4 h-4" />
            <span>End-to-End Apartment Maintenance Platform</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-3xl mx-auto leading-tight">
            Transparent Maintenance & Complaint Tracking for Your Society
          </h1>

          <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            Residents raise maintenance issues with photos and track full lifecycle history. Admins manage priorities, resolve complaints, and broadcast priority notices.
          </p>

          {/* Quick Portal Action Buttons */}
          <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/login"
              className="px-6 py-3 rounded-xl font-semibold text-white bg-blue-600 hover:bg-blue-500 shadow-lg shadow-blue-600/30 transition-all flex items-center gap-2"
            >
              <span>Sign In to Portal</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/register"
              className="px-6 py-3 rounded-xl font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-all"
            >
              <span>Register as Resident</span>
            </Link>
          </div>

          {/* Demo Credentials Box */}
          <div className="pt-8 max-w-xl mx-auto">
            <div className="bg-slate-800/80 backdrop-blur-xs border border-slate-700/80 rounded-xl p-5 text-left shadow-xl">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-blue-400" />
                <span>Instant Demo Credentials</span>
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-700/50">
                  <span className="font-bold text-amber-400 block mb-1">Admin Account:</span>
                  <p className="text-slate-300 font-mono">admin@society.com</p>
                  <p className="text-slate-400 font-mono">AdminPass123!</p>
                </div>
                <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-700/50">
                  <span className="font-bold text-blue-400 block mb-1">Resident Account:</span>
                  <p className="text-slate-300 font-mono">alice@society.com</p>
                  <p className="text-slate-400 font-mono">ResidentPass123!</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Core Features & Architecture
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            Built for reliability, auditability, and speed.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Card 1 */}
          <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-lg w-fit mb-4">
              <History className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1.5">
              Full Status History
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Every status transition (Open → In Progress → Resolved) is permanently recorded with actor identity, timestamp, and optional technician notes.
            </p>
          </div>

          {/* Card 2 */}
          <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
            <div className="p-3 bg-rose-50 text-rose-600 rounded-lg w-fit mb-4">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1.5">
              Dynamic Overdue Detection
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Complaints open beyond the admin-configured threshold days are dynamically flagged overdue and automatically surfaced at the top.
            </p>
          </div>

          {/* Card 3 */}
          <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
            <div className="p-3 bg-amber-50 text-amber-600 rounded-lg w-fit mb-4">
              <Bell className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1.5">
              Notice Board & Pinned Alerts
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Admins broadcast announcements to all residents, with priority notices pinned to the top and dispatched via asynchronous email broadcast.
            </p>
          </div>

          {/* Card 4 */}
          <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-xs hover:shadow-md transition-shadow">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-lg w-fit mb-4">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-base mb-1.5">
              Role-Based Access Control
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              JWT-secured endpoints and protected pages ensuring residents only access their complaints while admins access society-wide controls.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
