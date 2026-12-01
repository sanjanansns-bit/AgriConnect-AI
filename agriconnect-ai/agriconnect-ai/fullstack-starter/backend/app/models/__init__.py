"""
Importing every model here means `from app import models` registers all tables
with SQLAlchemy - Alembic needs this to see them when creating migrations.
"""
from app.core.database import Base
from app.models.admin import Complaint
from app.models.bidding import Bid, BidHistory, Transaction
from app.models.equipment import CompanyOffer, EquipmentProduct, Order, OrderItem, ShoppingCart
from app.models.market import MarketPrediction, MarketPrice
from app.models.notification import Notification
from app.models.product import AgriculturalProduct, ProductImage
from app.models.reward import RewardHistory, RewardPoints
from app.models.user import BuyerProfile, FarmerProfile, OtpVerification, User
from app.models.wallet import BuyerWallet, WalletTransaction

__all__ = [
    "Base",
    "User", "FarmerProfile", "BuyerProfile", "OtpVerification",
    "AgriculturalProduct", "ProductImage",
    "Bid", "BidHistory", "Transaction",
    "Notification",
    "RewardPoints", "RewardHistory",
    "EquipmentProduct", "CompanyOffer", "ShoppingCart", "Order", "OrderItem",
    "BuyerWallet", "WalletTransaction",
    "MarketPrice", "MarketPrediction",
    "Complaint",
]
