from typing import List
from sqlalchemy.orm import Session
from app.models.notification import Notification
from app.models.user import User


def create_notification(
    db: Session,
    user_id: int,
    type: str,
    title: str,
    message: str,
    link: str = None,
) -> Notification:
    """Create a single notification for one user."""
    n = Notification(
        user_id=user_id,
        type=type,
        title=title,
        message=message,
        link=link,
        is_read=False,
    )
    db.add(n)
    db.flush()
    return n


def create_notification_for_admins(
    db: Session,
    type: str,
    title: str,
    message: str,
    link: str = None,
) -> List[Notification]:
    """Create a notification for every admin user (system-level events)."""
    admins = db.query(User).filter(User.role == "admin").all()
    created = []
    for a in admins:
        created.append(create_notification(db, a.id, type, title, message, link))
    return created


def create_notification_for_all_users(
    db: Session,
    type: str,
    title: str,
    message: str,
    link: str = None,
) -> List[Notification]:
    """Create a notification for every regular (customer) user."""
    users = db.query(User).filter(User.role == "customer").all()
    created = []
    for u in users:
        created.append(create_notification(db, u.id, type, title, message, link))
    return created
