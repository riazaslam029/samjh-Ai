from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import Course, Document, Topic, TopicMastery, User
from app.schemas.schemas import CourseCreate, CourseResponse, CourseUpdate
from app.services.seed_service import provision_sample_course_for_user

router = APIRouter(prefix="/courses", tags=["Courses"])


def _serialize_course(db: Session, course: Course) -> CourseResponse:
    doc_count = db.query(Document).filter(Document.course_id == course.id).count()
    topic_count = db.query(Topic).filter(Topic.course_id == course.id).count()
    mastery_rows = (
        db.query(TopicMastery)
        .filter(
            TopicMastery.course_id == course.id,
            TopicMastery.user_id == course.user_id,
            TopicMastery.evidence_sufficient.is_(True),
        )
        .all()
    )
    avg_mastery = (
        round(sum(m.accuracy_percent for m in mastery_rows) / len(mastery_rows), 1)
        if mastery_rows
        else None
    )
    return CourseResponse(
        id=course.id,
        user_id=course.user_id,
        title=course.title,
        code=course.code,
        subject=course.subject,
        description=course.description,
        is_sample=course.is_sample,
        created_at=course.created_at,
        updated_at=course.updated_at,
        document_count=doc_count,
        topic_count=topic_count,
        average_mastery=avg_mastery,
    )


def get_owned_course(db: Session, user_id: int, course_id: int) -> Course:
    course = db.query(Course).filter(Course.id == course_id).first()
    if not course:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Course not found.")
    if course.user_id != user_id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized to access this course.")
    return course


@router.get("", response_model=List[CourseResponse])
def list_courses(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    courses = (
        db.query(Course)
        .filter(Course.user_id == current_user.id)
        .order_by(Course.updated_at.desc())
        .all()
    )
    return [_serialize_course(db, c) for c in courses]


@router.post("", response_model=CourseResponse, status_code=status.HTTP_201_CREATED)
def create_course(
    payload: CourseCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    course = Course(
        user_id=current_user.id,
        title=payload.title.strip(),
        code=payload.code.strip(),
        subject=payload.subject.strip() or "General",
        description=payload.description.strip(),
    )
    db.add(course)
    db.commit()
    db.refresh(course)
    return _serialize_course(db, course)


@router.post("/sample", response_model=CourseResponse, status_code=status.HTTP_201_CREATED)
def load_sample_course(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    existing = (
        db.query(Course)
        .filter(Course.user_id == current_user.id, Course.is_sample.is_(True))
        .first()
    )
    if existing:
        return _serialize_course(db, existing)
    course = provision_sample_course_for_user(db, current_user)
    return _serialize_course(db, course)


@router.get("/{course_id}", response_model=CourseResponse)
def get_course(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    course = get_owned_course(db, current_user.id, course_id)
    return _serialize_course(db, course)


@router.patch("/{course_id}", response_model=CourseResponse)
def update_course(
    course_id: int,
    payload: CourseUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    course = get_owned_course(db, current_user.id, course_id)
    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(course, field, val.strip() if isinstance(val, str) else val)
    db.commit()
    db.refresh(course)
    return _serialize_course(db, course)


@router.delete("/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_course(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    course = get_owned_course(db, current_user.id, course_id)
    db.delete(course)
    db.commit()
    return None
