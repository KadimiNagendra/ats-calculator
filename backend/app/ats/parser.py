import re

from app.ats.taxonomy import ATS_SECTION_HEADERS, SKILL_TAXONOMY

WORD_PATTERN = re.compile(r"[a-zA-Z][a-zA-Z0-9+#.\-/]*")
YEAR_PATTERN = re.compile(r"(\d+)\+?\s*(?:years|yrs|year)")


def normalize_text(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower()).strip()


def tokenize(text: str) -> list[str]:
    return [match.group(0).lower() for match in WORD_PATTERN.finditer(text)]


def extract_skills(text: str) -> set[str]:
    normalized = normalize_text(text)
    found: set[str] = set()
    for skills in SKILL_TAXONOMY.values():
        for skill in skills:
            if skill in normalized:
                found.add(skill)
    return found


def extract_required_skills(job_description: str) -> set[str]:
    skills = extract_skills(job_description)
    required_fragments = re.findall(
        r"(?:required|must have|requirements|skills)[:\-\s]+([^.;\n]+)",
        normalize_text(job_description),
    )
    for fragment in required_fragments:
        skills.update(extract_skills(fragment))
    return skills


def estimate_years(text: str) -> int:
    years = [int(match.group(1)) for match in YEAR_PATTERN.finditer(normalize_text(text))]
    return max(years, default=0)


def detect_sections(text: str) -> set[str]:
    detected: set[str] = set()
    for line in text.splitlines():
        cleaned = line.strip()
        # Remove leading hashes (markdown headers)
        cleaned = re.sub(r'^#+\s*', '', cleaned)
        # Remove leading bullets/asterisks/dashes
        cleaned = re.sub(r'^[-*•◦▪]\s*', '', cleaned)
        cleaned = cleaned.strip().lower().rstrip(":")
        for section, headers in ATS_SECTION_HEADERS.items():
            if cleaned in headers:
                detected.add(section)
    return detected


def keyword_overlap(resume_text: str, job_description: str) -> float:
    resume_words = set(tokenize(resume_text))
    jd_words = {
        word
        for word in tokenize(job_description)
        if len(word) > 3 and word not in {"with", "that", "this", "from", "will", "have"}
    }
    if not jd_words:
        return 0
    return len(resume_words & jd_words) / len(jd_words)
