from io import BytesIO

from docx import Document
from fastapi import HTTPException, UploadFile
from pypdf import PdfReader

MAX_UPLOAD_BYTES = 8 * 1024 * 1024
SUPPORTED_CONTENT_TYPES = {
    "application/pdf",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "text/plain",
    "text/markdown",
}


class ResumeExtractionService:
    async def extract_text(self, file: UploadFile) -> dict[str, str | int]:
        content = await file.read()
        if len(content) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail="Resume file must be 8 MB or smaller")

        content_type = file.content_type or ""
        filename = file.filename or "resume"
        extension = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""

        if content_type not in SUPPORTED_CONTENT_TYPES and extension not in {"pdf", "docx", "txt", "md"}:
            raise HTTPException(status_code=415, detail="Upload a PDF, DOCX, TXT, or MD resume")

        if extension == "pdf" or content_type == "application/pdf":
            text = self._extract_pdf(content)
        elif (
            extension == "docx"
            or content_type
            == "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        ):
            text = self._extract_docx(content)
        else:
            text = content.decode("utf-8", errors="ignore")

        normalized = "\n".join(line.strip() for line in text.splitlines() if line.strip())
        if len(normalized) < 80:
            raise HTTPException(status_code=422, detail="Could not extract enough resume text")

        return {
            "filename": filename,
            "content_type": content_type,
            "text": normalized,
            "character_count": len(normalized),
            "word_count": len(normalized.split()),
        }

    def _extract_pdf(self, content: bytes) -> str:
        reader = PdfReader(BytesIO(content))
        return "\n".join(page.extract_text() or "" for page in reader.pages)

    def _extract_docx(self, content: bytes) -> str:
        document = Document(BytesIO(content))
        return "\n".join(paragraph.text for paragraph in document.paragraphs)
