"""Tables: equipment_products, company_offers, shopping_cart, orders, order_items."""
from datetime import date
from decimal import Decimal
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    Boolean, CheckConstraint, Date, Enum, ForeignKey, Integer, Numeric, String, Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, TimestampMixin
from app.models.enums import EquipmentCategory, OrderStatus

if TYPE_CHECKING:
    from app.models.user import User


class EquipmentProduct(TimestampMixin, Base):
    __tablename__ = "equipment_products"
    __table_args__ = (
        CheckConstraint("discounted_price <= original_price", name="ck_equipment_discount"),
        CheckConstraint("stock >= 0", name="ck_equipment_stock"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(160), index=True, nullable=False)
    category: Mapped[EquipmentCategory] = mapped_column(Enum(EquipmentCategory), index=True, nullable=False)
    brand: Mapped[str] = mapped_column(String(100), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    image_url: Mapped[Optional[str]] = mapped_column(String(255))
    original_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    discounted_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    offer_text: Mapped[Optional[str]] = mapped_column(String(255))
    # how many reward points can be used on this item (1 point = Rs 1 discount, configurable)
    max_reward_points: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    stock: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_sample: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class CompanyOffer(TimestampMixin, Base):
    __tablename__ = "company_offers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    company_name: Mapped[str] = mapped_column(String(160), nullable=False)
    title: Mapped[str] = mapped_column(String(160), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    equipment_id: Mapped[Optional[int]] = mapped_column(ForeignKey("equipment_products.id", ondelete="SET NULL"))
    discount_percent: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    points_required: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    valid_until: Mapped[Optional[date]] = mapped_column(Date)
    is_sample: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class ShoppingCart(TimestampMixin, Base):
    __tablename__ = "shopping_cart"
    __table_args__ = (
        UniqueConstraint("user_id", "equipment_id", name="uq_cart_user_item"),
        CheckConstraint("quantity > 0", name="ck_cart_quantity"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    equipment_id: Mapped[int] = mapped_column(ForeignKey("equipment_products.id", ondelete="CASCADE"), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    equipment: Mapped[EquipmentProduct] = relationship()


class Order(TimestampMixin, Base):
    """Demo equipment order - no real payment is taken."""

    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    order_number: Mapped[str] = mapped_column(String(30), unique=True, nullable=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False)
    subtotal: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    points_used: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    points_discount: Mapped[Decimal] = mapped_column(Numeric(12, 2), default=0, nullable=False)
    total: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    status: Mapped[OrderStatus] = mapped_column(Enum(OrderStatus), default=OrderStatus.placed, nullable=False)
    shipping_address: Mapped[Optional[str]] = mapped_column(String(255))

    user: Mapped["User"] = relationship()
    items: Mapped[list["OrderItem"]] = relationship(back_populates="order", cascade="all, delete-orphan")


class OrderItem(Base):
    __tablename__ = "order_items"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    order_id: Mapped[int] = mapped_column(ForeignKey("orders.id", ondelete="CASCADE"), index=True, nullable=False)
    equipment_id: Mapped[int] = mapped_column(ForeignKey("equipment_products.id"), nullable=False)
    product_name: Mapped[str] = mapped_column(String(160), nullable=False)  # copy, in case product changes later
    unit_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)

    order: Mapped[Order] = relationship(back_populates="items")
