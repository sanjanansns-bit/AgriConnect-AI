"""Tables: agricultural_products, product_images."""
from datetime import date, datetime
from decimal import Decimal
from typing import TYPE_CHECKING, Optional

from sqlalchemy import (
    Boolean, CheckConstraint, Date, DateTime, Enum, ForeignKey, Index, Integer,
    Numeric, String, Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, TimestampMixin
from app.models.enums import ListingStatus, ProductCategory, ProductQuality, QuantityUnit

if TYPE_CHECKING:
    from app.models.bidding import Bid
    from app.models.user import User


class AgriculturalProduct(TimestampMixin, Base):
    __tablename__ = "agricultural_products"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_product_quantity_positive"),
        CheckConstraint("min_price > 0", name="ck_product_min_price_positive"),
        CheckConstraint("expected_price >= min_price", name="ck_product_expected_ge_min"),
        Index("ix_product_crop_status", "crop_name", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    farmer_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    crop_name: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    category: Mapped[ProductCategory] = mapped_column(Enum(ProductCategory), nullable=False)
    quantity: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    unit: Mapped[QuantityUnit] = mapped_column(Enum(QuantityUnit), nullable=False)
    quality: Mapped[ProductQuality] = mapped_column(Enum(ProductQuality), nullable=False)
    harvest_date: Mapped[date] = mapped_column(Date, nullable=False)
    # Prices are PER UNIT (e.g. Rs per kg)
    expected_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    min_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    village: Mapped[str] = mapped_column(String(100), nullable=False)
    district: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    state: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text)
    status: Mapped[ListingStatus] = mapped_column(
        Enum(ListingStatus), default=ListingStatus.active, index=True, nullable=False
    )
    auction_end_at: Mapped[Optional[datetime]] = mapped_column(DateTime)

    farmer: Mapped["User"] = relationship()
    images: Mapped[list["ProductImage"]] = relationship(
        back_populates="product", cascade="all, delete-orphan", order_by="ProductImage.id"
    )
    bids: Mapped[list["Bid"]] = relationship(back_populates="product", cascade="all, delete-orphan")


class ProductImage(Base):
    __tablename__ = "product_images"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    product_id: Mapped[int] = mapped_column(
        ForeignKey("agricultural_products.id", ondelete="CASCADE"), index=True, nullable=False
    )
    image_url: Mapped[str] = mapped_column(String(255), nullable=False)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    product: Mapped[AgriculturalProduct] = relationship(back_populates="images")
