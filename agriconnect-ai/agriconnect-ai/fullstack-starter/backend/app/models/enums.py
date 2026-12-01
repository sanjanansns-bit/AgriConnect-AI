"""Fixed lists of allowed values, shared by models and API schemas."""
import enum


class UserRole(str, enum.Enum):
    farmer = "farmer"
    buyer = "buyer"
    admin = "admin"


class BuyerCategory(str, enum.Enum):
    retailer = "retailer"
    wholesaler = "wholesaler"
    company = "company"
    consumer = "consumer"


class QuantityUnit(str, enum.Enum):
    kg = "kg"
    quintal = "quintal"
    tonne = "tonne"


class ProductCategory(str, enum.Enum):
    cereals = "cereals"          # rice, wheat, maize
    vegetables = "vegetables"    # tomato, onion, potato
    cash_crops = "cash_crops"    # cotton, sugarcane
    fruits = "fruits"
    pulses = "pulses"
    spices = "spices"
    other = "other"


class ProductQuality(str, enum.Enum):
    premium = "premium"   # Grade A
    standard = "standard" # Grade B
    fair = "fair"         # Grade C


class ListingStatus(str, enum.Enum):
    active = "active"         # open for bids
    sold = "sold"             # a bid was accepted
    closed = "closed"         # auction time ended without sale
    withdrawn = "withdrawn"   # farmer removed it


class BidStatus(str, enum.Enum):
    active = "active"       # currently the buyer's live offer
    outbid = "outbid"       # someone else bid higher
    accepted = "accepted"
    rejected = "rejected"
    withdrawn = "withdrawn"


class BidAction(str, enum.Enum):
    placed = "placed"
    increased = "increased"
    accepted = "accepted"
    rejected = "rejected"
    withdrawn = "withdrawn"
    outbid = "outbid"


class TransactionStatus(str, enum.Enum):
    pending_payment = "pending_payment"
    paid = "paid"
    completed = "completed"
    cancelled = "cancelled"
    refunded = "refunded"


class WalletTxnType(str, enum.Enum):
    deposit = "deposit"
    payment = "payment"
    refund = "refund"


class WalletTxnStatus(str, enum.Enum):
    success = "success"
    failed = "failed"
    pending = "pending"


class EquipmentCategory(str, enum.Enum):
    seeds = "seeds"
    fertilizers = "fertilizers"
    tools = "tools"
    irrigation = "irrigation"
    machinery = "machinery"
    sprayers = "sprayers"
    harvesting = "harvesting"


class OrderStatus(str, enum.Enum):
    placed = "placed"
    processing = "processing"
    shipped = "shipped"
    delivered = "delivered"
    cancelled = "cancelled"


class ComplaintStatus(str, enum.Enum):
    open = "open"
    in_review = "in_review"
    resolved = "resolved"
