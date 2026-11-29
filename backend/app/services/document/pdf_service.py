import os
import uuid
from pathlib import Path
from typing import List, Tuple
import fitz  # PyMuPDF

from app.core.config import get_settings


class DocumentValidationError(Exception):
    pass


class PDFExtractionError(Exception):
    pass


def validate_and_save_pdf(filename: str, content: bytes) -> Tuple[str, str, int]:
    """Validate uploaded PDF bytes and persist safely with a UUID filename."""
    settings = get_settings()
    if not filename or not filename.lower().endswith(".pdf"):
        raise DocumentValidationError("Only PDF files (.pdf) are supported.")

    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(content) == 0:
        raise DocumentValidationError("The uploaded PDF file is empty.")
    if len(content) > max_bytes:
        raise DocumentValidationError(
            f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB."
        )

    if not content[:5].startswith(b"%PDF-"):
        raise DocumentValidationError("Invalid PDF signature. File is not a valid PDF document.")

    upload_dir = Path(settings.effective_upload_dir)
    upload_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}.pdf"
    dest_path = upload_dir / safe_name
    dest_path.write_bytes(content)
    return safe_name, str(dest_path), len(content)


def extract_pdf_pages(file_path: str) -> Tuple[str, List[Tuple[int, str]]]:
    """Extract text page-by-page using PyMuPDF while preserving page numbers."""
    if not os.path.exists(file_path):
        raise PDFExtractionError("Stored PDF file could not be located on disk.")

    try:
        doc = fitz.open(file_path)
    except Exception as exc:
        raise PDFExtractionError(f"Could not open PDF document: {exc}") from exc

    try:
        if doc.is_encrypted:
            raise PDFExtractionError(
                "This PDF is password-protected or encrypted. Please upload an unencrypted PDF."
            )
        if doc.page_count == 0:
            raise PDFExtractionError("PDF contains zero pages.")

        meta_title = (doc.metadata or {}).get("title") or ""
        pages: List[Tuple[int, str]] = []
        total_chars = 0
        for idx in range(doc.page_count):
            page = doc.load_page(idx)
            text = (page.get_text("text") or "").strip()
            total_chars += len(text)
            pages.append((idx + 1, text))

        if total_chars < 30:
            raise PDFExtractionError(
                "No extractable text found in this PDF (it may be a scanned image without OCR)."
            )

        return meta_title.strip(), pages
    finally:
        doc.close()
