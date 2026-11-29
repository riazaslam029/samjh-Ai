from datetime import datetime, timedelta, timezone
from pathlib import Path
import uuid
import fitz
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.models.entities import (
    Assessment,
    AssessmentAttempt,
    Chapter,
    Course,
    Document,
    DocumentPage,
    LearningObjective,
    LearningProgress,
    Question,
    StudentAnswer,
    Subtopic,
    Topic,
    User,
)
from app.services.mastery.engine import recalculate_topic_mastery_for_course
from app.services.recommendations.path_service import regenerate_learning_path


DEMO_EMAIL = "demo@samajhai.edu"
DEMO_PASSWORD = "SamajhaiDemo2026!"


def create_sample_pdf_file(dest_path: Path) -> None:
    """Create a real multi-page academic PDF about Linear Algebra & Eigenvalues using PyMuPDF."""
    doc = fitz.open()
    pages_content = [
        (
            "Chapter 1: Vector Spaces and Linear Transformations\n\n"
            "1.1 Vector Spaces and Basis\n"
            "A vector space V over the real numbers is closed under vector addition and scalar multiplication. "
            "A basis is a linearly independent set of vectors that spans the entire space V. Every vector in V has "
            "a unique coordinate representation relative to a chosen basis.\n\n"
            "1.2 Linear Transformations as Matrices\n"
            "A transformation T: R^n -> R^m is linear if T(u + v) = T(u) + T(v) and T(cv) = cT(v). "
            "Once bases are fixed, every linear transformation corresponds to a unique matrix A, where column j "
            "records the image T(e_j) of the j-th standard basis vector. Understanding column space and null space "
            "reveals which outputs are reachable and which inputs collapse to zero."
        ),
        (
            "Chapter 2: Determinants and Invertibility\n\n"
            "2.1 Geometric Meaning of the Determinant\n"
            "The determinant det(A) measures the signed volume scaling factor of the linear transformation A. "
            "When det(A) = 0, the transformation flattens space into a lower dimension, meaning information is lost "
            "and A cannot be inverted.\n\n"
            "2.2 Matrix Inversion Conditions\n"
            "A square n x n matrix A is invertible if and only if det(A) != 0, its columns are linearly independent, "
            "and its null space contains only the zero vector. Gaussian elimination finds A^-1 by row-reducing [A | I]."
        ),
        (
            "Chapter 3: Eigenvalues, Eigenvectors, and Diagonalization\n\n"
            "3.1 Invariant Directions: Av = lambda v\n"
            "An eigenvector v != 0 of a square matrix A is a direction that only scales by a scalar factor lambda "
            "(the eigenvalue) when transformed by A: Av = lambda v. Rewriting gives (A - lambda I)v = 0.\n\n"
            "3.2 The Characteristic Polynomial\n"
            "Nontrivial solutions exist precisely when det(A - lambda I) = 0. Solving this characteristic equation "
            "yields the eigenvalues. A common student mistake is forgetting that v must be nonzero or computing "
            "determinants inaccurately before solving for lambda.\n\n"
            "3.3 Diagonalization and Powers of Matrices\n"
            "If an n x n matrix A has n linearly independent eigenvectors, it can be factored as A = P D P^-1, "
            "making matrix powers A^k = P D^k P^-1 fast to compute in Markov chains and differential systems."
        ),
    ]
    for content in pages_content:
        page = doc.new_page()
        page.insert_text((56, 72), content, fontsize=11, fontname="helv")

    dest_path.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(dest_path))
    doc.close()


def provision_sample_course_for_user(db: Session, user: User) -> Course:
    """Create a richly structured, clearly-labeled sample course with real PDF + diagnostic history."""
    settings = get_settings()
    course = Course(
        user_id=user.id,
        title="Linear Algebra & Eigen-Systems (Sample Course)",
        code="MATH-204",
        subject="Mathematics",
        description=(
            "Clearly labeled sample university course demonstrating Samajhai's full cycle: "
            "PDF extraction, hierarchical topic mapping, diagnostic gap detection, and adaptive retesting."
        ),
        is_sample=True,
    )
    db.add(course)
    db.flush()

    upload_dir = Path(settings.effective_upload_dir)
    safe_name = f"sample_{uuid.uuid4().hex[:12]}.pdf"
    pdf_path = upload_dir / safe_name
    create_sample_pdf_file(pdf_path)

    doc_fitz = fitz.open(str(pdf_path))
    pages_text = [(i + 1, doc_fitz.load_page(i).get_text("text").strip()) for i in range(doc_fitz.page_count)]
    doc_fitz.close()

    document = Document(
        course_id=course.id,
        user_id=user.id,
        filename=safe_name,
        original_filename="MATH204_Linear_Algebra_Notes.pdf",
        file_path=str(pdf_path),
        file_size_bytes=pdf_path.stat().st_size,
        page_count=len(pages_text),
        status="processed",
        document_title="Linear Algebra: Transformations, Determinants & Eigenvalues",
        ai_mode="sample_curated",
    )
    db.add(document)
    db.flush()

    for pnum, txt in pages_text:
        db.add(DocumentPage(document_id=document.id, page_number=pnum, text_content=txt, char_count=len(txt)))

    # Chapters & Topics
    ch1 = Chapter(
        course_id=course.id,
        document_id=document.id,
        title="Foundations of Linear Maps & Determinants",
        summary="Linear transformations as matrices and geometric volume scaling via determinants.",
        order_index=1,
        source_page_start=1,
        source_page_end=2,
    )
    ch2 = Chapter(
        course_id=course.id,
        document_id=document.id,
        title="Eigenvalues, Eigenvectors & Diagonalization",
        summary="Invariant directions, characteristic polynomial det(A - lambda I) = 0, and A = P D P^-1.",
        order_index=2,
        source_page_start=3,
        source_page_end=3,
    )
    db.add_all([ch1, ch2])
    db.flush()

    t1 = Topic(
        chapter_id=ch1.id,
        course_id=course.id,
        title="Vector Spaces & Linear Transformations",
        description="A linear transformation preserves addition and scalar scaling and is encoded column-by-column via basis images.",
        urdu_summary="لینیئر ٹرانسفارمیشن جمع اور اسکیلر ضرب کو برقرار رکھتی ہے اور بیسز ویکٹرز کے ذریعے میٹرکس بناتی ہے۔",
        key_concepts=["Basis", "Linear Independence", "Column Space", "Null Space"],
        prerequisite_topic_ids=[],
        prerequisite_source="none",
        source_page_ref="p. 1",
        importance_weight=1.0,
        order_index=1,
    )
    t2 = Topic(
        chapter_id=ch1.id,
        course_id=course.id,
        title="Determinants & Invertibility",
        description="det(A) represents signed volume scaling; A is invertible iff det(A) != 0 and null space is trivial.",
        urdu_summary="ڈیٹرمیننٹ جگہ کے حجم میں تبدیلی کو ظاہر کرتا ہے؛ صفر ڈیٹرمیننٹ کا مطلب میٹرکس ناقابلِ معکوس ہے۔",
        key_concepts=["Determinant", "Volume Scaling", "Singular Matrix", "Gaussian Elimination"],
        prerequisite_topic_ids=[],
        prerequisite_source="document_structure",
        source_page_ref="p. 2",
        importance_weight=1.2,
        order_index=2,
    )
    t3 = Topic(
        chapter_id=ch2.id,
        course_id=course.id,
        title="Eigenvalues & Characteristic Equations",
        description="Solving det(A - lambda I) = 0 yields eigenvalues where (A - lambda I)v = 0 has nonzero eigenvectors.",
        urdu_summary="آئیگن ویلیوز وہ اسکیلر عوامل ہیں جہاں ویکٹر اپنی سمت نہیں بدلتا بلکہ صرف لمبائی میں تبدیل ہوتا ہے۔",
        key_concepts=["Eigenvector", "Characteristic Polynomial", "Invariant Direction"],
        prerequisite_topic_ids=[],
        prerequisite_source="document_structure",
        source_page_ref="p. 3",
        importance_weight=1.35,
        order_index=3,
    )
    t4 = Topic(
        chapter_id=ch2.id,
        course_id=course.id,
        title="Matrix Diagonalization",
        description="Factoring A = P D P^-1 when A admits n linearly independent eigenvectors to compute fast powers A^k.",
        urdu_summary="اگر میٹرکس کے پاس مکمل آزاد آئیگن ویکٹرز ہوں تو اسے ڈائیگونلائز کر کے پاورز آسانی سے نکالی جا سکتی ہیں۔",
        key_concepts=["Diagonalization", "Similarity Transform", "Matrix Powers"],
        prerequisite_topic_ids=[],
        prerequisite_source="document_structure",
        source_page_ref="p. 3",
        importance_weight=1.1,
        order_index=4,
    )
    db.add_all([t1, t2, t3, t4])
    db.flush()

    t2.prerequisite_topic_ids = [t1.id]
    t3.prerequisite_topic_ids = [t2.id]
    t4.prerequisite_topic_ids = [t3.id]

    for t, subs, objs in [
        (
            t1,
            [("Basis & Unique Coordinates", "Every vector has unique coordinates in a basis.", "p. 1"),
             ("Matrix Columns as Images", "Column j equals T(e_j).", "p. 1")],
            ["Verify whether a transformation satisfies linearity axioms.", "Identify column space and null space dimensions."],
        ),
        (
            t2,
            [("Signed Volume Scaling", "det(A) scales n-dimensional volume.", "p. 2"),
             ("Invertibility Equivalence", "det(A) != 0 iff columns are independent.", "p. 2")],
            ["Connect det(A) = 0 geometrically to dimensional collapse.", "Determine invertibility from null space and row reduction."],
        ),
        (
            t3,
            [("Eigenvalue Equation", "Av = lambda v implies (A - lambda I)v = 0.", "p. 3"),
             ("Characteristic Roots", "Roots of det(A - lambda I) = 0.", "p. 3")],
            ["Derive the characteristic polynomial for 2x2 and 3x3 matrices.", "Explain why eigenvectors must be nonzero."],
        ),
        (
            t4,
            [("Eigenbasis Condition", "Requires n linearly independent eigenvectors.", "p. 3"),
             ("Computing A^k", "A^k = P D^k P^-1 simplifies repeated transitions.", "p. 3")],
            ["Factor a diagonalizable matrix into P D P^-1.", "Recognize when repeated eigenvalues fail diagonalizability."],
        ),
    ]:
        for idx, (st_title, st_sum, st_ref) in enumerate(subs, start=1):
            db.add(Subtopic(topic_id=t.id, title=st_title, summary=st_sum, source_page_ref=st_ref, order_index=idx))
        for obj in objs:
            db.add(LearningObjective(topic_id=t.id, statement=obj, bloom_level="Analyze"))

    # Create Diagnostic Assessment with 8 real questions across the 4 topics
    assessment = Assessment(
        course_id=course.id,
        user_id=user.id,
        title="Initial Diagnostic: Linear Maps to Diagonalization",
        assessment_type="diagnostic",
        difficulty="mixed",
    )
    db.add(assessment)
    db.flush()

    q_specs = [
        (t1.id, "mcq", "easy", "What does the j-th column of a transformation matrix A represent relative to the standard basis?",
         ["The transformed image T(e_j) of the j-th basis vector", "The j-th eigenvalue of A", "The determinant of the j-th row", "The inverse of the j-th coordinate"],
         "The transformed image T(e_j) of the j-th basis vector",
         "By linearity, column j records exactly where T maps the j-th standard basis vector e_j.", "p. 1"),
        (t1.id, "conceptual", "medium", "If the null space of T: R^3 -> R^3 contains a nonzero vector, what happens to distinct inputs?",
         ["Multiple inputs collapse onto the same output vector", "The transformation becomes orthogonal", "All eigenvalues become strictly positive", "The column space expands to R^4"],
         "Multiple inputs collapse onto the same output vector",
         "If T(v) = 0 for v != 0, then T(x + v) = T(x), so distinct inputs share the same output.", "p. 1"),
        (t2.id, "mcq", "easy", "Geometrically, what does det(A) = 0 signify for a linear map A: R^n -> R^n?",
         ["Space is flattened into a lower dimension with zero volume", "Every vector doubles in length", "The transformation preserves angles and lengths", "The matrix is always symmetric"],
         "Space is flattened into a lower dimension with zero volume",
         "Determinant measures signed volume scaling; zero volume implies dimensional collapse and non-invertibility.", "p. 2"),
        (t2.id, "application", "medium", "Which condition is NOT equivalent to an n x n matrix A being invertible?",
         ["The trace of A is nonzero", "det(A) != 0", "Columns of A are linearly independent", "Null space of A is {0}"],
         "The trace of A is nonzero",
         "Trace can be zero even for invertible matrices (e.g., reflection matrix), whereas det != 0 and trivial null space are equivalent to invertibility.", "p. 2"),
        (t3.id, "conceptual", "medium", "Why do we solve det(A - lambda I) = 0 to find eigenvalues?",
         ["Because (A - lambda I)v = 0 has a nonzero solution v iff (A - lambda I) is singular", "Because eigenvalues only exist when A itself has determinant zero", "Because det(A) equals the sum of all eigenvectors", "Because the trace equals the product of eigenvalues"],
         "Because (A - lambda I)v = 0 has a nonzero solution v iff (A - lambda I) is singular",
         "A homogeneous system Mv = 0 has a nontrivial vector v != 0 precisely when M = A - lambda I is non-invertible, i.e., det(M) = 0.", "p. 3"),
        (t3.id, "application", "hard", "If a student finds lambda = 4 for matrix A, which vector v is a valid eigenvector?",
         ["A nonzero vector v satisfying (A - 4I)v = 0", "The zero vector 0 because (A - 4I)0 = 0", "Any vector orthogonal to the first row of A", "A vector satisfying Av = 0 regardless of lambda"],
         "A nonzero vector v satisfying (A - 4I)v = 0",
         "Eigenvectors must be nonzero by definition; the zero vector trivially satisfies any homogeneous equation.", "p. 3"),
        (t4.id, "mcq", "medium", "In the factorization A = P D P^-1, what are the columns of P?",
         ["Linearly independent eigenvectors of A", "The standard basis vectors e_1, ..., e_n", "Row-reduced pivots of A", "Arbitrary orthogonal columns"],
         "Linearly independent eigenvectors of A",
         "P stores the eigenbasis vectors in the same order as their corresponding eigenvalues along diagonal D.", "p. 3"),
        (t4.id, "application", "hard", "Why does diagonalization A = P D P^-1 accelerate computing A^50?",
         ["Because D^50 only raises each diagonal eigenvalue to the 50th power", "Because P^-1 disappears for even exponents", "Because A^50 equals 50 * A for diagonalizable matrices", "Because determinants become additive under powers"],
         "Because D^50 only raises each diagonal eigenvalue to the 50th power",
         "Since (P D P^-1)^k = P D^k P^-1, computing D^k takes O(n) scalar powers instead of repeated matrix multiplications.", "p. 3"),
    ]

    questions = []
    for idx, (tid, qtype, diff, qtext, opts, ans, exp, ref) in enumerate(q_specs, start=1):
        q = Question(
            assessment_id=assessment.id,
            topic_id=tid,
            question_type=qtype,
            difficulty=diff,
            question_text=qtext,
            options=opts,
            correct_answer=ans,
            explanation=exp,
            source_page_ref=ref,
            order_index=idx,
        )
        db.add(q)
        questions.append(q)
    db.flush()

    # Record a realistic initial diagnostic attempt:
    # Strong on Topic 1 (2/2), Developing on Topic 2 (1/2), Needs Attention on Topic 3 (0/2) and Topic 4 (1/2)
    attempt = AssessmentAttempt(
        assessment_id=assessment.id,
        user_id=user.id,
        course_id=course.id,
        score_percent=50.0,
        correct_count=4,
        total_questions=8,
        started_at=datetime.now(timezone.utc) - timedelta(days=1, minutes=12),
        completed_at=datetime.now(timezone.utc) - timedelta(days=1),
    )
    db.add(attempt)
    db.flush()

    sample_outcomes = [True, True, True, False, False, False, True, False]
    ans_rows = []
    for q, is_ok in zip(questions, sample_outcomes):
        chosen = q.correct_answer if is_ok else next(o for o in q.options if o != q.correct_answer)
        sa = StudentAnswer(
            attempt_id=attempt.id,
            question_id=q.id,
            topic_id=q.topic_id,
            submitted_answer=chosen,
            is_correct=is_ok,
            confidence_level=4 if is_ok else 2,
        )
        db.add(sa)
        ans_rows.append(sa)
    db.flush()

    recalculate_topic_mastery_for_course(db, user.id, course.id, ans_rows)
    regenerate_learning_path(db, user.id, course.id, attempt.id)

    db.add(
        LearningProgress(
            user_id=user.id,
            course_id=course.id,
            topic_id=t3.id,
            event_type="assessment_completed",
            accuracy_before=None,
            accuracy_after=50.0,
            notes="Initial diagnostic completed: strong on Linear Maps, gap identified in Eigenvalues & Characteristic Equations.",
        )
    )
    db.commit()
    db.refresh(course)
    return course


def ensure_demo_user(db: Session) -> User:
    user = db.query(User).filter(User.email == DEMO_EMAIL).first()
    if user:
        return user
    user = User(
        email=DEMO_EMAIL,
        full_name="Amina Tariq (Demo Student)",
        password_hash=hash_password(DEMO_PASSWORD),
        academic_level="B.S. Computer Science — Year 2",
        preferred_language="bilingual",
        urdu_assist_enabled=True,
        theme_preference="light",
        coach_style="socratic",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    provision_sample_course_for_user(db, user)
    return user
