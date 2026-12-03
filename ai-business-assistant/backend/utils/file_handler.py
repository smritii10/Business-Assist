"""Safe file upload validation and sanitization utilities."""

import re
import uuid
from pathlib import Path
from fastapi import UploadFile

ALLOWED_EXTENSIONS = {".csv", ".xlsx"}
ALLOWED_CONTENT_TYPES = {
    "text/csv",
    "application/csv",
    "text/plain",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/octet-stream",  # Some HTTP clients send generic binary MIME type
    "",
}
DATASET_ID_PATTERN = re.compile(r"^dataset_[a-f0-9]{12}$")
ZIP_MAGIC_BYTES = b"PK\x03\x04"


class FileValidationError(ValueError):
    """Raised when an uploaded file fails security or format validation."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.status_code = status_code


def generate_dataset_id() -> str:
    """Generate a unique, URL-safe dataset identifier."""
    return f"dataset_{uuid.uuid4().hex[:12]}"


def validate_dataset_id_format(dataset_id: str) -> bool:
    """Prevent path traversal by verifying dataset_id strictly matches expected format."""
    return bool(DATASET_ID_PATTERN.match(dataset_id))


def sanitize_filename(raw_filename: str | None) -> str:
    """Strip directory components and dangerous characters from a filename."""
    if not raw_filename:
        return "uploaded_file"
    base_name = Path(raw_filename).name
    sanitized = re.sub(r"[^A-Za-z0-9._-]", "_", base_name).strip("._")
    return sanitized or "uploaded_file"


async def validate_upload_file(file: UploadFile, max_size_bytes: int) -> tuple[str, str, bytes]:
    """Validate uploaded file name, extension, MIME type, size, and binary signature.

    Returns:
        Tuple of (sanitized_filename, extension, file_bytes)
    """
    if not file or not file.filename:
        raise FileValidationError("No file was provided for upload.")

    safe_name = sanitize_filename(file.filename)
    ext = Path(safe_name).suffix.lower()

    if ext not in ALLOWED_EXTENSIONS:
        raise FileValidationError(
            f"Unsupported file type '{ext or 'unknown'}'. Only .csv and .xlsx files are allowed."
        )

    content_type = (file.content_type or "").split(";")[0].strip().lower()
    if content_type not in ALLOWED_CONTENT_TYPES:
        raise FileValidationError(
            f"Invalid MIME type '{content_type}'. Please upload a valid CSV or Excel (.xlsx) file."
        )

    # Read up to max_size_bytes + 1 to avoid loading arbitrarily large payloads into memory.
    file_bytes = await file.read(max_size_bytes + 1)
    if not file_bytes:
        raise FileValidationError("The uploaded file is empty.")

    if len(file_bytes) > max_size_bytes:
        max_mb = max_size_bytes // (1024 * 1024)
        raise FileValidationError(
            f"File exceeds the maximum allowed size of {max_mb} MB.",
            status_code=413,
        )

    if ext == ".xlsx":
        if not file_bytes.startswith(ZIP_MAGIC_BYTES):
            raise FileValidationError(
                "Invalid Excel file. The file does not match the .xlsx format."
            )
    elif ext == ".csv":
        if b"\x00" in file_bytes[:4096]:
            raise FileValidationError(
                "Invalid CSV file. Binary content detected in a CSV upload."
            )

    return safe_name, ext, file_bytes
