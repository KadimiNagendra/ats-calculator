import { api } from './client';
import type {
  AnalysisRequest,
  JobRecommendationResponse,
  ResumeAnalysisResponse,
  ResumeExtractionResponse,
  RewriteResponse,
  ChatRequest,
  ChatResponse,
  OptimizeBulletRequest,
  OptimizeBulletResponse,
  CertificationsSuggestRequest,
  CertificationsSuggestResponse,
} from '../types/analysis';

export async function analyzeResume(payload: AnalysisRequest) {
  const response = await api.post<ResumeAnalysisResponse>('/resume/analyze', payload);
  return response.data;
}

export async function rewriteResume(payload: AnalysisRequest) {
  const response = await api.post<RewriteResponse>('/resume/rewrite', payload);
  return response.data;
}

export async function recommendJobs(payload: AnalysisRequest) {
  const response = await api.post<JobRecommendationResponse>('/resume/recommendations', payload);
  return response.data;
}

export async function extractResume(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await api.post<ResumeExtractionResponse>('/resume/extract', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function chatAboutResume(payload: ChatRequest) {
  const response = await api.post<ChatResponse>('/resume/chat', payload);
  return response.data;
}

export async function optimizeBullet(payload: OptimizeBulletRequest) {
  const response = await api.post<OptimizeBulletResponse>('/resume/optimize-bullet', payload);
  return response.data;
}

export async function getProfile(userId?: string) {
  const url = userId ? `/profile?user_id=${userId}` : '/profile';
  const response = await api.get<{ id: string; user_id: string | null; profile_data: any }>(url);
  return response.data;
}

export async function saveProfile(payload: { user_id?: string; profile_data: any }) {
  const response = await api.post<{ id: string; user_id: string | null; profile_data: any }>('/profile', payload);
  return response.data;
}

export async function suggestCertifications(payload: CertificationsSuggestRequest) {
  const response = await api.post<CertificationsSuggestResponse>('/resume/suggest-certifications', payload);
  return response.data;
}
