from flask import Blueprint, jsonify, request

from backend.function.common.decorators import login_required
from backend.services.user_service import (
    ALLOWED_DEPARTMENTS,
    UserServiceError,
    create_user,
    delete_user,
    list_users,
    update_user,
)

user_management_bp = Blueprint("user_management", __name__)


def _require_primary_admin(current_user):
    if current_user.username != "admin":
        return jsonify({"message": "Admin access required"}), 403
    return None


def _service_response(action, success_message, success_status=200):
    try:
        item = action()
        payload = {"message": success_message}
        if item is not None:
            payload["item"] = item.to_dict()
        return jsonify(payload), success_status
    except UserServiceError as exc:
        return jsonify({"message": exc.message}), exc.status_code


@user_management_bp.get("/users")
@login_required
def get_users(current_user):
    admin_error = _require_primary_admin(current_user)
    if admin_error:
        return admin_error

    return jsonify({
        "items": [item.to_dict() for item in list_users()],
        "departments": list(ALLOWED_DEPARTMENTS),
    })


@user_management_bp.post("/users")
@login_required
def post_user(current_user):
    admin_error = _require_primary_admin(current_user)
    if admin_error:
        return admin_error

    payload = request.get_json(silent=True) or {}
    return _service_response(lambda: create_user(payload), "User created", 201)


@user_management_bp.put("/users/<int:user_id>")
@login_required
def put_user(user_id, current_user):
    admin_error = _require_primary_admin(current_user)
    if admin_error:
        return admin_error

    payload = request.get_json(silent=True) or {}
    return _service_response(lambda: update_user(user_id, payload), "User updated")


@user_management_bp.delete("/users/<int:user_id>")
@login_required
def remove_user(user_id, current_user):
    admin_error = _require_primary_admin(current_user)
    if admin_error:
        return admin_error

    return _service_response(
        lambda: delete_user(user_id, current_user.id),
        "User deleted",
    )
