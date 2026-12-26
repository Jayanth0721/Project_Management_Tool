from uuid import UUID

from datetime import date, datetime, time
from decimal import Decimal

from sqlalchemy import String, Boolean, DateTime, Numeric, ForeignKey, func, Index
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def utcnow():
    return datetime.now(timezone.utc)


# ──────────────────────────────────────────────────────────────
# Attendance Record
# ──────────────────────────────────────────────────────────────
class AttendanceRecord(Base):
    """Employee attendance record with punch times."""
    __tablename__ = "attendance_records"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    date: Mapped[date] = mapped_column(nullable=False)
    punch_in: Mapped[time | None] = mapped_column(time, nullable=True)
    punch_out: Mapped[time | None] = mapped_column(time, nullable=True)
    break_duration_minutes: Mapped[int] = mapped_column(
        nullable=True, default=0
    )
    work_hours: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, default=0
    )  # Calculated work hours
    overtime_hours: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, default=0
    )  # Overtime hours
    status: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # present, half_day, absent, work_from_home
    notes: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow
    )

    # Relationships
    employee = relationship("User", back_populates="attendance_records")


# ──────────────────────────────────────────────────────────────
# Leave Record
# ──────────────────────────────────────────────────────────────
class LeaveRecord(Base):
    """Employee leave record."""
    __tablename__ = "leave_records"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    leave_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # CL, EL, SL, PL, ML, WFH, WH (Work From Home)
    start_date: Mapped[date] = mapped_column(nullable=False)
    end_date: Mapped[date] = mapped_column(nullable=False)
    total_days: Mapped[Decimal] = mapped_column(
        Numeric(4, 2), nullable=False
    )  # Calculated total days
    status: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # approved, pending, rejected, cancelled
    reason: Mapped[str | None] = mapped_column(String(255), nullable=True)
    approved_by: Mapped[UUID | None] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    approved_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow
    )

    # Relationships
    employee = relationship("User", back_populates="leave_records")
    approved_by_user = relationship("User", foreign_keys=[approved_by])


# ──────────────────────────────────────────────────────────────
# Attendance Summary
# ──────────────────────────────────────────────────────────────
class AttendanceSummary(Base):
    """Monthly attendance summary per employee."""
    __tablename__ = "attendance_summaries"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    year: Mapped[int] = mapped_column(nullable=False)
    month: Mapped[int] = mapped_column(nullable=False)
    total_working_days: Mapped[int] = mapped_column(nullable=False, default=22)
    present_days: Mapped[int] = mapped_column(nullable=False, default=0)
    half_day_count: Mapped[int] = mapped_column(nullable=False, default=0)
    absent_days: Mapped[int] = mapped_column(nullable=False, default=0)
    leave_days: Mapped[int] = mapped_column(nullable=False, default=0)
    work_from_home_days: Mapped[int] = mapped_column(
        nullable=False, default=0
    )
    total_hours: Mapped[Decimal] = mapped_column(
        Numeric(6, 2), nullable=False, default=0
    )
    overtime_hours: Mapped[Decimal] = mapped_column(
        Numeric(6, 2), nullable=False, default=0
    )
    late_count: Mapped[int] = mapped_column(nullable=False, default=0)
    early_leave_count: Mapped[int] = mapped_column(
        nullable=False, default=0
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow
    )

    # Relationships
    employee = relationship("User", back_populates="attendance_summaries")

    # Ensure unique employee + year + month combination
    __table_args__ = (
        Index("ix_attendance_summary_emp_year_month",
              "employee_id", "year", "month", unique=True),
    )