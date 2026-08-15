import json
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Body
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth.jwt import get_current_user
from app.models.user import User
from app.models.support import SupportTicket, Blog, TicketStatus
from app.schemas.schemas import TicketCreate, TicketOut, TicketReply, TicketStatusUpdate, BlogOut
from app.utils.notifications import create_notification_for_admins

router = APIRouter(tags=["Support & Blogs"])


def _parse_conversation(ticket) -> list:
    if not ticket.conversation:
        return []
    try:
        return json.loads(ticket.conversation)
    except Exception:
        return []


@router.get("/api/blogs", response_model=list[BlogOut])
def list_blogs(skip: int = 0, limit: int = 10, db: Session = Depends(get_db)):
    return db.query(Blog).order_by(Blog.created_at.desc()).offset(skip).limit(limit).all()


@router.get("/api/blogs/{blog_id}", response_model=BlogOut)
def get_blog(blog_id: int, db: Session = Depends(get_db)):
    blog = db.query(Blog).filter(Blog.id == blog_id).first()
    if not blog:
        raise HTTPException(status_code=404, detail="Blog not found.")
    return blog


@router.get("/api/tickets")
def list_tickets(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    tickets = (
        db.query(SupportTicket)
        .filter(SupportTicket.user_id == current_user.id)
        .order_by(SupportTicket.created_at.desc())
        .all()
    )
    result = []
    for t in tickets:
        conv = _parse_conversation(t)
        result.append({
            "id": t.id,
            "subject": t.subject,
            "message": t.message,
            "status": t.status.value if hasattr(t.status, 'value') else t.status,
            "conversation": conv,
            "created_at": t.created_at,
        })
    return result


@router.get("/api/tickets/{ticket_id}")
def get_ticket(
    ticket_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    t = (
        db.query(SupportTicket)
        .filter(SupportTicket.id == ticket_id, SupportTicket.user_id == current_user.id)
        .first()
    )
    if not t:
        raise HTTPException(status_code=404, detail="Ticket not found")
    conv = _parse_conversation(t)
    return {
        "id": t.id,
        "subject": t.subject,
        "message": t.message,
        "status": t.status.value if hasattr(t.status, 'value') else t.status,
        "conversation": conv,
        "created_at": t.created_at,
    }


@router.post("/api/tickets")
def create_ticket(
    data: TicketCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = [
        {
            "sender": "user",
            "message": data.message,
            "at": datetime.now(timezone.utc).isoformat(),
        }
    ]
    ticket = SupportTicket(
        user_id=current_user.id,
        subject=data.subject,
        message=data.message,
        conversation=json.dumps(conv),
    )
    db.add(ticket)
    db.commit()
    db.refresh(ticket)

    create_notification_for_admins(
        db, "new_ticket", "New support ticket",
        f"{current_user.first_name} opened a ticket: {data.subject}.", "/admin/tickets",
    )
    db.commit()
    return {
        "id": ticket.id,
        "subject": ticket.subject,
        "message": ticket.message,
        "status": ticket.status.value if hasattr(ticket.status, 'value') else ticket.status,
        "conversation": conv,
        "created_at": ticket.created_at,
    }


@router.post("/api/tickets/{ticket_id}/reply")
def reply_ticket(
    ticket_id: int,
    body: TicketReply,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    t = (
        db.query(SupportTicket)
        .filter(SupportTicket.id == ticket_id, SupportTicket.user_id == current_user.id)
        .first()
    )
    if not t:
        raise HTTPException(status_code=404, detail="Ticket not found")
    conv = _parse_conversation(t)
    conv.append(
        {
            "sender": "user",
            "message": body.message,
            "at": datetime.now(timezone.utc).isoformat(),
        }
    )
    t.conversation = json.dumps(conv)
    t.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(t)
    return {
        "id": t.id,
        "subject": t.subject,
        "message": t.message,
        "status": t.status.value if hasattr(t.status, 'value') else t.status,
        "conversation": conv,
        "created_at": t.created_at,
    }


@router.patch("/api/tickets/{ticket_id}")
def update_ticket_status(
    ticket_id: int,
    body: TicketStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    t = (
        db.query(SupportTicket)
        .filter(SupportTicket.id == ticket_id, SupportTicket.user_id == current_user.id)
        .first()
    )
    if not t:
        raise HTTPException(status_code=404, detail="Ticket not found")
    try:
        t.status = TicketStatus(body.status)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid status value")
    db.commit()
    db.refresh(t)
    conv = _parse_conversation(t)
    return {
        "id": t.id,
        "subject": t.subject,
        "message": t.message,
        "status": t.status.value if hasattr(t.status, 'value') else t.status,
        "conversation": conv,
        "created_at": t.created_at,
    }


@router.delete("/api/tickets/{ticket_id}", status_code=204)
def delete_ticket(
    ticket_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    t = (
        db.query(SupportTicket)
        .filter(SupportTicket.id == ticket_id, SupportTicket.user_id == current_user.id)
        .first()
    )
    if not t:
        raise HTTPException(status_code=404, detail="Ticket not found")
    db.delete(t)
    db.commit()
