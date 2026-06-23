from typing import Literal

from pydantic import BaseModel, Field

CandidateType = Literal["student", "experienced"]


class AnalysisRequest(BaseModel):
    resume_text: str = Field(min_length=100)
    job_description: str = Field(min_length=50)
    candidate_type: CandidateType = "experienced"


class ScoreComponent(BaseModel):
    name: str
    score: float
    weight: float
    explanation: str


class AtsScore(BaseModel):
    total_score: float
    interview_probability: float
    components: list[ScoreComponent]
    penalties: list[str]


class ResumeAnalysisResponse(BaseModel):
    ats_score: AtsScore
    matched_skills: list[str]
    missing_skills: list[str]
    optimization_suggestions: list[str]
    candidate_insights: list[str]
    recommended_job_titles: list[str]


class RewriteRequest(BaseModel):
    resume_text: str = Field(min_length=100)
    job_description: str = Field(min_length=50)
    candidate_type: CandidateType = "experienced"


class RewriteResponse(BaseModel):
    provider: str
    rewritten_resume: str
    notes: list[str]


class ChatMessage(BaseModel):
    role: str
    content: str


class ChatRequest(BaseModel):
    resume_text: str
    job_description: str
    message: str
    history: list[ChatMessage] = []


class ChatResponse(BaseModel):
    provider: str
    reply: str


class OptimizeBulletRequest(BaseModel):
    bullet_text: str = Field(..., min_length=5)
    job_description: str = ""


class OptimizeBulletResponse(BaseModel):
    provider: str
    suggestions: list[str]


class CertificationSuggestionItem(BaseModel):
    name: str
    issuer: str
    reason: str
    difficulty: str


class CertificationsSuggestRequest(BaseModel):
    resume_text: str = Field(..., min_length=100)
    job_description: str = Field(..., min_length=50)


class CertificationsSuggestResponse(BaseModel):
    provider: str
    suggestions: list[CertificationSuggestionItem]


