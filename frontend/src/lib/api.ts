import {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
  DashboardStats,
  Notice,
  Setting,
  User,
} from './types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const API_PREFIX = `${API_BASE_URL}/api/v1`;

function getToken(): string | null {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('society_auth_token');
  }
  return null;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers = new Headers(options.headers || {});

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const url = `${API_PREFIX}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorDetail = 'An unexpected error occurred.';
    try {
      const errorData = await response.json();
      errorDetail = errorData.detail || errorData.message || JSON.stringify(errorData);
    } catch {
      errorDetail = `HTTP ${response.status}: ${response.statusText}`;
    }
    throw new Error(errorDetail);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

export const api = {
  // Auth
  auth: {
    login: async (credentials: { email: string; password: string }) => {
      return request<{ access_token: string; token_type: string; user: User }>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify(credentials),
        }
      );
    },
    register: async (userData: {
      name: string;
      email: string;
      password: string;
      flat_number?: string;
      phone_number?: string;
    }) => {
      return request<{ access_token: string; token_type: string; user: User }>(
        '/auth/register',
        {
          method: 'POST',
          body: JSON.stringify(userData),
        }
      );
    },
    getMe: async () => {
      return request<User>('/auth/me');
    },
  },

  // Complaints
  complaints: {
    raiseComplaint: async (data: {
      title: string;
      category: ComplaintCategory;
      description: string;
      photo_url?: string | null;
    }) => {
      return request<Complaint>('/complaints/', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    getMyComplaints: async () => {
      return request<Complaint[]>('/complaints/my');
    },
    getAllComplaints: async (filters?: {
      category?: string;
      status?: string;
      priority?: string;
      start_date?: string;
      end_date?: string;
      is_overdue_only?: boolean;
      search?: string;
    }) => {
      const queryParams = new URLSearchParams();
      if (filters?.category) queryParams.append('category', filters.category);
      if (filters?.status) queryParams.append('status', filters.status);
      if (filters?.priority) queryParams.append('priority', filters.priority);
      if (filters?.start_date) queryParams.append('start_date', filters.start_date);
      if (filters?.end_date) queryParams.append('end_date', filters.end_date);
      if (filters?.is_overdue_only !== undefined)
        queryParams.append('is_overdue_only', String(filters.is_overdue_only));
      if (filters?.search) queryParams.append('search', filters.search);

      const qs = queryParams.toString();
      return request<Complaint[]>(`/complaints/${qs ? `?${qs}` : ''}`);
    },
    getDetail: async (id: string) => {
      return request<Complaint>(`/complaints/${id}`);
    },
    updateStatus: async (id: string, status: ComplaintStatus, note?: string) => {
      return request<Complaint>(`/complaints/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, note }),
      });
    },
    updatePriority: async (id: string, priority: ComplaintPriority) => {
      return request<Complaint>(`/complaints/${id}/priority`, {
        method: 'PATCH',
        body: JSON.stringify({ priority }),
      });
    },
  },

  // Notices
  notices: {
    getNotices: async () => {
      return request<Notice[]>('/notices/');
    },
    createNotice: async (data: { title: string; body: string; is_important: boolean }) => {
      return request<Notice>('/notices/', {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },
    deleteNotice: async (id: string) => {
      return request<void>(`/notices/${id}`, {
        method: 'DELETE',
      });
    },
  },

  // Dashboard
  dashboard: {
    getStats: async () => {
      return request<DashboardStats>('/dashboard/stats');
    },
  },

  // Settings
  settings: {
    getOverdueThreshold: async () => {
      return request<Setting>('/settings/overdue-threshold');
    },
    updateOverdueThreshold: async (days: number) => {
      return request<Setting>('/settings/overdue-threshold', {
        method: 'PUT',
        body: JSON.stringify({ value: String(days) }),
      });
    },
  },

  // Uploads
  uploads: {
    uploadPhoto: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return request<{ url: string; filename: string; content_type: string }>(
        '/uploads/photo',
        {
          method: 'POST',
          body: formData,
        }
      );
    },
  },
};

export function getFullMediaUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${API_BASE_URL}${path}`;
}
