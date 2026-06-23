from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.analysis import (
    AnalysisRequest,
    ResumeAnalysisResponse,
    RewriteRequest,
    RewriteResponse,
    ChatRequest,
    ChatResponse,
    OptimizeBulletRequest,
    OptimizeBulletResponse,
    CertificationsSuggestRequest,
    CertificationsSuggestResponse,
)
from app.schemas.jobs import JobRecommendationResponse
from app.services.ai_provider import ResumeRewriteProvider, ResumeChatProvider, ResumeBulletOptimizerProvider, ResumeCertificationsSuggesterProvider
from app.services.analysis_service import AnalysisService
from app.services.job_service import JobRecommendationService
from app.services.resume_extraction_service import ResumeExtractionService

router = APIRouter(prefix="/resume", tags=["resume"])
analysis_service = AnalysisService()
job_service = JobRecommendationService()
rewrite_provider = ResumeRewriteProvider()
chat_provider = ResumeChatProvider()
bullet_optimizer = ResumeBulletOptimizerProvider()
certifications_suggester = ResumeCertificationsSuggesterProvider()
extraction_service = ResumeExtractionService()


@router.post("/analyze", response_model=ResumeAnalysisResponse)
def analyze_resume(payload: AnalysisRequest, db: Session = Depends(get_db)) -> ResumeAnalysisResponse:
    return analysis_service.analyze(db, payload)


@router.post("/extract")
async def extract_resume(file: UploadFile = File(...)) -> dict[str, str | int]:
    return await extraction_service.extract_text(file)


@router.post("/rewrite", response_model=RewriteResponse)
async def rewrite_resume(payload: RewriteRequest) -> RewriteResponse:
    result = await rewrite_provider.rewrite_resume(
        resume_text=payload.resume_text,
        job_description=payload.job_description,
        candidate_type=payload.candidate_type,
    )
    return RewriteResponse(
        provider=result.provider,
        rewritten_resume=result.text,
        notes=["AI rewrite preserves facts and targets the supplied job description."],
    )


@router.post("/recommendations", response_model=JobRecommendationResponse)
def recommend_jobs(payload: AnalysisRequest) -> JobRecommendationResponse:
    return job_service.recommend(payload.resume_text)


@router.post("/chat", response_model=ChatResponse)
async def chat_about_resume(payload: ChatRequest) -> ChatResponse:
    result = await chat_provider.chat(
        resume_text=payload.resume_text,
        job_description=payload.job_description,
        message=payload.message,
        history=[{"role": h.role, "content": h.content} for h in payload.history],
    )
    return ChatResponse(
        provider=result.provider,
        reply=result.text,
    )


@router.post("/optimize-bullet", response_model=OptimizeBulletResponse)
async def optimize_bullet(payload: OptimizeBulletRequest) -> OptimizeBulletResponse:
    result = await bullet_optimizer.optimize_bullet(
        bullet_text=payload.bullet_text,
        job_description=payload.job_description,
    )
    import json
    raw_text = result.text.strip()
    if raw_text.startswith("```"):
        lines = raw_text.split("\n")
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines[-1].startswith("```"):
            lines = lines[:-1]
        raw_text = "\n".join(lines).strip()
    try:
        suggestions = json.loads(raw_text)
        if not isinstance(suggestions, list):
            suggestions = [raw_text]
    except Exception:
        suggestions = [line.strip().replace("- ", "").replace("* ", "") for line in raw_text.split("\n") if line.strip()]
        suggestions = [s for s in suggestions if s][:3]
    return OptimizeBulletResponse(
        provider=result.provider,
        suggestions=suggestions,
    )


@router.post("/suggest-certifications", response_model=CertificationsSuggestResponse)
async def suggest_certifications(payload: CertificationsSuggestRequest) -> CertificationsSuggestResponse:
    result = await certifications_suggester.suggest_certifications(
        resume_text=payload.resume_text,
        job_description=payload.job_description,
    )
    import json
    raw_text = result.text.strip()
    if raw_text.startswith("```"):
        lines = raw_text.split("\n")
        if lines[0].startswith("```"):
            lines = lines[1:]
        if lines[-1].startswith("```"):
            lines = lines[:-1]
        raw_text = "\n".join(lines).strip()
    try:
        suggestions = json.loads(raw_text)
        if not isinstance(suggestions, list):
            suggestions = []
    except Exception:
        suggestions = []
        
    return CertificationsSuggestResponse(
        provider=result.provider,
        suggestions=suggestions,
    )
