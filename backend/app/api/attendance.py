from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.attendance import (
    AttendanceRecordCreate,
    AttendanceRecordResponse,
    LeaveRequestCreate,
    LeaveRequestResponse,
    LeaveTypeResponse,
    AttendanceSummaryCreate,
    AttendanceSummaryResponse,
    PunchRecordCreate,
    PunchRecordResponse,
    AttendanceCalculationInput,
)
from app.models.attendance import (
    AttendanceRecord,
    LeaveRecord,
    AttendanceSummary,
)
from app.models.user import User
from app.core.security import get_current_active_user
from sqlalchemy.orm import selectinload


router = APIRouter(prefix="/attendance", tags=["attendance"])


# ──────────────────────────────────────────────────────────────
# Attendance Record Endpoints
# ──────────────────────────────────────────────────────────────
@router.post("/record", response_model=AttendanceRecordResponse, status_code=status.HTTP_201_CREATED)
def create_attendance_record(
    attendance: AttendanceRecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Create attendance record with punch times."""
    # Calculate work hours (simple example: hours between punch_in and punch_out)
    work_hours = Decimal("0")
    overtime_hours = Decimal("0")
    
    if attendance.punch_in and attendance.punch_out:
        # Calculate difference in hours
        punch_in_minutes = attendance.punch_in.hour * 60 + attendance.punch_in.minute
        punch_out_minutes = attendance.punch_out.hour * 60 + attendance.punch_out.minute
        diff_minutes = punch_out_minutes - punch_in_minutes - attendance.break_duration_minutes
        
        if diff_minutes > 0:
            work_hours = Decimal(diff_minutes) / Decimal(60)
        
        # Overtime is anything over 8 hours
        if work_hours > Decimal("8"):
            overtime_hours = work_hours - Decimal("8")
            work_hours = Decimal("8")
    
    # Determine status
    status_val = attendance.status
    if not status_val:
        if attendance.punch_in and attendance.punch_out:
            status_val = "present"
        elif attendance.punch_in is None:
            status_val = "absent"
    
    new_record = AttendanceRecord(
        employee_id=attendance.employee_id,
        date=attendance.date,
        punch_in=attendance.punch_in,
        punch_out=attendance.punch_out,
        break_duration_minutes=attendance.break_duration_minutes,
        work_hours=work_hours,
        overtime_hours=overtime_hours,
        status=status_val,
        notes=attendance.notes,
    )
    
    db.add(new_record)
    db.commit()
    db.refresh(new_record)
    
    return {
        "id": new_record.id,
        "employee_id": new_record.employee_id,
        "date": new_record.date,
        "punch_in": str(new_record.punch_in) if new_record.punch_in else None,
        "punch_out": str(new_record.punch_out) if new_record.punch_out else None,
        "break_duration_minutes": new_record.break_duration_minutes,
        "work_hours": float(new_record.work_hours) if new_record.work_hours else 0,
        "overtime_hours": float(new_record.overtime_hours) if new_record.overtime_hours else 0,
        "status": new_record.status,
        "notes": new_record.notes,
        "created_at": new_record.created_at,
    }


# ──────────────────────────────────────────────────────────────
# Leave Request Endpoints
# ──────────────────────────────────────────────────────────────
@router.post("/leave-request", response_model=LeaveRequestResponse, status_code=status.HTTP_201_CREATED)
def create_leave_request(
    leave: LeaveRequestCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Create a leave request."""
    # Check employee exists
    employee = db.query(User).filter(User.id == leave.employee_id).first()
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found",
        )
    
    # Calculate total days
    delta = leave.end_date - leave.start_date
    total_days = Decimal(delta.days + 1)  # Include both start and end date
    
    new_leave = LeaveRecord(
        employee_id=leave.employee_id,
        leave_type=leave.leave_type,
        start_date=leave.start_date,
        end_date=leave.end_date,
        total_days=total_days,
        reason=leave.reason,
    )
    
    db.add(new_leave)
    db.commit()
    db.refresh(new_leave)
    
    return {
        "id": new_leave.id,
        "employee_id": new_leave.employee_id,
        "leave_type": new_leave.leave_type,
        "start_date": new_leave.start_date,
        "end_date": new_leave.end_date,
        "total_days": float(new_leave.total_days) if new_leave.total_days else 0,
        "status": new_leave.status,
        "reason": new_leave.reason,
        "approved_by": str(new_leave.approved_by) if new_leave.approved_by else None,
        "approved_at": str(new_leave.approved_at) if new_leave.approved_at else None,
        "created_at": new_leave.created_at,
    }


# ──────────────────────────────────────────────────────────────
# Get Employee Attendance Records
# ──────────────────────────────────────────────────────────────
@router.get("/employee/{employee_id}", response_model=dict)
def get_employee_attendance(
    employee_id: UUID,
    start_date: date,
    end_date: date,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get attendance records for an employee within a date range."""
    # Check employee exists
    employee = db.query(User).filter(User.id == employee_id).first()
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found",
        )
    
    records = (
        db.query(AttendanceRecord)
        .filter(
            AttendanceRecord.employee_id == employee_id,
            AttendanceRecord.date >= start_date,
            AttendanceRecord.date <= end_date,
        )
        .order_by(AttendanceRecord.date.desc())
        .all()
    )
    
    # Calculate summary
    total_days = (end_date - start_date).days + 1
    present_count = sum(1 for r in records if r.status == "present")
    absent_count = sum(1 for r in records if r.status == "absent")
    half_day_count = sum(1 for r in records if r.status == "half_day")
    wfh_count = sum(1 for r in records if r.status == "work_from_home")
    leave_count = sum(
        1 for r in records if r.status in ["half_day", "present"] is False
    )  # Simplified
    
    # Calculate total work hours
    total_hours = Decimal("0")
    total_overtime = Decimal("0")
    for r in records:
        total_hours += r.work_hours or Decimal("0")
        total_overtime += r.overtime_hours or Decimal("0")
    
    return {
        "employee_id": employee_id,
        "date_range": {"start": start_date, "end": end_date},
        "total_days_in_range": total_days,
        "records_count": len(records),
        "present_days": present_count,
        "absent_days": absent_count,
        "half_day_count": half_day_count,
        "work_from_home_days": wfh_count,
        "leave_days": leave_count,
        "total_work_hours": float(total_hours) if total_hours else 0,
        "overtime_hours": float(total_overtime) if total_overtime else 0,
        "attendance_records": [
            {
                "id": str(r.id),
                "date": r.date.isoformat(),
                "punch_in": str(r.punch_in) if r.punch_in else None,
                "punch_out": str(r.punch_out) if r.punch_out else None,
                "work_hours": float(r.work_hours) if r.work_hours else 0,
                "overtime_hours": float(r.overtime_hours) if r.overtime_hours else 0,
                "status": r.status,
            }
            for r in records
        ],
    }


# ──────────────────────────────────────────────────────────────
# Attendance Summary Endpoint
# ──────────────────────────────────────────────────────────────
@router.get("/summary/{employee_id}/{year}/{month}", response_model=AttendanceSummaryResponse)
def get_attendance_summary(
    employee_id: UUID,
    year: int,
    month: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get attendance summary for an employee for a specific month."""
    # Check employee exists
    employee = db.query(User).filter(User.id == employee_id).first()
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found",
        )
    
    # Get attendance records for the month
    month_start = date(year, month, 1)
    if month == 12:
        month_end = date(year + 1, 1, 1) - date(1, 1, 1)  # Last day of December
    else:
        month_end = date(year, month + 1, 1) - date(1, 1, 1)  # Last day of month
    
    records = (
        db.query(AttendanceRecord)
        .filter(
            AttendanceRecord.employee_id == employee_id,
            AttendanceRecord.date >= month_start,
            AttendanceRecord.date <= month_end,
        )
        .all()
    )
    
    # Calculate summary
    present_days = sum(1 for r in records if r.status == "present")
    half_day_count = sum(1 for r in records if r.status == "half_day")
    absent_days = sum(1 for r in records if r.status == "absent")
    wfh_days = sum(1 for r in records if r.status == "work_from_home")
    
    # Count leave days from leave_records
    from app.models.leave_records import LeaveRecord as LeaveRecordModel
    leave_records = (
        db.query(LeaveRecordModel)
        .filter(
            LeaveRecordModel.employee_id == employee_id,
            LeaveRecordModel.start_date <= month_end,
            LeaveRecordModel.end_date >= month_start,
        )
        .all()
    )
    leave_days = 0
    for lr in leave_records:
        # Calculate overlapping days
        overlap_start = max(month_start, lr.start_date)
        overlap_end = min(month_end, lr.end_date)
        if overlap_start <= overlap_end:
            delta = overlap_end - overlap_start
            leave_days += (delta.days + 1)  # Include both dates
    
    # Calculate total working days (simple: 22 per month typically)
    total_working_days = 22
    
    # Calculate work hours from records
    total_hours = Decimal("0")
    overtime_hours = Decimal("0")
    for r in records:
        total_hours += r.work_hours or Decimal("0")
        overtime_hours += r.overtime_hours or Decimal("0")
    
    # Count late and early leaves (simplified)
    late_count = sum(1 for r in records if r.status == "present" and ...)  # Would need punch time analysis
    early_leave_count = 0
    
    summary = AttendanceSummary(
        id=UUID("00000000-0000-0000-0000-000000000000"),  # Will be set by DB
        employee_id=employee_id,
        year=year,
        month=month,
        total_working_days=total_working_days,
        present_days=present_days,
        half_day_count=half_day_count,
        absent_days=absent_days,
        leave_days=leave_days,
        work_from_home_days=wfh_days,
        total_hours=total_hours,
        overtime_hours=overtime_hours,
        late_count=late_count,
        early_leave_count=early_leave_count,
    )
    
    # Convert to response format
    return {
        "id": str(summary.id),
        "employee_id": summary.employee_id,
        "year": summary.year,
        "month": summary.month,
        "total_working_days": summary.total_working_days,
        "present_days": summary.present_days,
        "half_day_count": summary.half_day_count,
        "absent_days": summary.absent_days,
        "leave_days": summary.leave_days,
        "work_from_home_days": summary.work_from_home_days,
        "total_hours": float(summary.total_hours) if summary.total_hours else 0,
        "overtime_hours": float(summary.overtime_hours) if summary.overtime_hours else 0,
        "late_count": summary.late_count,
        "early_leave_count": summary.early_leave_count,
    }


# ──────────────────────────────────────────────────────────────
# Punch Endpoint
# ──────────────────────────────────────────────────────────────
@router.post("/punch", response_model=PunchRecordResponse, status_code=status.HTTP_201_CREATED)
def record_punch(
    punch: PunchRecordCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Record a punch (in or out) for an employee."""
    # Check employee exists
    employee = db.query(User).filter(User.id == punch.employee_id).first()
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found",
        )
    
    # Check if there's already a record for today
    from sqlalchemy import func as sa_func
    today = datetime.now().date()
    existing_record = (
        db.query(AttendanceRecord)
        .filter(
            AttendanceRecord.employee_id == punch.employee_id,
            AttendanceRecord.date == today,
        )
        .first()
    )
    
    if existing_record:
        # Update existing record
        if punch.punch_type == "punch_in":
            existing_record.punch_in = punch.punch_time.time()
        elif punch.punch_type == "punch_out":
            existing_record.punch_out = punch.punch_time.time()
    else:
        # Create new record
        new_record = AttendanceRecord(
            employee_id=punch.employee_id,
            date=today,
        )
        if punch.punch_type == "punch_in":
            new_record.punch_in = punch.punch_time.time()
        elif punch.punch_type == "punch_out":
            new_record.punch_out = punch.punch_time.time()
        
        db.add(new_record)
    
    db.commit()
    db.refresh(existing_record if existing_record else new_record)
    
    # Calculate work hours if both punch_in and punch_out exist
    record = existing_record if existing_record else new_record
    work_hours = Decimal("0")
    overtime_hours = Decimal("0")
    
    if record.punch_in and record.punch_out:
        punch_in_minutes = record.punch_in.hour * 60 + record.punch_in.minute
        punch_out_minutes = record.punch_out.hour * 60 + record.punch_out.minute
        break_duration = 0  # Default, could be configured
        diff_minutes = punch_out_minutes - punch_in_minutes - break_duration
        
        if diff_minutes > 0:
            work_hours = Decimal(diff_minutes) / Decimal(60)
        
        if work_hours > Decimal("8"):
            overtime_hours = work_hours - Decimal("8")
            work_hours = Decimal("8")
    
    return {
        "id": record.id,
        "employee_id": record.employee_id,
        "punch_time": punch.punch_time.isoformat(),
        "punch_type": punch.punch_type,
        "work_hours": float(work_hours) if work_hours else 0,
        "overtime_hours": float(overtime_hours) if overtime_hours else 0,
    }


# ──────────────────────────────────────────────────────────────
# Attendance Calculation Endpoint
# ──────────────────────────────────────────────────────────────
@router.post("/calculate", response_model=dict)
def calculate_attendance(
    calculation_input: AttendanceCalculationInput,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Calculate attendance metrics for an employee within a date range."""
    # Get records for the date range
    records = (
        db.query(AttendanceRecord)
        .filter(
            AttendanceRecord.employee_id == calculation_input.employee_id,
            AttendanceRecord.date >= calculation_input.start_date,
            AttendanceRecord.date <= calculation_input.end_date,
        )
        .all()
    )
    
    # Calculate metrics
    total_days = (calculation_input.end_date - calculation_input.start_date).days + 1
    present_count = sum(1 for r in records if r.status == "present")
    absent_count = sum(1 for r in records if r.status == "absent")
    half_day_count = sum(1 for r in records if r.status == "half_day")
    wfh_count = sum(1 for r in records if r.status == "work_from_home")
    
    total_hours = Decimal("0")
    total_overtime = Decimal("0")
    late_count = 0
    early_leave_count = 0
    
    for r in records:
        total_hours += r.work_hours or Decimal("0")
        total_overtime += r.overtime_hours or Decimal("0")
        # Simplified late/early count - would need punch time analysis
        if r.status == "present" and r.punch_in:
            # If punch_in is after 9 AM, count as late
            if r.punch_in.hour > 9 or (r.punch_in.hour == 9 and r.punch_in.minute > 0):
                late_count += 1
        if r.status == "present" and r.punch_out:
            # If punch_out is before 5 PM, count as early leave
            if r.punch_out.hour < 17 or (r.punch_out.hour == 17 and r.punch_out.minute < 30):
                early_leave_count += 1
    
    return {
        "employee_id": calculation_input.employee_id,
        "date_range": {
            "start": calculation_input.start_date.isoformat(),
            "end": calculation_input.end_date.isoformat(),
        },
        "total_days_in_range": total_days,
        "records_analyzed": len(records),
        "present_days": present_count,
        "absent_days": absent_count,
        "half_day_count": half_day_count,
        "work_from_home_days": wfh_count,
        "total_work_hours": float(total_hours) if total_hours else 0,
        "overtime_hours": float(total_overtime) if total_overtime else 0,
        "late_arrivals": late_count,
        "early_departures": early_leave_count,
        "attendance_rate": round((present_count / total_days * 100), 2) if total_days > 0 else 0,
    }