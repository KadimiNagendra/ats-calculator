from decimal import Decimal

from sqlalchemy.orm import Session

from app.ats.scoring_engine import DeterministicAtsScoringEngine
from app.models.analysis import ResumeAnalysis
from app.schemas.analysis import AnalysisRequest, ResumeAnalysisResponse


class AnalysisService:
    def __init__(self) -> None:
        self.scoring_engine = DeterministicAtsScoringEngine()

    def analyze(self, db: Session, request: AnalysisRequest) -> ResumeAnalysisResponse:
        result = self.scoring_engine.analyze(
            resume_text=request.resume_text,
            job_description=request.job_description,
            candidate_type=request.candidate_type,
        )
        response = ResumeAnalysisResponse(
            ats_score=result.ats_score,
            matched_skills=result.matched_skills,
            missing_skills=result.missing_skills,
            optimization_suggestions=result.optimization_suggestions,
            candidate_insights=result.candidate_insights,
            recommended_job_titles=result.recommended_job_titles,
        )
        analysis = ResumeAnalysis(
            candidate_type=request.candidate_type,
            resume_text=request.resume_text,
            job_description=request.job_description,
            ats_score=Decimal(str(result.ats_score.total_score)),
            interview_probability=Decimal(str(result.ats_score.interview_probability)),
            score_breakdown=response.ats_score.model_dump(),
            analysis_payload=response.model_dump(),
        )
        db.add(analysis)
        db.commit()
        return response
