from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field


# --- Auth & User ---
class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=8, max_length=128)
    academic_level: str = Field(default="Undergraduate", max_length=80)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class UserSettingsUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=120)
    academic_level: Optional[str] = Field(default=None, max_length=80)
    preferred_language: Optional[str] = Field(default=None, pattern="^(en|ur|bilingual)$")
    urdu_assist_enabled: Optional[bool] = None
    theme_preference: Optional[str] = Field(default=None, pattern="^(light|dark|system)$")
    coach_style: Optional[str] = Field(default=None, pattern="^(socratic|step_by_step|concise)$")
    reduced_motion: Optional[bool] = None


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str
    academic_level: str
    preferred_language: str
    urdu_assist_enabled: bool
    theme_preference: str
    coach_style: str
    reduced_motion: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


# --- Courses ---
class CourseCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    code: str = Field(default="", max_length=40)
    subject: str = Field(default="General", max_length=100)
    description: str = Field(default="", max_length=2000)


class CourseUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    code: Optional[str] = Field(default=None, max_length=40)
    subject: Optional[str] = Field(default=None, max_length=100)
    description: Optional[str] = Field(default=None, max_length=2000)


class CourseResponse(BaseModel):
    id: int
    user_id: int
    title: str
    code: str
    subject: str
    description: str
    is_sample: bool
    created_at: datetime
    updated_at: datetime
    document_count: int = 0
    topic_count: int = 0
    average_mastery: Optional[float] = None

    model_config = {"from_attributes": True}


# --- Documents ---
class DocumentPageResponse(BaseModel):
    id: int
    page_number: int
    text_content: str
    char_count: int

    model_config = {"from_attributes": True}


class DocumentResponse(BaseModel):
    id: int
    course_id: int
    filename: str
    original_filename: str
    file_size_bytes: int
    page_count: int
    status: str
    error_message: str
    document_title: str
    ai_mode: str
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# --- Topic Map Hierarchy ---
class SubtopicResponse(BaseModel):
    id: int
    topic_id: int
    title: str
    summary: str
    source_page_ref: str
    order_index: int

    model_config = {"from_attributes": True}


class LearningObjectiveResponse(BaseModel):
    id: int
    topic_id: int
    statement: str
    bloom_level: str

    model_config = {"from_attributes": True}


class TopicResponse(BaseModel):
    id: int
    chapter_id: int
    course_id: int
    title: str
    description: str
    urdu_summary: str
    key_concepts: List[str]
    prerequisite_topic_ids: List[int]
    prerequisite_source: str
    source_page_ref: str
    importance_weight: float
    order_index: int
    subtopics: List[SubtopicResponse] = []
    learning_objectives: List[LearningObjectiveResponse] = []
    mastery_level: str = "not_assessed"
    accuracy_percent: Optional[float] = None
    evidence_sufficient: bool = False

    model_config = {"from_attributes": True}


class ChapterResponse(BaseModel):
    id: int
    course_id: int
    document_id: Optional[int]
    title: str
    summary: str
    order_index: int
    source_page_start: Optional[int]
    source_page_end: Optional[int]
    topics: List[TopicResponse] = []

    model_config = {"from_attributes": True}


# --- Assessments & Questions ---
class GenerateAssessmentRequest(BaseModel):
    course_id: int
    title: Optional[str] = Field(default=None, max_length=255)
    assessment_type: str = Field(default="diagnostic", pattern="^(diagnostic|retest|targeted)$")
    difficulty: str = Field(default="mixed", pattern="^(easy|medium|hard|mixed)$")
    topic_ids: Optional[List[int]] = None
    question_count: int = Field(default=6, ge=3, le=15)


class QuestionPublicResponse(BaseModel):
    id: int
    assessment_id: int
    topic_id: Optional[int]
    topic_title: str = ""
    question_type: str
    difficulty: str
    question_text: str
    options: List[str]
    source_page_ref: str
    order_index: int

    model_config = {"from_attributes": True}


class AssessmentResponse(BaseModel):
    id: int
    course_id: int
    title: str
    assessment_type: str
    difficulty: str
    created_at: datetime
    questions: List[QuestionPublicResponse] = []
    attempt_count: int = 0
    latest_score: Optional[float] = None

    model_config = {"from_attributes": True}


class AnswerSubmissionItem(BaseModel):
    question_id: int
    submitted_answer: str = Field(..., min_length=1, max_length=2000)
    confidence_level: int = Field(default=3, ge=1, le=5)


class SubmitAssessmentRequest(BaseModel):
    answers: List[AnswerSubmissionItem] = Field(..., min_length=1)


class AnswerFeedbackItem(BaseModel):
    question_id: int
    topic_id: Optional[int]
    topic_title: str
    question_text: str
    submitted_answer: str
    correct_answer: str
    is_correct: bool
    explanation: str
    source_page_ref: str
    difficulty: str


class TopicAttemptDelta(BaseModel):
    topic_id: int
    topic_title: str
    previous_accuracy: Optional[float]
    new_accuracy: float
    delta_percent: Optional[float]
    mastery_level: str
    evidence_sufficient: bool


class AttemptResultResponse(BaseModel):
    attempt_id: int
    assessment_id: int
    course_id: int
    score_percent: float
    correct_count: int
    total_questions: int
    previous_score_percent: Optional[float] = None
    score_delta_percent: Optional[float] = None
    completed_at: datetime
    answers: List[AnswerFeedbackItem]
    topic_deltas: List[TopicAttemptDelta]


# --- Mastery & Learning Paths ---
class TopicMasteryResponse(BaseModel):
    id: int
    course_id: int
    topic_id: int
    topic_title: str = ""
    chapter_title: str = ""
    questions_attempted: int
    correct_answers: int
    incorrect_answers: int
    accuracy_percent: float
    difficulty_adjusted_score: float
    recent_accuracy_percent: float
    attempts_count: int
    mastery_level: str
    evidence_sufficient: bool
    classification_reason: str
    updated_at: datetime

    model_config = {"from_attributes": True}


class LearningActivityResponse(BaseModel):
    id: int
    learning_path_id: int
    topic_id: int
    topic_title: str = ""
    priority_rank: int
    priority_level: str
    suggested_activity: str
    reason: str
    estimated_minutes: int
    is_completed: bool
    completed_at: Optional[datetime]

    model_config = {"from_attributes": True}


class LearningPathResponse(BaseModel):
    id: int
    course_id: int
    title: str
    generated_from_attempt_id: Optional[int]
    created_at: datetime
    updated_at: datetime
    activities: List[LearningActivityResponse] = []

    model_config = {"from_attributes": True}


class ActivityCompletionUpdate(BaseModel):
    is_completed: bool


# --- Targeted Practice & Follow-up ---
class PracticeFollowUpRequest(BaseModel):
    question: str = Field(..., min_length=2, max_length=1000)
    include_urdu: bool = False


class PracticeFollowUpResponse(BaseModel):
    topic_id: int
    topic_title: str
    answer: str
    urdu_bridge: Optional[str] = None
    source_page_ref: str
    ai_mode: str


class TopicExplanationResponse(BaseModel):
    topic_id: int
    topic_title: str
    explanation: str
    worked_example: str
    urdu_summary: str
    key_concepts: List[str]
    source_page_ref: str
    grounded_excerpts: List[str]
    ai_mode: str


class PracticeCheckRequest(BaseModel):
    question_id: int
    submitted_answer: str = Field(..., min_length=1, max_length=2000)


class PracticeCheckResponse(BaseModel):
    question_id: int
    is_correct: bool
    correct_answer: str
    explanation: str
    source_page_ref: str
