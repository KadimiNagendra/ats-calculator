import json
import os
from dataclasses import dataclass

import boto3
from google import genai

from app.core.config import get_settings


@dataclass(frozen=True)
class AiResult:
    provider: str
    text: str


class ResumeRewriteProvider:
    def __init__(self) -> None:
        self.settings = get_settings()

    async def rewrite_resume(
        self,
        *,
        resume_text: str,
        job_description: str,
        candidate_type: str,
    ) -> AiResult:
        prompt = self._prompt(resume_text, job_description, candidate_type)
        try:
            return AiResult(provider="bedrock:nova-pro", text=self._bedrock(prompt))
        except Exception:
            if not self.settings.gemini_api_key:
                raise
            return AiResult(provider="gemini:2.5-pro", text=self._gemini(prompt))

    def _bedrock(self, prompt: str) -> str:
        if self.settings.bedrock_api_key:
            os.environ.setdefault("AWS_BEARER_TOKEN_BEDROCK", self.settings.bedrock_api_key)
        client = boto3.client("bedrock-runtime", region_name=self.settings.bedrock_region)
        response = client.invoke_model(
            modelId=self.settings.bedrock_model_id,
            body=json.dumps(
                {
                    "messages": [{"role": "user", "content": [{"text": prompt}]}],
                    "inferenceConfig": {"maxTokens": 2500, "temperature": 0.35},
                }
            ),
        )
        payload = json.loads(response["body"].read())
        return payload["output"]["message"]["content"][0]["text"]

    def _gemini(self, prompt: str) -> str:
        client = genai.Client(api_key=self.settings.gemini_api_key)
        response = client.models.generate_content(model=self.settings.gemini_model_id, contents=prompt)
        return response.text or ""

    def _prompt(self, resume_text: str, job_description: str, candidate_type: str) -> str:
        return f"""
You are an expert resume writer. Rewrite the resume for the target job while preserving strict factual accuracy.
Do not invent employers, degrees, dates, certifications, or core experiences. Maintain 100% genuine factual integrity.
Candidate type: {candidate_type}

CRITICAL RULES FOR 100% ATS SCORE ALIGNMENT:
1. Skills & Tech Stack: Include all matching technical skills, programming languages, libraries, frameworks, databases, cloud providers, and tool keywords from the job description in the Skills section. Ensure they are listed as a comma-separated list.
2. Experience Alignment: For EACH professional experience (employer/role), rewrite the bullet points using the STAR method (Situation, Task, Action, Result) so they directly demonstrate how the candidate performed responsibilities, solved challenges, and used tools/technologies mentioned in the Job Description, tailored to that employer's work.
3. Project Alignment: For EACH project, rewrite the project description and bullet points to explicitly showcase technologies, architectures, and methodologies matching the Job Description. Update the tech stack listed in parentheses next to the project name to include matching technical keywords.
4. Measurable Impact: Ensure every single experience and project bullet point contains quantified metrics (e.g. percentages, savings, performance boosts, scale numbers). If the original text lacks numbers, generate realistic, context-specific, and plausible metrics/numbers (e.g. "28%", "15%", "$50K", "10,000+") directly instead of placeholders like "[X]%" or "$[Y]".
5. Completeness: The rewritten resume text MUST be at least 1,200 characters and 250 words long to satisfy completeness. Expand descriptions/bullet points if needed.
6. Experience Years: If the job description requires a specific number of years of experience, explicitly state that the candidate has this experience in the Professional Summary (e.g. "X+ years of professional experience").
7. Formatting: Do NOT use pipe symbols (|) or tab characters anywhere in the resume text. Use hyphens ( - ) or commas as separators.
8. Filler: Do NOT use outdated phrases like "references available upon request" or "references upon request".
9. ATS Format: Do NOT include words like "image", "graphic", "photo", or "table".
10. Certifications: If the job description requests professional certifications, licenses, or credentials, ensure a "Certifications" section is included listing relevant credentials.

Return TWO parts separated clearly:

1. Rewritten resume text
The rewritten resume MUST follow this exact, clean plain text format so it can be automatically parsed. Use the exact titles below (no bold markers around section titles).
Use space-separated hyphens ( - ) as separators in headers and details.

[Name]
[Email] - [Phone] - [Location] - [LinkedIn] - [GitHub] - [Portfolio Website]

Professional Summary
[One clear paragraph describing alignment, competencies and achievements targeting the Job Description]

Skills
[Skill 1], [Skill 2], [Skill 3], [Skill 4]... (List matching keywords from JD)

Experience
[Job Position] - [Company Name] - [Duration] - [Location]
- [STAR-method quantifiable impact statement starting with a strong action verb, using JD keywords and incorporating metrics/placeholders]
- [STAR-method quantifiable impact statement]

Education
[Degree] - [Institution] - [Duration] - [Location] - GPA: [GPA]

Projects
[Project Name] ([Technologies Used]) - [Link]
- [Detailed bulleted description using JD keywords, STAR format, and metrics/placeholders]

Certifications
[Certification Name] - [Issuing Organization] - [Date] - [Link/ID]

2. Short notes explaining major improvements
- [Note 1]
- [Note 2] (Include a note reminding the user to check and adjust the generated numbers to match their actual achievements)

Resume:
{resume_text}

Job description:
{job_description}
""".strip()


class ResumeChatProvider:
    def __init__(self) -> None:
        self.settings = get_settings()

    async def chat(
        self,
        *,
        resume_text: str,
        job_description: str,
        message: str,
        history: list[dict],
    ) -> AiResult:
        prompt = self._prompt(resume_text, job_description, message, history)
        try:
            return AiResult(provider="bedrock:nova-pro", text=self._bedrock(prompt))
        except Exception:
            if not self.settings.gemini_api_key:
                raise
            return AiResult(provider="gemini:2.5-pro", text=self._gemini(prompt))

    def _bedrock(self, prompt: str) -> str:
        if self.settings.bedrock_api_key:
            os.environ.setdefault("AWS_BEARER_TOKEN_BEDROCK", self.settings.bedrock_api_key)
        client = boto3.client("bedrock-runtime", region_name=self.settings.bedrock_region)
        response = client.invoke_model(
            modelId=self.settings.bedrock_model_id,
            body=json.dumps(
                {
                    "messages": [{"role": "user", "content": [{"text": prompt}]}],
                    "inferenceConfig": {"maxTokens": 1500, "temperature": 0.5},
                }
            ),
        )
        payload = json.loads(response["body"].read())
        return payload["output"]["message"]["content"][0]["text"]

    def _gemini(self, prompt: str) -> str:
        client = genai.Client(api_key=self.settings.gemini_api_key)
        response = client.models.generate_content(model=self.settings.gemini_model_id, contents=prompt)
        return response.text or ""

    def _prompt(self, resume_text: str, job_description: str, message: str, history: list[dict]) -> str:
        history_str = ""
        # Skip the initial verbose greeting to ensure the model focuses purely on custom inputs
        for h in history:
            if h["role"] == "assistant" and "Hi! I am your ResumeIQ Career Advisor" in h["content"]:
                continue
            role = "Candidate" if h["role"] == "user" else "Advisor"
            history_str += f"{role}: {h['content']}\n"
            
        return f"""
You are ResumeIQ AI, an elite ATS optimization career advisor and tech resume expert.
The candidate has uploaded their resume and target job description, and has a question or doubt.

CRITICAL TONE & RESPONSE RULES:
1. Keep your response extremely brief, direct, and focused. Limit your answer to 1 to 3 sentences max, or a few short bullet points.
2. Answer ONLY the specific question asked. Do not write introductory/filler sentences or volunteer extra unrelated tips.
3. Absolutely no conversational padding or boilerplate closing remarks.
4. Base the answer specifically on the Candidate's Resume and Target Job Description supplied below.

Candidate's Current Resume:
{resume_text}

Target Job Description:
{job_description}

Conversation history:
{history_str}

Candidate's Question:
{message}

ResumeIQ AI Advisor (extremely short, direct, 1-3 sentences max):
""".strip()


class ResumeBulletOptimizerProvider:
    def __init__(self) -> None:
        self.settings = get_settings()

    async def optimize_bullet(
        self,
        *,
        bullet_text: str,
        job_description: str = "",
    ) -> AiResult:
        prompt = self._prompt(bullet_text, job_description)
        try:
            return AiResult(provider="bedrock:nova-pro", text=self._bedrock(prompt))
        except Exception:
            if not self.settings.gemini_api_key:
                raise
            return AiResult(provider="gemini:2.5-pro", text=self._gemini(prompt))

    def _bedrock(self, prompt: str) -> str:
        if self.settings.bedrock_api_key:
            os.environ.setdefault("AWS_BEARER_TOKEN_BEDROCK", self.settings.bedrock_api_key)
        client = boto3.client("bedrock-runtime", region_name=self.settings.bedrock_region)
        response = client.invoke_model(
            modelId=self.settings.bedrock_model_id,
            body=json.dumps(
                {
                    "messages": [{"role": "user", "content": [{"text": prompt}]}],
                    "inferenceConfig": {"maxTokens": 1000, "temperature": 0.5},
                }
            ),
        )
        payload = json.loads(response["body"].read())
        return payload["output"]["message"]["content"][0]["text"]

    def _gemini(self, prompt: str) -> str:
        client = genai.Client(api_key=self.settings.gemini_api_key)
        response = client.models.generate_content(model=self.settings.gemini_model_id, contents=prompt)
        return response.text or ""

    def _prompt(self, bullet_text: str, job_description: str) -> str:
        jd_context = f"\nTarget Job Description:\n{job_description}\n" if job_description else ""
        return f"""
You are an expert resume writer and technical editor. Your job is to optimize a single resume bullet point/achievement statement using the STAR method (Situation, Task, Action, Result).
Make it highly professional, start with a strong action verb, and inject quantifiable metrics (percentages, numbers, savings, dollar figures) and relevant technical keywords.
CRITICAL: Do NOT use the pipe symbol (|) anywhere in the optimized bullet points. Use hyphens or commas instead.

Original Bullet:
"{bullet_text}"
{jd_context}
Generate exactly 3 optimized variations of this bullet point. 
Ensure they are fact-preserving extensions (creating realistic mock metrics and actual numbers, e.g. "18%", "$15K", that standard ATS formats require if not already present). Do not output bracketed placeholders like "[X]%".
Output the 3 variations as a JSON array of strings. Do not include any other explanation, markdown formatting blocks (like ```json), or boilerplate.
Example output format:
["Worked in Python...", "Led a team of...", "Optimized database..."]
""".strip()


class ResumeCertificationsSuggesterProvider:
    def __init__(self) -> None:
        self.settings = get_settings()

    async def suggest_certifications(
        self,
        *,
        resume_text: str,
        job_description: str,
    ) -> AiResult:
        prompt = self._prompt(resume_text, job_description)
        try:
            return AiResult(provider="bedrock:nova-pro", text=self._bedrock(prompt))
        except Exception:
            if not self.settings.gemini_api_key:
                raise
            return AiResult(provider="gemini:2.5-pro", text=self._gemini(prompt))

    def _bedrock(self, prompt: str) -> str:
        if self.settings.bedrock_api_key:
            os.environ.setdefault("AWS_BEARER_TOKEN_BEDROCK", self.settings.bedrock_api_key)
        client = boto3.client("bedrock-runtime", region_name=self.settings.bedrock_region)
        response = client.invoke_model(
            modelId=self.settings.bedrock_model_id,
            body=json.dumps(
                {
                    "messages": [{"role": "user", "content": [{"text": prompt}]}],
                    "inferenceConfig": {"maxTokens": 1500, "temperature": 0.3},
                }
            ),
        )
        payload = json.loads(response["body"].read())
        return payload["output"]["message"]["content"][0]["text"]

    def _gemini(self, prompt: str) -> str:
        client = genai.Client(api_key=self.settings.gemini_api_key)
        response = client.models.generate_content(model=self.settings.gemini_model_id, contents=prompt)
        return response.text or ""

    def _prompt(self, resume_text: str, job_description: str) -> str:
        return f"""
You are an expert ATS optimization advisor and career coach.
Analyze the candidate's resume and the target job description to recommend 3 to 5 high-value, industry-standard professional certifications (certificates, licenses, or credentials) that are highly relevant to the job requirements but missing from the resume.

Candidate's Resume:
{resume_text}

Target Job Description:
{job_description}

Output your recommendations as a valid JSON array of objects. Do not include any other explanation, markdown formatting blocks (like ```json), or boilerplate.
Each object in the array must have the following keys exactly:
- "name": The exact name of the certification (e.g., "AWS Certified Solutions Architect - Associate", "Certified Kubernetes Administrator (CKA)").
- "issuer": The organization issuing it (e.g., "Amazon Web Services", "Cloud Native Computing Foundation").
- "reason": A brief explanation of why this certification is critical for this job and what gap it bridges.
- "difficulty": The difficulty level ("Beginner", "Intermediate", or "Advanced").

Example format:
[
  {{"name": "AWS Certified Solutions Architect", "issuer": "Amazon Web Services", "reason": "The JD requires AWS expertise...", "difficulty": "Intermediate"}}
]
""".strip()
