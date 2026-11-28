from typing import List
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models.entities import DocumentPage, Topic
from app.services.ai.provider import AIProviderClient


class ExplanationOutput(BaseModel):
    explanation: str
    worked_example: str
    urdu_summary: str


class FollowUpOutput(BaseModel):
    answer: str
    urdu_bridge: str = ""


class ExplanationGenerationService:
    """Generates source-grounded conceptual explanations and follow-up coaching responses."""

    def __init__(self, provider: AIProviderClient | None = None) -> None:
        self.provider = provider or AIProviderClient()

    def explain_topic(
        self,
        *,
        db: Session,
        topic: Topic,
        pages: List[DocumentPage],
        coach_style: str,
        user_id: int,
    ) -> tuple[ExplanationOutput, List[str], str]:
        excerpts = self._matching_excerpts(topic, pages)
        prompt = (
            f"Explain the topic '{topic.title}' for a university student using a '{coach_style}' coaching style.\n"
            "Do not contradict the source material; cite page references.\n"
            "Return a clear explanation, one worked example, and a natural Urdu conceptual summary (urdu_summary).\n\n"
            f"Topic Description: {topic.description}\n"
            f"Key Concepts: {', '.join(topic.key_concepts or [])}\n"
            f"Source Excerpts:\n" + "\n".join(excerpts)
        )

        gemini_res = self.provider.generate_structured(
            db=db,
            service_name="ExplanationGenerationService",
            prompt=prompt,
            response_schema=ExplanationOutput,
            user_id=user_id,
            course_id=topic.course_id,
        )
        if gemini_res:
            return gemini_res, excerpts, "gemini"

        concepts = ", ".join(topic.key_concepts or [topic.title])
        fallback = ExplanationOutput(
            explanation=(
                f"{topic.title} ({topic.source_page_ref or 'course notes'}) centers on {concepts}. "
                f"{topic.description or 'Focus on how each component connects causally rather than memorizing formulas in isolation.'}"
            ),
            worked_example=(
                f"Step 1: Identify the governing variable in {topic.title} ({concepts.split(',')[0]}).\n"
                f"Step 2: Verify prerequisite assumptions before applying the rule.\n"
                f"Step 3: Check the boundary case against the source excerpt ({topic.source_page_ref or 'p. 1'})."
            ),
            urdu_summary=topic.urdu_summary
            or f"{topic.title} کو رٹنے کے بجائے اس کے بنیادی اصول ({concepts}) اور عملی مثالوں کے ذریعے سمجھیں۔",
        )
        return fallback, excerpts, "deterministic_local"

    def answer_followup(
        self,
        *,
        db: Session,
        topic: Topic,
        pages: List[DocumentPage],
        student_question: str,
        include_urdu: bool,
        user_id: int,
    ) -> tuple[FollowUpOutput, str]:
        excerpts = self._matching_excerpts(topic, pages)
        prompt = (
            f"Answer the student's follow-up question about '{topic.title}' using the source material below.\n"
            f"Student Question: {student_question}\n"
            f"Include Urdu conceptual bridge: {include_urdu}\n\n"
            "Source Excerpts:\n" + "\n".join(excerpts)
        )
        gemini_res = self.provider.generate_structured(
            db=db,
            service_name="ExplanationGenerationService.FollowUp",
            prompt=prompt,
            response_schema=FollowUpOutput,
            user_id=user_id,
            course_id=topic.course_id,
        )
        if gemini_res:
            return gemini_res, "gemini"

        excerpt_hint = excerpts[0] if excerpts else topic.description
        answer = (
            f"Based on your course notes for {topic.title} ({topic.source_page_ref or 'p. 1'}): "
            f"{excerpt_hint[:280]}. Think about why '{student_question}' changes the outcome: "
            f"trace how { (topic.key_concepts or [topic.title])[0] } drives the transition step-by-step."
        )
        urdu_bridge = (
            f"سمجھنے کا نکتہ: {topic.title} میں اصل تعلق بنیادی اصول اور نتیجے کے درمیان ہے — صرف تعریف یاد کرنے کے بجائے وجہ دیکھیں۔"
            if include_urdu
            else ""
        )
        return FollowUpOutput(answer=answer, urdu_bridge=urdu_bridge), "deterministic_local"

    def _matching_excerpts(self, topic: Topic, pages: List[DocumentPage]) -> List[str]:
        keywords = [w.lower() for w in ([topic.title] + (topic.key_concepts or [])) if len(w) > 3]
        scored = []
        for p in pages:
            low = p.text_content.lower()
            hits = sum(1 for kw in keywords if kw in low)
            if hits > 0:
                scored.append((hits, p))
        scored.sort(key=lambda x: x[0], reverse=True)
        chosen = [p for _, p in scored[:2]] or pages[:2]
        return [f"p. {p.page_number}: {' '.join(p.text_content.split())[:260]}" for p in chosen]
