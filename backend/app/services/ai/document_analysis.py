from typing import List, Tuple
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.services.ai.provider import AIProviderClient


class DocumentAnalysisOutput(BaseModel):
    document_title: str
    subject_area: str
    page_summaries: List[str]


class DocumentAnalysisService:
    """Analyzes extracted PDF pages to determine document title, subject, and concise chunk context."""

    def __init__(self, provider: AIProviderClient | None = None) -> None:
        self.provider = provider or AIProviderClient()

    def analyze(
        self,
        *,
        db: Session,
        pages: List[Tuple[int, str]],
        fallback_filename: str,
        user_id: int,
        course_id: int,
    ) -> tuple[DocumentAnalysisOutput, str]:
        excerpt_lines = []
        for page_num, text in pages[:8]:
            snippet = " ".join(text.split())[:650]
            excerpt_lines.append(f"[Page {page_num}] {snippet}")
        combined = "\n".join(excerpt_lines)

        prompt = (
            "You are an academic document analyzer. Extract the true document title, subject area, "
            "and a 1-sentence summary per page strictly from the provided pages. Do not invent content.\n\n"
            f"Pages:\n{combined}"
        )

        gemini_res = self.provider.generate_structured(
            db=db,
            service_name="DocumentAnalysisService",
            prompt=prompt,
            response_schema=DocumentAnalysisOutput,
            user_id=user_id,
            course_id=course_id,
        )
        if gemini_res:
            return gemini_res, "gemini"

        # Honest deterministic local extraction from PDF page text
        first_page_lines = [ln.strip() for ln in (pages[0][1].splitlines() if pages else []) if len(ln.strip()) > 3]
        inferred_title = first_page_lines[0][:140] if first_page_lines else fallback_filename.rsplit(".", 1)[0]
        summaries = []
        for page_num, text in pages:
            sentences = [s.strip() for s in text.replace("\n", " ").split(".") if len(s.strip()) > 20]
            summaries.append(f"Page {page_num}: {sentences[0][:160]}." if sentences else f"Page {page_num}: Notes & definitions.")
        return (
            DocumentAnalysisOutput(
                document_title=inferred_title,
                subject_area="Academic Material",
                page_summaries=summaries,
            ),
            "deterministic_local",
        )
