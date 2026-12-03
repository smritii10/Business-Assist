"""Google Gemini AI integration for grounded business insights and chatbot responses."""

import json
import logging
import re
from typing import Any, Optional
from google import genai
from google.genai import types
from google.genai.errors import APIError
from pydantic import BaseModel, Field

from config import Settings
from services.storage import StoredDataset

logger = logging.getLogger(__name__)


class AIServiceError(RuntimeError):
    """Raised when Gemini API fails or is misconfigured."""

    def __init__(self, message: str, status_code: int = 503) -> None:
        super().__init__(message)
        self.status_code = status_code


class _InsightsSchema(BaseModel):
    insights: list[str] = Field(
        description="5 to 7 concise, plain-language insights grounded strictly in the provided metrics."
    )


class _ChatSchema(BaseModel):
    answer: str = Field(description="Clear, accurate, helpful response to the business owner.")
    suggestions: list[str] = Field(
        description="2 to 4 actionable follow-up suggestions or questions."
    )


INSIGHTS_SYSTEM_INSTRUCTION = """You are an AI business analyst helping a small business owner understand their calculated data.
Strict rules:
1. Only cite numbers, dates, and product names present in the provided JSON data.
2. NEVER invent, guess, or extrapolate missing statistics.
3. If a metric is null or missing, explicitly state that it could not be calculated due to missing columns rather than treating it as zero.
4. Clearly label any possible reasons for trends or drops as hypotheses (e.g., "Hypothesis: ...").
5. Explain findings in simple, jargon-free language and pair them with practical, actionable recommendations."""

DATA_CHAT_SYSTEM_INSTRUCTION = """You are an AI small-business assistant answering a business owner's question using ONLY their uploaded dataset summary.
Strict rules:
1. Ground every numeric claim in the provided dataset metrics and summaries.
2. Never fabricate sales numbers, costs, margins, or product statistics.
3. If the dataset lacks the columns needed to answer a question directly, state clearly what is missing and what data would be needed.
4. Clearly label causal explanations as hypotheses when the data only shows correlation or aggregates.
5. Keep your tone clear, encouraging, and practical for a small business owner.
6. Provide 2-4 concise, relevant follow-up suggestions."""

GENERAL_CHAT_SYSTEM_INSTRUCTION = """You are a knowledgeable AI small-business advisor.
Important: NO business dataset has been uploaded by the user in this request.
Strict rules:
1. Provide helpful, practical general small-business guidance tailored to their question.
2. NEVER pretend to have analyzed their personal business files, revenue, or products.
3. If their question asks about their specific company numbers, remind them to upload a CSV or Excel file first so you can analyze their actual data.
4. Provide 2-4 concise, practical next-step suggestions."""


def _get_client(settings: Settings) -> genai.Client:
    api_key = (settings.gemini_api_key or "").strip()
    if not api_key or api_key == "your_gemini_api_key_here":
        raise AIServiceError(
            "Gemini API key is not configured on the server. Please set GEMINI_API_KEY.",
            status_code=503,
        )
    return genai.Client(api_key=api_key)


def _handle_gemini_error(exc: Exception) -> AIServiceError:
    if isinstance(exc, AIServiceError):
        return exc
    if isinstance(exc, APIError):
        code = getattr(exc, "code", None)
        msg_lower = str(exc).lower()
        if code == 429 or "quota" in msg_lower or "resource_exhausted" in msg_lower or "rate limit" in msg_lower:
            logger.warning("Gemini API quota/rate limit error (code=%s)", code)
            return AIServiceError(
                "AI service quota or rate limit reached. Please wait a moment and try again.",
                status_code=429,
            )
        if code in (401, 403) or "api key" in msg_lower or "permission" in msg_lower:
            logger.error("Gemini API authentication error (code=%s)", code)
            return AIServiceError(
                "AI service authentication failed. Please verify the server GEMINI_API_KEY configuration.",
                status_code=503,
            )
        logger.error("Gemini API error (code=%s): %s", code, type(exc).__name__)
        return AIServiceError(
            "AI service is temporarily unavailable. Please try again shortly.",
            status_code=503,
        )
    logger.exception("Unexpected error communicating with Gemini API: %s", type(exc).__name__)
    return AIServiceError(
        "AI service encountered an unexpected error. Please try again later.",
        status_code=503,
    )


def _serialize_context_payload(record: StoredDataset, user_question: Optional[str] = None) -> str:
    """Build a compact, factual JSON context of calculated metrics for Gemini."""
    analytics = record.analytics
    extra = analytics.get("extra_metrics", {})

    def _to_dicts(items: list[Any]) -> list[dict[str, Any]]:
        return [item.model_dump() if hasattr(item, "model_dump") else item for item in items]

    payload: dict[str, Any] = {
        "filename": record.filename,
        "total_rows": record.total_rows,
        "detected_columns": record.quality.detected_columns,
        "missing_columns": record.quality.missing_columns,
        "data_quality_warnings": record.quality.warnings[:8],
        "metrics": {
            "total_revenue": analytics.get("total_revenue"),
            "total_expenses": analytics.get("total_expenses"),
            "net_profit": analytics.get("net_profit"),
            "profit_margin_pct": analytics.get("profit_margin"),
            "sales_growth_pct": analytics.get("sales_growth"),
            "total_sales_count": extra.get("total_sales"),
            "total_units_sold": extra.get("total_units_sold"),
            "average_order_value": extra.get("average_order_value"),
        },
        "unavailable_metrics": analytics.get("unavailable_metrics", {}),
        "revenue_comparisons": extra.get("revenue_comparisons", {}),
        "monthly_sales": _to_dicts(analytics.get("monthly_sales", [])),
        "top_products": _to_dicts(analytics.get("top_products", [])),
        "low_performing_products": _to_dicts(analytics.get("low_performing_products", [])),
        "expense_patterns": extra.get("expense_patterns", {}),
        "inventory_warnings": extra.get("inventory_warnings", []),
    }

    # Include query-matched product details if the user mentions specific products
    if user_question:
        q_lower = user_question.lower()
        all_products = extra.get("all_products", [])
        matched = [
            p for p in all_products
            if isinstance(p, dict) and p.get("product") and p["product"].lower() in q_lower
        ]
        if matched:
            payload["question_matched_products"] = matched[:10]
        elif len(all_products) <= 25:
            payload["all_products_summary"] = all_products

    return json.dumps(payload, indent=2)


def generate_fallback_insights(record: StoredDataset) -> list[str]:
    """Generate accurate deterministic insights purely from calculated metrics when AI is unavailable."""
    analytics = record.analytics
    extra = analytics.get("extra_metrics", {})
    insights: list[str] = []

    rev = analytics.get("total_revenue")
    exp = analytics.get("total_expenses")
    profit = analytics.get("net_profit")
    margin = analytics.get("profit_margin")
    growth = analytics.get("sales_growth")

    if rev is not None and exp is not None and profit is not None:
        margin_text = f" ({margin:.2f}% profit margin)" if margin is not None else ""
        insights.append(
            f"Summary: Total revenue is {rev:,.2f} against total expenses of {exp:,.2f}, resulting in a net profit of {profit:,.2f}{margin_text}."
        )
    elif rev is not None:
        insights.append(
            f"Summary: Total revenue is {rev:,.2f} across {extra.get('total_sales', record.total_rows)} sales records. Expense data was not available to calculate net profit."
        )

    if growth is not None:
        comp = extra.get("revenue_comparisons", {})
        direction = "increased" if growth >= 0 else "decreased"
        insights.append(
            f"Trend: Latest month ({comp.get('latest_month')}) revenue {direction} by {abs(growth):.2f}% compared to {comp.get('previous_month')}."
        )

    top = analytics.get("top_products") or []
    if top:
        best = top[0]
        name = best.product if hasattr(best, "product") else best["product"]
        best_rev = best.revenue if hasattr(best, "revenue") else best.get("revenue")
        if best_rev is not None:
            insights.append(f"Top Product: '{name}' leads performance with {best_rev:,.2f} in revenue.")

    low = analytics.get("low_performing_products") or []
    if low:
        weakest = low[0]
        name = weakest.product if hasattr(weakest, "product") else weakest["product"]
        weak_rev = weakest.revenue if hasattr(weakest, "revenue") else weakest.get("revenue")
        if weak_rev is not None:
            insights.append(
                f"Low Performer: '{name}' generated the lowest revenue ({weak_rev:,.2f}). Consider reviewing pricing, demand, or bundling."
            )

    inv_warnings = extra.get("inventory_warnings") or []
    if inv_warnings:
        insights.append(
            f"Inventory Alert: {len(inv_warnings)} product(s) have low, zero, or negative stock levels (e.g., {inv_warnings[0]['message']})."
        )

    unavailable = analytics.get("unavailable_metrics", {})
    if unavailable:
        missing_summary = "; ".join(f"{k}: {v}" for k, v in list(unavailable.items())[:3])
        insights.append(f"Data Gaps: Some metrics could not be computed — {missing_summary}")

    if not insights:
        insights.append(
            "Dataset uploaded successfully, but key business columns (revenue, expenses, date, or product) were not detected for deeper analysis."
        )

    return insights


def generate_dashboard_insights(
    record: StoredDataset, settings: Settings
) -> tuple[list[str], str]:
    """Generate AI business insights using Gemini, falling back gracefully on API failure."""
    context_json = _serialize_context_payload(record)
    prompt = (
        "Analyze the following calculated small-business metrics and produce 5 to 7 concise insights "
        "covering overall performance, sales trends (with hypotheses for changes), expense patterns, "
        "top and low-performing products, any missing data gaps, and actionable next steps.\n\n"
        f"BUSINESS DATA SUMMARY:\n{context_json}"
    )

    try:
        client = _get_client(settings)
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.2,
                system_instruction=INSIGHTS_SYSTEM_INSTRUCTION,
                response_mime_type="application/json",
                response_schema=_InsightsSchema,
            ),
        )
        parsed = response.parsed
        if isinstance(parsed, _InsightsSchema) and parsed.insights:
            return parsed.insights, "gemini"
        if response.text:
            data = json.loads(response.text)
            if isinstance(data.get("insights"), list) and data["insights"]:
                return [str(item) for item in data["insights"]], "gemini"
    except Exception as exc:
        err = _handle_gemini_error(exc)
        logger.warning("Using fallback insights due to AI issue: %s", err)

    fallback = generate_fallback_insights(record)
    fallback.append(
        "Note: AI narrative insights are temporarily using deterministic metric summaries because the Gemini AI service is unavailable or not configured."
    )
    return fallback, "fallback"


def answer_chat_question(
    question: str,
    settings: Settings,
    record: Optional[StoredDataset] = None,
) -> tuple[str, list[str]]:
    """Answer a user's question grounded in uploaded dataset metrics, or as general advice."""
    client = _get_client(settings)

    if record is not None:
        context_json = _serialize_context_payload(record, user_question=question)
        system_instruction = DATA_CHAT_SYSTEM_INSTRUCTION
        prompt = (
            f"USER QUESTION: {question}\n\n"
            f"UPLOADED BUSINESS DATASET SUMMARY:\n{context_json}"
        )
    else:
        system_instruction = GENERAL_CHAT_SYSTEM_INSTRUCTION
        prompt = (
            f"USER QUESTION (no dataset uploaded): {question}\n\n"
            "Provide practical small-business guidance without claiming to have seen any company data."
        )

    try:
        response = client.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                temperature=0.3,
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=_ChatSchema,
            ),
        )
        parsed = response.parsed
        if isinstance(parsed, _ChatSchema):
            return parsed.answer, parsed.suggestions
        if response.text:
            raw_text = re.sub(r"^```(?:json)?|```$", "", response.text.strip(), flags=re.MULTILINE).strip()
            data = json.loads(raw_text)
            answer = str(data.get("answer") or response.text)
            suggestions = [str(s) for s in data.get("suggestions", [])]
            return answer, suggestions
        raise AIServiceError("AI service returned an empty response.", status_code=503)
    except Exception as exc:
        raise _handle_gemini_error(exc) from exc
