import React from 'react';
import { Building2, Heart } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto py-6">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <Building2 className="w-4 h-4 text-blue-600" />
          <span className="font-semibold text-slate-700">Society Maintenance Portal</span>
          <span>• Production Ready</span>
        </div>
        <div className="flex items-center gap-1">
          <span>Complete Apartment Complaint Lifecycle & Notice Tracking</span>
        </div>
      </div>
    </footer>
  );
};
