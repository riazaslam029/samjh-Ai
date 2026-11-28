export type MasteryLevel = 'strong' | 'developing' | 'needs_attention' | 'not_assessed';

export interface User {
  id: number;
  email: string;
  full_name: string;
  academic_level: string;
  preferred_language: 'en' | 'ur' | 'bilingual';
  urdu_assist_enabled: boolean;
  theme_preference: 'light' | 'dark' | 'system';
  coach_style: 'socratic' | 'step_by_step' | 'concise';
  reduced_motion: boolean;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Course {
  id: number;
  user_id: number;
  title: string;
  code: string;
  subject: string;
  description: string;
  is_sample: boolean;
  created_at: string;
  updated_at: string;
  document_count: number;
  topic_count: number;
  average_mastery: number | null;
}

export interface CourseDocument {
  id: number;
  course_id: number;
  filename: string;
  original_filename: string;
  file_size_bytes: number;
  page_count: number;
  status: 'pending' | 'processing' | 'processed' | 'failed';
  error_message: string;
  document_title: string;
  ai_mode: string;
  created_at: string;
  updated_at: string;
}

export interface DocumentPage {
  id: number;
  page_number: number;
  text_content: string;
  char_count: number;
}

export interface Subtopic {
  id: number;
  topic_id: number;
  title: string;
  summary: string;
  source_page_ref: string;
  order_index: number;
}

export interface LearningObjective {
  id: number;
  topic_id: number;
  statement: string;
  bloom_level: string;
}

export interface Topic {
  id: number;
  chapter_id: number;
  course_id: number;
  title: string;
  description: string;
  urdu_summary: string;
  key_concepts: string[];
  prerequisite_topic_ids: number[];
  prerequisite_source: 'document_structure' | 'ai_suggested' | 'none';
  source_page_ref: string;
  importance_weight: number;
  order_index: number;
  subtopics: Subtopic[];
  learning_objectives: LearningObjective[];
  mastery_level: MasteryLevel;
  accuracy_percent: number | null;
  evidence_sufficient: boolean;
}

export interface Chapter {
  id: number;
  course_id: number;
  document_id: number | null;
  title: string;
  summary: string;
  order_index: number;
  source_page_start: number | null;
  source_page_end: number | null;
  topics: Topic[];
}

export interface QuestionPublic {
  id: number;
  assessment_id: number;
  topic_id: number | null;
  topic_title: string;
  question_type: 'mcq' | 'conceptual' | 'application';
  difficulty: 'easy' | 'medium' | 'hard';
  question_text: string;
  options: string[];
  source_page_ref: string;
  order_index: number;
}

export interface Assessment {
  id: number;
  course_id: number;
  title: string;
  assessment_type: 'diagnostic' | 'retest' | 'targeted';
  difficulty: string;
  created_at: string;
  questions: QuestionPublic[];
  attempt_count: number;
  latest_score: number | null;
}

export interface AnswerFeedback {
  question_id: number;
  topic_id: number | null;
  topic_title: string;
  question_text: string;
  submitted_answer: string;
  correct_answer: string;
  is_correct: boolean;
  explanation: string;
  source_page_ref: string;
  difficulty: string;
}

export interface TopicDelta {
  topic_id: number;
  topic_title: string;
  previous_accuracy: number | null;
  new_accuracy: number;
  delta_percent: number | null;
  mastery_level: MasteryLevel;
  evidence_sufficient: boolean;
}

export interface AttemptResult {
  attempt_id: number;
  assessment_id: number;
  course_id: number;
  score_percent: number;
  correct_count: number;
  total_questions: number;
  previous_score_percent: number | null;
  score_delta_percent: number | null;
  completed_at: string;
  answers: AnswerFeedback[];
  topic_deltas: TopicDelta[];
}

export interface TopicMastery {
  id: number;
  course_id: number;
  topic_id: number;
  topic_title: string;
  chapter_title: string;
  questions_attempted: number;
  correct_answers: number;
  incorrect_answers: number;
  accuracy_percent: number;
  difficulty_adjusted_score: number;
  recent_accuracy_percent: number;
  attempts_count: number;
  mastery_level: MasteryLevel;
  evidence_sufficient: boolean;
  classification_reason: string;
  updated_at: string;
}

export interface LearningActivity {
  id: number;
  learning_path_id: number;
  topic_id: number;
  topic_title: string;
  priority_rank: number;
  priority_level: 'high' | 'medium' | 'low';
  suggested_activity: string;
  reason: string;
  estimated_minutes: number;
  is_completed: boolean;
  completed_at: string | null;
}

export interface LearningPath {
  id: number;
  course_id: number;
  title: string;
  generated_from_attempt_id: number | null;
  created_at: string;
  updated_at: string;
  activities: LearningActivity[];
}

export interface TopicExplanation {
  topic_id: number;
  topic_title: string;
  explanation: string;
  worked_example: string;
  urdu_summary: string;
  key_concepts: string[];
  source_page_ref: string;
  grounded_excerpts: string[];
  ai_mode: string;
}

export interface PracticeFollowUp {
  topic_id: number;
  topic_title: string;
  answer: string;
  urdu_bridge: string | null;
  source_page_ref: string;
  ai_mode: string;
}

export interface PracticeCheckResult {
  question_id: number;
  is_correct: boolean;
  correct_answer: string;
  explanation: string;
  source_page_ref: string;
}

export interface ProgressOverview {
  total_courses: number;
  total_documents: number;
  total_topics: number;
  total_attempts: number;
  overall_mastery: number | null;
  mastery_distribution: {
    strong: number;
    developing: number;
    needs_attention: number;
    not_assessed: number;
  };
  weakest_concepts: TopicMastery[];
  recommended_next: {
    topic_id: number | null;
    course_id: number | null;
    action: string;
    rationale: string;
  };
  attempt_timeline: {
    attempt_id: number;
    course_id: number;
    score_percent: number;
    correct_count: number;
    total_questions: number;
    completed_at: string;
  }[];
  recent_events: {
    id: number;
    course_id: number;
    topic_id: number | null;
    event_type: string;
    accuracy_before: number | null;
    accuracy_after: number | null;
    notes: string;
    created_at: string;
  }[];
}
