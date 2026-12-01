"""Tables: buyer_wallets, wallet_transactions.

SIMULATED wallet for the hackathon demo. No real money is ever moved.
"""
from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    CheckConstraint, DateTime, Enum, ForeignKey, Integer, Numeric, String, func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, TimestampMixin
from app.models.enums import WalletTxnStatus, WalletTxnType

if TYPE_CHECKING:
    from app.models.user import User


class BuyerWallet(TimestampMixin, Base):
    __tablename__ = "buyer_wallets"
    __table_args__ = (CheckConstraint("balance >= 0", name="ck_wallet_balance_non_negative"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    buyer_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    balance: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=0, nullable=False)
    low_balance_threshold: Mapped[Decimal] = mapped_column(Numeric(14, 2), default=1000, nullable=False)

    buyer: Mapped["User"] = relationship(back_populates="wallet")
    transactions: Mapped[list["WalletTransaction"]] = relationship(
        back_populates="wallet", order_by="desc(WalletTransaction.id)"
    )


class WalletTransaction(Base):
    __tablename__ = "wallet_transactions"
    __table_args__ = (CheckConstraint("amount > 0", name="ck_wallet_txn_amount_positive"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    wallet_id: Mapped[int] = mapped_column(
        ForeignKey("buyer_wallets.id", ondelete="CASCADE"), index=True, nullable=False
    )
    reference: Mapped[str] = mapped_column(String(40), unique=True, nullable=False)  # receipt number
    type: Mapped[WalletTxnType] = mapped_column(Enum(WalletTxnType), nullable=False)
    status: Mapped[WalletTxnStatus] = mapped_column(Enum(WalletTxnStatus), nullable=False)
    amount: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    balance_after: Mapped[Decimal] = mapped_column(Numeric(14, 2), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(String(255))
    payment_method: Mapped[str] = mapped_column(String(40), default="demo", nullable=False)
    related_transaction_id: Mapped[Optional[int]] = mapped_column(ForeignKey("transactions.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), nullable=False)

    wallet: Mapped[BuyerWallet] = relationship(back_populates="transactions")
