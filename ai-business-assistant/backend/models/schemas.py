"""Pydantic schemas for API requests, responses, and internal analytics."""

from typing import Any, Optional
from pydantic import BaseModel, Field, field_validator


class UploadResponse(BaseModel):
    """Exact API contract response for POST /api/upload."""

    dataset_id: str
    filename: str
    message: str
    total_rows: int


class MonthlySaleItem(BaseModel):
    """Aggregated monthly business metrics."""

    month: str
    revenue: Optional[float] = None
    expenses: Optional[float] = None
    profit: Optional[float] = None
    sales_count: int = 0
    units_sold: Optional[float] = None
    mom_growth_pct: Optional[float] = None


class ProductPerformanceItem(BaseModel):
    """Aggregated product-level performance metrics."""

    product: str
    revenue: Optional[float] = None
    units_sold: Optional[float] = None
    expenses: Optional[float] = None
    profit: Optional[float] = None
    stock_quantity: Optional[float] = None
    order_count: int = 0


class InventoryWarning(BaseModel):
    """Low or out-of-stock product warning."""

    product: str
    stock_quantity: float
    status: str  # "out_of_stock" | "low_stock" | "negative_stock"
    message: str


class DataQualitySummary(BaseModel):
    """Summary of dataset validation, cleaning, and column detection."""

    original_rows: int
    cleaned_rows: int
    total_columns: int
    columns: list[str]
    detected_columns: dict[str, str]
    missing_columns: list[str]
    missing_values_by_column: dict[str, int]
    duplicate_rows_count: int
    invalid_values_replaced: dict[str, int]
    negative_values_detected: dict[str, int]
    warnings: list[str]


class DashboardResponse(BaseModel):
    """API contract response for GET /api/dashboard/{dataset_id}."""

    total_revenue: Optional[float] = None
    total_expenses: Optional[float] = None
    net_profit: Optional[float] = None
    profit_margin: Optional[float] = None
    sales_growth: Optional[float] = None
    monthly_sales: list[MonthlySaleItem] = Field(default_factory=list)
    top_products: list[ProductPerformanceItem] = Field(default_factory=list)
    low_performing_products: list[ProductPerformanceItem] = Field(default_factory=list)
    insights: list[str] = Field(default_factory=list)
    metadata: dict[str, Any] = Field(default_factory=dict)


class ChatRequest(BaseModel):
    """Request payload for POST /api/chat."""

    dataset_id: Optional[str] = None
    message: str

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Message cannot be empty.")
        if len(cleaned) > 2000:
            raise ValueError("Message exceeds maximum length of 2000 characters.")
        return cleaned

    @field_validator("dataset_id")
    @classmethod
    def validate_dataset_id(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


class ChatResponse(BaseModel):
    """Exact API contract response for POST /api/chat."""

    answer: str
    suggestions: list[str] = Field(default_factory=list)
