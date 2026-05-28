export interface Student {
  id: string;
  title: string;
  first_name_th: string;
  middle_name_th?: string | null;
  last_name_th: string;
  first_name_en: string;
  middle_name_en?: string | null;
  last_name_en: string;
  gender: string;
  curriculum_code: string;
  curriculum_type: string;
  mu_email?: string | null;
  non_mu_email?: string | null;
  student_status: string;
  graduation_date?: string | null;
  last_semester?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Thesis {
  student_id: string;
  thesis_title?: string | null;
  thesis_type?: string | null;
  primary_advisor?: string | null;
  co_advisor?: string | null;
  order_number?: string | null;
  order_date?: string | null;
  // Joined student fields
  title?: string;
  first_name_th?: string;
  last_name_th?: string;
  first_name_en?: string;
  last_name_en?: string;
  curriculum_code?: string;
  curriculum_type?: string;
  student_status?: string;
  created_at?: string;
  updated_at?: string;
}

export interface ThesisExam {
  student_id: string;
  order_number?: string | null;
  order_date?: string | null;
  proposal_date?: string | null;
  defense_date?: string | null;
  committee_members?: string[] | null;
  exam_result?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface SystemLog {
  id: number;
  user_id: string;
  username: string;
  role: string;
  action_type: 'INSERT' | 'UPDATE' | 'DELETE' | 'UPLOAD';
  target_table: string;
  target_id: string;
  payload: {
    before: Record<string, unknown> | null;
    after: Record<string, unknown> | null;
    meta?: Record<string, unknown>;
  };
  timestamp: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface RefData {
  curricula:       Array<{ code: string; name_th: string }>;
  genders:         Array<{ code: string; label: string }>;
  titles:          Array<{ title: string }>;
  curriculumTypes: Array<{ type_name: string }>;
}

export interface ValidationError {
  row: number;
  field: string;
  message: string;
}

export interface UploadResult {
  totalRows: number;
  successCount: number;
  errorCount: number;
  errors: ValidationError[];
  inserted: string[];
}

export type UserRole = 'admin' | 'staff';

export interface StudentFilters {
  keyword?: string;
  curriculum_code?: string;
  curriculum_type?: string;
  student_status?: string;
  gender?: string;
  page?: number;
  pageSize?: number;
  sortField?: string;
  sortOrder?: 'asc' | 'desc';
}
