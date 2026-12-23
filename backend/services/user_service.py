from werkzeug.security import generate_password_hash

from backend.models import UserData
from backend.models.db import db

ALLOWED_DEPARTMENTS = ("Purchase", "Chef")


class UserServiceError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        super().__init__(message)
        self.message = message
        self.status_code = status_code


def _normalize_text(value):
    if value is None:
        return None
    normalized = str(value).strip()
    return normalized or None


def _bool_value(payload, key, default=True):
    value = payload.get(key, default)
    return bool(value)


def _normalize_department(value, default="Purchase"):
    department = _normalize_text(value) or default
    if department not in ALLOWED_DEPARTMENTS:
        raise UserServiceError(
            f"department must be one of: {', '.join(ALLOWED_DEPARTMENTS)}",
        )
    return department


def _get_user_or_error(user_id: int) -> UserData:
    user = UserData.query.get(user_id)
    if not user:
        raise UserServiceError("User not found", 404)
    return user


def _ensure_unique_username(username: str, current_user_id: int | None = None):
    existing_user = UserData.query.filter(UserData.username == username).first()
    if existing_user and existing_user.id != current_user_id:
        raise UserServiceError("Username is already in use", 409)


def _ensure_unique_email(email: str | None, current_user_id: int | None = None):
    if not email:
        return
    existing_user = UserData.query.filter(UserData.email == email).first()
    if existing_user and existing_user.id != current_user_id:
        raise UserServiceError("Email is already in use", 409)


def list_users():
    return UserData.query.order_by(UserData.username.asc()).all()


def create_user(payload):
    username = _normalize_text(payload.get("username"))
    full_name = _normalize_text(payload.get("full_name"))
    email = _normalize_text(payload.get("email"))
    password = payload.get("password") or ""
    department = _normalize_department(payload.get("department"))
    is_active = _bool_value(payload, "is_active", True)

    if not username or not full_name or not password:
        raise UserServiceError("username, full_name and password are required")

    if len(password) < 6:
        raise UserServiceError("password must be at least 6 characters")

    _ensure_unique_username(username)
    _ensure_unique_email(email)

    user = UserData(
        username=username,
        full_name=full_name,
        email=email,
        department=department,
        password_hash=generate_password_hash(password),
        is_active=is_active,
        is_admin=False,
    )
    db.session.add(user)
    db.session.commit()
    return user


def update_user(user_id: int, payload):
    user = _get_user_or_error(user_id)

    full_name = _normalize_text(payload.get("full_name", user.full_name))
    email = _normalize_text(payload.get("email", user.email))
    department = _normalize_department(payload.get("department", user.department))
    is_active = _bool_value(payload, "is_active", user.is_active)
    new_password = payload.get("new_password") or ""

    if not full_name:
        raise UserServiceError("full_name is required")

    if user.username == "admin" and not is_active:
        raise UserServiceError("Primary admin user cannot be disabled", 409)

    _ensure_unique_email(email, user.id)

    if new_password and len(new_password) < 6:
        raise UserServiceError("new_password must be at least 6 characters")

    user.full_name = full_name
    user.email = email
    user.department = department
    user.is_active = is_active

    if new_password:
        user.password_hash = generate_password_hash(new_password)

    db.session.commit()
    return user


def delete_user(user_id: int, current_user_id: int | None = None):
    user = _get_user_or_error(user_id)

    if user.username == "admin":
        raise UserServiceError("Primary admin user cannot be deleted", 409)

    if current_user_id is not None and user.id == current_user_id:
        raise UserServiceError("You cannot delete the current logged-in user", 409)

    db.session.delete(user)
    db.session.commit()
