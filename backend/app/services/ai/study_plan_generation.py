from typing import List
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models.entities import Topic, TopicMastery
from app.services.ai.provider import AIProviderClient


class StudyPlanNarrative(BaseModel):
    headline: str
    focus_summary: str


class StudyPlanGenerationService:
    """Produces study plan narrative summaries aligned with deterministic mastery priorities."""

    def __init__(self, provider: AIProviderClient | None = None) -> None:
        self.provider = provider or AIProviderClient()

    def summarize_plan(
        self,
        *,
        db: Session,
        course_title: str,
        weak_topics: List[Topic],
        mastery_map: dict[int, TopicMastery],
        user_id: int,
        course_id: int,
    ) -> StudyPlanNarrative:
        weak_lines = [
            f"- {t.title}: {mastery_map[t.id].accuracy_percent}% ({mastery_map[t.id].mastery_level})"
            for t in weak_topics
            if t.id in mastery_map
        ]
        prompt = (
            f"Create a concise encouraging 1-sentence headline and 2-sentence study strategy for '{course_title}' "
            f"focused on these weak/developing topics:\n" + "\n".join(weak_lines)
        )
        res = self.provider.generate_structured(
            db=db,
            service_name="StudyPlanGenerationService",
            prompt=prompt,
            response_schema=StudyPlanNarrative,
            user_id=user_id,
            course_id=course_id,
        )
        if res:
            return res

        if weak_topics:
            return StudyPlanNarrative(
                headline=f"Close {len(weak_topics)} priority gap(s) in {course_title}",
                focus_summary=(
                    f"Start with {weak_topics[0].title} before moving to dependent concepts. "
                    "Complete targeted practice and retest to verify real improvement."
                ),
            )
        return StudyPlanNarrative(
            headline=f"Build evidence across {course_title}",
            focus_summary="Take a diagnostic assessment to establish measured topic mastery.",
        )
