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


import re

def parse_rewrite_output(text: str) -> tuple[str, list[str]]:
    # Split the output into rewritten resume and notes
    markers = [
        r"(?:^|\n)\s*2\.\s*Short\s+notes",
        r"(?:^|\n)\s*2\.\s*Notes",
        r"(?:^|\n)\s*Short\s+notes\s+explaining",
        r"(?:^|\n)\s*Short\s+notes\s*:",
        r"(?:^|\n)\s*Improvements\s*:",
        r"(?:^|\n)\s*Notes\s*:"
    ]
    
    split_index = -1
    for marker in markers:
        match = re.search(marker, text, re.IGNORECASE)
        if match:
            split_index = match.start()
            break
            
    if split_index != -1:
        resume_part = text[:split_index].strip()
        notes_part = text[split_index:].strip()
        
        # Clean potential section headers like "1. Rewritten resume text"
        resume_part = re.sub(r"^\s*1\.\s*Rewritten\s+resume\s+text\s*", "", resume_part, flags=re.IGNORECASE).strip()
        resume_part = re.sub(r"^\s*1\.\s*Rewritten\s+resume\s*:\s*", "", resume_part, flags=re.IGNORECASE).strip()
        
        # Extract lines that look like list items for the notes
        notes = []
        for line in notes_part.split("\n"):
            line_stripped = line.strip()
            if not line_stripped:
                continue
            # Skip lines matching the header
            if any(re.match(m.replace(r"(?:^|\n)\s*", ""), line_stripped, re.IGNORECASE) for m in markers if not m.startswith(r"(?:^|\n)\s*")):
                continue
            if re.match(r"^2\.\s*Short\s+notes", line_stripped, re.IGNORECASE) or re.match(r"^Short\s+notes", line_stripped, re.IGNORECASE):
                continue
            
            # Remove bullet markers like -, *, •, numbers
            cleaned_line = re.sub(r"^[-*•◦▪\d+\.]\s*", "", line_stripped).strip()
            if cleaned_line:
                notes.append(cleaned_line)
                
        if not notes:
            notes = ["AI rewrite preserves facts and targets the supplied job description."]
            
        return resume_part, notes
    else:
        cleaned_text = re.sub(r"^\s*1\.\s*Rewritten\s+resume\s+text\s*", "", text, flags=re.IGNORECASE).strip()
        cleaned_text = re.sub(r"^\s*1\.\s*Rewritten\s+resume\s*:\s*", "", cleaned_text, flags=re.IGNORECASE).strip()
        return cleaned_text, ["AI rewrite preserves facts and targets the supplied job description."]


@router.post("/rewrite", response_model=RewriteResponse)
async def rewrite_resume(payload: RewriteRequest) -> RewriteResponse:
    result = await rewrite_provider.rewrite_resume(
        resume_text=payload.resume_text,
        job_description=payload.job_description,
        candidate_type=payload.candidate_type,
    )
    rewritten_resume, notes = parse_rewrite_output(result.text)
    return RewriteResponse(
        provider=result.provider,
        rewritten_resume=rewritten_resume,
        notes=notes,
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
