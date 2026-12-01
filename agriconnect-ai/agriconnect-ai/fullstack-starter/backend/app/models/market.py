"""Tables: market_prices, market_predictions.

Every price row records its `source`. Sample data is flagged `is_sample=True` and the
frontend always labels it "Sample data - not live market prices".
"""
from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from sqlalchemy import (
    Boolean, Date, DateTime, Index, Integer, Numeric, String, UniqueConstraint, func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class MarketPrice(Base):
    __tablename__ = "market_prices"
    __table_args__ = (
        UniqueConstraint("crop_name", "market_name", "district", "state", "price_date",
                         name="uq_market_price_day"),
        Index("ix_market_crop_date", "crop_name", "price_date"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    crop_name: Mapped[str] = mapped_column(String(80), nullable=False)
    state: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False)
    market_name: Mapped[str] = mapped_column(String(120), nullable=False)
    price_date: Mapped[date] = mapped_column(Date, nullable=False)
    # Prices in Rs per quintal (the unit used by Agmarknet)
    min_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    max_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    modal_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    arrival_tonnes: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2))  # used as a demand signal
    source: Mapped[str] = mapped_column(String(40), default="SAMPLE", nullable=False)
    is_sample: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class MarketPrediction(Base):
    __tablename__ = "market_predictions"
    __table_args__ = (Index("ix_prediction_crop_market", "crop_name", "market_name"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    crop_name: Mapped[str] = mapped_column(String(80), nullable=False)
    state: Mapped[str] = mapped_column(String(100), nullable=False)
    district: Mapped[str] = mapped_column(String(100), nullable=False)
    market_name: Mapped[str] = mapped_column(String(120), nullable=False)
    target_date: Mapped[date] = mapped_column(Date, nullable=False)
    predicted_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    lower_bound: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2))
    upper_bound: Mapped[Optional[Decimal]] = mapped_column(Numeric(12, 2))
    model_name: Mapped[str] = mapped_column(String(60), nullable=False)
    based_on_sample_data: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
