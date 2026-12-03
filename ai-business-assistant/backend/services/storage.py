"""Secure persistent and in-memory storage for processed datasets and analytics."""

from dataclasses import dataclass
import json
from pathlib import Path
from threading import RLock
from typing import Any, Optional
import pandas as pd

from models.schemas import DataQualitySummary
from utils.file_handler import validate_dataset_id_format


@dataclass
class StoredDataset:
    """In-memory representation of an uploaded and analyzed dataset."""

    dataset_id: str
    filename: str
    total_rows: int
    dataframe: pd.DataFrame
    quality: DataQualitySummary
    analytics: dict[str, Any]
    cached_insights: Optional[list[str]] = None
    ai_status: str = "pending"


class DatasetStorage:
    """Thread-safe dataset store backed by in-memory cache and disk persistence."""

    def __init__(self, storage_dir: str) -> None:
        self._base_dir = Path(storage_dir).resolve()
        self._base_dir.mkdir(parents=True, exist_ok=True)
        self._cache: dict[str, StoredDataset] = {}
        self._lock = RLock()

    def _dataset_dir(self, dataset_id: str) -> Path:
        if not validate_dataset_id_format(dataset_id):
            raise ValueError("Invalid dataset_id format.")
        target = (self._base_dir / dataset_id).resolve()
        if target.parent != self._base_dir:
            raise ValueError("Invalid storage path.")
        return target

    def save(self, record: StoredDataset) -> None:
        """Persist dataset DataFrame and serialized analytics metadata."""
        with self._lock:
            target_dir = self._dataset_dir(record.dataset_id)
            target_dir.mkdir(parents=True, exist_ok=True)

            record.dataframe.to_csv(target_dir / "data.csv", index=False)
            meta = {
                "dataset_id": record.dataset_id,
                "filename": record.filename,
                "total_rows": record.total_rows,
                "quality": record.quality.model_dump(),
                "analytics": self._serialize_analytics(record.analytics),
                "cached_insights": record.cached_insights,
                "ai_status": record.ai_status,
            }
            (target_dir / "meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
            self._cache[record.dataset_id] = record

    def get(self, dataset_id: str) -> Optional[StoredDataset]:
        """Retrieve a dataset from memory or disk; returns None if not found or invalid id."""
        if not validate_dataset_id_format(dataset_id):
            return None

        with self._lock:
            if dataset_id in self._cache:
                return self._cache[dataset_id]

            target_dir = self._dataset_dir(dataset_id)
            meta_path = target_dir / "meta.json"
            data_path = target_dir / "data.csv"
            if not meta_path.exists() or not data_path.exists():
                return None

            meta = json.loads(meta_path.read_text(encoding="utf-8"))
            df = pd.read_csv(data_path)
            quality = DataQualitySummary(**meta["quality"])
            if "date" in quality.detected_columns:
                date_col = quality.detected_columns["date"]
                if date_col in df.columns:
                    df[date_col] = pd.to_datetime(df[date_col], errors="coerce")

            record = StoredDataset(
                dataset_id=meta["dataset_id"],
                filename=meta["filename"],
                total_rows=meta["total_rows"],
                dataframe=df,
                quality=quality,
                analytics=meta["analytics"],
                cached_insights=meta.get("cached_insights"),
                ai_status=meta.get("ai_status", "pending"),
            )
            self._cache[dataset_id] = record
            return record

    def update_insights(self, dataset_id: str, insights: list[str], ai_status: str) -> None:
        """Cache generated insights for a stored dataset."""
        with self._lock:
            record = self.get(dataset_id)
            if record is None:
                return
            record.cached_insights = insights
            record.ai_status = ai_status
            self.save(record)

    @staticmethod
    def _serialize_analytics(analytics: dict[str, Any]) -> dict[str, Any]:
        serialized: dict[str, Any] = {}
        for key, value in analytics.items():
            if isinstance(value, list):
                serialized[key] = [
                    item.model_dump() if hasattr(item, "model_dump") else item
                    for item in value
                ]
            else:
                serialized[key] = value
        return serialized
