import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from '../lib/apiClient';
import { Thesis, ThesisExam, PaginatedResponse, SystemLog } from '../types';

// ── Thesis Keys ─────────────────────────────────────────────────
export const thesisKeys = {
  all:    () => ['theses'] as const,
  lists:  () => [...thesisKeys.all(), 'list'] as const,
  list:   (f: object) => [...thesisKeys.lists(), f] as const,
  detail: (sid: string) => [...thesisKeys.all(), 'detail', sid] as const,
  exam:   (sid: string) => [...thesisKeys.all(), 'exam', sid] as const,
};

export function useTheses(filters: { keyword?: string; curriculum_code?: string; page?: number; pageSize?: number }) {
  return useQuery({
    queryKey: thesisKeys.list(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResponse<Thesis>>('/api/theses', { params: filters });
      return data;
    },
    placeholderData: (prev) => prev,
  });
}

export function useThesis(studentId: string) {
  return useQuery({
    queryKey: thesisKeys.detail(studentId),
    queryFn: async () => {
      const { data } = await apiClient.get<Thesis>(`/api/theses/${studentId}`);
      return data;
    },
    enabled: !!studentId,
    retry: false,
  });
}

export function useCreateThesis() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (thesis: Partial<Thesis>) =>
      apiClient.post('/api/theses', thesis).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: thesisKeys.lists() }),
  });
}

export function useUpdateThesis(studentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (thesis: Partial<Thesis>) =>
      apiClient.put(`/api/theses/${studentId}`, thesis).then((r) => r.data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: thesisKeys.lists() });
      qc.invalidateQueries({ queryKey: thesisKeys.detail(studentId) });
    },
  });
}

// ── Exam ────────────────────────────────────────────────────────
export function useExam(studentId: string) {
  return useQuery({
    queryKey: thesisKeys.exam(studentId),
    queryFn: async () => {
      const { data } = await apiClient.get<ThesisExam>(`/api/theses/${studentId}/exam`);
      return data;
    },
    enabled: !!studentId,
    retry: false,
  });
}

export function useCreateExam(studentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (exam: Partial<ThesisExam>) =>
      apiClient.post(`/api/theses/${studentId}/exam`, exam).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: thesisKeys.exam(studentId) }),
  });
}

export function useUpdateExam(studentId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (exam: Partial<ThesisExam>) =>
      apiClient.put(`/api/theses/${studentId}/exam`, exam).then((r) => r.data),
    onSuccess: () => qc.invalidateQueries({ queryKey: thesisKeys.exam(studentId) }),
  });
}

// ── Logs Keys ────────────────────────────────────────────────────
export const logKeys = {
  all:   () => ['logs'] as const,
  lists: () => [...logKeys.all(), 'list'] as const,
  list:  (f: object) => [...logKeys.lists(), f] as const,
};

export function useLogs(filters: { action_type?: string; target_table?: string; username?: string; page?: number; pageSize?: number }) {
  return useQuery({
    queryKey: logKeys.list(filters),
    queryFn: async () => {
      const { data } = await apiClient.get<PaginatedResponse<SystemLog>>('/api/logs', { params: filters });
      return data;
    },
    placeholderData: (prev) => prev,
  });
}
