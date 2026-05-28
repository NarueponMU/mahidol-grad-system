import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../lib/apiClient';
import { Student, PaginatedResponse, StudentFilters, RefData, UploadResult } from '../types';

// ── Keys ────────────────────────────────────────────────────────
export const studentKeys = {
  all:     () => ['students'] as const,
  lists:   () => [...studentKeys.all(), 'list'] as const,
  list:    (filters: StudentFilters) => [...studentKeys.lists(), filters] as const,
  detail:  (id: string) => [...studentKeys.all(), 'detail', id] as const,
  refs:    () => ['studentRefs'] as const,
};

// ── Queries ─────────────────────────────────────────────────────
export function useStudents(filters: StudentFilters) {
  return useQuery({
    queryKey: studentKeys.list(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResponse<Student>>('/api/students', {
        params: filters,
      });
      return data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useStudent(id: string) {
  return useQuery({
    queryKey: studentKeys.detail(id),
    queryFn: async () => {
      const { data } = await apiClient.get<Student>(`/api/students/${id}`);
      return data;
    },
    enabled: !!id,
  });
}

export function useStudentRefs() {
  return useQuery({
    queryKey: studentKeys.refs(),
    queryFn: async () => {
      const { data } = await apiClient.get<RefData>('/api/students/refs');
      return data;
    },
    staleTime: Infinity,
  });
}

// ── Mutations ────────────────────────────────────────────────────
export function useCreateStudent() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (student: Omit<Student, 'created_at' | 'updated_at'>) =>
      apiClient.post('/api/students', student).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: studentKeys.lists() });
    },
  });
}

export function useUpdateStudent(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (student: Partial<Student>) =>
      apiClient.put(`/api/students/${id}`, student).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: studentKeys.lists() });
      qc.invalidateQueries({ queryKey: studentKeys.detail(id) });
    },
  });
}

export function useUploadStudents() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => {
      const form = new FormData();
      form.append('file', file);
      return apiClient
        .post<UploadResult>('/api/students/upload', form, {
          headers: { 'Content-Type': 'multipart/form-data' },
        })
        .then((r) => r.data);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: studentKeys.lists() });
    },
  });
}
