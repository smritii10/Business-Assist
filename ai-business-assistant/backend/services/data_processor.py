"""Data ingestion, validation, cleaning, and flexible business column detection."""

import io
import re
from dataclasses import dataclass
from typing import Any
import numpy as np
import pandas as pd

from models.schemas import DataQualitySummary


class DataProcessingError(ValueError):
    """Raised when an uploaded dataset cannot be parsed or contains no usable data."""


# Ordered carefully to avoid collisions (e.g. stock_quantity before quantity, unit_cost before purchase_cost).
COLUMN_ALIASES: dict[str, list[str]] = {
    "date": [
        "date",
        "order_date",
        "sale_date",
        "sales_date",
        "transaction_date",
        "invoice_date",
        "created_at",
        "timestamp",
        "period",
        "month",
    ],
    "product_name": [
        "product_name",
        "product",
        "item_name",
        "item",
        "product_title",
        "sku_name",
        "sku",
        "service_name",
        "service",
        "description",
    ],
    "stock_quantity": [
        "stock_quantity",
        "stock_qty",
        "qty_in_stock",
        "stock_on_hand",
        "inventory_quantity",
        "inventory_count",
        "available_stock",
        "current_stock",
        "stock",
        "inventory",
    ],
    "quantity": [
        "quantity_sold",
        "qty_sold",
        "units_sold",
        "sold_quantity",
        "sold_qty",
        "quantity",
        "qty",
        "units",
    ],
    "revenue": [
        "revenue",
        "total_revenue",
        "gross_revenue",
        "net_revenue",
        "sales_revenue",
        "turnover",
        "total_income",
        "income",
    ],
    "sales_amount": [
        "sales_amount",
        "sale_amount",
        "total_sales",
        "total_sale",
        "order_total",
        "order_amount",
        "line_total",
        "total_amount",
        "gross_sales",
        "net_sales",
        "sales",
        "amount",
        "subtotal",
    ],
    "unit_price": [
        "unit_price",
        "price_per_unit",
        "selling_price",
        "item_price",
        "sale_price",
        "price",
    ],
    "unit_cost": [
        "unit_cost",
        "cost_per_unit",
        "buying_price",
        "wholesale_price",
        "wholesale_cost",
        "item_cost",
    ],
    "purchase_cost": [
        "purchase_cost",
        "cogs",
        "cost_of_goods_sold",
        "total_cost",
        "product_cost",
        "material_cost",
        "cost",
    ],
    "expenses": [
        "expenses",
        "expense",
        "operating_expenses",
        "operating_expense",
        "opex",
        "overhead",
        "expense_amount",
        "marketing_spend",
        "total_expenses",
    ],
    "category": [
        "category",
        "product_category",
        "expense_category",
        "department",
        "segment",
    ],
    "order_id": [
        "order_id",
        "transaction_id",
        "invoice_id",
        "invoice_no",
        "receipt_id",
    ],
}

NUMERIC_ROLES = {
    "stock_quantity",
    "quantity",
    "revenue",
    "sales_amount",
    "unit_price",
    "unit_cost",
    "purchase_cost",
    "expenses",
}

CORE_REPORTED_FIELDS = [
    "date",
    "product_name",
    "quantity",
    "revenue_or_sales",
    "expenses_or_cost",
    "stock_quantity",
]


@dataclass
class ProcessedDataset:
    """Container holding cleaned DataFrame and its quality/column metadata."""

    dataframe: pd.DataFrame
    quality: DataQualitySummary


def _normalize_col_name(name: Any) -> str:
    text = str(name).strip().lower()
    text = re.sub(r"[\s\-/]+", "_", text)
    text = re.sub(r"[^a-z0-9_]", "", text)
    return re.sub(r"_+", "_", text).strip("_")


def read_dataframe_from_bytes(file_bytes: bytes, ext: str) -> pd.DataFrame:
    """Parse CSV or Excel bytes into a Pandas DataFrame."""
    if ext == ".csv":
        last_error: Exception | None = None
        for encoding in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
            try:
                text = file_bytes.decode(encoding)
                df = pd.read_csv(io.StringIO(text))
                if df.empty and len(df.columns) == 0:
                    raise DataProcessingError("CSV file contains no columns or data.")
                return df
            except UnicodeDecodeError as exc:
                last_error = exc
            except pd.errors.EmptyDataError as exc:
                raise DataProcessingError("The uploaded CSV file is empty.") from exc
            except pd.errors.ParserError as exc:
                raise DataProcessingError(f"Malformed CSV file: {exc}") from exc
        raise DataProcessingError(f"Unable to decode CSV file encoding: {last_error}")

    if ext == ".xlsx":
        try:
            df = pd.read_excel(io.BytesIO(file_bytes), engine="openpyxl")
            if df.empty and len(df.columns) == 0:
                raise DataProcessingError("Excel file contains no columns or data.")
            return df
        except Exception as exc:
            raise DataProcessingError(f"Unable to read Excel (.xlsx) file: {exc}") from exc

    raise DataProcessingError(f"Unsupported file extension: {ext}")


def detect_business_columns(columns: list[str]) -> dict[str, str]:
    """Flexibly map canonical business roles to actual column names in the dataset."""
    normalized_map = {_normalize_col_name(col): col for col in columns}
    detected: dict[str, str] = {}
    used_columns: set[str] = set()

    # Pass 1: exact normalized alias matches
    for role, aliases in COLUMN_ALIASES.items():
        for alias in aliases:
            if alias in normalized_map and normalized_map[alias] not in used_columns:
                actual_col = normalized_map[alias]
                detected[role] = actual_col
                used_columns.add(actual_col)
                break

    # Pass 2: token / substring matches for remaining unmapped roles
    for role, aliases in COLUMN_ALIASES.items():
        if role in detected:
            continue
        for norm_col, actual_col in normalized_map.items():
            if actual_col in used_columns:
                continue
            for alias in aliases:
                # Match whole token boundaries or multi-word substrings to prevent false positives
                if len(alias) >= 4 and (
                    f"_{alias}_" in f"_{norm_col}_" or norm_col.startswith(f"{alias}_") or norm_col.endswith(f"_{alias}")
                ):
                    detected[role] = actual_col
                    used_columns.add(actual_col)
                    break
            if role in detected:
                break

    return detected


def _parse_numeric_series(series: pd.Series) -> tuple[pd.Series, int]:
    """Convert currency/formatted strings to floats, returning (cleaned_series, invalid_count)."""
    if pd.api.types.is_numeric_dtype(series):
        numeric = pd.to_numeric(series, errors="coerce")
        invalid_count = int((series.notna() & numeric.isna()).sum())
        return numeric.astype(float), invalid_count

    raw_non_null = series.notna()
    text = series.astype(str).str.strip()
    # Treat common placeholder tokens as missing (not invalid strings) or track them cleanly
    placeholder_mask = text.str.lower().isin({"", "nan", "none", "null", "na", "n/a", "-", "--"})
    # Convert accounting negatives like (123.45) to -123.45
    text = text.str.replace(r"^\((.+)\)$", r"-\1", regex=True)
    # Strip currency symbols, commas, spaces
    text = text.str.replace(r"[$€£₹,\s]", "", regex=True)
    text = text.mask(placeholder_mask, np.nan)

    numeric = pd.to_numeric(text, errors="coerce")
    invalid_count = int((raw_non_null & ~placeholder_mask & numeric.isna()).sum())
    return numeric.astype(float), invalid_count


def process_dataset(file_bytes: bytes, ext: str) -> ProcessedDataset:
    """Load, validate, clean, and profile an uploaded business dataset."""
    raw_df = read_dataframe_from_bytes(file_bytes, ext)

    # Drop completely empty rows and unnamed entirely-empty columns
    raw_df = raw_df.dropna(how="all")
    unnamed_empty = [
        col for col in raw_df.columns if str(col).startswith("Unnamed:") and raw_df[col].isna().all()
    ]
    if unnamed_empty:
        raw_df = raw_df.drop(columns=unnamed_empty)

    if raw_df.empty:
        raise DataProcessingError("The uploaded file contains headers only and no data rows.")

    # Clean column names (strip surrounding whitespace) and ensure uniqueness
    cleaned_cols: list[str] = []
    seen: dict[str, int] = {}
    for col in raw_df.columns:
        base = str(col).strip() or "column"
        if base in seen:
            seen[base] += 1
            cleaned_cols.append(f"{base}_{seen[base]}")
        else:
            seen[base] = 0
            cleaned_cols.append(base)

    df = raw_df.copy()
    df.columns = cleaned_cols

    original_rows = len(df)
    missing_values_by_column = {str(col): int(df[col].isna().sum()) for col in df.columns}
    duplicate_rows_count = int(df.duplicated().sum())

    detected = detect_business_columns(list(df.columns))
    invalid_values_replaced: dict[str, int] = {}
    negative_values_detected: dict[str, int] = {}
    warnings: list[str] = []

    if duplicate_rows_count > 0:
        warnings.append(
            f"Detected {duplicate_rows_count} duplicate record(s). Records were preserved for audit accuracy; verify whether they are intentional repeat transactions."
        )

    # Clean date column
    if "date" in detected:
        date_col = detected["date"]
        raw_non_null = df[date_col].notna()
        parsed_dates = pd.to_datetime(df[date_col], errors="coerce", format="mixed")
        invalid_dates = int((raw_non_null & parsed_dates.isna()).sum())
        if invalid_dates > 0:
            invalid_values_replaced[date_col] = invalid_dates
            warnings.append(
                f"Column '{date_col}' contained {invalid_dates} unparseable date value(s) which were ignored in time-series trends."
            )
        df[date_col] = parsed_dates

    # Clean product_name and category columns
    for text_role in ("product_name", "category", "order_id"):
        if text_role in detected:
            col = detected[text_role]
            df[col] = df[col].where(df[col].isna(), df[col].astype(str).str.strip())
            df.loc[df[col].isin(["", "nan", "None", "null"]), col] = np.nan

    # Clean numeric columns
    for role in NUMERIC_ROLES:
        if role not in detected:
            continue
        col = detected[role]
        cleaned_series, invalid_count = _parse_numeric_series(df[col])
        df[col] = cleaned_series
        if invalid_count > 0:
            invalid_values_replaced[col] = invalid_count
            warnings.append(
                f"Column '{col}' contained {invalid_count} invalid non-numeric value(s) treated as missing."
            )
        neg_count = int((cleaned_series < 0).sum())
        if neg_count > 0:
            negative_values_detected[col] = neg_count
            warnings.append(
                f"Column '{col}' contains {neg_count} negative value(s)."
            )

    # Identify missing logical business fields
    missing_columns: list[str] = []
    if "date" not in detected:
        missing_columns.append("date")
        warnings.append(
            "No date column detected. Monthly sales trends and sales growth comparisons cannot be calculated."
        )
    if "product_name" not in detected:
        missing_columns.append("product_name")
        warnings.append(
            "No product name column detected. Top-performing and low-performing product rankings are unavailable."
        )
    if "revenue" not in detected and "sales_amount" not in detected and not (
        "unit_price" in detected and "quantity" in detected
    ):
        missing_columns.append("revenue / sales_amount")
        warnings.append(
            "No revenue or sales amount column detected (nor unit_price with quantity). Revenue, profit, and growth metrics cannot be calculated."
        )
    if "expenses" not in detected and "purchase_cost" not in detected and "unit_cost" not in detected:
        missing_columns.append("expenses / purchase_cost")
        warnings.append(
            "No expenses or purchase cost column detected. Total expenses, net profit, and profit margin cannot be calculated."
        )
    if "quantity" not in detected:
        missing_columns.append("quantity")
    if "stock_quantity" not in detected:
        missing_columns.append("stock_quantity")

    for col_name, missing_cnt in missing_values_by_column.items():
        if missing_cnt > 0:
            warnings.append(f"Column '{col_name}' has {missing_cnt} missing value(s).")

    quality = DataQualitySummary(
        original_rows=original_rows,
        cleaned_rows=len(df),
        total_columns=len(df.columns),
        columns=[str(c) for c in df.columns],
        detected_columns=detected,
        missing_columns=missing_columns,
        missing_values_by_column=missing_values_by_column,
        duplicate_rows_count=duplicate_rows_count,
        invalid_values_replaced=invalid_values_replaced,
        negative_values_detected=negative_values_detected,
        warnings=warnings,
    )

    return ProcessedDataset(dataframe=df, quality=quality)
