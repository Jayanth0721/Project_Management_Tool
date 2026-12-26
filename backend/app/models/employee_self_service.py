from uuid import UUID

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import String, Boolean, DateTime, Numeric, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def utcnow():
    return datetime.now(timezone.utc)


# ──────────────────────────────────────────────────────────────
# Employee Profile
# ──────────────────────────────────────────────────────────────
class EmployeeProfile(Base):
    """Extended employee profile for ESS."""
    __tablename__ = "employee_profiles"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True, index=True
    )
    employee_id: Mapped[str] = mapped_column(String(20), nullable=False, index=True)
    department: Mapped[str | None] = mapped_column(String(100), nullable=True)
    designation: Mapped[str | None] = mapped_column(String(100), nullable=True)
    date_of_joining: Mapped[date | None] = mapped_column(nullable=True)
    date_of_birth: Mapped[date | None] = mapped_column(nullable=True)
    blood_group: Mapped[str | None] = mapped_column(String(5), nullable=True)
    marital_status: Mapped[str | None] = mapped_column(String(50), nullable=True)
    nationality: Mapped[str | None] = mapped_column(String(50), nullable=True)
    permanent_address: Mapped[str | None] = mapped_column(String(255), nullable=True)
    current_address: Mapped[str | None] = mapped_column(String(255), nullable=True)
    phone_number: Mapped[str | None] = mapped_column(String(20), nullable=True)
    emergency_contact_name: Mapped[str | None] = mapped_column(String(100), nullable=True)
    emergency_contact_phone: Mapped[str | None] = mapped_column(String(20), nullable=True)
    blood_emergency_contact: Mapped[str | None] = mapped_column(String(100), nullable=True)
    profile_picture: Mapped[str | None] = mapped_column(String(500), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow
    )

    # Relationships
    user = relationship("User", back_populates="employee_profile")


# ──────────────────────────────────────────────────────────────
# Payslip
# ──────────────────────────────────────────────────────────────
class Payslip(Base):
    """Employee payslip records."""
    __tablename__ = "payslips"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    payroll_run_id: Mapped[UUID] = mapped_column(
        ForeignKey("payroll_runs.id"), nullable=False
    )
    financial_year: Mapped[str] = mapped_column(String(9), nullable=False)  # e.g., "2024-25"
    period_start: Mapped[date] = mapped_column(nullable=False)
    period_end: Mapped[date] = mapped_column(nullable=False)
    gross_pay: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    net_pay: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    pdf_path: Mapped[str | None] = mapped_column(String(500), nullable=True)  # Path to generated PDF
    status: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # generated, downloaded, archived
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    downloaded_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    # Relationships
    employee = relationship("User", back_populates="payslips")
    payroll_run = relationship("PayrollRun", back_populates="payslips")


# ──────────────────────────────────────────────────────────────
# Tax Declaration
# ──────────────────────────────────────────────────────────────
class TaxDeclarationEmployee(Base):
    """Employee-specific tax declaration (separate from company-level declaration)."""
    __tablename__ = "employee_tax_declarations"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    financial_year: Mapped[str] = mapped_column(String(9), nullable=False)
    section_80c: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    section_80d: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    section_80ttb: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    home_loan_interest: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    other_deductions: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    total_taxable_income: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    total_tax_deducted: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    status: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # draft, submitted, processed, filed
    submitted_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    filed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow
    )

    # Relationships
    employee = relationship("User", back_populates="tax_declarations")


# ──────────────────────────────────────────────────────────────
# Employee Leave Balance
# ──────────────────────────────────────────────────────────────
class EmployeeLeaveBalance(Base):
    """Employee leave balance tracking."""
    __tablename__ = "employee_leave_balances"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    leave_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # CL, EL, SL, PL, ML, WFH
    carry_forward_balance: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, default=0
    )
    annual_allocated: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, default=0
    )
    used_year_to_date: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False, default=0
    )
    remaining_balance: Mapped[Decimal] = mapped_column(
        Numeric(5, 2), nullable=False
    )
    last_updated: Mapped[datetime] = mapped_column(DateTime, default=utcnow, onupdate=utcnow)

    # Relationships
    employee = relationship("User", back_populates="leave_balances")