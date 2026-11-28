import os
import tempfile
from pathlib import Path
import fitz
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Configure isolated test DB before importing app
_tmp_dir = tempfile.mkdtemp(prefix="samajhai_test_")
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_dir}/test.db"
os.environ["UPLOAD_DIR"] = f"{_tmp_dir}/uploads"
os.environ["SECRET_KEY"] = "test-secret-key-for-samajhai-pytest-suite-2026"

from app.core.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.services.mastery.engine import classify_mastery  # noqa: E402

engine = create_engine(os.environ["DATABASE_URL"], connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db


@pytest.fixture(autouse=True)
def setup_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield


@pytest.fixture
def client():
    return TestClient(app)


def make_test_pdf_bytes() -> bytes:
    doc = fitz.open()
    p1 = doc.new_page()
    p1.insert_text(
        (50, 70),
        "Chapter 1: Operating Systems Scheduling\n\n"
        "1.1 Process States and Context Switching\n"
        "An operating system multiplexes CPU execution across processes by saving PCB registers "
        "during a context switch. Ready processes wait in the scheduler queue until dispatched.\n\n"
        "1.2 Round Robin Quantum Selection\n"
        "Round robin scheduling assigns a fixed time quantum to each ready process. If the quantum "
        "is too large, response time degrades into FCFS; if too small, context switch overhead dominates.",
        fontsize=11,
    )
    p2 = doc.new_page()
    p2.insert_text(
        (50, 70),
        "Chapter 2: Deadlock Prevention and Detection\n\n"
        "2.1 Coffman Conditions for Deadlock\n"
        "Deadlock requires mutual exclusion, hold and wait, no preemption, and circular wait simultaneously. "
        "Breaking circular wait through global resource ordering prevents deadlock reliably.",
        fontsize=11,
    )
    data = doc.tobytes()
    doc.close()
    return data


def test_health_endpoint(client):
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"] == "connected"
    assert body["ai_provider"] in ("gemini", "deterministic_local")


def test_mastery_classification_rules():
    # Insufficient evidence
    lvl, ok, _ = classify_mastery(100.0, 1)
    assert lvl == "not_assessed"
    assert ok is False

    # Strong
    lvl, ok, _ = classify_mastery(85.0, 2)
    assert lvl == "strong" and ok is True

    # Developing
    lvl, ok, _ = classify_mastery(65.0, 3)
    assert lvl == "developing" and ok is True

    # Needs attention
    lvl, ok, _ = classify_mastery(33.3, 3)
    assert lvl == "needs_attention" and ok is True


def test_full_end_to_end_learning_workflow(client):
    # 1. Register & login
    reg = client.post(
        "/api/auth/register",
        json={
            "email": "student@samajhai.edu",
            "full_name": "Zainab Khan",
            "password": "StrongPassword123!",
            "academic_level": "Undergraduate",
        },
    )
    assert reg.status_code == 201
    token = reg.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 2. Protected route rejection without token
    assert client.get("/api/courses").status_code == 401

    # 3. Create course
    course_res = client.post(
        "/api/courses",
        json={
            "title": "Operating Systems",
            "code": "CS-301",
            "subject": "Computer Science",
            "description": "Scheduling, memory, and concurrency.",
        },
        headers=headers,
    )
    assert course_res.status_code == 201
    course_id = course_res.json()["id"]

    # 4. Reject invalid non-PDF upload
    bad_upload = client.post(
        "/api/documents/upload",
        data={"course_id": str(course_id)},
        files={"file": ("notes.txt", b"not a pdf", "text/plain")},
        headers=headers,
    )
    assert bad_upload.status_code == 400

    # 5. Upload real PDF and verify PyMuPDF extraction + topic hierarchy
    pdf_bytes = make_test_pdf_bytes()
    upload = client.post(
        "/api/documents/upload",
        data={"course_id": str(course_id)},
        files={"file": ("os_lecture.pdf", pdf_bytes, "application/pdf")},
        headers=headers,
    )
    assert upload.status_code == 201
    doc_data = upload.json()
    assert doc_data["status"] == "processed"
    assert doc_data["page_count"] == 2

    pages_res = client.get(f"/api/documents/{doc_data['id']}/pages", headers=headers)
    assert pages_res.status_code == 200
    assert len(pages_res.json()) == 2

    topics_res = client.get(f"/api/courses/{course_id}/topics", headers=headers)
    assert topics_res.status_code == 200
    chapters = topics_res.json()
    assert len(chapters) >= 1
    topics = [t for ch in chapters for t in ch["topics"]]
    assert len(topics) >= 2

    # 6. Generate diagnostic assessment & verify correct_answer is NOT exposed
    assess_res = client.post(
        "/api/assessments/generate",
        json={"course_id": course_id, "assessment_type": "diagnostic", "question_count": 4},
        headers=headers,
    )
    assert assess_res.status_code == 201
    assess = assess_res.json()
    assert len(assess["questions"]) == 4
    assert "correct_answer" not in assess["questions"][0]

    # 7. Submit answers (intentionally get some wrong to trigger knowledge-gap detection)
    answers_payload = []
    for idx, q in enumerate(assess["questions"]):
        # Pick option 0 for first 2, option 1 for rest to test mixed performance
        chosen = q["options"][0] if idx < 2 else q["options"][-1]
        answers_payload.append({"question_id": q["id"], "submitted_answer": chosen, "confidence_level": 3})

    submit_res = client.post(
        f"/api/assessments/{assess['id']}/submit",
        json={"answers": answers_payload},
        headers=headers,
    )
    assert submit_res.status_code == 200
    attempt_result = submit_res.json()
    assert attempt_result["total_questions"] == 4
    assert len(attempt_result["answers"]) == 4

    # 8. Verify mastery & personalized learning path updated
    mastery_res = client.get(f"/api/courses/{course_id}/mastery", headers=headers)
    assert mastery_res.status_code == 200
    assert len(mastery_res.json()) >= 1

    lp_res = client.get(f"/api/courses/{course_id}/learning-path", headers=headers)
    assert lp_res.status_code == 200
    activities = lp_res.json()["activities"]
    assert len(activities) >= 1

    # 9. Toggle activity completion explicitly (never auto-marked)
    act_id = activities[0]["id"]
    toggle_res = client.patch(
        f"/api/learning-paths/activities/{act_id}",
        json={"is_completed": True},
        headers=headers,
    )
    assert toggle_res.status_code == 200
    assert toggle_res.json()["is_completed"] is True

    # 10. Targeted explanation & follow-up coach
    target_topic_id = topics[0]["id"]
    exp_res = client.get(f"/api/practice/topics/{target_topic_id}/explain", headers=headers)
    assert exp_res.status_code == 200
    assert exp_res.json()["urdu_summary"]

    fu_res = client.post(
        f"/api/practice/topics/{target_topic_id}/followup",
        json={"question": "Why does quantum size affect overhead?", "include_urdu": True},
        headers=headers,
    )
    assert fu_res.status_code == 200
    assert fu_res.json()["urdu_bridge"]

    # 11. Retest with exact correct answers from feedback and verify retest delta tracking
    retest_answers = [
        {"question_id": item["question_id"], "submitted_answer": item["correct_answer"], "confidence_level": 5}
        for item in attempt_result["answers"]
    ]
    retest_res = client.post(
        f"/api/assessments/{assess['id']}/submit",
        json={"answers": retest_answers},
        headers=headers,
    )
    assert retest_res.status_code == 200
    retest_data = retest_res.json()
    assert retest_data["score_percent"] == 100.0
    assert retest_data["previous_score_percent"] == attempt_result["score_percent"]

    # 12. Isolation check: second user cannot access first user's course
    other = client.post(
        "/api/auth/register",
        json={
            "email": "other@samajhai.edu",
            "full_name": "Other User",
            "password": "StrongPassword123!",
        },
    )
    other_headers = {"Authorization": f"Bearer {other.json()['access_token']}"}
    assert client.get(f"/api/courses/{course_id}", headers=other_headers).status_code == 403


def test_demo_login_creates_sample_course(client):
    res = client.post("/api/auth/demo")
    assert res.status_code == 200
    token = res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    courses = client.get("/api/courses", headers=headers).json()
    assert len(courses) >= 1
    assert courses[0]["is_sample"] is True
    overview = client.get("/api/progress/overview", headers=headers).json()
    assert overview["total_courses"] >= 1
    assert overview["total_attempts"] >= 1
