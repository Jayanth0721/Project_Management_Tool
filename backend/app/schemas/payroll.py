from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field, UUID4

from uuid import UUID


# ──────────────────────────────────────────────────────────────
# Employee Salary Structure Schemas
# ──────────────────────────────────────────────────────────────
class EmployeeSalaryStructureCreate(BaseModel):
    """Schema for creating employee salary structure."""
    basic_salary: Decimal = Field(..., description="Basic salary component")
    hra: Decimal = Field(..., description="House Rent Allowance")
    conveyance: Decimal = Field(..., description="Conveyance allowance")
    special_allowance: Decimal = Field(
        ..., description="Special allowance"
    )
    tax_declaration_investments: Decimal = Field(
        ..., description="Investments under 80C, 80D, etc."
    )


class EmployeeSalaryStructureResponse(EmployeeSalaryStructureCreate):
    """Schema for employee salary structure response."""
    id: UUID
    employee_id: UUID
    gross_salary: Decimal = Field(..., description="Gross salary (sum of all components)")
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ──────────────────────────────────────────────────────────────
# Pay Item Schemas
# ──────────────────────────────────────────────────────────────
class PayItemCreate(BaseModel):
    """Schema for creating a pay item."""
    item_type: str = Field(..., description="earning, deduction, tax, net_pay")
    name: str = Field(..., description="e.g. Basic, HRA, PF, TDS")
    amount: Decimal = Field(..., description="Amount for this item")
    description: Optional[str] = Field(None, description="Optional description")


class PayItemResponse(PayItemCreate):
    """Schema for pay item response."""
    id: UUID
    payroll_run_id: UUID
    employee_id: UUID
    created_at: datetime

    class Config:
        from_attributes = True


# ──────────────────────────────────────────────────────────────
# Payroll Run Schemas
# ──────────────────────────────────────────────────────────────
class PayrollRunCreate(BaseModel):
    """Schema for creating a payroll run."""
    period_start: date
    period_end: date
    status: str = Field("draft", description="draft, processing, processed, closed")


class PayrollRunResponse(PayrollRunCreate):
    """Schema for payroll run response."""
    id: UUID
    total_earnings: Decimal = Field(..., description="Total earnings")
    total_deductions: Decimal = Field(..., description="Total deductions")
    total_net_pay: Decimal = Field(..., description="Total net pay")
    processed_by: Optional[UUID] = Field(None, description="User who processed")
    processed_at: Optional[datetime] = Field(None, description="When it was processed")
    items: List[PayItemResponse] = Field(default=[], description="Pay items in this run")

    class Config:
        from_attributes = True


class PayrollRunListResponse(BaseModel):
    """Schema for listing payroll runs."""
    runs: List[PayrollRunResponse]
    total: int


# ──────────────────────────────────────────────────────────────
# Tax Declaration Schemas
# ──────────────────────────────────────────────────────────────
class TaxDeclarationCreate(BaseModel):
    """Schema for creating a tax declaration."""
    financial_year: str = Field(..., description="e.g. '2024-25'")
    section_80c: Decimal = Field(..., description="Investments under 80C")
    section_80d: Decimal = Field(..., description="Investments under 80D")
    section_80ttb: Decimal = Field(..., description="Investments under 80TTB")
    home_loan_interest: Decimal = Field(
        ..., description="Home loan interest payment"
    )
    other_deductions: Decimal = Field(
        ..., description="Other deductible amounts"
    )


class TaxDeclarationResponse(TaxDeclarationCreate):
    """Schema for tax declaration response."""
    id: UUID
    employee_id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class TaxDeclarationListResponse(BaseModel):
    """Schema for listing tax declarations."""
    declarations: List[TaxDeclarationResponse]


# ──────────────────────────────────────────────────────────────
# Payroll Calculation Input
# ──────────────────────────────────────────────────────────────
class PayrollCalculationInput(BaseModel):
    """Input for calculating payroll for an employee."""
    employee_id: UUID
    salary_structure_id: UUID
    payroll_run_id: UUID
    include_deductions: bool = Field(True, description="Include PF, ESI, etc.")
    include_tax: bool = Field(True, description="Include TDS calculation")