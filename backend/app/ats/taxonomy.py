SKILL_TAXONOMY: dict[str, set[str]] = {
    "python": {"python", "fastapi", "django", "flask", "pandas", "numpy"},
    "javascript": {"javascript", "typescript", "react", "node", "next.js", "vite"},
    "cloud": {"aws", "amazon web services", "bedrock", "lambda", "s3", "ec2", "dynamodb"},
    "data": {"sql", "postgresql", "pgvector", "etl", "analytics", "tableau", "power bi"},
    "ml_ai": {"machine learning", "ai", "llm", "rag", "nlp", "prompt engineering"},
    "devops": {"docker", "kubernetes", "ci/cd", "github actions", "terraform"},
    "backend": {"api", "rest", "graphql", "microservices", "sqlalchemy", "pydantic"},
    "frontend": {"html", "css", "tailwind", "material ui", "react query", "responsive design"},
    "security": {"jwt", "oauth", "iam", "encryption", "authentication", "authorization"},
}

ATS_SECTION_HEADERS = {
    "summary": {"summary", "professional summary", "profile", "objective"},
    "skills": {"skills", "technical skills", "core competencies"},
    "experience": {"experience", "work experience", "professional experience", "employment"},
    "education": {"education", "academic background"},
    "projects": {"projects", "academic projects", "personal projects"},
    "certifications": {"certifications", "certificates", "licenses"},
}

ACTION_VERBS = {
    "built",
    "created",
    "designed",
    "developed",
    "implemented",
    "improved",
    "launched",
    "led",
    "optimized",
    "reduced",
    "shipped",
}
