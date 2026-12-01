"""Tables: bids, bid_history, transactions."""
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    CheckConstraint, DateTime, Enum, ForeignKey, Integer, Numeric, String, Text,
    UniqueConstraint, func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, TimestampMixin
from app.models.enums import BidAction, BidStatus, TransactionStatus

if TYPE_CHECKING:
    from app.models.product import AgriculturalProduct
    from app.models.user import User


class Bid(TimestampMixin, Base):
    """The CURRENT offer of one buyer on one listing. Raising a bid updates this row."""

    __tablename__ = "bids"
    __table_args__ = (
        UniqueConstraint("product_id", "buyer_id", name="uq_bid_product_buyer"),
        CheckConstraint("amount > 0", name="ck_bid_amount_positive"),
        CheckConstraint("quantity_requested > 0", name="ck_bid_quantity_positive"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    product_id: Mapped[int] = mapped_column(
        ForeignKey("agricultural_products.id", ondelete="CASCADE"), index=True, nullable=False
    )
    buyer_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)  # price per unit
    quantity_requested: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    delivery_requirements: Mapped[Optional[str]] = mapped_column(Text)
    status: Mapped[BidStatus] = mapped_column(
        Enum(BidStatus), default=BidStatus.active, index=True, nullable=False
    )

    product: Mapped["AgriculturalProduct"] = relationship(back_populates="bids")
    buyer: Mapped["User"] = relationship()
    history: Mapped[list["BidHistory"]] = relationship(
        back_populates="bid", cascade="all, delete-orphan", order_by="BidHistory.id"
    )


class BidHistory(Base):
    """Every bid action is recorded here and never deleted (audit trail)."""

    __tablename__ = "bid_history"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    bid_id: Mapped[int] = mapped_column(
        ForeignKey("bids.id", ondelete="CASCADE"), index=True, nullable=False
    )
    product_id: Mapped[int] = mapped_column(
        ForeignKey("agricultural_products.id", ondelete="CASCADE"), index=True, nullable=False
    )
    buyer_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    quantity: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    action: Mapped[BidAction] = mapped_column(Enum(BidAction), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)

    bid: Mapped[Bid] = relationship(back_populates="history")


class Transaction(TimestampMixin, Base):
    """A completed sale. product_id is UNIQUE, so a listing can never be sold twice."""

    __tablename__ = "transactions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    transaction_code: Mapped[str] = mapped_column(String(30), unique=True, nullable=False)
    product_id: Mapped[int] = mapped_column(
        ForeignKey("agricultural_products.id"), unique=True, nullable=False
    )
    bid_id: Mapped[int] = mapped_column(ForeignKey("bids.id"), unique=True, nullable=False)
    farmer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    buyer_id: Mapped[int] = mapped_column(ForeignKey("users.id"), index=True, nullable=False)
    quantity: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    price_per_unit: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    total_amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    status: Mapped[TransactionStatus] = mapped_column(
        Enum(TransactionStatus), default=TransactionStatus.pending_payment, nullable=False
    )

    product: Mapped["AgriculturalProduct"] = relationship()
    bid: Mapped[Bid] = relationship()
    farmer: Mapped["User"] = relationship(foreign_keys=[farmer_id])
    buyer: Mapped["User"] = relationship(foreign_keys=[buyer_id])
