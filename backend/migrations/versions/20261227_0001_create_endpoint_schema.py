"""Create endpoint monitoring schema.

Revision ID: 20261227_0001
Revises:
"""
from alembic import op
import sqlalchemy as sa


revision = "20261227_0001"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "endpoints",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("url", sa.Text(), nullable=False),
        sa.Column("timeout_seconds", sa.Float(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint(
            "timeout_seconds > 0 AND timeout_seconds <= 60",
            name="ck_endpoints_timeout",
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_endpoints_created_at", "endpoints", ["created_at"], unique=False)
    op.create_table(
        "endpoint_checks",
        sa.Column("id", sa.String(length=36), nullable=False),
        sa.Column("endpoint_id", sa.String(length=36), nullable=False),
        sa.Column("status", sa.String(length=20), nullable=False),
        sa.Column("status_code", sa.Integer(), nullable=True),
        sa.Column("latency_ms", sa.Float(), nullable=True),
        sa.Column("checked_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("error", sa.Text(), nullable=True),
        sa.CheckConstraint(
            "status IN ('healthy', 'unhealthy')",
            name="ck_endpoint_checks_status",
        ),
        sa.ForeignKeyConstraint(["endpoint_id"], ["endpoints.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_endpoint_checks_endpoint_checked",
        "endpoint_checks",
        ["endpoint_id", "checked_at"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_endpoint_checks_endpoint_checked", table_name="endpoint_checks")
    op.drop_table("endpoint_checks")
    op.drop_index("ix_endpoints_created_at", table_name="endpoints")
    op.drop_table("endpoints")
