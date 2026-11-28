from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.routes.courses import get_owned_course
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import (
    Chapter,
    LearningObjective,
    Subtopic,
    Topic,
    TopicMastery,
    User,
)
from app.schemas.schemas import (
    ChapterResponse,
    LearningObjectiveResponse,
    SubtopicResponse,
    TopicResponse,
)

router = APIRouter(tags=["Topics"])


def serialize_topic(db: Session, topic: Topic, user_id: int) -> TopicResponse:
    subs = (
        db.query(Subtopic)
        .filter(Subtopic.topic_id == topic.id)
        .order_by(Subtopic.order_index.asc())
        .all()
    )
    objs = (
        db.query(LearningObjective)
        .filter(LearningObjective.topic_id == topic.id)
        .all()
    )
    mastery = (
        db.query(TopicMastery)
        .filter(TopicMastery.topic_id == topic.id, TopicMastery.user_id == user_id)
        .first()
    )
    return TopicResponse(
        id=topic.id,
        chapter_id=topic.chapter_id,
        course_id=topic.course_id,
        title=topic.title,
        description=topic.description,
        urdu_summary=topic.urdu_summary,
        key_concepts=topic.key_concepts or [],
        prerequisite_topic_ids=topic.prerequisite_topic_ids or [],
        prerequisite_source=topic.prerequisite_source,
        source_page_ref=topic.source_page_ref,
        importance_weight=topic.importance_weight,
        order_index=topic.order_index,
        subtopics=[SubtopicResponse.model_validate(s) for s in subs],
        learning_objectives=[LearningObjectiveResponse.model_validate(o) for o in objs],
        mastery_level=mastery.mastery_level if mastery else "not_assessed",
        accuracy_percent=mastery.accuracy_percent if (mastery and mastery.evidence_sufficient) else None,
        evidence_sufficient=mastery.evidence_sufficient if mastery else False,
    )


@router.get("/courses/{course_id}/topics", response_model=List[ChapterResponse])
def get_course_topic_hierarchy(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_owned_course(db, current_user.id, course_id)
    chapters = (
        db.query(Chapter)
        .filter(Chapter.course_id == course_id)
        .order_by(Chapter.order_index.asc(), Chapter.id.asc())
        .all()
    )
    output: List[ChapterResponse] = []
    for ch in chapters:
        topics = (
            db.query(Topic)
            .filter(Topic.chapter_id == ch.id)
            .order_by(Topic.order_index.asc(), Topic.id.asc())
            .all()
        )
        output.append(
            ChapterResponse(
                id=ch.id,
                course_id=ch.course_id,
                document_id=ch.document_id,
                title=ch.title,
                summary=ch.summary,
                order_index=ch.order_index,
                source_page_start=ch.source_page_start,
                source_page_end=ch.source_page_end,
                topics=[serialize_topic(db, t, current_user.id) for t in topics],
            )
        )
    return output


@router.get("/topics/{topic_id}", response_model=TopicResponse)
def get_topic_detail(
    topic_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    topic = db.query(Topic).filter(Topic.id == topic_id).first()
    if not topic:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Topic not found.")
    get_owned_course(db, current_user.id, topic.course_id)
    return serialize_topic(db, topic, current_user.id)
