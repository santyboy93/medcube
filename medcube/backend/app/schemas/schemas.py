from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime


class UserCreate(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    city: Optional[str] = None


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    city: Optional[str] = None
    role: str = "customer"
    created_at: datetime

    model_config = {"from_attributes": True}


class UserUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None


class UserAdminOut(BaseModel):
    id: int
    email: str
    first_name: str
    last_name: str
    phone: Optional[str] = None
    city: Optional[str] = None
    role: str = "customer"
    is_active: bool = True
    created_at: datetime
    order_count: int = 0

    model_config = {"from_attributes": True}


class UserAdminUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    phone: Optional[str] = None
    city: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None


class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserOut


class ChangePassword(BaseModel):
    current_password: str
    new_password: str


class ForgotPassword(BaseModel):
    email: EmailStr


class ResetPassword(BaseModel):
    token: str
    password: str


class MedicineVariantOut(BaseModel):
    id: int
    dosage: str
    form: str
    price: float
    stock_qty: int
    model_config = {"from_attributes": True}


class MedicineOut(BaseModel):
    id: int
    name: str
    category: str
    description: Optional[str] = None
    base_price: float
    stock_qty: int
    requires_prescription: bool
    manufacturer: Optional[str] = None
    tax_percentage: float = 18.0
    variants: list[MedicineVariantOut] = []
    model_config = {"from_attributes": True}


class ProductVariantCreate(BaseModel):
    dosage: str
    form: str
    price: float
    stock_qty: int = 0


class ProductOfferCreate(BaseModel):
    title: str
    description: Optional[str] = None
    discount_pct: Optional[float] = None
    coupon_code: Optional[str] = None
    offer_type: str = "percent"
    sale_price: Optional[float] = None
    image_url: Optional[str] = None
    product_subtitle: Optional[str] = None


class ProductCreate(BaseModel):
    name: str
    category: str
    description: Optional[str] = None
    base_price: float
    stock_qty: int = 0
    tax_percentage: float = 18.0
    requires_prescription: bool = False
    manufacturer: Optional[str] = None
    variants: list[ProductVariantCreate] = []
    offer: Optional[ProductOfferCreate] = None


class AdminOfferCreate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    description: Optional[str] = None
    discount_pct: Optional[float] = None
    coupon_code: Optional[str] = None
    offer_type: str = "percent"
    sale_price: Optional[float] = None
    image_url: Optional[str] = None
    product_subtitle: Optional[str] = None
    in_stock: bool = True
    product_id: Optional[int] = None
    new_product: Optional[ProductCreate] = None


class AdminDashboardOut(BaseModel):
    total_revenue: float = 0.0
    total_orders: int = 0
    pending_orders: int = 0
    delivered_orders: int = 0
    cancelled_orders: int = 0
    out_of_stock_count: int = 0
    low_stock_count: int = 0
    customers_count: int = 0
    status_breakdown: list = []
    category_sales: list = []
    recent_orders: list[OrderOut] = []
    out_of_stock_items: list[MedicineOut] = []


class OrderPatientCreate(BaseModel):
    patient_name: str
    age: Optional[int] = None
    gender: Optional[str] = None
    doctor_name: Optional[str] = None
    hospital_name: Optional[str] = None


class DeliveryAddressCreate(BaseModel):
    full_address: str
    city: str
    pincode: str
    instructions: Optional[str] = None


class OrderItemCreate(BaseModel):
    medicine_id: int
    variant_id: Optional[int] = None
    quantity: int = 1
    unit_price: float
    is_offer: bool = False


class OrderCreate(BaseModel):
    payment_method: str = "cash"
    items: list[OrderItemCreate]
    patient: OrderPatientCreate
    delivery: DeliveryAddressCreate
    promo_code: Optional[str] = None


class PrescriptionPay(BaseModel):
    """Optional body for paying an approved prescription. Falls back to
    sensible defaults when the patient/delivery details aren't supplied."""
    patient: Optional[OrderPatientCreate] = None
    delivery: Optional[DeliveryAddressCreate] = None
    payment_method: str = "cash"


class OrderStatusUpdate(BaseModel):
    status: str


class OrderItemOut(BaseModel):
    id: int
    medicine_id: int
    variant_id: Optional[int] = None
    quantity: int
    unit_price: float
    total_price: float
    medicine: Optional[MedicineOut] = None
    model_config = {"from_attributes": True}


class OrderPatientOut(BaseModel):
    patient_name: str
    age: Optional[int] = None
    gender: Optional[str] = None
    doctor_name: Optional[str] = None
    hospital_name: Optional[str] = None
    model_config = {"from_attributes": True}


class DeliveryAddressOut(BaseModel):
    full_address: str
    city: str
    pincode: str
    instructions: Optional[str] = None
    model_config = {"from_attributes": True}


class OrderOut(BaseModel):
    id: int
    tracking_id: str
    status: str
    payment_method: str
    subtotal: float
    tax: float
    total_amount: float
    promo_code: Optional[str] = None
    discount_amount: float = 0.0
    created_at: datetime
    customer_email: Optional[str] = None
    items: list[OrderItemOut] = []
    patient: Optional[OrderPatientOut] = None
    delivery: Optional[DeliveryAddressOut] = None
    model_config = {"from_attributes": True}


class PrescriptionCreate(BaseModel):
    medicine_name: str
    doctor_name: Optional[str] = None
    hospital_name: Optional[str] = None
    notes: Optional[str] = None


class PrescriptionItemOut(BaseModel):
    id: int
    medicine_id: int
    variant_id: Optional[int] = None
    quantity: int
    unit_price: float
    total_price: float
    medicine: Optional[MedicineOut] = None
    model_config = {"from_attributes": True}


class PrescriptionItemCreate(BaseModel):
    medicine_id: int
    variant_id: Optional[int] = None
    quantity: int = 1
    unit_price: float


class PrescriptionOut(BaseModel):
    id: int
    medicine_name: str
    doctor_name: Optional[str] = None
    hospital_name: Optional[str] = None
    status: str
    file_path: Optional[str] = None
    notes: Optional[str] = None
    total_amount: float = 0.0
    created_at: datetime
    expires_at: Optional[datetime] = None
    user_id: Optional[int] = None
    user_name: Optional[str] = None
    user_email: Optional[str] = None
    items: list = []
    model_config = {"from_attributes": True}


class OfferOut(BaseModel):
    id: int
    title: str
    description: Optional[str] = None
    category: str
    discount_pct: Optional[float] = None
    coupon_code: Optional[str] = None
    offer_type: str
    original_price: Optional[float] = None
    sale_price: Optional[float] = None
    image_url: Optional[str] = None
    product_name: Optional[str] = None
    product_subtitle: Optional[str] = None
    in_stock: bool
    quantity: int = 1
    model_config = {"from_attributes": True}


class StoreOut(BaseModel):
    id: int
    name: str
    store_type: str
    address: str
    city: str
    lat: float
    lng: float
    phone: Optional[str] = None
    opens_at: Optional[str] = None
    closes_at: Optional[str] = None
    specialty: Optional[str] = None
    distance_km: Optional[float] = None
    model_config = {"from_attributes": True}


class TicketCreate(BaseModel):
    subject: str
    message: str


class TicketReply(BaseModel):
    message: str


class TicketStatusUpdate(BaseModel):
    status: str


class TicketOut(BaseModel):
    id: int
    subject: str
    message: str
    status: str
    conversation: list = []
    created_at: datetime
    user_id: Optional[int] = None
    user_email: Optional[str] = None
    user_name: Optional[str] = None
    model_config = {"from_attributes": True}


class BlogOut(BaseModel):
    id: int
    title: str
    excerpt: Optional[str] = None
    content: Optional[str] = None
    category: str
    image_url: Optional[str] = None
    read_time_mins: int
    created_at: datetime
    model_config = {"from_attributes": True}


class WishlistCreate(BaseModel):
    medicine_id: int


class WishlistOut(BaseModel):
    id: int
    medicine_id: int
    created_at: datetime
    medicine: Optional[MedicineOut] = None
    model_config = {"from_attributes": True}


class PrescriptionUpdate(BaseModel):
    status: Optional[str] = None
    notes: Optional[str] = None


class NotificationOut(BaseModel):
    id: int
    type: str
    title: str
    message: str
    link: Optional[str] = None
    is_read: bool = False
    created_at: datetime
    model_config = {"from_attributes": True}


class CartItemCreate(BaseModel):
    medicine_id: int
    variant_id: Optional[int] = None
    quantity: int = 1
    unit_price: float
    is_offer: bool = False


class CartItemUpdate(BaseModel):
    quantity: int


class CartItemBulkCreate(BaseModel):
    items: list[CartItemCreate]


class CartItemOut(BaseModel):
    id: int
    medicine_id: int
    variant_id: Optional[int] = None
    quantity: int
    unit_price: float
    is_offer: bool = False
    medicine: Optional[MedicineOut] = None
    variant: Optional[MedicineVariantOut] = None
    created_at: datetime
    model_config = {"from_attributes": True}
