from datetime import datetime, timezone
from typing import Dict, List, Optional
from sqlalchemy.orm import Session

from app.models.entities import (
    Question,
    StudentAnswer,
    Topic,
    TopicMastery,
)

MIN_EVIDENCE_QUESTIONS = 2

DIFFICULTY_WEIGHTS = {
    "easy": 0.85,
    "medium": 1.0,
    "hard": 1.25,
}


def classify_mastery(accuracy_percent: float, questions_attempted: int) -> tuple[str, bool, str]:
    """
    Deterministic mastery classification.
    Thresholds are documented product rules, never AI-invented scores.
    """
    if questions_attempted < MIN_EVIDENCE_QUESTIONS:
        return (
            "not_assessed",
            False,
            f"Not enough data ({questions_attempted}/{MIN_EVIDENCE_QUESTIONS} questions assessed).",
        )
    if accuracy_percent >= 80.0:
        return (
            "strong",
            True,
            f"Strong mastery: {accuracy_percent:.0f}% accuracy across {questions_attempted} assessed questions.",
        )
    if accuracy_percent >= 50.0:
        return (
            "developing",
            True,
            f"Developing understanding: {accuracy_percent:.0f}% accuracy across {questions_attempted} questions; targeted review recommended.",
        )
    return (
        "needs_attention",
        True,
        f"Knowledge gap detected: {accuracy_percent:.0f}% accuracy ({questions_attempted} questions); foundational revision needed.",
    )


def recalculate_topic_mastery_for_course(
    db: Session,
    user_id: int,
    course_id: int,
    latest_attempt_answers: Optional[List[StudentAnswer]] = None,
) -> Dict[int, TopicMastery]:
    """Recalculate deterministic topic mastery from all historical student_answers in the course."""
    topics = db.query(Topic).filter(Topic.course_id == course_id).all()
    answers = (
        db.query(StudentAnswer, Question)
        .join(Question, StudentAnswer.question_id == Question.id)
        .filter(
            StudentAnswer.attempt.has(user_id=user_id, course_id=course_id)
        )
        .order_by(StudentAnswer.created_at.asc())
        .all()
    )

    by_topic: Dict[int, List[tuple[StudentAnswer, Question]]] = {}
    for ans, q in answers:
        tid = ans.topic_id or q.topic_id
        if tid:
            by_topic.setdefault(tid, []).append((ans, q))

    latest_by_topic: Dict[int, List[bool]] = {}
    if latest_attempt_answers:
        for ans in latest_attempt_answers:
            if ans.topic_id:
                latest_by_topic.setdefault(ans.topic_id, []).append(ans.is_correct)

    result: Dict[int, TopicMastery] = {}
    for topic in topics:
        records = by_topic.get(topic.id, [])
        total = len(records)
        correct = sum(1 for a, _ in records if a.is_correct)
        incorrect = total - correct
        accuracy = round((correct / total) * 100.0, 1) if total > 0 else 0.0

        # Difficulty-adjusted score
        weighted_earned = sum(
            DIFFICULTY_WEIGHTS.get(q.difficulty, 1.0)
            for a, q in records
            if a.is_correct
        )
        weighted_possible = sum(
            DIFFICULTY_WEIGHTS.get(q.difficulty, 1.0)
            for _, q in records
        )
        diff_score = round((weighted_earned / weighted_possible) * 100.0, 1) if weighted_possible > 0 else 0.0

        # Recent performance (last 4 questions or latest attempt)
        recent_slice = records[-4:]
        recent_acc = (
            round((sum(1 for a, _ in recent_slice if a.is_correct) / len(recent_slice)) * 100.0, 1)
            if recent_slice
            else 0.0
        )

        #Distinct attempts touching this topic
        attempt_ids = {a.attempt_id for a, _ in records}
        # Classify using recent performance when sufficient retest evidence exists, else cumulative accuracy
        eval_accuracy = recent_acc if len(records) >= 4 else accuracy
        level, sufficient, reason = classify_mastery(eval_accuracy, total)

        existing = (
            db.query(TopicMastery)
            .filter(TopicMastery.user_id == user_id, TopicMastery.topic_id == topic.id)
            .first()
        )
        if not existing:
            existing = TopicMastery(
                user_id=user_id,
                course_id=course_id,
                topic_id=topic.id,
            )
            db.add(existing)

        existing.questions_attempted = total
        existing.correct_answers = correct
        existing.incorrect_answers = incorrect
        existing.accuracy_percent = accuracy
        existing.difficulty_adjusted_score = diff_score
        existing.recent_accuracy_percent = recent_acc
        existing.attempts_count = len(attempt_ids)
        existing.mastery_level = level
        existing.evidence_sufficient = sufficient
        existing.classification_reason = reason
        existing.updated_at = datetime.now(timezone.utc)
        result[topic.id] = existing

    db.commit()
    return result
