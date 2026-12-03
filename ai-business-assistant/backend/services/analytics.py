"""Business metric computation using Pandas and NumPy."""

import math
from typing import Any, Optional
import numpy as np
import pandas as pd

from models.schemas import (
    DataQualitySummary,
    InventoryWarning,
    MonthlySaleItem,
    ProductPerformanceItem,
)
from services.data_processor import ProcessedDataset


LOW_STOCK_DEFAULT_THRESHOLD = 10.0


def _round_or_none(value: Any, decimals: int = 2) -> Optional[float]:
    if value is None or (isinstance(value, float) and (np.isnan(value) or np.isinf(value))):
        return None
    return round(float(value), decimals)


def _build_revenue_series(df: pd.DataFrame, detected: dict[str, str]) -> tuple[Optional[pd.Series], Optional[str]]:
    """Derive row-level revenue series from detected columns."""
    if "revenue" in detected:
        col = detected["revenue"]
        if df[col].notna().any():
            return df[col], f"Derived from '{col}'"

    if "sales_amount" in detected:
        col = detected["sales_amount"]
        if df[col].notna().any():
            return df[col], f"Derived from '{col}'"

    if "unit_price" in detected and "quantity" in detected:
        price_col = detected["unit_price"]
        qty_col = detected["quantity"]
        series = df[price_col] * df[qty_col]
        if series.notna().any():
            return series, f"Calculated as '{price_col}' * '{qty_col}'"

    return None, None


def _build_expense_series(
    df: pd.DataFrame, detected: dict[str, str]
) -> tuple[Optional[pd.Series], dict[str, float], Optional[str]]:
    """Derive row-level total expense series and component breakdown."""
    components: list[tuple[str, pd.Series]] = []
    breakdown: dict[str, float] = {}

    if "purchase_cost" in detected:
        col = detected["purchase_cost"]
        if df[col].notna().any():
            components.append((f"purchase_cost ({col})", df[col]))
            breakdown["purchase_cost"] = round(float(df[col].sum(skipna=True)), 2)
    elif "unit_cost" in detected and "quantity" in detected:
        cost_col = detected["unit_cost"]
        qty_col = detected["quantity"]
        cost_series = df[cost_col] * df[qty_col]
        if cost_series.notna().any():
            components.append((f"{cost_col} * {qty_col}", cost_series))
            breakdown["purchase_cost"] = round(float(cost_series.sum(skipna=True)), 2)

    if "expenses" in detected:
        col = detected["expenses"]
        if df[col].notna().any():
            components.append((f"expenses ({col})", df[col]))
            breakdown["operating_expenses"] = round(float(df[col].sum(skipna=True)), 2)

    if not components:
        return None, {}, None

    combined = pd.concat([s for _, s in components], axis=1)
    has_any = combined.notna().any(axis=1)
    total_series = combined.fillna(0.0).sum(axis=1).where(has_any, np.nan)
    source_desc = " + ".join(label for label, _ in components)
    return total_series, breakdown, f"Derived from {source_desc}"


def compute_business_analytics(processed: ProcessedDataset) -> dict[str, Any]:
    """Calculate all available business metrics and structured insights metadata."""
    df = processed.dataframe.copy()
    quality: DataQualitySummary = processed.quality
    detected = quality.detected_columns

    unavailable_metrics: dict[str, str] = {}

    rev_series, rev_source = _build_revenue_series(df, detected)
    exp_series, exp_breakdown, exp_source = _build_expense_series(df, detected)

    df["_revenue"] = rev_series if rev_series is not None else np.nan
    df["_expense"] = exp_series if exp_series is not None else np.nan

    # 1. Total Revenue
    if rev_series is not None and rev_series.notna().any():
        total_revenue = _round_or_none(np.nansum(rev_series.to_numpy(dtype=float)))
    else:
        total_revenue = None
        unavailable_metrics["total_revenue"] = (
            "No valid revenue, sales_amount, or (unit_price + quantity) data found."
        )

    # 2. Total Expenses
    if exp_series is not None and exp_series.notna().any():
        total_expenses = _round_or_none(np.nansum(exp_series.to_numpy(dtype=float)))
    else:
        total_expenses = None
        if "unit_cost" in detected and "quantity" not in detected and "expenses" not in detected:
            unavailable_metrics["total_expenses"] = (
                "Found unit_cost column without quantity sold, so total cost could not be computed."
            )
        else:
            unavailable_metrics["total_expenses"] = (
                "No valid expenses or purchase cost columns found."
            )

    # 3. Net Profit & Profit Margin
    if total_revenue is not None and total_expenses is not None:
        net_profit = _round_or_none(total_revenue - total_expenses)
        if total_revenue > 0 and net_profit is not None:
            profit_margin = _round_or_none((net_profit / total_revenue) * 100.0)
        else:
            profit_margin = None
            unavailable_metrics["profit_margin"] = (
                "Profit margin cannot be computed when total revenue is zero or negative."
            )
    else:
        net_profit = None
        profit_margin = None
        missing_parts = []
        if total_revenue is None:
            missing_parts.append("revenue")
        if total_expenses is None:
            missing_parts.append("expenses")
        reason = f"Requires both revenue and expenses (missing: {', '.join(missing_parts)})."
        unavailable_metrics["net_profit"] = reason
        unavailable_metrics["profit_margin"] = reason

    # 4. Total Sales & Average Order Value
    if "order_id" in detected and df[detected["order_id"]].notna().any():
        total_sales = int(df[detected["order_id"]].dropna().nunique())
    elif rev_series is not None and rev_series.notna().any():
        total_sales = int(rev_series.notna().sum())
    else:
        total_sales = int(len(df))

    average_order_value = (
        _round_or_none(total_revenue / total_sales)
        if (total_revenue is not None and total_sales > 0)
        else None
    )
    if average_order_value is None:
        unavailable_metrics["average_order_value"] = (
            "Requires valid revenue data and at least one sales record."
        )

    total_units_sold: Optional[float] = None
    if "quantity" in detected and df[detected["quantity"]].notna().any():
        total_units_sold = _round_or_none(df[detected["quantity"]].sum(skipna=True))

    # 5. Monthly Sales Trends & Revenue Comparisons
    monthly_sales: list[MonthlySaleItem] = []
    sales_growth: Optional[float] = None
    revenue_comparisons: dict[str, Any] = {}

    if "date" in detected and df[detected["date"]].notna().any() and (
        rev_series is not None or "quantity" in detected
    ):
        date_col = detected["date"]
        valid_dated = df[df[date_col].notna()].copy()
        valid_dated["_month"] = valid_dated[date_col].dt.to_period("M").astype(str)

        qty_col = detected.get("quantity")
        grouped = valid_dated.groupby("_month", sort=True)

        prev_rev: Optional[float] = None
        for month_str, group in grouped:
            m_rev = (
                _round_or_none(group["_revenue"].sum(skipna=True))
                if group["_revenue"].notna().any()
                else None
            )
            m_exp = (
                _round_or_none(group["_expense"].sum(skipna=True))
                if group["_expense"].notna().any()
                else None
            )
            m_profit = (
                _round_or_none(m_rev - m_exp)
                if (m_rev is not None and m_exp is not None)
                else None
            )
            m_units = (
                _round_or_none(group[qty_col].sum(skipna=True))
                if (qty_col and group[qty_col].notna().any())
                else None
            )
            if "order_id" in detected and group[detected["order_id"]].notna().any():
                m_count = int(group[detected["order_id"]].dropna().nunique())
            else:
                m_count = int(len(group))

            mom_pct: Optional[float] = None
            if m_rev is not None and prev_rev is not None and prev_rev > 0:
                mom_pct = _round_or_none(((m_rev - prev_rev) / prev_rev) * 100.0)

            monthly_sales.append(
                MonthlySaleItem(
                    month=month_str,
                    revenue=m_rev,
                    expenses=m_exp,
                    profit=m_profit,
                    sales_count=m_count,
                    units_sold=m_units,
                    mom_growth_pct=mom_pct,
                )
            )
            if m_rev is not None:
                prev_rev = m_rev

        rev_months = [m for m in monthly_sales if m.revenue is not None]
        if len(rev_months) >= 2:
            latest = rev_months[-1]
            previous = rev_months[-2]
            if previous.revenue and previous.revenue > 0 and latest.revenue is not None:
                sales_growth = _round_or_none(
                    ((latest.revenue - previous.revenue) / previous.revenue) * 100.0
                )
            else:
                unavailable_metrics["sales_growth"] = (
                    f"Previous month ({previous.month}) had zero or negative revenue, so percentage growth is undefined."
                )
            best_month = max(rev_months, key=lambda x: x.revenue or float("-inf"))
            worst_month = min(rev_months, key=lambda x: x.revenue or float("inf"))
            revenue_comparisons = {
                "latest_month": latest.month,
                "latest_month_revenue": latest.revenue,
                "previous_month": previous.month,
                "previous_month_revenue": previous.revenue,
                "highest_revenue_month": best_month.month,
                "highest_revenue_amount": best_month.revenue,
                "lowest_revenue_month": worst_month.month,
                "lowest_revenue_amount": worst_month.revenue,
            }
        else:
            unavailable_metrics["sales_growth"] = (
                "At least two months of dated revenue data are required to compute sales growth."
            )
    else:
        unavailable_metrics["sales_growth"] = (
            "Requires a valid date column and revenue/sales data to compute monthly trends and growth."
        )

    # 6. Product Performance (Best-Selling & Low-Performing)
    top_products: list[ProductPerformanceItem] = []
    low_performing_products: list[ProductPerformanceItem] = []
    all_product_items: list[ProductPerformanceItem] = []

    if "product_name" in detected and df[detected["product_name"]].notna().any() and (
        rev_series is not None or "quantity" in detected
    ):
        prod_col = detected["product_name"]
        qty_col = detected.get("quantity")
        stock_col = detected.get("stock_quantity")
        date_col = detected.get("date")

        valid_prod = df[df[prod_col].notna()].copy()
        if date_col and valid_prod[date_col].notna().any():
            valid_prod = valid_prod.sort_values(by=date_col, na_position="first")

        for prod_name, group in valid_prod.groupby(prod_col, sort=False):
            p_rev = (
                _round_or_none(group["_revenue"].sum(skipna=True))
                if group["_revenue"].notna().any()
                else None
            )
            p_exp = (
                _round_or_none(group["_expense"].sum(skipna=True))
                if group["_expense"].notna().any()
                else None
            )
            p_profit = (
                _round_or_none(p_rev - p_exp)
                if (p_rev is not None and p_exp is not None)
                else None
            )
            p_units = (
                _round_or_none(group[qty_col].sum(skipna=True))
                if (qty_col and group[qty_col].notna().any())
                else None
            )
            p_stock = None
            if stock_col and group[stock_col].notna().any():
                p_stock = _round_or_none(group[stock_col].dropna().iloc[-1])

            all_product_items.append(
                ProductPerformanceItem(
                    product=str(prod_name),
                    revenue=p_rev,
                    units_sold=p_units,
                    expenses=p_exp,
                    profit=p_profit,
                    stock_quantity=p_stock,
                    order_count=int(len(group)),
                )
            )

        def _perf_sort_key(item: ProductPerformanceItem) -> tuple[float, float]:
            primary = item.revenue if item.revenue is not None else (item.units_sold or 0.0)
            secondary = item.units_sold if item.units_sold is not None else 0.0
            return (primary, secondary)

        sorted_desc = sorted(all_product_items, key=_perf_sort_key, reverse=True)
        n_products = len(sorted_desc)
        if n_products == 1:
            top_products = sorted_desc[:1]
            low_performing_products = []
        elif n_products < 10:
            top_count = min(5, math.ceil(n_products / 2))
            top_products = sorted_desc[:top_count]
            remaining = sorted_desc[top_count:]
            low_performing_products = sorted(remaining, key=_perf_sort_key)[:5]
        else:
            top_products = sorted_desc[:5]
            low_performing_products = sorted(sorted_desc[5:], key=_perf_sort_key)[:5]
    else:
        unavailable_metrics["product_performance"] = (
            "Requires a product name column and revenue or quantity data."
        )

    # 7. Expense Patterns
    expense_patterns: dict[str, Any] = {}
    if total_expenses is not None:
        expense_patterns["components"] = exp_breakdown
        if total_revenue is not None and total_revenue > 0:
            expense_patterns["expense_to_revenue_pct"] = _round_or_none(
                (total_expenses / total_revenue) * 100.0
            )
        if monthly_sales:
            exp_months = [m for m in monthly_sales if m.expenses is not None]
            if exp_months:
                peak_exp_month = max(exp_months, key=lambda m: m.expenses or float("-inf"))
                expense_patterns["highest_expense_month"] = {
                    "month": peak_exp_month.month,
                    "amount": peak_exp_month.expenses,
                }
        if "category" in detected and df[detected["category"]].notna().any():
            cat_col = detected["category"]
            cat_exp = (
                df[df[cat_col].notna() & df["_expense"].notna()]
                .groupby(cat_col)["_expense"]
                .sum()
                .sort_values(ascending=False)
            )
            if not cat_exp.empty:
                expense_patterns["by_category"] = [
                    {"category": str(cat), "expenses": round(float(val), 2)}
                    for cat, val in cat_exp.head(5).items()
                ]
        elif all_product_items:
            prod_with_exp = [p for p in all_product_items if p.expenses is not None]
            if prod_with_exp:
                top_cost_prod = max(prod_with_exp, key=lambda p: p.expenses or float("-inf"))
                expense_patterns["highest_cost_product"] = {
                    "product": top_cost_prod.product,
                    "expenses": top_cost_prod.expenses,
                }

    # 8. Inventory Warnings
    inventory_warnings: list[InventoryWarning] = []
    if "stock_quantity" in detected and "product_name" in detected:
        stock_col = detected["stock_quantity"]
        prod_col = detected["product_name"]
        date_col = detected.get("date")
        inv_df = df[df[prod_col].notna() & df[stock_col].notna()].copy()
        if date_col and inv_df[date_col].notna().any():
            inv_df = inv_df.sort_values(by=date_col, na_position="first")

        latest_stock = inv_df.groupby(prod_col, sort=False)[stock_col].last()
        for prod_name, stock_val in latest_stock.items():
            stock_num = float(stock_val)
            if stock_num < 0:
                inventory_warnings.append(
                    InventoryWarning(
                        product=str(prod_name),
                        stock_quantity=round(stock_num, 2),
                        status="negative_stock",
                        message=f"'{prod_name}' shows negative stock ({stock_num:g}), indicating a data entry or inventory reconciliation issue.",
                    )
                )
            elif stock_num == 0:
                inventory_warnings.append(
                    InventoryWarning(
                        product=str(prod_name),
                        stock_quantity=0.0,
                        status="out_of_stock",
                        message=f"'{prod_name}' is out of stock (0 units remaining).",
                    )
                )
            elif stock_num <= LOW_STOCK_DEFAULT_THRESHOLD:
                inventory_warnings.append(
                    InventoryWarning(
                        product=str(prod_name),
                        stock_quantity=round(stock_num, 2),
                        status="low_stock",
                        message=f"'{prod_name}' is running low ({stock_num:g} units left, at or below threshold of {int(LOW_STOCK_DEFAULT_THRESHOLD)}).",
                    )
                )

    return {
        "total_revenue": total_revenue,
        "total_expenses": total_expenses,
        "net_profit": net_profit,
        "profit_margin": profit_margin,
        "sales_growth": sales_growth,
        "monthly_sales": monthly_sales,
        "top_products": top_products,
        "low_performing_products": low_performing_products,
        "unavailable_metrics": unavailable_metrics,
        "extra_metrics": {
            "total_sales": total_sales,
            "total_units_sold": total_units_sold,
            "average_order_value": average_order_value,
            "revenue_source": rev_source,
            "expense_source": exp_source,
            "revenue_comparisons": revenue_comparisons,
            "expense_patterns": expense_patterns,
            "inventory_warnings": [w.model_dump() for w in inventory_warnings],
            "all_products_count": len(all_product_items),
            "all_products": [p.model_dump() for p in all_product_items],
        },
    }
