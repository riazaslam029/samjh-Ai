from typing import Optional
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.models.entities import Topic, TopicMastery
from app.services.ai.provider import AIProviderClient


class NextRecommendationOutput(BaseModel):
    recommended_action: str
    rationale: str


class LearningRecommendationService:
    """Generates grounded next-step coaching rationale based strictly on measured TopicMastery."""

    def __init__(self, provider: AIProviderClient | None = None) -> None:
        self.provider = provider or AIProviderClient()

    def recommend_next(
        self,
        *,
        db: Session,
        weakest_topic: Optional[Topic],
        mastery: Optional[TopicMastery],
        user_id: int,
        course_id: int,
    ) -> NextRecommendationOutput:
        if not weakest_topic:
            return NextRecommendationOutput(
                recommended_action="Upload lecture notes or create a course",
                rationale="Samajhai needs course material before mapping concepts and diagnosing gaps.",
            )

        if not mastery or not mastery.evidence_sufficient:
            return NextRecommendationOutput(
                recommended_action=f"Take Diagnostic Assessment on {weakest_topic.title}",
                rationale="Not enough assessment evidence yet to reliably classify mastery.",
            )

        prompt = (
            f"Recommend the next concrete 20-minute study step for topic '{weakest_topic.title}' "
            f"where measured accuracy is {mastery.accuracy_percent}% ({mastery.mastery_level})."
        )
        res = self.provider.generate_structured(
            db=db,
            service_name="LearningRecommendationService",
            prompt=prompt,
            response_schema=NextRecommendationOutput,
            user_id=user_id,
            course_id=course_id,
        )
        if res:
            return res

        return NextRecommendationOutput(
            recommended_action=f"Practice {weakest_topic.title} ({mastery.accuracy_percent:.0f}% mastery)",
            rationale=mastery.classification_reason,
        )
