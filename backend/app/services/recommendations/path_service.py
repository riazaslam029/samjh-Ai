from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy.orm import Session

from app.models.entities import (
    LearningActivity,
    LearningPath,
    Topic,
    TopicMastery,
)


def regenerate_learning_path(
    db: Session,
    user_id: int,
    course_id: int,
    attempt_id: Optional[int] = None,
) -> LearningPath:
    """
    Build or refresh a prioritized personalized learning path based on measured
    topic mastery, prerequisites, repeated incorrect answers, and importance.
    Never auto-marks activities complete.
    """
    topics = db.query(Topic).filter(Topic.course_id == course_id).all()
    mastery_rows = (
        db.query(TopicMastery)
        .filter(TopicMastery.user_id == user_id, TopicMastery.course_id == course_id)
        .all()
    )
    mastery_map = {m.topic_id: m for m in mastery_rows}

    # Check if an existing path exists so we preserve explicitly completed activities if topic is now strong
    existing_path = (
        db.query(LearningPath)
        .filter(LearningPath.user_id == user_id, LearningPath.course_id == course_id)
        .order_by(LearningPath.updated_at.desc())
        .first()
    )

    completed_topics = set()
    if existing_path:
        for act in existing_path.activities:
            if act.is_completed:
                completed_topics.add(act.topic_id)
        db.delete(existing_path)
        db.flush()

    path = LearningPath(
        user_id=user_id,
        course_id=course_id,
        title="Adaptive Clarity Roadmap",
        generated_from_attempt_id=attempt_id,
    )
    db.add(path)
    db.flush()

    # Score topics for priority ordering (higher urgency = lower rank number)
    scored: List[tuple[float, Topic, Optional[TopicMastery]]] = []
    for t in topics:
        m = mastery_map.get(t.id)
        if not m or m.mastery_level == "not_assessed":
            urgency = 65.0 + t.importance_weight * 10.0
        elif m.mastery_level == "needs_attention":
            urgency = 100.0 + (50.0 - m.accuracy_percent) + (m.incorrect_answers * 6.0) + t.importance_weight * 10.0
        elif m.mastery_level == "developing":
            urgency = 70.0 + (80.0 - m.accuracy_percent) + t.importance_weight * 8.0
        else:  # strong
            urgency = 15.0 + t.importance_weight * 2.0

        # Boost if other weak topics list this topic as a prerequisite
        dependent_weak_count = sum(
            1
            for other in topics
            if t.id in (other.prerequisite_topic_ids or [])
            and mastery_map.get(other.id)
            and mastery_map[other.id].mastery_level in ("needs_attention", "developing")
        )
        urgency += dependent_weak_count * 18.0
        scored.append((urgency, t, m))

    scored.sort(key=lambda item: item[0], reverse=True)

    for rank, (_, topic, m) in enumerate(scored, start=1):
        if m and m.mastery_level == "needs_attention":
            priority = "high"
            activity = f"Review grounded notes & complete targeted practice for {topic.title}"
            reason = (
                f"Classified as Needs Attention ({m.accuracy_percent:.0f}% accuracy, "
                f"{m.incorrect_answers} missed). Strengthening this closes a core gap."
            )
            minutes = 25
        elif m and m.mastery_level == "developing":
            priority = "medium"
            activity = f"Work through examples & re-check edge cases in {topic.title}"
            reason = (
                f"Developing mastery ({m.accuracy_percent:.0f}% accuracy). "
                "Targeted practice will push this topic above the 80% mastery threshold."
            )
            minutes = 18
        elif not m or m.mastery_level == "not_assessed":
            priority = "medium"
            activity = f"Take diagnostic check on {topic.title}"
            reason = "Insufficient assessment evidence yet. Complete at least 2 questions to measure understanding."
            minutes = 12
        else:
            priority = "low"
            activity = f"Quick spaced-retention check for {topic.title}"
            reason = f"Currently Strong ({m.accuracy_percent:.0f}% accuracy). Light periodic review keeps recall sharp."
            minutes = 10

        is_done = topic.id in completed_topics and (m is not None and m.mastery_level == "strong")
        db.add(
            LearningActivity(
                learning_path_id=path.id,
                topic_id=topic.id,
                priority_rank=rank,
                priority_level=priority,
                suggested_activity=activity,
                reason=reason,
                estimated_minutes=minutes,
                is_completed=is_done,
                completed_at=datetime.now(timezone.utc) if is_done else None,
            )
        )

    db.commit()
    db.refresh(path)
    return path
