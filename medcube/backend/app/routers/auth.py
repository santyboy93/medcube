import datetime
import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import get_db
from app.models.user import User
from app.schemas.schemas import (
    UserCreate,
    UserLogin,
    Token,
    UserOut,
    ChangePassword,
    ForgotPassword,
    ResetPassword,
)
from app.auth.jwt import hash_password, verify_password, create_access_token, get_current_user

router = APIRouter(prefix="/api/auth", tags=["Auth"])

# Token lifetime for password reset links (15 minutes)
RESET_TOKEN_TTL_MINUTES = 15


@router.post("/register", response_model=Token)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == user_data.email).first()
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    if len(user_data.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters")
    user = User(
        email=user_data.email,
        password_hash=hash_password(user_data.password),
        first_name=user_data.first_name,
        last_name=user_data.last_name,
        phone=user_data.phone,
        city=user_data.city,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/login", response_model=Token)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == credentials.email).first()
    if not user or not verify_password(credentials.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer", "user": user}


@router.post("/change-password")
def change_password(
    payload: ChangePassword,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Change the password for the authenticated user (Profile page)."""
    # Re-fetch the user within this route's session so the mutation is persisted
    # (get_current_user and the route use separate DB sessions via Depends(get_db)).
    user = db.query(User).filter(User.id == current_user.id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")
    if not verify_password(payload.current_password, user.password_hash):
        raise HTTPException(status_code=400, detail="Current password is incorrect.")
    if len(payload.new_password) < 8:
        raise HTTPException(status_code=400, detail="New password must be at least 8 characters.")
    user.password_hash = hash_password(payload.new_password)
    db.commit()
    return {"detail": "Password updated successfully."}


@router.post("/forgot-password")
def forgot_password(payload: ForgotPassword, db: Session = Depends(get_db)):
    """Generate a password reset token for the given email address."""
    user = db.query(User).filter(User.email == payload.email).first()
    # Always return success to avoid leaking which emails are registered.
    if user:
        token = secrets.token_urlsafe(32)
        expiry = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(
            minutes=RESET_TOKEN_TTL_MINUTES
        )
        user.reset_token = token
        user.reset_token_expiry = expiry
        db.commit()
        # In production, send an email here. For local dev we return the token
        # so the reset flow can be tested without an SMTP server.
        return {
            "detail": "If this email is registered, a reset link has been sent.",
            "dev_token": token,
        }
    return {"detail": "If this email is registered, a reset link has been sent."}


@router.post("/reset-password")
def reset_password(payload: ResetPassword, db: Session = Depends(get_db)):
    """Reset a password using a valid reset token."""
    user = db.query(User).filter(User.reset_token == payload.token).first()
    if not user or not user.reset_token_expiry:
        raise HTTPException(status_code=400, detail="Invalid or expired reset token.")
    if user.reset_token_expiry < datetime.datetime.now(datetime.timezone.utc):
        raise HTTPException(status_code=400, detail="Reset token has expired. Please request a new one.")
    if len(payload.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters.")
    user.password_hash = hash_password(payload.password)
    user.reset_token = None
    user.reset_token_expiry = None
    db.commit()
    return {"detail": "Password has been reset successfully."}
