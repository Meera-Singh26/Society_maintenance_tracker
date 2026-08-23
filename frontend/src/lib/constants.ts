import { ComplaintCategory, ComplaintPriority, ComplaintStatus } from './types';

export const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Plumbing',
  'Electrical',
  'Elevator',
  'Carpentry',
  'Common Area',
  'Sanitation',
  'Security',
  'Others',
];

export const COMPLAINT_STATUSES: ComplaintStatus[] = [
  'Open',
  'In Progress',
  'Resolved',
];

export const COMPLAINT_PRIORITIES: ComplaintPriority[] = [
  'Low',
  'Medium',
  'High',
];

export const CATEGORY_COLORS: Record<ComplaintCategory, { bg: string; text: string; border: string }> = {
  Plumbing: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200' },
  Electrical: { bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-200' },
  Elevator: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200' },
  Carpentry: { bg: 'bg-orange-50', text: 'text-orange-700', border: 'border-orange-200' },
  'Common Area': { bg: 'bg-teal-50', text: 'text-teal-700', border: 'border-teal-200' },
  Sanitation: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  Security: { bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-200' },
  Others: { bg: 'bg-slate-50', text: 'text-slate-700', border: 'border-slate-200' },
};
