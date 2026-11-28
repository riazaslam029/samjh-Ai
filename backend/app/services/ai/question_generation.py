import random
import re
from typing import List
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.models.entities import DocumentPage, Topic
from app.services.ai.provider import AIProviderClient


class GeneratedQuestionItem(BaseModel):
    topic_id: int
    question_type: str = Field(pattern="^(mcq|conceptual|application)$")
    difficulty: str = Field(pattern="^(easy|medium|hard)$")
    question_text: str
    options: List[str] = Field(min_length=2)
    correct_answer: str
    explanation: str
    source_page_ref: str = ""


class QuestionGenerationOutput(BaseModel):
    questions: List[GeneratedQuestionItem]


class QuestionGenerationService:
    """Generates validated diagnostic, retest, and targeted questions grounded in course material."""

    def __init__(self, provider: AIProviderClient | None = None) -> None:
        self.provider = provider or AIProviderClient()

    def generate(
        self,
        *,
        db: Session,
        topics: List[Topic],
        pages: List[DocumentPage],
        question_count: int,
        difficulty: str,
        user_id: int,
        course_id: int,
        existing_texts: set[str] | None = None,
    ) -> tuple[List[GeneratedQuestionItem], str]:
        existing_texts = existing_texts or set()
        topic_context = "\n".join(
            f"- Topic ID {t.id}: {t.title} ({t.source_page_ref}) | {t.description[:240]} | Concepts: {', '.join(t.key_concepts or [])}"
            for t in topics
        )
        page_context = "\n".join(
            f"[Page {p.page_number}] {p.text_content[:500]}" for p in pages[:8]
        )

        prompt = (
            f"Generate {question_count} unique assessment questions strictly grounded in the course topics and pages below.\n"
            f"Target difficulty: {difficulty}. Mix mcq, conceptual, and application types. Every question MUST provide 4 clear options, "
            "an exact match for correct_answer from options, an explanation, and source_page_ref.\n"
            f"Do not repeat these existing questions: {list(existing_texts)[:10]}\n\n"
            f"Topics:\n{topic_context}\n\nSource Pages:\n{page_context}"
        )

        gemini_res = self.provider.generate_structured(
            db=db,
            service_name="QuestionGenerationService",
            prompt=prompt,
            response_schema=QuestionGenerationOutput,
            user_id=user_id,
            course_id=course_id,
        )
        if gemini_res and gemini_res.questions:
            valid = [
                q
                for q in gemini_res.questions
                if q.correct_answer in q.options and q.question_text not in existing_texts
            ]
            if valid:
                return valid[:question_count], "gemini"

        return (
            self._deterministic_generate(topics, pages, question_count, difficulty, existing_texts),
            "deterministic_local",
        )

    def _deterministic_generate(
        self,
        topics: List[Topic],
        pages: List[DocumentPage],
        question_count: int,
        difficulty: str,
        existing_texts: set[str],
    ) -> List[GeneratedQuestionItem]:
        if not topics:
            return []

        all_concepts = [c for t in topics for c in (t.key_concepts or [t.title])]
        page_map = {p.page_number: p.text_content for p in pages}
        generated: List[GeneratedQuestionItem] = []

        q_templates = [
            ("mcq", "easy", "Which core concept is directly central to understanding '{topic}'?"),
            ("conceptual", "medium", "Why is '{concept}' essential when analyzing '{topic}'?"),
            ("application", "hard", "A student observes a breakdown while solving a '{topic}' problem. Which principle from {ref} resolves the flaw?"),
            ("mcq", "medium", "According to {ref}, what accurately characterizes '{topic}'?"),
        ]

        idx = 0
        attempts = 0
        while len(generated) < question_count and attempts < question_count * 4:
            attempts += 1
            topic = topics[idx % len(topics)]
            qtype, default_diff, tmpl = q_templates[idx % len(q_templates)]
            chosen_diff = default_diff if difficulty == "mixed" else difficulty
            concepts = topic.key_concepts or [topic.title]
            primary_concept = concepts[idx % len(concepts)]
            ref = topic.source_page_ref or "p. 1"

            # Pull a grounded sentence from topic description or matching page
            desc_clean = re.sub(r"\s+", " ", (topic.description or "")).strip()
            correct_summary = (
                desc_clean[:120] + ("..." if len(desc_clean) > 120 else "")
                if len(desc_clean) > 25
                else f"{primary_concept} governs the core mechanism of {topic.title}"
            )

            q_text = tmpl.format(topic=topic.title, concept=primary_concept, ref=ref)
            if attempts > len(topics) * 2:
                q_text = f"[Check #{attempts}] {q_text}"

            if q_text in existing_texts:
                idx += 1
                continue

            if qtype == "mcq" and "Which core concept" in q_text:
                correct_opt = primary_concept
                distractors = [c for c in all_concepts if c.lower() != primary_concept.lower()]
                fallback_distractors = [
                    "Unrelated rote memorization heuristic",
                    "Static constant assumption without feedback",
                    "Surface syntax formatting rule",
                    "Arbitrary boundary omission",
                ]
                pool = list(dict.fromkeys(distractors + fallback_distractors))[:3]
                options = [correct_opt] + pool
            else:
                correct_opt = f"{primary_concept}: {correct_summary}"
                options = [
                    correct_opt,
                    f"Ignoring {primary_concept} and relying solely on surface memorization.",
                    "Applying an unrelated boundary condition without verifying prerequisites.",
                    "Treating dependent variables as invariant across every regime.",
                ]

            rng = random.Random(f"{topic.id}-{idx}-{attempts}")
            rng.shuffle(options)

            # Extract page excerpt if available
            page_snippet = ""
            m = re.search(r"(\d+)", ref)
            if m and int(m.group(1)) in page_map:
                page_snippet = " ".join(page_map[int(m.group(1))].split())[:160]

            explanation = (
                f"In '{topic.title}' ({ref}), {primary_concept} is the governing concept: {desc_clean[:180]}"
                + (f" (Source excerpt: \"{page_snippet}...\")" if page_snippet else "")
            )

            generated.append(
                GeneratedQuestionItem(
                    topic_id=topic.id,
                    question_type=qtype,
                    difficulty=chosen_diff,
                    question_text=q_text,
                    options=options,
                    correct_answer=correct_opt,
                    explanation=explanation,
                    source_page_ref=ref,
                )
            )
            existing_texts.add(q_text)
            idx += 1

        return generated
