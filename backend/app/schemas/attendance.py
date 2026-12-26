from datetime import date, datetime, time
from decimal import Decimal
from typing import List, Optional

from pydantic import BaseModel, Field, UUID4

from uuid import UUID


# ──────────────────────────────────────────────────────────────
# Attendance Record Schemas
# ──────────────────────────────────────────────────────────────
class AttendanceRecordCreate(BaseModel):
    """Schema for creating an attendance record."""
    employee_id: UUID = Field(..., description="Employee ID")
    date: date = Field(..., description="Attendance date")
    punch_in: time = Field(None, description="Punch-in time")
    punch_out: time = Field(None, description="Punch-out time")
    break_duration_minutes: int = Field(
        0, description="Break duration in minutes"
    )
    status: str = Field(
        "present", description="present, half_day, absent, work_from_home"
    )
    notes: Optional[str] = Field(None, description="Optional notes")


class AttendanceRecordResponse(AttendanceRecordCreate):
    """Schema for attendance record response."""
    id: UUID
    work_hours: Decimal = Field(..., description="Calculated work hours")
    overtime_hours: Decimal = Field(
        ..., description="Overtime hours"
    )
    created_at: datetime

    class Config:
        from_attributes = True


# ──────────────────────────────────────────────────────────────
# Leave Request Schemas
# ──────────────────────────────────────────────────────────────
class LeaveRequestCreate(BaseModel):
    """Schema for creating a leave request."""
    employee_id: UUID = Field(..., description="Employee ID")
    leave_type: str = Field(
        ..., description="CL, EL, SL, PL, ML, WFH"
    )
    start_date: date = Field(..., description="Leave start date")
    end_date: date = Field(..., description="Leave end date")
    total_days: Decimal = Field(
        ..., description="Total leave days"
    )
    reason: Optional[str] = Field(None, description="Reason for leave")


class LeaveRequestResponse(LeaveRequestCreate):
    """Schema for leave request response."""
    id: UUID
    status: str = Field("pending", description="approved, pending, rejected")
    approved_by: Optional[UUID] = Field(None, description="Approver user ID")
    approved_at: Optional[datetime] = Field(None, description="Approval datetime")
    created_at: datetime

    class Config:
        from_attributes = True


# ──────────────────────────────────────────────────────────────
# Leave Type Schemas
# ──────────────────────────────────────────────────────────────
class LeaveTypeResponse(BaseModel):
    """Schema for leave type information."""
    code: str = Field(..., description="e.g. CL, EL, SL, PL, ML, WFH")
    name: str = Field(..., description="Full name of leave type")
    max_annual_days: Optional[int] = Field(
        None, description="Maximum annual days allowed"
    )
    carries_forward: bool = Field(
        False, description="Whether unused days carry forward"
    )


# ──────────────────────────────────────────────────────────────
# Attendance Summary Schemas
# ──────────────────────────────────────────────────────────────
class AttendanceSummaryCreate(BaseModel):
    """Schema for creating/updating attendance summary."""
    employee_id: UUID = Field(..., description="Employee ID")
    year: int = Field(..., description="Year")
    month: int = Field(..., description="Month (1-12)")
    present_days: int = Field(0, description="Present days count")
    half_day_count: int = Field(0, description="Half day count")
    absent_days: int = Field(0, description="Absent days count")
    leave_days: int = Field(0, description="Leave days count")
    work_from_home_days: int = Field(0, description="Work from home days")
    total_hours: Decimal = Field(0, description="Total work hours")
    overtime_hours: Decimal = Field(0, description="Overtime hours")
    late_count: int = Field(0, description="Late arrivals count")
    early_leave_count: int = Field(0, description="Early departures count")


class AttendanceSummaryResponse(AttendanceSummaryCreate):
    """Schema for attendance summary response."""
    id: UUID
    total_working_days: int = Field(22, description="Total working days in month")
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


# ──────────────────────────────────────────────────────────────
# Punch Record Schemas
# ──────────────────────────────────────────────────────────────
class PunchRecordCreate(BaseModel):
    """Schema for recording a punch."""
    employee_id: UUID = Field(..., description="Employee ID")
    punch_time: datetime = Field(..., description="Time of punch")
    punch_type: str = Field(
        ..., description="punch_in or punch_out"
    )
    location: Optional[str] = Field(None, description="Location of punch")


class PunchRecordResponse(PunchRecordCreate):
    """Schema for punch record response."""
    id: UUID
    created_at: datetime

    class Config:
        from_attributes = True


# ──────────────────────────────────────────────────────────────
# Attendance Calculation Input
# ──────────────────────────────────────────────────────────────
class AttendanceCalculationInput(BaseModel):
    """Input for calculating attendance metrics."""
    employee_id: UUID
    start_date: date
    end_date: date
    include_overtime: bool = Field(True, description="Include overtime calculation")
    include_late_early: bool = Field(
        True, description="Include late/early count"
    )