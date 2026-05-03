"""Enterprise user management."""

from __future__ import annotations

import sqlite3
from dataclasses import dataclass, field
from typing import Optional

from enterprise.database import get_connection
from enterprise.auth import hash_password, verify_password

VALID_ROLES = {"platform_admin", "ops", "business_admin"}
DEFAULT_ROLE = "business_admin"


@dataclass
class PlatformUser:
    id: Optional[int] = None
    username: str = ""
    display_name: str = ""
    email: str = ""
    role: str = DEFAULT_ROLE
    is_active: bool = True
    created_at: str = ""
    updated_at: str = ""


def create_user(
    username: str,
    password: str,
    display_name: str = "",
    email: str = "",
    role: str = DEFAULT_ROLE,
) -> PlatformUser:
    """Create a new platform user."""
    if role not in VALID_ROLES:
        raise ValueError(f"Invalid role: {role}. Must be one of {VALID_ROLES}")
    if not username:
        raise ValueError("Username is required")
    if not password:
        raise ValueError("Password is required")

    password_hash = hash_password(password)

    with get_connection() as conn:
        cursor = conn.execute(
            """INSERT INTO platform_user (username, password_hash, display_name, email, role)
               VALUES (?, ?, ?, ?, ?)""",
            (username, password_hash, display_name or username, email, role),
        )
        user_id = cursor.lastrowid

        row = conn.execute(
            "SELECT * FROM platform_user WHERE id = ?", (user_id,)
        ).fetchone()

    return _row_to_user(row)


def authenticate(username: str, password: str) -> Optional[PlatformUser]:
    """Authenticate a user by username and password."""
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM platform_user WHERE username = ? AND is_active = 1",
            (username,),
        ).fetchone()

    if row is None:
        return None
    if not verify_password(password, row["password_hash"]):
        return None

    return _row_to_user(row)


def get_user(user_id: int) -> Optional[PlatformUser]:
    """Get a user by ID."""
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM platform_user WHERE id = ?", (user_id,)
        ).fetchone()
    return _row_to_user(row) if row else None


def get_user_by_username(username: str) -> Optional[PlatformUser]:
    """Get a user by username."""
    with get_connection() as conn:
        row = conn.execute(
            "SELECT * FROM platform_user WHERE username = ?", (username,)
        ).fetchone()
    return _row_to_user(row) if row else None


def list_users(active_only: bool = True) -> list[PlatformUser]:
    """List all platform users."""
    query = "SELECT * FROM platform_user"
    params: tuple = ()
    if active_only:
        query += " WHERE is_active = 1"
    query += " ORDER BY created_at DESC"

    with get_connection() as conn:
        rows = conn.execute(query, params).fetchall()
    return [_row_to_user(r) for r in rows]


def update_user(
    user_id: int,
    display_name: str | None = None,
    email: str | None = None,
    role: str | None = None,
    is_active: bool | None = None,
    new_password: str | None = None,
) -> Optional[PlatformUser]:
    """Update user fields."""
    updates: list[str] = []
    values: list = []

    if display_name is not None:
        updates.append("display_name = ?")
        values.append(display_name)
    if email is not None:
        updates.append("email = ?")
        values.append(email)
    if role is not None:
        if role not in VALID_ROLES:
            raise ValueError(f"Invalid role: {role}")
        updates.append("role = ?")
        values.append(role)
    if is_active is not None:
        updates.append("is_active = ?")
        values.append(1 if is_active else 0)
    if new_password is not None:
        updates.append("password_hash = ?")
        values.append(hash_password(new_password))

    if not updates:
        return get_user(user_id)

    updates.append("updated_at = datetime('now')")
    values.append(user_id)

    with get_connection() as conn:
        conn.execute(
            f"UPDATE platform_user SET {', '.join(updates)} WHERE id = ?",
            values,
        )
        row = conn.execute(
            "SELECT * FROM platform_user WHERE id = ?", (user_id,)
        ).fetchone()

    return _row_to_user(row) if row else None


def delete_user(user_id: int) -> bool:
    """Delete a user (soft delete by setting is_active=0)."""
    with get_connection() as conn:
        cursor = conn.execute(
            "UPDATE platform_user SET is_active = 0, updated_at = datetime('now') WHERE id = ?",
            (user_id,),
        )
        return cursor.rowcount > 0


def hard_delete_user(user_id: int) -> bool:
    """Permanently delete a user and all related data."""
    with get_connection() as conn:
        cursor = conn.execute("DELETE FROM platform_user WHERE id = ?", (user_id,))
        return cursor.rowcount > 0


def search_users(query: str) -> list[PlatformUser]:
    """Search users by username or display_name."""
    pattern = f"%{query}%"
    with get_connection() as conn:
        rows = conn.execute(
            """SELECT * FROM platform_user
               WHERE username LIKE ? OR display_name LIKE ?
               ORDER BY username ASC""",
            (pattern, pattern),
        ).fetchall()
    return [_row_to_user(r) for r in rows]


def assign_agent_to_user(user_id: int, agent_id: str) -> bool:
    """Grant a user access to an agent."""
    try:
        with get_connection() as conn:
            conn.execute(
                "INSERT OR IGNORE INTO platform_user_agent (user_id, agent_id) VALUES (?, ?)",
                (user_id, agent_id),
            )
        return True
    except Exception:
        return False


def unassign_agent_from_user(user_id: int, agent_id: str) -> bool:
    """Revoke a user's access to an agent."""
    with get_connection() as conn:
        cursor = conn.execute(
            "DELETE FROM platform_user_agent WHERE user_id = ? AND agent_id = ?",
            (user_id, agent_id),
        )
        return cursor.rowcount > 0


def get_user_agents(user_id: int) -> list[str]:
    """Get list of agent IDs a user has access to."""
    with get_connection() as conn:
        rows = conn.execute(
            "SELECT agent_id FROM platform_user_agent WHERE user_id = ?",
            (user_id,),
        ).fetchall()
    return [r["agent_id"] for r in rows]


def ensure_default_admin() -> Optional[PlatformUser]:
    """Ensure at least one platform_admin exists. Returns the admin user."""
    with get_connection() as conn:
        admin = conn.execute(
            "SELECT * FROM platform_user WHERE role = 'platform_admin' AND is_active = 1 LIMIT 1"
        ).fetchone()

    if admin:
        return _row_to_user(admin)

    # Create default admin
    try:
        return create_user(
            username="admin",
            password="admin",  # Should be changed immediately
            display_name="Platform Administrator",
            role="platform_admin",
        )
    except ValueError:
        return None


def _row_to_user(row: sqlite3.Row) -> PlatformUser:
    return PlatformUser(
        id=row["id"],
        username=row["username"],
        display_name=row["display_name"] or "",
        email=row["email"] or "",
        role=row["role"],
        is_active=bool(row["is_active"]),
        created_at=row["created_at"] or "",
        updated_at=row["updated_at"] or "",
    )
