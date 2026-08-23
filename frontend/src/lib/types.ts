export type UserRole = 'resident' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  flat_number?: string | null;
  phone_number?: string | null;
  created_at: string;
}

export type ComplaintCategory =
  | 'Plumbing'
  | 'Electrical'
  | 'Elevator'
  | 'Carpentry'
  | 'Common Area'
  | 'Sanitation'
  | 'Security'
  | 'Others';

export type ComplaintStatus = 'Open' | 'In Progress' | 'Resolved';

export type ComplaintPriority = 'Low' | 'Medium' | 'High';

export interface ComplaintStatusHistory {
  id: string;
  complaint_id: string;
  from_status: ComplaintStatus | null;
  to_status: ComplaintStatus;
  actor_id?: string | null;
  note?: string | null;
  created_at: string;
  actor?: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    flat_number?: string | null;
  } | null;
}

export interface Complaint {
  id: string;
  title: string;
  category: ComplaintCategory;
  description: string;
  photo_url?: string | null;
  status: ComplaintStatus;
  priority: ComplaintPriority;
  resident_id: string;
  created_at: string;
  updated_at: string;
  resolved_at?: string | null;
  is_overdue: boolean;
  resident?: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    flat_number?: string | null;
  } | null;
  status_history: ComplaintStatusHistory[];
}

export interface Notice {
  id: string;
  title: string;
  body: string;
  is_important: boolean;
  posted_by?: string | null;
  created_at: string;
  updated_at: string;
  author?: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  } | null;
}

export interface StatusCount {
  status: string;
  count: number;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface DashboardStats {
  total_complaints: number;
  open_complaints: number;
  in_progress_complaints: number;
  resolved_complaints: number;
  overdue_complaints: number;
  total_residents: number;
  total_notices: number;
  by_status: { status: string; count: number }[];
  by_category: { category: string; count: number }[];
  overdue_threshold_days: number;
}

export interface Setting {
  key: string;
  value: string;
  description?: string | null;
  updated_at: string;
}
