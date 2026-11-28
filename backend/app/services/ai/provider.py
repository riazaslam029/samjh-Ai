import json
import logging
import time
from typing import Optional, Type, TypeVar
from pydantic import BaseModel, ValidationError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.entities import AIGenerationLog

logger = logging.getLogger("samajhai.ai.provider")
T = TypeVar("T", bound=BaseModel)


class AIProviderUnavailable(Exception):
    pass


class AIProviderClient:
    """Provider-abstracted AI client using Google GenAI SDK when configured."""

    def __init__(self) -> None:
        self.settings = get_settings()

    @property
    def is_gemini_ready(self) -> bool:
        return self.settings.ai_provider_configured

    def generate_structured(
        self,
        *,
        db: Session,
        service_name: str,
        prompt: str,
        response_schema: Type[T],
        user_id: Optional[int] = None,
        course_id: Optional[int] = None,
        max_retries: int = 2,
    ) -> Optional[T]:
        """Attempt structured JSON generation via Gemini. Returns None if not configured or failed."""
        if not self.is_gemini_ready:
            db.add(
                AIGenerationLog(
                    user_id=user_id,
                    course_id=course_id,
                    service_name=service_name,
                    provider="deterministic_local",
                    status="fallback",
                    model_name="local-nlp-heuristic",
                    latency_ms=0,
                    error_summary="GEMINI_API_KEY not configured; used honest local extraction/heuristic.",
                )
            )
            db.commit()
            return None

        from google import genai
        from google.genai import types

        client = genai.Client(api_key=self.settings.GEMINI_API_KEY)
        last_error = ""

        for attempt in range(max_retries + 1):
            t0 = time.perf_counter()
            try:
                response = client.models.generate_content(
                    model=self.settings.GEMINI_MODEL,
                    contents=prompt,
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=response_schema,
                        temperature=0.25,
                        max_output_tokens=4096,
                    ),
                )
                latency_ms = int((time.perf_counter() - t0) * 1000)
                raw_text = (response.text or "").strip()
                parsed = response_schema.model_validate(json.loads(raw_text))
                db.add(
                    AIGenerationLog(
                        user_id=user_id,
                        course_id=course_id,
                        service_name=service_name,
                        provider="gemini",
                        status="success",
                        model_name=self.settings.GEMINI_MODEL,
                        latency_ms=latency_ms,
                    )
                )
                db.commit()
                return parsed
            except (json.JSONDecodeError, ValidationError, Exception) as exc:
                last_error = f"{type(exc).__name__}: {str(exc)[:220]}"
                logger.warning("Gemini attempt %s failed for %s: %s", attempt + 1, service_name, last_error)
                if attempt < max_retries:
                    time.sleep(0.5 * (attempt + 1))

        db.add(
            AIGenerationLog(
                user_id=user_id,
                course_id=course_id,
                service_name=service_name,
                provider="gemini",
                status="error",
                model_name=self.settings.GEMINI_MODEL,
                latency_ms=0,
                error_summary=last_error,
            )
        )
        db.commit()
        return None
