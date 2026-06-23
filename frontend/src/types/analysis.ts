export type CandidateType = 'student' | 'experienced';

export interface AnalysisRequest {
  resume_text: string;
  job_description: string;
  candidate_type: CandidateType;
}

export interface ScoreComponent {
  name: string;
  score: number;
  weight: number;
  explanation: string;
}

export interface AtsScore {
  total_score: number;
  interview_probability: number;
  components: ScoreComponent[];
  penalties: string[];
}

export interface ResumeAnalysisResponse {
  ats_score: AtsScore;
  matched_skills: string[];
  missing_skills: string[];
  optimization_suggestions: string[];
  candidate_insights: string[];
  recommended_job_titles: string[];
}

export interface RewriteResponse {
  provider: string;
  rewritten_resume: string;
  notes: string[];
}

export interface JobRecommendation {
  title: string;
  company: string;
  location: string;
  match_score: number;
  required_skills: string[];
  missing_skills: string[];
}

export interface JobRecommendationResponse {
  recommendations: JobRecommendation[];
}

export interface ResumeExtractionResponse {
  filename: string;
  content_type: string;
  text: string;
  character_count: number;
  word_count: number;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ChatRequest {
  resume_text: string;
  job_description: string;
  message: string;
  history: ChatMessage[];
}

export interface ChatResponse {
  provider: string;
  reply: string;
}

export interface OptimizeBulletRequest {
  bullet_text: string;
  job_description: string;
}

export interface OptimizeBulletResponse {
  provider: string;
  suggestions: string[];
}

export interface CertificationSuggestionItem {
  name: string;
  issuer: string;
  reason: string;
  difficulty: string;
}

export interface CertificationsSuggestRequest {
  resume_text: string;
  job_description: string;
}

export interface CertificationsSuggestResponse {
  provider: string;
  suggestions: CertificationSuggestionItem[];
}

