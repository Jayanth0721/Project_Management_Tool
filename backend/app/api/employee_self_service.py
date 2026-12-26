from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func as sa_func

from app.db.session import get_db
from app.schemas.employee_self_service import (
    EmployeeProfileCreate,
    EmployeeProfileResponse,
    PayslipSummary,
    PayslipDownloadUrl,
    TaxDeclarationEmployeeCreate,
    TaxDeclarationEmployeeResponse,
    LeaveBalanceResponse,
    EmployeeSelfUpdate,
    TaxDeclarationSubmit,
    PayslipCalculationInput,
)
from app.models.employee_self_service import (
    EmployeeProfile,
    Payslip,
    TaxDeclarationEmployee,
    EmployeeLeaveBalance,
)
from app.models.user import User
from app.models.payroll import PayrollRun, EmployeeSalaryStructure
from app.core.security import get_current_active_user


router = APIRouter(prefix="/employee-self", tags=["employee-self"])


# ──────────────────────────────────────────────────────────────
# Employee Profile Endpoints
# ──────────────────────────────────────────────────────────────
@router.get("/profile", response_model=EmployeeProfileResponse)
def get_employee_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get employee profile for ESS."""
    profile = (
        db.query(EmployeeProfile)
        .filter(EmployeeProfile.user_id == current_user.id)
        .first()
    )
    if not profile:
        # Return basic info from user model
        return {
            "id": current_user.id,
            "employee_id": current_user.email.split("@")[0] if current_user.email else "",
            "department": None,
            "designation": None,
            "date_of_joining": None,
            "date_of_birth": None,
            "blood_group": None,
            "marital_status": None,
            "nationality": None,
            "permanent_address": None,
            "current_address": None,
            "phone_number": None,
            "emergency_contact_name": None,
            "emergency_contact_phone": None,
            "created_at": current_user.created_at,
            "updated_at": current_user.updated_at,
        }
    
    return {
        "id": profile.id,
        "employee_id": profile.employee_id,
        "department": profile.department,
        "designation": profile.designation,
        "date_of_joining": profile.date_of_joining,
        "date_of_birth": profile.date_of_birth,
        "blood_group": profile.blood_group,
        "marital_status": profile.marital_status,
        "nationality": profile.nationality,
        "permanent_address": profile.permanent_address,
        "current_address": profile.current_address,
        "phone_number": profile.phone_number,
        "emergency_contact_name": profile.emergency_contact_name,
        "emergency_contact_phone": profile.emergency_contact_phone,
        "profile_picture": profile.profile_picture,
        "created_at": profile.created_at,
        "updated_at": profile.updated_at,
    }


@router.put("/profile", response_model=EmployeeProfileResponse)
def update_employee_profile(
    profile_data: EmployeeSelfUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Update employee profile."""
    profile = (
        db.query(EmployeeProfile)
        .filter(EmployeeProfile.user_id == current_user.id)
        .first()
    )
    
    if not profile:
        # Create new profile
        profile = EmployeeProfile(
            user_id=current_user.id,
            employee_id=current_user.email.split("@")[0] if current_user.email else "",
        )
        db.add(profile)
    
    # Update fields
    if profile_data.department is not None:
        profile.department = profile_data.department
    if profile_data.designation is not None:
        profile.designation = profile_data.designation
    if profile_data.phone_number is not None:
        profile.phone_number = profile_data.phone_number
    if profile_data.emergency_contact_name is not None:
        profile.emergency_contact_name = profile_data.emergency_contact_name
    if profile_data.emergency_contact_phone is not None:
        profile.emergency_contact_phone = profile_data.emergency_contact_phone
    
    profile.updated_at = datetime.now()
    db.commit()
    db.refresh(profile)
    
    return {
        "id": profile.id,
        "employee_id": profile.employee_id,
        "department": profile.department,
        "designation": profile.designation,
        "date_of_joining": profile.date_of_joining,
        "date_of_birth": profile.date_of_birth,
        "blood_group": profile.blood_group,
        "marital_status": profile.marital_status,
        "nationality": profile.nationality,
        "permanent_address": profile.permanent_address,
        "current_address": profile.current_address,
        "phone_number": profile.phone_number,
        "emergency_contact_name": profile.emergency_contact_name,
        "emergency_contact_phone": profile.emergency_contact_phone,
        "created_at": profile.created_at,
        "updated_at": profile.updated_at,
    }


# ──────────────────────────────────────────────────────────────
# Payslip Endpoints
# ──────────────────────────────────────────────────────────────
@router.get("/payslips", response_model=List[PayslipSummary])
def get_employee_payslips(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get employee payslips list."""
    payslips = (
        db.query(Payslip)
        .filter(Payslip.employee_id == current_user.id)
        .order_by(Payslip.period_start.desc())
        .all()
    )
    
    return [
        {
            "id": str(p.id),
            "payroll_run_id": str(p.payroll_run_id),
            "financial_year": p.financial_year,
            "period_start": p.period_start,
            "period_end": p.period_end,
            "gross_pay": float(p.gross_pay) if p.gross_pay else 0,
            "net_pay": float(p.net_pay) if p.net_pay else 0,
            "status": p.status,
            "created_at": p.created_at,
        }
        for p in payslips
    ]


@router.get("/payslips/{payslip_id}", response_model=dict)
def get_payslip_detail(
    payslip_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get specific payslip detail."""
    payslip = (
        db.query(Payslip)
        .filter(Payslip.id == payslip_id, Payslip.employee_id == current_user.id)
        .first()
    )
    
    if not payslip:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payslip not found",
        )
    
    # Calculate tax and deductions
    gross = payslip.gross_pay
    deductions = Decimal("0")
    
    # Get salary structure for component breakdown
    salary_structure = (
        db.query(EmployeeSalaryStructure)
        .filter(EmployeeSalaryStructure.employee_id == current_user.id)
        .first()
    )
    
    if salary_structure:
        basic = salary_structure.basic_salary
        hra = salary_structure.hra
        conveyance = salary_structure.conveyance
        special = salary_structure.special_allowance
        deductions = basic + hra + conveyance + special  # Simplified
    
    net = gross - deductions
    
    return {
        "id": str(payslip.id),
        "financial_year": payslip.financial_year,
        "period_start": payslip.period_start,
        "period_end": payslip.period_end,
        "gross_pay": float(gross) if gross else 0,
        "deductions": float(deductions) if deductions else 0,
        "net_pay": float(net) if net else 0,
        "tax_deducted": float(payslip.gross_pay - net) if payslip.gross_pay and net else 0,
        "status": payslip.status,
        "pdf_path": payslip.pdf_path,
        "created_at": payslip.created_at,
        "downloaded_at": payslip.downloaded_at,
    }


# ──────────────────────────────────────────────────────────────
# Tax Declaration Endpoints
# ──────────────────────────────────────────────────────────────
@router.get("/tax-declarations", response_model=List[TaxDeclarationEmployeeResponse])
def get_employee_tax_declarations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get employee tax declarations."""
    declarations = (
        db.query(TaxDeclarationEmployee)
        .filter(TaxDeclarationEmployee.employee_id == current_user.id)
        .order_by(TaxDeclarationEmployee.financial_year.desc())
        .all()
    )
    
    return [
        {
            "id": str(d.id),
            "employee_id": str(d.employee_id),
            "financial_year": d.financial_year,
            "section_80c": float(d.section_80c) if d.section_80c else 0,
            "section_80d": float(d.section_80d) if d.section_80d else 0,
            "section_80ttb": float(d.section_80ttb) if d.section_80ttb else 0,
            "home_loan_interest": float(d.home_loan_interest) if d.home_loan_interest else 0,
            "other_deductions": float(d.other_deductions) if d.other_deductions else 0,
            "total_taxable_income": float(d.total_taxable_income) if d.total_taxable_income else 0,
            "total_tax_deducted": float(d.total_tax_deducted) if d.total_tax_deducted else 0,
            "status": d.status,
            "submitted_at": str(d.submitted_at) if d.submitted_at else None,
            "filed_at": str(d.filed_at) if d.filed_at else None,
            "created_at": d.created_at,
        }
        for d in declarations
    ]


@router.post("/tax-declaration", response_model=TaxDeclarationEmployeeResponse, status_code=status.HTTP_201_CREATED)
def create_tax_declaration(
    tax_data: TaxDeclarationSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Create or update employee tax declaration."""
    # Check declaration exists for this financial year
    existing = (
        db.query(TaxDeclarationEmployee)
        .filter(
            TaxDeclarationEmployee.employee_id == current_user.id,
            TaxDeclarationEmployee.financial_year == tax_data.financial_year,
        )
        .first()
    )
    
    if existing:
        # Update existing
        existing.section_80c = tax_data.section_80c
        existing.section_80d = tax_data.section_80d
        existing.section_80ttb = tax_data.section_80ttb if tax_data.section_80ttb else existing.section_80ttb
        existing.home_loan_interest = tax_data.home_loan_interest
        existing.other_deductions = tax_data.other_deductions
        
        # Compute taxable income and TDS (stub calculation)
        gross_estimate = Decimal("500000")  # Placeholder - would come from salary structure
        taxable_income = gross_estimate - tax_data.section_80c - tax_data.section_80d - tax_data.home_loan_interest - tax_data.other_deductions
        
        # Simple TDS calculation (placeholder rates)
        if taxable_income > Decimal("250000"):
            taxable_income_after_30k = taxable_income - Decimal("250000")
            tds = (taxable_income_after_30k * Decimal("0.3")) / Decimal("12")  # Monthly estimate
        else:
            tds = Decimal("0")
        
        existing.total_taxable_income = taxable_income
        existing.total_tax_deducted = tds
        existing.status = "submitted" if tax_data.submit else "draft"
        existing.submitted_at = datetime.now() if tax_data.submit else None
        db.commit()
        db.refresh(existing)
    else:
        # Create new
        new_declaration = TaxDeclarationEmployee(
            employee_id=current_user.id,
            financial_year=tax_data.financial_year,
            section_80c=tax_data.section_80c,
            section_80d=tax_data.section_80d,
            section_80ttb=tax_data.section_80ttb if tax_data.section_80ttb else Decimal("0"),
            home_loan_interest=tax_data.home_loan_interest,
            other_deductions=tax_data.other_deductions,
            total_taxable_income=Decimal("0"),  # Will be computed
            total_tax_deducted=Decimal("0"),  # Will be computed
            status="draft" if not tax_data.submit else "submitted",
            submitted_at=datetime.now() if tax_data.submit else None,
        )
        db.add(new_declaration)
        db.commit()
        db.refresh(new_declaration)
    
    return {
        "id": str(existing.id if existing else new_declaration.id),
        "employee_id": str(existing.employee_id if existing else new_declaration.employee_id),
        "financial_year": existing.financial_year if existing else tax_data.financial_year,
        "section_80c": float(existing.section_80c) if existing else float(tax_data.section_80c),
        "section_80d": float(existing.section_80d) if existing else float(tax_data.section_80d),
        "section_80ttb": float(existing.section_80ttb) if existing else float(tax_data.section_80ttb or 0),
        "home_loan_interest": float(existing.home_loan_interest) if existing else float(tax_data.home_loan_interest),
        "other_deductions": float(existing.other_deductions) if existing else float(tax_data.other_deductions),
        "total_taxable_income": float(existing.total_taxable_income) if existing else 0,
        "total_tax_deducted": float(existing.total_tax_deducted) if existing else 0,
        "status": existing.status if existing else "draft",
        "submitted_at": str(existing.submitted_at) if existing and existing.submitted_at else (str(tax_data.submit) if tax_data.submit else None),
        "filed_at": str(existing.filed_at) if existing and existing.filed_at else None,
        "created_at": existing.created_at if existing else new_declaration.created_at,
    }


# ──────────────────────────────────────────────────────────────
# Leave Balance Endpoints
# ──────────────────────────────────────────────────────────────
@router.get("/leave-balances", response_model=List[LeaveBalanceResponse])
def get_leave_balances(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get employee leave balances."""
    balances = (
        db.query(EmployeeLeaveBalance)
        .filter(EmployeeLeaveBalance.employee_id == current_user.id)
        .all()
    )
    
    result = []
    for balance in balances:
        result.append(
            {
                "leave_type": balance.leave_type,
                "carry_forward_balance": float(balance.carry_forward_balance)
                if balance.carry_forward_balance
                else 0,
                "annual_allocated": float(balance.annual_allocated)
                if balance.annual_allocated
                else 0,
                "used_year_to_date": float(balance.used_year_to_date)
                if balance.used_year_to_date
                else 0,
                "remaining_balance": float(balance.remaining_balance)
                if balance.remaining_balance
                else 0,
            }
        )
    
    return result


# ──────────────────────────────────────────────────────────────
# Leave Request Endpoint
# ──────────────────────────────────────────────────────────────
@router.post("/leave-request", status_code=status.HTTP_201_CREATED)
def submit_leave_request(
    leave_data: dict,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Submit a leave request."""
    # Extract leave data
    leave_type = leave_data.get("leave_type")
    start_date = leave_data.get("start_date")
    end_date = leave_data.get("end_date")
    reason = leave_data.get("reason", "")
    
    if not leave_type or not start_date or not end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="leave_type, start_date, and end_date are required",
        )
    
    # Calculate total days
    delta = (end_date - start_date).days + 1  # Include both start and end
    
    # Check if already has a leave request in this period
    from app.models.leave_records import LeaveRecord as LeaveRecordModel
    existing_leave = (
        db.query(LeaveRecordModel)
        .filter(
            LeaveRecordModel.employee_id == current_user.id,
            sa_func.(
                sa_func.or_(
                    sa_func.and_(
                        LeaveRecordModel.start_date <= start_date,
                        LeaveRecordModel.end_date >= start_date,
                    ),
                    sa_func.and_(
                        LeaveRecordModel.start_date <= end_date,
                        LeaveRecordModel.end_date >= end_date,
                    ),
                )
            ),
        )
        .first()
    )
    
    if existing_leave:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A leave request already exists for this period",
        )
    
    # Create new leave request
    new_leave = LeaveRecordModel(
        employee_id=current_user.id,
        leave_type=leave_type,
        start_date=start_date,
        end_date=end_date,
        total_days=delta,
        reason=reason,
        status="pending",
    )
    
    db.add(new_leave)
    db.commit()
    db.refresh(new_leave)
    
    return {
        "id": str(new_leave.id),
        "employee_id": str(new_leave.employee_id),
        "leave_type": new_leave.leave_type,
        "start_date": new_leave.start_date.isoformat(),
        "end_date": new_leave.end_date.isoformat(),
        "total_days": float(new_leave.total_days) if new_leave.total_days else 0,
        "status": new_leave.status,
        "reason": new_leave.reason,
        "created_at": new_leave.created_at,
    }


# ──────────────────────────────────────────────────────────────
# Attendance Endpoint (ESS)
# ──────────────────────────────────────────────────────────────
@router.get("/attendance/summary", response_model=dict)
def get_ess_attendance_summary(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    start_date: date = None,
    end_date: date = None,
):
    """Get ESS attendance summary for employee."""
    # Default to last 30 days if not specified
    if not start_date:
        from datetime import timedelta
        end_date = date.today()
        start_date = end_date - timedelta(days=30)
    
    # Check employee exists
    employee = db.query(User).filter(User.id == current_user.id).first()
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found",
        )
    
    # Get attendance records
    records = (
        db.query(AttendanceRecord)
        .filter(
            AttendanceRecord.employee_id == current_user.id,
            AttendanceRecord.date >= start_date,
            AttendanceRecord.date <= end_date,
        )
        .all()
    )
    
    # Calculate summary
    total_days = (end_date - start_date).days + 1
    present_count = sum(1 for r in records if r.status == "present")
    absent_count = sum(1 for r in records if r.status == "absent")
    half_day_count = sum(1 for r in records if r.status == "half_day")
    wfh_count = sum(1 for r in records if r.status == "work_from_home")
    
    total_hours = Decimal("0")
    for r in records:
        total_hours += r.work_hours or Decimal("0")
    
    return {
        "date_range": {"start": start_date, "end": end_date},
        "total_days_in_range": total_days,
        "records_analyzed": len(records),
        "present_days": present_count,
        "absent_days": absent_count,
        "half_day_count": half_day_count,
        "work_from_home_days": wfh_count,
        "attendance_rate": round((present_count / total_days * 100), 2) if total_days > 0 else 0,
        "total_work_hours": float(total_hours) if total_hours else 0,
    }


# ──────────────────────────────────────────────────────────────
# Profile Update Endpoint
# ──────────────────────────────────────────────────────────────
@router.put("/update-profile", response_model=EmployeeProfileResponse)
def update_profile_ess(
    profile_data: EmployeeSelfUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Update employee profile via ESS."""
    return update_employee_profile(profile_data, db, current_user)


# ──────────────────────────────────────────────────────────────
# Tax Declaration Submit Endpoint
# ──────────────────────────────────────────────────────────────
@router.post("/submit-tax-declaration", response_model=TaxDeclarationEmployeeResponse)
def submit_tax_declaration_ess(
    tax_data: TaxDeclarationSubmit,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Submit employee tax declaration."""
    return create_tax_declaration(tax_data, db, current_user)