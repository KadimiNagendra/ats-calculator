from app.ats.parser import extract_skills
from app.schemas.jobs import JobRecommendation, JobRecommendationResponse


SAMPLE_JOBS = [
    {
        "title": "Python Backend Engineer",
        "company": "CloudScale Labs",
        "location": "Remote",
        "required_skills": ["python", "fastapi", "sql", "docker", "aws"],
    },
    {
        "title": "React Frontend Engineer",
        "company": "ProductIQ",
        "location": "Hybrid",
        "required_skills": ["react", "typescript", "tailwind", "material ui", "react query"],
    },
    {
        "title": "AI Application Engineer",
        "company": "ModelWorks",
        "location": "Remote",
        "required_skills": ["python", "llm", "rag", "aws", "bedrock"],
    },
]


class JobRecommendationService:
    def recommend(self, resume_text: str) -> JobRecommendationResponse:
        resume_skills = extract_skills(resume_text)
        recommendations: list[JobRecommendation] = []
        for job in SAMPLE_JOBS:
            required = set(job["required_skills"])
            matched = required & resume_skills
            missing = sorted(required - resume_skills)
            match_score = round((len(matched) / len(required)) * 100, 2)
            recommendations.append(
                JobRecommendation(
                    title=job["title"],
                    company=job["company"],
                    location=job["location"],
                    required_skills=job["required_skills"],
                    missing_skills=missing,
                    match_score=match_score,
                )
            )
        recommendations.sort(key=lambda item: item.match_score, reverse=True)
        return JobRecommendationResponse(recommendations=recommendations)
