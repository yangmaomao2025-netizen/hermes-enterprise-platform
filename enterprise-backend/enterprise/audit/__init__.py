"""Enterprise audit logging."""

from __future__ import annotations

from typing import Optional

from enterprise.database import get_connection


def log_action(
    action: str,
    user_id: Optional[int] = None,
    resource: Optional[str] = None,
    resource_id: Optional[str] = None,
    detail: Optional[str] = None,
    ip_address: Optional[str] = None,
) -> int:
    """Record an audit log entry. Returns the log entry ID."""
    with get_connection() as conn:
        cursor = conn.execute(
            """INSERT INTO platform_audit_log (user_id, action, resource, resource_id, detail, ip_address)
               VALUES (?, ?, ?, ?, ?, ?)""",
            (user_id, action, resource, resource_id, detail, ip_address),
        )
        return cursor.lastrowid


def get_audit_logs(
    user_id: Optional[int] = None,
    action: Optional[str] = None,
    resource: Optional[str] = None,
    limit: int = 100,
    offset: int = 0,
) -> list[dict]:
    """Query audit logs with filters."""
    conditions = []
    params: list = []

    if user_id is not None:
        conditions.append("user_id = ?")
        params.append(user_id)
    if action is not None:
        conditions.append("action = ?")
        params.append(action)
    if resource is not None:
        conditions.append("resource = ?")
        params.append(resource)

    where = " AND ".join(conditions) if conditions else "1=1"
    query = f"""
        SELECT al.*, pu.username, pu.display_name
        FROM platform_audit_log al
        LEFT JOIN platform_user pu ON al.user_id = pu.id
        WHERE {where}
        ORDER BY al.created_at DESC
        LIMIT ? OFFSET ?
    """
    params.extend([limit, offset])

    with get_connection() as conn:
        rows = conn.execute(query, params).fetchall()

    return [dict(r) for r in rows]


def get_audit_log_count(
    user_id: Optional[int] = None,
    action: Optional[str] = None,
    resource: Optional[str] = None,
) -> int:
    """Get total count of audit logs matching filters."""
    conditions = []
    params: list = []

    if user_id is not None:
        conditions.append("user_id = ?")
        params.append(user_id)
    if action is not None:
        conditions.append("action = ?")
        params.append(action)
    if resource is not None:
        conditions.append("resource = ?")
        params.append(resource)

    where = " AND ".join(conditions) if conditions else "1=1"
    with get_connection() as conn:
        row = conn.execute(
            f"SELECT COUNT(*) as cnt FROM platform_audit_log WHERE {where}",
            params,
        ).fetchone()
    return row["cnt"] if row else 0


def log_operation(
    operation: str,
    target: Optional[str] = None,
    user_id: Optional[int] = None,
) -> int:
    """Record an operation (sync/import/validate). Returns operation ID."""
    with get_connection() as conn:
        cursor = conn.execute(
            """INSERT INTO platform_operation_record (user_id, operation, target, status)
               VALUES (?, ?, ?, 'pending')""",
            (user_id, operation, target),
        )
        return cursor.lastrowid


def update_operation(
    operation_id: int,
    status: str,
    result: Optional[str] = None,
) -> bool:
    """Update an operation record."""
    with get_connection() as conn:
        conn.execute(
            """UPDATE platform_operation_record
               SET status = ?, result = ?, finished_at = datetime('now')
               WHERE id = ?""",
            (status, result, operation_id),
        )
        return True


def get_operations(
    status: Optional[str] = None,
    limit: int = 50,
) -> list[dict]:
    """Get recent operations."""
    query = "SELECT * FROM platform_operation_record ORDER BY started_at DESC LIMIT ?"
    params: list = [limit]

    if status:
        query = query.replace("ORDER BY", "WHERE status = ? ORDER BY")
        params = [status] + params

    with get_connection() as conn:
        rows = conn.execute(query, params).fetchall()
    return [dict(r) for r in rows]
