"""Tables: reward_points, reward_history.

Reward points are platform loyalty credits - NOT cash, loans or withdrawable money.
"""
from datetime import datetime
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    CheckConstraint, DateTime, ForeignKey, Integer, String, UniqueConstraint, func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, TimestampMixin

if TYPE_CHECKING:
    from app.models.user import User


class RewardPoints(TimestampMixin, Base):
    __tablename__ = "reward_points"
    __table_args__ = (CheckConstraint("balance >= 0", name="ck_reward_balance_non_negative"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    farmer_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    total_earned: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    total_redeemed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    balance: Mapped[int] = mapped_column(Integer, default=0, nullable=False)

    farmer: Mapped["User"] = relationship(back_populates="reward_points")


class RewardHistory(Base):
    """
    One row per points change. The unique constraint on (farmer, action_code, reference_key)
    stops the same reward being claimed twice, e.g. 'registration' + 'once', or
    'transaction_completed' + 'txn:15'.
    """

    __tablename__ = "reward_history"
    __table_args__ = (
        UniqueConstraint("farmer_id", "action_code", "reference_key", name="uq_reward_claim"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    farmer_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    action_code: Mapped[str] = mapped_column(String(50), nullable=False)
    reference_key: Mapped[str] = mapped_column(String(64), default="once", nullable=False)
    points: Mapped[int] = mapped_column(Integer, nullable=False)  # positive = earned, negative = redeemed
    description: Mapped[Optional[str]] = mapped_column(String(255))
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)
