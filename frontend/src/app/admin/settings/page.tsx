'use client';

import React, { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { Setting } from '@/lib/types';
import { Settings as SettingsIcon, Save, Loader2, CheckCircle2, AlertCircle, Clock, AlertTriangle } from 'lucide-react';

export default function AdminSettingsPage() {
  const [setting, setSetting] = useState<Setting | null>(null);
  const [thresholdDays, setThresholdDays] = useState<number>(3);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const fetchSettings = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await api.settings.getOverdueThreshold();
      setSetting(data);
      setThresholdDays(parseInt(data.value, 10) || 3);
    } catch (err: any) {
      setError(err.message || 'Failed to load system settings.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);

    if (thresholdDays < 1) {
      setError('Threshold must be at least 1 day.');
      return;
    }

    setIsSaving(true);
    try {
      const updated = await api.settings.updateOverdueThreshold(thresholdDays);
      setSetting(updated);
      setSuccessMsg(`Overdue threshold successfully updated to ${thresholdDays} days. All complaint overdue statuses have been recalculated dynamically.`);
    } catch (err: any) {
      setError(err.message || 'Failed to save settings.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className="p-2 bg-blue-500/10 text-blue-600 rounded-lg">
              <SettingsIcon className="w-5 h-5" />
            </div>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              System Settings & Thresholds
            </h1>
          </div>
          <p className="text-sm text-slate-500">
            Configure automated overdue detection and society maintenance policies
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8 space-y-6">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-6">
            {/* Overdue Threshold Setting */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                    <Clock className="w-4 h-4 text-blue-600" />
                    <span>Overdue Complaint Threshold (in Days)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    If an &quot;Open&quot; complaint remains unresolved beyond this limit, it is automatically marked overdue and pinned to the top of the admin complaint list.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <input
                  type="number"
                  min={1}
                  max={90}
                  required
                  value={thresholdDays}
                  onChange={(e) => setThresholdDays(parseInt(e.target.value, 10) || 1)}
                  className="w-28 px-3 py-2 text-base font-bold bg-slate-50 border border-slate-300 rounded-xl focus:bg-white focus:ring-2 focus:ring-blue-500 text-center"
                />
                <span className="text-sm font-semibold text-slate-700">Days</span>

                <div className="flex items-center gap-1.5 ml-auto">
                  {[1, 2, 3, 5, 7].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setThresholdDays(preset)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all ${
                        thresholdDays === preset
                          ? 'bg-blue-50 text-blue-700 border-blue-300 ring-1 ring-blue-400'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {preset} {preset === 1 ? 'day' : 'days'}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-start gap-2.5 text-xs text-slate-600">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <p>
                  <strong>How it works:</strong> The overdue condition is evaluated dynamically upon query time. Updating this threshold immediately updates all calculations on the Admin Dashboard and Complaints list without requiring manual recalculation or background sync jobs.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="px-6 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider text-white bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-600/20 transition-all disabled:opacity-50 flex items-center gap-2"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save Configuration</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
