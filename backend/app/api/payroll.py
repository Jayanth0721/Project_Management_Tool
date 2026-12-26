from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.payroll import (
    EmployeeSalaryStructureCreate,
    EmployeeSalaryStructureResponse,
    PayItemCreate,
    PayItemResponse,
    PayrollRunCreate,
    PayrollRunResponse,
    PayrollRunListResponse,
    TaxDeclarationCreate,
    TaxDeclarationResponse,
    TaxDeclarationListResponse,
    PayrollCalculationInput,
)
from app.models.payroll import (
    EmployeeSalaryStructure,
    PayItem,
    PayrollRun,
    TaxDeclaration,
)
from app.models.user import User
from app.core.security import get_current_active_user

router = APIRouter(prefix="/payroll", tags=["payroll"])


# ──────────────────────────────────────────────────────────────
# Employee Salary Structure Endpoints
# ──────────────────────────────────────────────────────────────
@router.post(
    "/employee/{employee_id}/salary",
    response_model=EmployeeSalaryStructureResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_employee_salary_structure(
    employee_id: UUID,
    salary_data: EmployeeSalaryStructureCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Create or update employee salary structure."""
    # Check employee exists
    employee = db.query(User).filter(User.id == employee_id).first()
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found",
        )

    # Check if salary structure already exists
    existing = (
        db.query(EmployeeSalaryStructure)
        .filter(EmployeeSalaryStructure.employee_id == employee_id)
        .first()
    )

    if existing:
        # Update existing
        existing.basic_salary = salary_data.basic_salary
        existing.hra = salary_data.hra
        existing.conveyance = salary_data.conveyance
        existing.special_allowance = salary_data.special_allowance
        existing.tax_declaration_investments = salary_data.tax_declaration_investments
        existing.updated_at = datetime.now()
        db.add(existing)
    else:
        # Create new
        new_structure = EmployeeSalaryStructure(
            employee_id=employee_id,
            basic_salary=salary_data.basic_salary,
            hra=salary_data.hra,
            conveyance=salary_data.conveyance,
            special_allowance=salary_data.special_allowance,
            tax_declaration_investments=salary_data.tax_declaration_investments,
        )
        db.add(new_structure)

    db.commit()
    db.refresh(existing if existing else new_structure)
    return existing if new_structure is None else new_structure


@router.get(
    "/employee/{employee_id}/salary",
    response_model=EmployeeSalaryStructureResponse,
)
def get_employee_salary_structure(
    employee_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get employee salary structure."""
    salary_structure = (
        db.query(EmployeeSalaryStructure)
        .filter(EmployeeSalaryStructure.employee_id == employee_id)
        .first()
    )
    if not salary_structure:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Salary structure not found for this employee",
        )
    return salary_structure


# ──────────────────────────────────────────────────────────────
# Payroll Run Endpoints
# ──────────────────────────────────────────────────────────────
@router.post("/run", response_model=PayrollRunResponse, status_code=status.HTTP_201_CREATED)
def create_payroll_run(
    payroll_data: PayrollRunCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):"""Create a new payroll run for a processing period."""
    new_run = PayrollRun(
        period_start=payroll_data.period_start,
        period_end=payroll_data.period_end,
        status=payroll_data.status,
    )
    db.add(new_run)
    db.commit()
    db.refresh(new_run)
    return new_run


@router.get("/runs", response_model=PayrollRunListResponse)
def list_payroll_runs(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """List all payroll runs."""
    runs = db.query(PayrollRun).order_by(PayrollRun.id.desc()).all()
    return {"runs": runs, "total": len(runs)}


@router.get("/run/{run_id}", response_model=PayrollRunResponse)
def get_payroll_run(
    run_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get a specific payroll run by ID."""
    run = db.query(PayrollRun).filter(PayrollRun.id == run_id).first()
    if not run:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Payroll run not found",
        )
    # Load items
    from sqlalchemy.orm import selectinload
    run_items = (
        db.query(PayItem)
        .filter(PayItem.payroll_run_id == run_id)
        .all()
    )
    run_dict = {
        "id": run.id,
        "period_start": run.period_start,
        "period_end": run.period_end,
        "status": run.status,
        "total_earnings": run.total_earnings,
        "total_deductions": run.total_deductions,
        "total_net_pay": run.total_net_pay,
        "processed_by": run.processed_by,
        "processed_at": run.processed_at,
        "items": [{"id": item.id, "name": item.name, "amount": item.amount} for item in run_items],
    }
    return run_dict


# ──────────────────────────────────────────────────────────────
# Pay Item Endpoints
# ──────────────────────────────────────────────────────────────
@router.post("/item", response_model=PayItemResponse, status_code=status.HTTP_201_CREATED)
def add_pay_item(
    pay_item: PayItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Add a pay item to the system."""
    new_item = PayItem(
        item_type=pay_item.item_type,
        name=pay_item.name,
        amount=pay_item.amount,
        description=pay_item.description,
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)
    return new_item


# ──────────────────────────────────────────────────────────────
# Tax Declaration Endpoints
# ──────────────────────────────────────────────────────────────
@router.post("/tax-declaration", response_model=TaxDeclarationResponse, status_code=status.HTTP_201_CREATED)
def create_tax_declaration(
    tax_data: TaxDeclarationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):"""Create or update employee tax declaration."""
    # Check employee exists (current_user for now, or could be specified)
    employee = db.query(User).filter(User.id == current_user.id).first()
    if not employee:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Employee not found",
        )

    # Check if declaration already exists for this financial year
    existing = (
        db.query(TaxDeclaration)
        .filter(
            TaxDeclaration.employee_id == current_user.id,
            TaxDeclaration.financial_year == tax_data.financial_year,
        )
        .first()
    )

    if existing:
        # Update existing
        existing.section_80c = tax_data.section_80c
        existing.section_80d = tax_data.section_80d
        existing.section_80ttb = tax_data.section_80ttb
        existing.home_loan_interest = tax_data.home_loan_interest
        existing.other_deductions = tax_data.other_deductions
        existing.updated_at = datetime.now()
        db.add(existing)
    else:
        # Create new
        new_declaration = TaxDeclaration(
            employee_id=current_user.id,
            financial_year=tax_data.financial_year,
            section_80c=tax_data.section_80c,
            section_80d=tax_data.section_80d,
            section_80ttb=tax_data.section_80ttb,
            home_loan_interest=tax_data.home_loan_interest,
            other_deductions=tax_data.other_deductions,
        )
        db.add(new_declaration)

    db.commit()
    db.refresh(existing if existing else new_declaration)
    return existing if new_declaration is None else new_declaration


@router.get("/tax-declaration", response_model=TaxDeclarationResponse)
def get_tax_declaration(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Get employee tax declaration."""
    declaration = (
        db.query(TaxDeclaration)
        .filter(TaxDeclaration.employee_id == current_user.id)
        .first()
    )
    if not declaration:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Tax declaration not found for current financial year",
        )
    return declaration


@router.get("/tax-declarations", response_model=TaxDeclarationListResponse)
def list_tax_declarations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """List all tax declarations for employee."""
    declarations = (
        db.query(TaxDeclaration)
        .filter(TaxDeclaration.employee_id == current_user.id)
        .order_by(TaxDeclaration.financial_year.desc())
        .all()
    )
    return {"declarations": declarations}


# ──────────────────────────────────────────────────────────────
# Payroll Calculation Endpoint
# ──────────────────────────────────────────────────────────────
@router.post("/calculate", response_model=dict)
def calculate_payroll(
    calculation_input: PayrollCalculationInput,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """Calculate payroll for an employee."""
    # This is a stub - real calculation logic would go here
    # For now, return basic structure based on salary structure
    
    # Get salary structure
    salary_structure = (
        db.query(EmployeeSalaryStructure)
        .filter(EmployeeSalaryStructure.employee_id == calculation_input.employee_id)
        .first()
    )
    
    if not salary_structure:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Salary structure not found for employee",
        )
    
    # Basic calculation stub
    gross_pay = salary_structure.basic_salary + salary_structure.hra + salary_structure.conveyance + salary_structure.special_allowance
    
    # Statutory deductions (placeholder rates - real rates would vary by state/year)
    pf_rate = Decimal("12.0")  # PF contribution rate %
    ESI_rate = Decimal("1.75")  # ESI contribution rate %
    PT_rate = Decimal("0.0")  # Professional tax (varies by state)
    
    pf_amount = (gross_pay * pf_rate / 100).quantize(Decimal("0.01"))
    tds_amount = Decimal("0.0")  # TDS would need slab-based calculation
   esi_amount = (gross_pay * ESI_rate / 100).quantize(Decimal("0.01"))
    
    net_pay = gross_pay - pf_amount - tds_amount - esi_amount
    
    return {
        "employee_id": calculation_input.employee_id,
        "gross_pay": float(gross_pay),
        "pf_contribution": float(pf_amount),
        "esi_contribution": float(esi_amount),
        "tds": float(tds_amount),
        "net_pay": float(net_pay),
        "breakdown": {
            "basic": float(salary_structure.basic_salary),
            "hra": float(salary_structure.hra),
            "conveyance": float(salary_structure.conveyance),
            "special_allowance": float(salary_structure.special_allowance),
        },
        "status": "calculated",
    }