from pydantic import BaseModel


class JobRecommendation(BaseModel):
    title: str
    company: str
    location: str
    match_score: float
    required_skills: list[str]
    missing_skills: list[str]


class JobRecommendationResponse(BaseModel):
    recommendations: list[JobRecommendation]
