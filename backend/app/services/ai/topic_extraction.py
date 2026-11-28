import re
from typing import List, Tuple
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.services.ai.provider import AIProviderClient


class ExtractedSubtopic(BaseModel):
    title: str
    summary: str
    source_page_ref: str = ""


class ExtractedTopic(BaseModel):
    title: str
    description: str
    urdu_summary: str = ""
    key_concepts: List[str] = Field(default_factory=list)
    learning_objectives: List[str] = Field(default_factory=list)
    subtopics: List[ExtractedSubtopic] = Field(default_factory=list)
    prerequisite_titles: List[str] = Field(default_factory=list)
    prerequisite_source: str = "document_structure"
    source_page_ref: str = ""


class ExtractedChapter(BaseModel):
    title: str
    summary: str
    source_page_start: int = 1
    source_page_end: int = 1
    topics: List[ExtractedTopic] = Field(default_factory=list)


class TopicHierarchyOutput(BaseModel):
    chapters: List[ExtractedChapter]


class TopicExtractionService:
    """Extracts structured Chapters -> Topics -> Subtopics -> Learning Objectives with page references."""

    def __init__(self, provider: AIProviderClient | None = None) -> None:
        self.provider = provider or AIProviderClient()

    def extract(
        self,
        *,
        db: Session,
        document_title: str,
        pages: List[Tuple[int, str]],
        user_id: int,
        course_id: int,
    ) -> tuple[TopicHierarchyOutput, str]:
        chunk_text = "\n\n".join(
            f"--- PAGE {p} ---\n{txt[:1800]}" for p, txt in pages[:12]
        )

        prompt = (
            "Extract an accurate academic hierarchy from the following lecture/textbook pages.\n"
            "Rules:\n"
            "1. Only extract chapters, topics, subtopics, and learning objectives directly supported by the text.\n"
            "2. Preserve exact source page references like 'p. 1' or 'pp. 2-3'.\n"
            "3. For prerequisite_titles, use 'document_structure' only when sequence is explicit, else 'ai_suggested'.\n"
            "4. Include a concise 1-sentence Urdu conceptual summary in urdu_summary for bilingual comprehension.\n\n"
            f"Document: {document_title}\n\n{chunk_text}"
        )

        gemini_res = self.provider.generate_structured(
            db=db,
            service_name="TopicExtractionService",
            prompt=prompt,
            response_schema=TopicHierarchyOutput,
            user_id=user_id,
            course_id=course_id,
        )
        if gemini_res and gemini_res.chapters:
            return gemini_res, "gemini"

        return self._deterministic_extract(document_title, pages), "deterministic_local"

    def _deterministic_extract(
        self, document_title: str, pages: List[Tuple[int, str]]
    ) -> TopicHierarchyOutput:
        chapters: List[ExtractedChapter] = []
        heading_pattern = re.compile(
            r"^(?:chapter\s+\d+|unit\s+\d+|section\s+\d+|\d+(?:\.\d+)?\s+[A-Z]).{3,80}$",
            re.IGNORECASE,
        )

        all_sections: List[Tuple[int, str, List[str]]] = []
        current_heading = f"{document_title} — Core Concepts"
        current_page = pages[0][0] if pages else 1
        current_lines: List[str] = []

        for page_num, text in pages:
            for raw_line in text.splitlines():
                line = raw_line.strip()
                if not line:
                    continue
                is_heading = bool(heading_pattern.match(line)) or (
                    len(line) < 70 and line.istitle() and not line.endswith(".")
                )
                if is_heading and len(current_lines) >= 2:
                    all_sections.append((current_page, current_heading, current_lines))
                    current_heading = line
                    current_page = page_num
                    current_lines = []
                elif is_heading and not current_lines:
                    current_heading = line
                    current_page = page_num
                else:
                    current_lines.append(line)

        if current_lines or not all_sections:
            all_sections.append((current_page, current_heading, current_lines))

        # Group sections into 1-2 chapters, ensuring clean topic hierarchy
        topics: List[ExtractedTopic] = []
        prev_topic_title: str | None = None
        for idx, (pg, heading, lines) in enumerate(all_sections[:6]):
            joined = " ".join(lines)
            sentences = [s.strip() for s in re.split(r"(?<=[.!?])\s+", joined) if len(s.strip()) > 25]
            desc = " ".join(sentences[:2])[:320] if sentences else f"Concepts covered on page {pg}."
            # Extract prominent capitalized/technical phrases as key concepts
            words = re.findall(r"\b[A-Za-z][a-zA-Z-]{4,}\b", joined)
            stop = {"which", "there", "these", "those", "where", "about", "because", "through", "between", "within", "using", "based"}
            seen = []
            for w in words:
                lw = w.lower()
                if lw not in stop and lw not in [s.lower() for s in seen]:
                    seen.append(w)
                if len(seen) >= 4:
                    break

            clean_title = re.sub(r"^(?:chapter|unit|section)\s+\d+[:.\s-]*", "", heading, flags=re.IGNORECASE).strip() or heading
            subtopics = [
                ExtractedSubtopic(
                    title=f"{clean_title}: Principles" if i == 0 else f"{clean_title}: Application",
                    summary=s[:180],
                    source_page_ref=f"p. {pg}",
                )
                for i, s in enumerate(sentences[:2])
            ]
            if not subtopics:
                subtopics = [
                    ExtractedSubtopic(
                        title=f"{clean_title} Overview",
                        summary=desc[:180],
                        source_page_ref=f"p. {pg}",
                    )
                ]

            objectives = [
                f"Explain the core mechanism of {clean_title} using evidence from p. {pg}.",
                f"Apply {clean_title} principles to solve structured problems.",
            ]
            topics.append(
                ExtractedTopic(
                    title=clean_title[:120],
                    description=desc,
                    urdu_summary=f"{clean_title} کے بنیادی تصور اور اس کے عملی اطلاق کو واضح طور پر سمجھنا۔",
                    key_concepts=seen or [clean_title],
                    learning_objectives=objectives,
                    subtopics=subtopics,
                    prerequisite_titles=[prev_topic_title] if prev_topic_title else [],
                    prerequisite_source="document_structure" if prev_topic_title else "none",
                    source_page_ref=f"p. {pg}",
                )
            )
            prev_topic_title = clean_title[:120]

        chapters.append(
            ExtractedChapter(
                title=document_title[:120],
                summary=f"Extracted {len(topics)} structured topics across {len(pages)} pages.",
                source_page_start=pages[0][0] if pages else 1,
                source_page_end=pages[-1][0] if pages else 1,
                topics=topics,
            )
        )
        return TopicHierarchyOutput(chapters=chapters)
