from datetime import datetime, timezone
from typing import Dict, List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.routes.courses import get_owned_course
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import (
    Assessment,
    AssessmentAttempt,
    DocumentPage,
    LearningProgress,
    Question,
    StudentAnswer,
    Topic,
    TopicMastery,
    User,
)
from app.schemas.schemas import (
    AnswerFeedbackItem,
    AssessmentResponse,
    AttemptResultResponse,
    GenerateAssessmentRequest,
    QuestionPublicResponse,
    SubmitAssessmentRequest,
    TopicAttemptDelta,
)
from app.services.ai.question_generation import QuestionGenerationService
from app.services.mastery.engine import recalculate_topic_mastery_for_course
from app.services.recommendations.path_service import regenerate_learning_path

router = APIRouter(tags=["Assessments & Attempts"])


def _serialize_assessment(db: Session, assessment: Assessment, user_id: int) -> AssessmentResponse:
    questions = (
        db.query(Question)
        .filter(Question.assessment_id == assessment.id)
        .order_by(Question.order_index.asc(), Question.id.asc())
        .all()
    )
    topic_map = {
        t.id: t.title
        for t in db.query(Topic).filter(Topic.course_id == assessment.course_id).all()
    }
    attempts = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.assessment_id == assessment.id,
            AssessmentAttempt.user_id == user_id,
        )
        .order_by(AssessmentAttempt.completed_at.desc())
        .all()
    )
    return AssessmentResponse(
        id=assessment.id,
        course_id=assessment.course_id,
        title=assessment.title,
        assessment_type=assessment.assessment_type,
        difficulty=assessment.difficulty,
        created_at=assessment.created_at,
        questions=[
            QuestionPublicResponse(
                id=q.id,
                assessment_id=q.assessment_id,
                topic_id=q.topic_id,
                topic_title=topic_map.get(q.topic_id, ""),
                question_type=q.question_type,
                difficulty=q.difficulty,
                question_text=q.question_text,
                options=q.options or [],
                source_page_ref=q.source_page_ref,
                order_index=q.order_index,
            )
            for q in questions
        ],
        attempt_count=len(attempts),
        latest_score=attempts[0].score_percent if attempts else None,
    )


@router.post("/assessments/generate", response_model=AssessmentResponse, status_code=status.HTTP_201_CREATED)
def generate_assessment(
    payload: GenerateAssessmentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    course = get_owned_course(db, current_user.id, payload.course_id)
    topics_q = db.query(Topic).filter(Topic.course_id == course.id)
    if payload.topic_ids:
        topics_q = topics_q.filter(Topic.id.in_(payload.topic_ids))
    topics = topics_q.order_by(Topic.order_index.asc()).all()

    if not topics:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No extracted topics found for this course. Upload and process a PDF first.",
        )

    pages = (
        db.query(DocumentPage)
        .filter(DocumentPage.document.has(course_id=course.id))
        .order_by(DocumentPage.page_number.asc())
        .all()
    )
    existing_questions = {
        q.question_text
        for q in db.query(Question).filter(Question.assessment.has(course_id=course.id)).all()
    }

    generator = QuestionGenerationService()
    items, _mode = generator.generate(
        db=db,
        topics=topics,
        pages=pages,
        question_count=payload.question_count,
        difficulty=payload.difficulty,
        user_id=current_user.id,
        course_id=course.id,
        existing_texts=existing_questions,
    )

    if not items:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Could not generate valid assessment questions from course topics.",
        )

    default_title = (
        f"{payload.assessment_type.title()} Assessment: {course.title[:48]}"
        if not payload.title
        else payload.title.strip()
    )
    assessment = Assessment(
        course_id=course.id,
        user_id=current_user.id,
        title=default_title,
        assessment_type=payload.assessment_type,
        difficulty=payload.difficulty,
    )
    db.add(assessment)
    db.flush()

    for idx, item in enumerate(items, start=1):
        db.add(
            Question(
                assessment_id=assessment.id,
                topic_id=item.topic_id,
                question_type=item.question_type,
                difficulty=item.difficulty,
                question_text=item.question_text,
                options=item.options,
                correct_answer=item.correct_answer,
                explanation=item.explanation,
                source_page_ref=item.source_page_ref,
                order_index=idx,
            )
        )
    db.commit()
    db.refresh(assessment)
    return _serialize_assessment(db, assessment, current_user.id)


@router.get("/courses/{course_id}/assessments", response_model=List[AssessmentResponse])
def list_course_assessments(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_owned_course(db, current_user.id, course_id)
    assessments = (
        db.query(Assessment)
        .filter(Assessment.course_id == course_id, Assessment.user_id == current_user.id)
        .order_by(Assessment.created_at.desc())
        .all()
    )
    return [_serialize_assessment(db, a, current_user.id) for a in assessments]


@router.get("/assessments/{assessment_id}", response_model=AssessmentResponse)
def get_assessment(
    assessment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found.")
    if assessment.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")
    return _serialize_assessment(db, assessment, current_user.id)


@router.post("/assessments/{assessment_id}/submit", response_model=AttemptResultResponse)
def submit_assessment(
    assessment_id: int,
    payload: SubmitAssessmentRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found.")
    if assessment.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")

    questions = db.query(Question).filter(Question.assessment_id == assessment.id).all()
    q_map = {q.id: q for q in questions}
    topic_map = {
        t.id: t.title
        for t in db.query(Topic).filter(Topic.course_id == assessment.course_id).all()
    }

    # Capture previous topic accuracy before recalculating
    prev_mastery_rows = (
        db.query(TopicMastery)
        .filter(TopicMastery.user_id == current_user.id, TopicMastery.course_id == assessment.course_id)
        .all()
    )
    prev_topic_acc: Dict[int, float] = {
        m.topic_id: m.accuracy_percent for m in prev_mastery_rows if m.evidence_sufficient
    }

    prev_attempt = (
        db.query(AssessmentAttempt)
        .filter(
            AssessmentAttempt.user_id == current_user.id,
            AssessmentAttempt.course_id == assessment.course_id,
        )
        .order_by(AssessmentAttempt.completed_at.desc())
        .first()
    )

    attempt = AssessmentAttempt(
        assessment_id=assessment.id,
        user_id=current_user.id,
        course_id=assessment.course_id,
        previous_attempt_id=prev_attempt.id if prev_attempt else None,
        started_at=datetime.now(timezone.utc),
        completed_at=datetime.now(timezone.utc),
    )
    db.add(attempt)
    db.flush()

    correct_count = 0
    answer_rows: List[StudentAnswer] = []
    feedback_items: List[AnswerFeedbackItem] = []

    seen_qids = set()
    for item in payload.answers:
        if item.question_id in seen_qids or item.question_id not in q_map:
            continue
        seen_qids.add(item.question_id)
        q = q_map[item.question_id]
        is_ok = item.submitted_answer.strip().lower() == q.correct_answer.strip().lower()
        if is_ok:
            correct_count += 1

        sa = StudentAnswer(
            attempt_id=attempt.id,
            question_id=q.id,
            topic_id=q.topic_id,
            submitted_answer=item.submitted_answer.strip(),
            is_correct=is_ok,
            confidence_level=item.confidence_level,
        )
        db.add(sa)
        answer_rows.append(sa)
        feedback_items.append(
            AnswerFeedbackItem(
                question_id=q.id,
                topic_id=q.topic_id,
                topic_title=topic_map.get(q.topic_id, ""),
                question_text=q.question_text,
                submitted_answer=item.submitted_answer.strip(),
                correct_answer=q.correct_answer,
                is_correct=is_ok,
                explanation=q.explanation,
                source_page_ref=q.source_page_ref,
                difficulty=q.difficulty,
            )
        )

    if not answer_rows:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No valid answers submitted.")

    total_answered = len(questions)
    score_pct = round((correct_count / total_answered) * 100.0, 1) if total_answered > 0 else 0.0
    attempt.correct_count = correct_count
    attempt.total_questions = total_answered
    attempt.score_percent = score_pct
    db.flush()

    updated_mastery = recalculate_topic_mastery_for_course(db, current_user.id, assessment.course_id, answer_rows)
    regenerate_learning_path(db, current_user.id, assessment.course_id, attempt.id)

    prev_score = prev_attempt.score_percent if prev_attempt else None
    score_delta = round(score_pct - prev_score, 1) if prev_score is not None else None

    db.add(
        LearningProgress(
            user_id=current_user.id,
            course_id=assessment.course_id,
            event_type="retest_delta" if prev_attempt else "assessment_completed",
            accuracy_before=prev_score,
            accuracy_after=score_pct,
            notes=f"{assessment.title}: {correct_count}/{total_answered} ({score_pct:.1f}%)",
        )
    )
    db.commit()

    touched_topic_ids = {a.topic_id for a in answer_rows if a.topic_id}
    topic_deltas: List[TopicAttemptDelta] = []
    for tid in touched_topic_ids:
        m = updated_mastery.get(tid)
        if not m:
            continue
        prev_acc = prev_topic_acc.get(tid)
        topic_deltas.append(
            TopicAttemptDelta(
                topic_id=tid,
                topic_title=topic_map.get(tid, f"Topic {tid}"),
                previous_accuracy=prev_acc,
                new_accuracy=m.accuracy_percent,
                delta_percent=round(m.accuracy_percent - prev_acc, 1) if prev_acc is not None else None,
                mastery_level=m.mastery_level,
                evidence_sufficient=m.evidence_sufficient,
            )
        )

    return AttemptResultResponse(
        attempt_id=attempt.id,
        assessment_id=assessment.id,
        course_id=assessment.course_id,
        score_percent=score_pct,
        correct_count=correct_count,
        total_questions=total_answered,
        previous_score_percent=prev_score,
        score_delta_percent=score_delta,
        completed_at=attempt.completed_at,
        answers=feedback_items,
        topic_deltas=topic_deltas,
    )


@router.get("/attempts")
def list_attempts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    attempts = (
        db.query(AssessmentAttempt)
        .filter(AssessmentAttempt.user_id == current_user.id)
        .order_by(AssessmentAttempt.completed_at.desc())
        .all()
    )
    return [
        {
            "id": a.id,
            "assessment_id": a.assessment_id,
            "course_id": a.course_id,
            "score_percent": a.score_percent,
            "correct_count": a.correct_count,
            "total_questions": a.total_questions,
            "completed_at": a.completed_at,
        }
        for a in attempts
    ]
