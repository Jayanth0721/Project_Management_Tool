from datetime import date, datetime
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field, UUID4

from uuid import UUID


# ──────────────────────────────────────────────────────────────
# Employee Profile Schemas
# ──────────────────────────────────────────────────────────────
class EmployeeProfileCreate(BaseModel):
    """Schema for creating/updating employee profile."""
    employee_id: str = Field(..., description="Employee ID")
    department: Optional[str] = Field(None, description="Department")
    designation: Optional[str] = Field(None, description="Job designation")
    date_of_joining: Optional[date] = Field(None, description="Date of joining")
    date_of_birth: Optional[date] = Field(None, description="Date of birth")
    blood_group: Optional[str] = Field(None, description="Blood group")
    marital_status: Optional[str] = Field(None, description="Marital status")
    nationality: Optional[str] = Field(None, description="Nationality")
    permanent_address: Optional[str] = Field(None, description="Permanent address")
    current_address: Optional[str] = Field(None, description="Current address")
    phone_number: Optional[str] = Field(None, description="Phone number")
    emergency_contact_name: Optional[str] = Field(None, description="Emergency contact name")
    emergency_contact_phone: Optional[str] = Field(None, description="Emergency contact phone")


class EmployeeProfileResponse(EmployeeProfileCreate):
    """Schema for employee profile response."""
    id: UUID
    user_id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ──────────────────────────────────────────────────────────────
# Payslip Schemas
# ──────────────────────────────────────────────────────────────
class PayslipSummary(BaseModel):
    """Schema for payslip summary/listing."""
    id: UUID
    payroll_run_id: UUID
    financial_year: str
    period_start: date
    period_end: date
    gross_pay: Decimal
    net_pay: Decimal
    status: str
    downloaded_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


class PayslipDownloadUrl(BaseModel):
    """Schema for payslip download URL."""
    download_url: str
    expires_at: datetime
    filename: str


# ──────────────────────────────────────────────────────────────
# Tax Declaration Schemas (Employee-level)
# ──────────────────────────────────────────────────────────────
class TaxDeclarationEmployeeCreate(BaseModel):
    """Schema for creating employee tax declaration."""
    financial_year: str = Field(..., description="e.g. '2024-25'")
    section_80c: Decimal = Field(..., description="Investments under 80C")
    section_80d: Decimal = Field(..., description="Investments under 80D")
    section_80ttb: Decimal = Field(..., description="Investments under 80TTB")
    home_loan_interest: Decimal = Field(..., description="Home loan interest")
    other_deductions: Decimal = Field(..., description="Other deductible amounts")


class TaxDeclarationEmployeeResponse(TaxDeclarationEmployeeCreate):
    """Schema for employee tax declaration response."""
    id: UUID
    employee_id: UUID
    total_taxable_income: Decimal = Field(..., description="Computed taxable income")
    total_tax_deducted: Decimal = Field(..., description="Computed TDS")
    status: str = Field("draft", description="draft, submitted, processed, filed")
    submitted_at: Optional[datetime] = None
    filed_at: Optional[datetime] = None
    created_at: datetime

    class Config:
        from_attributes = True


# ──────────────────────────────────────────────────────────────
# Leave Balance Schemas
# ──────────────────────────────────────────────────────────────
class LeaveBalanceResponse(BaseModel):
    """Schema for leave balance information."""
    leave_type: str = Field(..., description="CL, EL, SL, PL, ML, WFH")
    carry_forward_balance: Decimal = Field(..., description="Days carried from previous year")
    annual_allocated: Decimal = Field(..., description="Days allocated for current year")
    used_year_to_date: Decimal = Field(..., description="Days used year-to-date")
    remaining_balance: Decimal = Field(..., description="Days remaining available")


# ──────────────────────────────────────────────────────────────
# Employee Self-Service Input Schemas
# ──────────────────────────────────────────────────────────────
class EmployeeSelfUpdate(BaseModel):
    """Schema for updating employee self-service profile."""
    department: Optional[str] = Field(None, description="Department")
    designation: Optional[str] = Field(None, description="Designation")
    phone_number: Optional[str] = Field(None, description="Phone number")
    emergency_contact_name: Optional[str] = Field(None, description="Emergency contact name")
    emergency_contact_phone: Optional[str] = Field(None, description="Emergency contact phone")


class TaxDeclarationSubmit(BaseModel):
    """Schema for submitting tax declaration."""
    financial_year: str = Field(..., description="e.g. '2024-25'")
    section_80c: Decimal = Field(..., description="Investments under 80C")
    section_80d: Decimal = Field(..., description="Investments under 80D")
    section_80ttb: Decimal = Field(..., description="Investments under 80TTB")
    home_loan_interest: Decimal = Field(..., description="Home loan interest")
    other_deductions: Decimal = Field(..., description="Other deductible amounts")
    submit: bool = Field(True, description="Whether to submit or save as draft")


# ──────────────────────────────────────────────────────────────
# Payslip Calculation Input
# ──────────────────────────────────────────────────────────────
class PayslipCalculationInput(BaseModel):
    """Input for payslip calculation."""
    employee_id: UUID
    payroll_run_id: UUID
    include_breakdown: bool = Field(True, description="Include component breakdown")