from uuid import UUID

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import String, Boolean, DateTime, Numeric, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base


def utcnow():
    return datetime.now(timezone.utc)


# ──────────────────────────────────────────────────────────────
# Employee Salary Structure
# ──────────────────────────────────────────────────────────────
class EmployeeSalaryStructure(Base):
    """Employee salary components and configuration."""
    __tablename__ = "employee_salary_structures"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    basic_salary: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    hra: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=0)  # House Rent Allowance
    conveyance: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False, default=0)
    special_allowance: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    gross_salary: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )
    tax_declaration_investments: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False, default=0
    )  # Section 80C, 80D, etc.
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow
    )

    # Relationships
    employee = relationship("User", back_populates="salary_structure")


# ──────────────────────────────────────────────────────────────
# Pay Items / Components
# ──────────────────────────────────────────────────────────────
class PayItem(Base):
    """Individual pay/tax item for a payroll run."""
    __tablename__ = "pay_items"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    payroll_run_id: Mapped[UUID] = mapped_column(
        ForeignKey("payroll_runs.id", ondelete="CASCADE"), nullable=False, index=True
    )
    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    item_type: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # earning, deduction, tax, net_pay
    name: Mapped[str] = mapped_column(String(100), nullable=False)  # Basic, HRA, PF, TDS, etc.
    amount: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    description: Mapped[str] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    # Relationships
    payroll_run = relationship("PayrollRun", back_populates="items")
    employee = relationship("User", back_populates="pay_items")


# ──────────────────────────────────────────────────────────────
# Payroll Run
# ──────────────────────────────────────────────────────────────
class PayrollRun(Base):
    """A payroll processing period."""
    __tablename__ = "payroll_runs"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    period_start: Mapped[date] = mapped_column(nullable=False)
    period_end: Mapped[date] = mapped_column(nullable=False)
    status: Mapped[str] = mapped_column(
        String(50), nullable=False
    )  # draft, processing, processed, closed
    total_earnings: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), nullable=False, default=0
    )
    total_deductions: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), nullable=False, default=0
    )
    total_net_pay: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), nullable=False, default=0
    )
    processed_by: Mapped[UUID] = mapped_column(
        ForeignKey("users.id"), nullable=True
    )
    processed_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)

    # Relationships
    items = relationship("PayItem", order_by=PayItem.id, back_populates="payroll_run")
    processed_by_user = relationship("User", foreign_keys=[processed_by])


# ──────────────────────────────────────────────────────────────
# Tax Declaration
# ──────────────────────────────────────────────────────────────
class TaxDeclaration(Base):
    """Employee tax declaration for a financial year."""
    __tablename__ = "tax_declarations"

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    employee_id: Mapped[UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    financial_year: Mapped[str] = mapped_column(String(9), nullable=False)  # e.g., "2024-25"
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
    created_at: Mapped[datetime] = mapped_column(DateTime, default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, default=utcnow, onupdate=utcnow
    )

    # Relationships
    employee = relationship("User", back_populates="tax_declarations")