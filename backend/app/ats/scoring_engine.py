import re
from dataclasses import dataclass

from app.ats.parser import (
    detect_sections,
    estimate_years,
    extract_required_skills,
    extract_skills,
    keyword_overlap,
    normalize_text,
)
from app.ats.taxonomy import ACTION_VERBS
from app.schemas.analysis import AtsScore, CandidateType, ScoreComponent


@dataclass(frozen=True)
class ScoringResult:
    ats_score: AtsScore
    matched_skills: list[str]
    missing_skills: list[str]
    optimization_suggestions: list[str]
    candidate_insights: list[str]
    recommended_job_titles: list[str]


class DeterministicAtsScoringEngine:
    """Transparent ATS-like scoring. No LLM calls are used here."""

    weights = {
        "skill_match": 0.30,
        "keyword_alignment": 0.18,
        "experience_fit": 0.16,
        "section_completeness": 0.14,
        "impact_quality": 0.12,
        "ats_format": 0.10,
    }

    def analyze(
        self,
        *,
        resume_text: str,
        job_description: str,
        candidate_type: CandidateType,
    ) -> ScoringResult:
        resume_skills = extract_skills(resume_text)
        required_skills = extract_required_skills(job_description) or extract_skills(job_description)
        matched_skills = sorted(resume_skills & required_skills)
        missing_skills = sorted(required_skills - resume_skills)

        components = [
            self._score_skill_match(matched_skills, required_skills),
            self._score_keyword_alignment(resume_text, job_description),
            self._score_experience_fit(resume_text, job_description, candidate_type),
            self._score_section_completeness(resume_text, job_description, candidate_type),
            self._score_impact_quality(resume_text),
            self._score_ats_format(resume_text),
        ]
        penalties = self._penalties(resume_text, job_description, missing_skills)
        total = sum(component.score * component.weight for component in components)
        penalty_value = min(len(penalties) * 2.5, 12.5)
        total_score = max(0, min(100, round(total - penalty_value, 2)))
        interview_probability = self._interview_probability(total_score, len(matched_skills), len(missing_skills))

        return ScoringResult(
            ats_score=AtsScore(
                total_score=total_score,
                interview_probability=interview_probability,
                components=components,
                penalties=penalties,
            ),
            matched_skills=matched_skills,
            missing_skills=missing_skills,
            optimization_suggestions=self._suggestions(missing_skills, components, candidate_type),
            candidate_insights=self._candidate_insights(resume_text, candidate_type, total_score),
            recommended_job_titles=self._job_titles(resume_skills, candidate_type),
        )

    def _score_skill_match(self, matched_skills: list[str], required_skills: set[str]) -> ScoreComponent:
        score = 70 if not required_skills else (len(matched_skills) / len(required_skills)) * 100
        return ScoreComponent(
            name="Skill Match",
            score=round(min(score, 100), 2),
            weight=self.weights["skill_match"],
            explanation=f"Matched {len(matched_skills)} of {len(required_skills)} required skills.",
        )

    def _score_keyword_alignment(self, resume_text: str, job_description: str) -> ScoreComponent:
        score = min(keyword_overlap(resume_text, job_description) * 140, 100)
        return ScoreComponent(
            name="Keyword Alignment",
            score=round(score, 2),
            weight=self.weights["keyword_alignment"],
            explanation="Measures overlap with important job description terms after stop-word filtering.",
        )

    def _score_experience_fit(
        self,
        resume_text: str,
        job_description: str,
        candidate_type: CandidateType,
    ) -> ScoreComponent:
        resume_years = estimate_years(resume_text)
        required_years = estimate_years(job_description)
        if candidate_type == "student":
            score = 90 if resume_years <= max(required_years, 2) else 72
        elif required_years == 0:
            score = 82 if resume_years >= 1 else 62
        else:
            score = min((resume_years / required_years) * 100, 100)
        return ScoreComponent(
            name="Experience Fit",
            score=round(score, 2),
            weight=self.weights["experience_fit"],
            explanation=f"Resume indicates {resume_years} years against {required_years or 'unspecified'} required years.",
        )

    def _score_section_completeness(
        self,
        resume_text: str,
        job_description: str,
        candidate_type: CandidateType,
    ) -> ScoreComponent:
        expected = {"summary", "skills", "education", "projects"}
        if candidate_type == "experienced":
            expected.add("experience")
        
        jd_lower = job_description.lower()
        if "certification" in jd_lower or "certified" in jd_lower or "license" in jd_lower or "credential" in jd_lower:
            expected.add("certifications")

        detected = detect_sections(resume_text)
        matched = detected & expected
        missing = expected - detected
        score = (len(matched) / len(expected)) * 100
        
        explanation = f"Detected: {', '.join(sorted(matched)) or 'none'}."
        if missing:
            explanation += f" Missing: {', '.join(sorted(missing))}."
            
        return ScoreComponent(
            name="Section Completeness",
            score=round(score, 2),
            weight=self.weights["section_completeness"],
            explanation=explanation,
        )

    def _score_impact_quality(self, resume_text: str) -> ScoreComponent:
        normalized = normalize_text(resume_text)
        metrics = len(re.findall(r"\b\d+%|\$\d+|\b\d+x\b|\b\d+\+", normalized))
        verbs = sum(1 for verb in ACTION_VERBS if verb in normalized)
        score = min((metrics * 18) + (verbs * 5), 100)
        
        explanation = f"Found {metrics} metrics and {verbs} action verbs. Add more numbers, metrics, and strong action verbs."
        
        return ScoreComponent(
            name="Measurable Impact",
            score=round(score, 2),
            weight=self.weights["impact_quality"],
            explanation=explanation,
        )

    def _score_ats_format(self, resume_text: str) -> ScoreComponent:
        penalties = 0
        if "|" in resume_text or "\t" in resume_text:
            penalties += 15
        if len(resume_text) < 1200:
            penalties += 12
        if re.search(r"image|graphic|photo|table", normalize_text(resume_text)):
            penalties += 10
        score = max(55, 100 - penalties)
        return ScoreComponent(
            name="ATS Format",
            score=round(score, 2),
            weight=self.weights["ats_format"],
            explanation="Checks plain-text readability and common ATS parsing risks.",
        )

    def _penalties(self, resume_text: str, job_description: str, missing_skills: list[str]) -> list[str]:
        penalties: list[str] = []
        if missing_skills:
            penalties.append("Required skills are missing from the resume.")
        if len(resume_text.split()) < 250:
            penalties.append("Resume appears too short for a complete ATS profile.")
        if not re.search(r"\b\d+%|\$\d+|\b\d+x\b|\b\d+\+", resume_text.lower()):
            penalties.append("Resume lacks quantified achievements.")
        if "references available" in resume_text.lower():
            penalties.append("Outdated filler phrase detected.")
        
        # Certifications check
        jd_lower = job_description.lower()
        if ("certification" in jd_lower or "certified" in jd_lower or "license" in jd_lower or "credential" in jd_lower) and "certifications" not in detect_sections(resume_text):
            penalties.append("Job description requests certifications, but none were detected in the resume.")

        return penalties

    def _suggestions(
        self,
        missing_skills: list[str],
        components: list[ScoreComponent],
        candidate_type: CandidateType,
    ) -> list[str]:
        suggestions = []
        if missing_skills:
            suggestions.append("Add credible evidence for these missing skills: " + ", ".join(missing_skills[:8]))
        low_components = [component.name for component in components if component.score < 70]
        if low_components:
            suggestions.append("Improve low-scoring areas: " + ", ".join(low_components))
        if candidate_type == "student":
            suggestions.append("Emphasize academic projects, internships, coursework, and measurable project outcomes.")
        else:
            suggestions.append("Lead experience bullets with business impact, scale, ownership, and metrics.")
        return suggestions

    def _candidate_insights(
        self,
        resume_text: str,
        candidate_type: CandidateType,
        total_score: float,
    ) -> list[str]:
        if candidate_type == "student":
            baseline = "Student profile detected; projects and internships carry higher scoring weight."
        else:
            baseline = "Experienced profile detected; recent role impact and skill depth are most important."
        length_note = "Resume has enough detail for screening." if len(resume_text.split()) > 450 else "Add more role/project detail."
        return [baseline, length_note, f"Deterministic ATS score band: {self._score_band(total_score)}."]

    def _job_titles(self, resume_skills: set[str], candidate_type: CandidateType) -> list[str]:
        if {"react", "typescript"} & resume_skills:
            titles = ["Frontend Engineer", "React Developer"]
        elif {"python", "fastapi", "sqlalchemy"} & resume_skills:
            titles = ["Backend Engineer", "Python Developer"]
        elif {"machine learning", "llm", "nlp"} & resume_skills:
            titles = ["AI Engineer", "Machine Learning Engineer"]
        else:
            titles = ["Software Engineer", "Application Developer"]
        if candidate_type == "student":
            return [f"Junior {title}" for title in titles]
        return titles

    def _interview_probability(self, score: float, matched_count: int, missing_count: int) -> float:
        # Perfect match yields 100% interview probability
        if score >= 99.0 and missing_count == 0:
            return 100.0

        skill_signal = min(matched_count * 2.2, 16) - min(missing_count * 2.8, 18)
        probability = (score * 0.78) + skill_signal
        return round(max(5, min(100, probability)), 2)

    def _score_band(self, score: float) -> str:
        if score >= 85:
            return "strong"
        if score >= 70:
            return "competitive"
        if score >= 55:
            return "needs optimization"
        return "high risk"
