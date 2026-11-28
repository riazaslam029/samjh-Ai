from typing import List
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.routes.courses import get_owned_course
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.entities import (
    Chapter,
    Document,
    DocumentPage,
    LearningObjective,
    Subtopic,
    Topic,
    User,
)
from app.schemas.schemas import DocumentPageResponse, DocumentResponse
from app.services.ai.document_analysis import DocumentAnalysisService
from app.services.ai.topic_extraction import TopicExtractionService
from app.services.document.pdf_service import (
    DocumentValidationError,
    PDFExtractionError,
    extract_pdf_pages,
    validate_and_save_pdf,
)
from app.services.recommendations.path_service import regenerate_learning_path

router = APIRouter(tags=["Documents"])


def _process_document_pipeline(db: Session, doc: Document, user_id: int) -> Document:
    doc.status = "processing"
    doc.error_message = ""
    db.commit()

    try:
        meta_title, pages = extract_pdf_pages(doc.file_path)
    except PDFExtractionError as exc:
        doc.status = "failed"
        doc.error_message = str(exc)
        db.commit()
        db.refresh(doc)
        return doc

    # Clear old pages/chapters for retry idempotency
    db.query(DocumentPage).filter(DocumentPage.document_id == doc.id).delete()
    db.query(Chapter).filter(Chapter.document_id == doc.id).delete()
    db.flush()

    doc.page_count = len(pages)
    for page_num, text in pages:
        db.add(
            DocumentPage(
                document_id=doc.id,
                page_number=page_num,
                text_content=text,
                char_count=len(text),
            )
        )
    db.flush()

    analyzer = DocumentAnalysisService()
    analysis, analysis_mode = analyzer.analyze(
        db=db,
        pages=pages,
        fallback_filename=meta_title or doc.original_filename,
        user_id=user_id,
        course_id=doc.course_id,
    )
    doc.document_title = analysis.document_title[:250]

    extractor = TopicExtractionService()
    hierarchy, topic_mode = extractor.extract(
        db=db,
        document_title=doc.document_title or doc.original_filename,
        pages=pages,
        user_id=user_id,
        course_id=doc.course_id,
    )

    doc.ai_mode = "gemini" if (analysis_mode == "gemini" or topic_mode == "gemini") else "deterministic_local"

    title_to_topic_id: dict[str, int] = {}
    created_topics: List[tuple[Topic, List[str]]] = []

    for c_idx, ch in enumerate(hierarchy.chapters, start=1):
        chapter = Chapter(
            course_id=doc.course_id,
            document_id=doc.id,
            title=ch.title[:250],
            summary=ch.summary,
            order_index=c_idx,
            source_page_start=ch.source_page_start,
            source_page_end=ch.source_page_end,
        )
        db.add(chapter)
        db.flush()

        for t_idx, tp in enumerate(ch.topics, start=1):
            topic = Topic(
                chapter_id=chapter.id,
                course_id=doc.course_id,
                title=tp.title[:250],
                description=tp.description,
                urdu_summary=tp.urdu_summary,
                key_concepts=tp.key_concepts,
                prerequisite_topic_ids=[],
                prerequisite_source=tp.prerequisite_source if tp.prerequisite_titles else "none",
                source_page_ref=tp.source_page_ref,
                importance_weight=1.0,
                order_index=t_idx,
            )
            db.add(topic)
            db.flush()
            title_to_topic_id[topic.title.lower()] = topic.id
            created_topics.append((topic, tp.prerequisite_titles))

            for s_idx, sub in enumerate(tp.subtopics, start=1):
                db.add(
                    Subtopic(
                        topic_id=topic.id,
                        title=sub.title[:250],
                        summary=sub.summary,
                        source_page_ref=sub.source_page_ref or tp.source_page_ref,
                        order_index=s_idx,
                    )
                )
            for obj in tp.learning_objectives:
                db.add(LearningObjective(topic_id=topic.id, statement=obj, bloom_level="Understand"))

    # Resolve prerequisite links between extracted topics
    for topic, prereq_titles in created_topics:
        ids = [
            title_to_topic_id[pt.lower()]
            for pt in prereq_titles
            if pt and pt.lower() in title_to_topic_id and title_to_topic_id[pt.lower()] != topic.id
        ]
        topic.prerequisite_topic_ids = ids
        if not ids:
            topic.prerequisite_source = "none"

    doc.status = "processed"
    db.commit()
    db.refresh(doc)

    regenerate_learning_path(db, user_id, doc.course_id)
    return doc


@router.get("/courses/{course_id}/documents", response_model=List[DocumentResponse])
def list_course_documents(
    course_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_owned_course(db, current_user.id, course_id)
    return (
        db.query(Document)
        .filter(Document.course_id == course_id, Document.user_id == current_user.id)
        .order_by(Document.created_at.desc())
        .all()
    )


@router.post("/documents/upload", response_model=DocumentResponse, status_code=status.HTTP_201_CREATED)
async def upload_document(
    course_id: int = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    get_owned_course(db, current_user.id, course_id)
    content = await file.read()
    try:
        safe_name, dest_path, size_bytes = validate_and_save_pdf(file.filename or "upload.pdf", content)
    except DocumentValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

    doc = Document(
        course_id=course_id,
        user_id=current_user.id,
        filename=safe_name,
        original_filename=file.filename or "upload.pdf",
        file_path=dest_path,
        file_size_bytes=size_bytes,
        status="pending",
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    return _process_document_pipeline(db, doc, current_user.id)


@router.post("/documents/{doc_id}/retry", response_model=DocumentResponse)
def retry_document(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    if doc.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")
    return _process_document_pipeline(db, doc, current_user.id)


@router.get("/documents/{doc_id}/pages", response_model=List[DocumentPageResponse])
def get_document_pages(
    doc_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found.")
    if doc.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not authorized.")
    return (
        db.query(DocumentPage)
        .filter(DocumentPage.document_id == doc.id)
        .order_by(DocumentPage.page_number.asc())
        .all()
    )
