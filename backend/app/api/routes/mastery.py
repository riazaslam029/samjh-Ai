from datetime import datetime, timezone
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.routes.courses import get_owned_course
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import (
    AssessmentAttempt,
    Chapter,
    Course,
    Document,
    DocumentPage,
    LearningActivity,
    LearningPath,
    LearningProgress,
    Question,
    Topic,
    TopicMastery,
    User,
)
from app.schemas.schemas import (
    ActivityCompletionUpdate,
    LearningActivityResponse,
    LearningPathResponse,
    PracticeCheckRequest,
    PracticeCheckResponse,
    PracticeFollowUpRequest,
    PracticeFollowUpResponse,
    QuestionPublicResponse,
    TopicExplanationResponse,
    TopicMasteryResponse,
)
from app.services.ai.explanation_generation import ExplanationGenerationService
from app.services.ai.learning_recommendation import LearningRecommendationService
from app.services.ai.question_generation import QuestionGenerationService

router = APIRouter(tags=["Mastery, Learning Paths & Practice"])


def _serialize_mastery(db: Session, rows: List[TopicMastery]) -> List[TopicMasteryResponse]:
    topic_map = {t.id: t for t in db.query(Topic).filter(Topic.id.in_([r.topic_id for r in rows])).all()} if rows else {}
    chap_ids = [t.chapter_id for t in topic_map.values()]
    chap_map = {c.id: c.title for c in db.query(Chapter).filter(Chapter.id.in_(chap_ids)).all()} if chap_ids else {}

    return [
        TopicMasteryResponse(
            id=r.id,
            course_id=r.course_id,
            topic_id=r.topic_id,
            topic_title=topic_map[r.topic_id].title if r.topic_id in topic_map else "",
            chapter_title=chap_map.get(topic_map[r.topic_id].chapter_id, "") if r.topic_id in topic_map else "",
            questions_attempted=r.questions_attempted,
            correct_answers=r.correct_answers,
            incorrect_answers=r.incorrect_answers,
            accuracy_percent=r.accuracy_percent,
            difficulty_adjusted_score=r.difficulty_adjusted_score,
            recent_accuracy_percent=r.recent_accuracy_percent,
            attempts_count=r.attempts_count,
            mastery_level=r.mastery_level,
            evidence_sufficient=r.evidence_sufficient,
            classification_reason=r.classification_reason,
            updated_at=r.updated_at,
        )
        for r in rows
    ]


@router.get("/mastery", response_model=List[TopicMasteryResponse])
def list_all_mastery(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(TopicMastery)
        .filter(TopicMastery.user_id == current_user.id)
        .order_by(TopicMastery.accuracy_percent.asc())
        .all()
    )
    return _serialize_mastery(db, rows)


@router.get("/courses/{course_id}/mastery", response_model=List[TopicMasteryResponse])
def list_course_mastery(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_owned_course(db, current_user.id, course_id)
    rows = (
        db.query(TopicMastery)
        .filter(TopicMastery.user_id == current_user.id, TopicMastery.course_id == course_id)
        .order_by(TopicMastery.accuracy_percent.asc())
        .all()
    )
    return _serialize_mastery(db, rows)


def _serialize_learning_path(db: Session, path: LearningPath) -> LearningPathResponse:
    acts = (
        db.query(LearningActivity)
        .filter(LearningActivity.learning_path_id == path.id)
        .order_by(LearningActivity.priority_rank.asc())
        .all()
    )
    topic_map = {t.id: t.title for t in db.query(Topic).filter(Topic.course_id == path.course_id).all()}
    return LearningPathResponse(
        id=path.id,
        course_id=path.course_id,
        title=path.title,
        generated_from_attempt_id=path.generated_from_attempt_id,
        created_at=path.created_at,
        updated_at=path.updated_at,
        activities=[
            LearningActivityResponse(
                id=a.id,
                learning_path_id=a.learning_path_id,
                topic_id=a.topic_id,
                topic_title=topic_map.get(a.topic_id, ""),
                priority_rank=a.priority_rank,
                priority_level=a.priority_level,
                suggested_activity=a.suggested_activity,
                reason=a.reason,
                estimated_minutes=a.estimated_minutes,
                is_completed=a.is_completed,
                completed_at=a.completed_at,
            )
            for a in acts
        ],
    )


@router.get("/learning-paths", response_model=List[LearningPathResponse])
def list_learning_paths(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    paths = (
        db.query(LearningPath)
        .filter(LearningPath.user_id == current_user.id)
        .order_by(LearningPath.updated_at.desc())
        .all()
    )
    return [_serialize_learning_path(db, p) for p in paths]


@router.get("/courses/{course_id}/learning-path", response_model=LearningPathResponse)
def get_course_learning_path(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_owned_course(db, current_user.id, course_id)
    path = (
        db.query(LearningPath)
        .filter(LearningPath.user_id == current_user.id, LearningPath.course_id == course_id)
        .order_by(LearningPath.updated_at.desc())
        .first()
    )
    if not path:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No learning path generated yet.")
    return _serialize_learning_path(db, path)


@router.patch("/learning-paths/activities/{activity_id}", response_model=LearningActivityResponse)
def update_activity_completion(
    activity_id: int,
    payload: ActivityCompletionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    act = db.query(LearningActivity).filter(LearningActivity.id == activity_id).first()
    if not act:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found.")
    path = db.query(LearningPath).filter(LearningPath.id == act.learning_path_id).first()
    if not path or path.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")

    act.is_completed = payload.is_completed
    act.completed_at = datetime.now(timezone.utc) if payload.is_completed else None
    if payload.is_completed:
        db.add(
            LearningProgress(
                user_id=current_user.id,
                course_id=path.course_id,
                topic_id=act.topic_id,
                event_type="practice_completed",
                notes=f"Completed roadmap activity: {act.suggested_activity}",
            )
        )
    db.commit()
    db.refresh(act)
    topic = db.query(Topic).filter(Topic.id == act.topic_id).first()
    return LearningActivityResponse(
        id=act.id,
        learning_path_id=act.learning_path_id,
        topic_id=act.topic_id,
        topic_title=topic.title if topic else "",
        priority_rank=act.priority_rank,
        priority_level=act.priority_level,
        suggested_activity=act.suggested_activity,
        reason=act.reason,
        estimated_minutes=act.estimated_minutes,
        is_completed=act.is_completed,
        completed_at=act.completed_at,
    )


@router.get("/practice/topics/{topic_id}/explain", response_model=TopicExplanationResponse)
def explain_topic(
    topic_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found.")
    get_owned_course(db, current_user.id, topic.course_id)
    pages = (
        db.query(DocumentPage)
        .filter(DocumentPage.document.has(course_id=topic.course_id))
        .order_by(DocumentPage.page_number.asc())
        .all()
    )
    svc = ExplanationGenerationService()
    out, excerpts, ai_mode = svc.explain_topic(
        db=db,
        topic=topic,
        pages=pages,
        coach_style=current_user.coach_style,
        user_id=current_user.id,
    )
    return TopicExplanationResponse(
        topic_id=topic.id,
        topic_title=topic.title,
        explanation=out.explanation,
        worked_example=out.worked_example,
        urdu_summary=out.urdu_summary,
        key_concepts=topic.key_concepts or [],
        source_page_ref=topic.source_page_ref,
        grounded_excerpts=excerpts,
        ai_mode=ai_mode,
    )


@router.post("/practice/topics/{topic_id}/followup", response_model=PracticeFollowUpResponse)
def ask_followup(
    topic_id: int,
    payload: PracticeFollowUpRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found.")
    get_owned_course(db, current_user.id, topic.course_id)
    pages = (
        db.query(DocumentPage)
        .filter(DocumentPage.document.has(course_id=topic.course_id))
        .order_by(DocumentPage.page_number.asc())
        .all()
    )
    svc = ExplanationGenerationService()
    out, mode = svc.answer_followup(
        db=db,
        topic=topic,
        pages=pages,
        student_question=payload.question,
        include_urdu=payload.include_urdu or current_user.urdu_assist_enabled,
        user_id=current_user.id,
    )
    return PracticeFollowUpResponse(
        topic_id=topic.id,
        topic_title=topic.title,
        answer=out.answer,
        urdu_bridge=out.urdu_bridge or None,
        source_page_ref=topic.source_page_ref,
        ai_mode=mode,
    )


@router.get("/practice/topics/{topic_id}/questions", response_model=List[QuestionPublicResponse])
def get_topic_practice_questions(
    topic_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found.")
    get_owned_course(db, current_user.id, topic.course_id)
    existing = (
        db.query(Question)
        .filter(Question.topic_id == topic.id)
        .order_by(Question.id.desc())
        .limit(4)
        .all()
    )
    if existing:
        return [
            QuestionPublicResponse(
                id=q.id,
                assessment_id=q.assessment_id,
                topic_id=q.topic_id,
                topic_title=topic.title,
                question_type=q.question_type,
                difficulty=q.difficulty,
                question_text=q.question_text,
                options=q.options or [],
                source_page_ref=q.source_page_ref,
                order_index=q.order_index,
            )
            for q in existing
        ]

    # Generate targeted practice questions on demand if none exist yet
    from app.models.entities import Assessment

    pages = (
        db.query(DocumentPage)
        .filter(DocumentPage.document.has(course_id=topic.course_id))
        .all()
    )
    gen = QuestionGenerationService()
    items, _ = gen.generate(
        db=db,
        topics=[topic],
        pages=pages,
        question_count=3,
        difficulty="mixed",
        user_id=current_user.id,
        course_id=topic.course_id,
    )
    practice_assess = Assessment(
        course_id=topic.course_id,
        user_id=current_user.id,
        title=f"Targeted Practice: {topic.title}",
        assessment_type="targeted",
        difficulty="mixed",
    )
    db.add(practice_assess)
    db.flush()
    created = []
    for idx, item in enumerate(items, start=1):
        q = Question(
            assessment_id=practice_assess.id,
            topic_id=topic.id,
            question_type=item.question_type,
            difficulty=item.difficulty,
            question_text=item.question_text,
            options=item.options,
            correct_answer=item.correct_answer,
            explanation=item.explanation,
            source_page_ref=item.source_page_ref,
            order_index=idx,
        )
        db.add(q)
        created.append(q)
    db.commit()
    return [
        QuestionPublicResponse(
            id=q.id,
            assessment_id=q.assessment_id,
            topic_id=q.topic_id,
            topic_title=topic.title,
            question_type=q.question_type,
            difficulty=q.difficulty,
            question_text=q.question_text,
            options=q.options or [],
            source_page_ref=q.source_page_ref,
            order_index=q.order_index,
        )
        for q in created
    ]


@router.post("/practice/check", response_model=PracticeCheckResponse)
def check_practice_answer(
    payload: PracticeCheckRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Question).filter(Question.id == payload.question_id).first()
    if not q:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")
    from app.models.entities import Assessment

    assess = db.query(Assessment).filter(Assessment.id == q.assessment_id).first()
    if not assess or assess.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")
    is_ok = payload.submitted_answer.strip().lower() == q.correct_answer.strip().lower()
    return PracticeCheckResponse(
        question_id=q.id,
        is_correct=is_ok,
        correct_answer=q.correct_answer,
        explanation=q.explanation,
        source_page_ref=q.source_page_ref,
    )


@router.get("/progress/overview")
def get_progress_overview(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    courses = db.query(Course).filter(Course.user_id == current_user.id).all()
    documents = db.query(Document).filter(Document.user_id == current_user.id).all()
    attempts = (
        db.query(AssessmentAttempt)
        .filter(AssessmentAttempt.user_id == current_user.id)
        .order_by(AssessmentAttempt.completed_at.asc())
        .all()
    )
    mastery_rows = (
        db.query(TopicMastery)
        .filter(TopicMastery.user_id == current_user.id)
        .order_by(TopicMastery.accuracy_percent.asc())
        .all()
    )
    progress_events = (
        db.query(LearningProgress)
        .filter(LearningProgress.user_id == current_user.id)
        .order_by(LearningProgress.created_at.desc())
        .limit(12)
        .all()
    )
    all_topics = db.query(Topic).filter(Topic.course.has(user_id=current_user.id)).all()
    topic_map = {t.id: t for t in all_topics}

    weakest_rows = [m for m in mastery_rows if m.evidence_sufficient and m.mastery_level in ("needs_attention", "developing")]
    weakest_topic = topic_map.get(weakest_rows[0].topic_id) if weakest_rows else (all_topics[0] if all_topics else None)
    weakest_mastery = weakest_rows[0] if weakest_rows else None

    rec_service = LearningRecommendationService()
    next_rec = rec_service.recommend_next(
        db=db,
        weakest_topic=weakest_topic,
        mastery=weakest_mastery,
        user_id=current_user.id,
        course_id=weakest_topic.course_id if weakest_topic else 0,
    )

    sufficient_rows = [m for m in mastery_rows if m.evidence_sufficient]
    overall_mastery = (
        round(sum(m.accuracy_percent for m in sufficient_rows) / len(sufficient_rows), 1)
        if sufficient_rows
        else None
    )

    return {
        "total_courses": len(courses),
        "total_documents": len(documents),
        "total_topics": len(all_topics),
        "total_attempts": len(attempts),
        "overall_mastery": overall_mastery,
        "mastery_distribution": {
            "strong": sum(1 for m in mastery_rows if m.mastery_level == "strong"),
            "developing": sum(1 for m in mastery_rows if m.mastery_level == "developing"),
            "needs_attention": sum(1 for m in mastery_rows if m.mastery_level == "needs_attention"),
            "not_assessed": max(0, len(all_topics) - len(sufficient_rows)),
        },
        "weakest_concepts": _serialize_mastery(db, weakest_rows[:5]),
        "recommended_next": {
            "topic_id": weakest_topic.id if weakest_topic else None,
            "course_id": weakest_topic.course_id if weakest_topic else None,
            "action": next_rec.recommended_action,
            "rationale": next_rec.rationale,
        },
        "attempt_timeline": [
            {
                "attempt_id": a.id,
                "course_id": a.course_id,
                "score_percent": a.score_percent,
                "correct_count": a.correct_count,
                "total_questions": a.total_questions,
                "completed_at": a.completed_at,
            }
            for a in attempts
        ],
        "recent_events": [
            {
                "id": e.id,
                "course_id": e.course_id,
                "topic_id": e.topic_id,
                "event_type": e.event_type,
                "accuracy_before": e.accuracy_before,
                "accuracy_after": e.accuracy_after,
                "notes": e.notes,
                "created_at": e.created_at,
            }
            for e in progress_events
        ],
    }
