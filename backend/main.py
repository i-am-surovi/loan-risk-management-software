import re
import json
import pandas as pd
import jwt

from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Literal

from pwdlib import PasswordHash

from fastapi import (
    FastAPI,
    Depends,
    HTTPException,
    status
)
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from catboost import CatBoostClassifier

from .models import (
    User,
    ApplicantProfile,
    AdminProfile,
    LoanApplicationOwner,
    Applicant,
    LoanPrediction,
    LoanProduct,
    LoanApplication,
    ApplicationApplicant,
    LoanApplicationAssessment
)

from .database import Base, engine, get_db

# Create database tables
Base.metadata.create_all(bind=engine)


# Initialize FastAPI
app = FastAPI(
    title="Loan Risk Assessment System",
    description="An AI-powered personal loan risk assessment API",
    version="1.0.0"
)


# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =========================
# AUTHENTICATION CONFIGURATION
# =========================

JWT_SECRET_KEY = "local-development-only-change-this-secret"
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

password_hash = PasswordHash.recommended()

security = HTTPBearer()


def hash_password(password: str):
    return password_hash.hash(password)


def verify_password(password: str, hashed_password: str):
    return password_hash.verify(password, hashed_password)


def create_access_token(user_id: int, role: str):

    expire = datetime.now(timezone.utc) + timedelta(
        minutes=ACCESS_TOKEN_EXPIRE_MINUTES
    )

    payload = {
        "sub": str(user_id),
        "role": role,
        "exp": expire
    }

    return jwt.encode(
        payload,
        JWT_SECRET_KEY,
        algorithm=JWT_ALGORITHM
    )

# Load trained CatBoost model
BASE_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = BASE_DIR / "ml" / "models" / "catboost_model.cbm"

model = CatBoostClassifier()
model.load_model(str(MODEL_PATH))


# Load selected threshold
THRESHOLD_PATH = BASE_DIR / "ml" / "models" / "threshold.json"

with open(THRESHOLD_PATH, "r") as file:
    threshold_data = json.load(file)

BEST_THRESHOLD = threshold_data["threshold"]


# Model features in training order
MODEL_FEATURES = [
    "Age",
    "Income",
    "LoanAmount",
    "CreditScore",
    "MonthsEmployed",
    "NumCreditLines",
    "InterestRate",
    "LoanTerm",
    "Education",
    "EmploymentType",
    "MaritalStatus",
    "HasMortgage",
    "HasDependents",
    "LoanPurpose",
    "HasCoSigner"
]


# =========================
# PYDANTIC SCHEMAS
# =========================

class LoanApplicant(BaseModel):
    annual_income: float = Field(gt=0)
    loan_amount: float = Field(gt=0)
    loan_term_months: int = Field(gt=0)
    employment_years: float = Field(ge=0)
    existing_monthly_debt: float = Field(ge=0)
    credit_history_years: float = Field(ge=0)
    previous_defaults: int = Field(ge=0)
    previous_loan_count: int = Field(ge=0)


class LoanPredictionInput(BaseModel):
    Age: int
    Income: int
    LoanAmount: int
    CreditScore: int
    MonthsEmployed: int
    NumCreditLines: int
    InterestRate: float
    LoanTerm: int

    Education: Literal["Bachelor's", "High School", "Master's", "PhD"]
    EmploymentType: Literal["Full-time", "Part-time", "Self-employed", "Unemployed"]
    MaritalStatus: Literal["Divorced", "Married", "Single"]
    HasMortgage: Literal["No", "Yes"]
    HasDependents: Literal["No", "Yes"]
    LoanPurpose: Literal["Auto", "Business", "Education", "Home", "Other"]
    HasCoSigner: Literal["No", "Yes"]

class LoanApplicationAssessmentInput(LoanPredictionInput):
    applicant_id: int

class LoanProductCreate(BaseModel):
    product_name: str
    description: str | None = None

    annual_interest_rate: float

    min_loan_amount: float = 10000
    max_loan_amount: float = 1000000000

    min_tenure_months: int = 6
    max_tenure_months: int = 500

    processing_fee_percentage: float = 0


class LoanProductUpdate(BaseModel):
    product_name: str | None = None
    description: str | None = None

    annual_interest_rate: float | None = None

    min_loan_amount: float | None = None
    max_loan_amount: float | None = None

    min_tenure_months: int | None = None
    max_tenure_months: int | None = None

    processing_fee_percentage: float | None = None

    is_active: bool | None = None


class LoanCalculationInput(BaseModel):
    product_id: int
    annual_income: float = Field(gt=0)
    loan_amount: float = Field(gt=0)
    loan_term_months: int = Field(gt=0)
    existing_monthly_debt: float = Field(ge=0)


class ApplicationApplicantInput(BaseModel):
    full_name: str = Field(min_length=2)
    date_of_birth: str
    nationality: str

    house_number: str | None = None
    road_number: str | None = None
    area: str
    city: str
    country: str = "Bangladesh"

    profession: str
    organization_name: str | None = None
    work_experience_months: int | None = Field(default=None, ge=0)

    mobile_number: str
    email: str


class LoanApplicationCreate(BaseModel):
    loan_product_id: int
    loan_amount: float = Field(gt=0)
    loan_term_months: int = Field(gt=0)

    total_monthly_income: float = Field(gt=0)
    other_monthly_income: float = Field(default=0, ge=0)
    existing_monthly_installments: float = Field(default=0, ge=0)
    credit_card_limit: float = Field(default=0, ge=0)

    has_existing_loan: bool

    applicants: list[ApplicationApplicantInput] = Field(min_length=1)


class ManagerDecisionInput(BaseModel):
    decision: Literal[
        "Approved",
        "Rejected",
        "Further Review Required"
    ]
    remarks: str | None = None

# =========================
# AUTHENTICATION SCHEMAS
# =========================


class ApplicantRegister(BaseModel):
    full_name: str = Field(min_length=2)
    email: str
    password: str = Field(min_length=8)
    mobile_number: str | None = None

    @field_validator("full_name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()

        if len(value) < 2:
            raise ValueError("Full name must contain at least 2 characters.")

        return value

    @field_validator("email")
    @classmethod
    def validate_email(cls, value):
        value = value.strip().lower()

        if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", value):
            raise ValueError("Please enter a valid email address.")

        return value

    @field_validator("mobile_number")
    @classmethod
    def validate_mobile(cls, value):
        if value is None:
            return None

        value = value.strip()

        if value == "":
            return None

        if not re.fullmatch(r"\+?[0-9]{10,15}", value):
            raise ValueError("Please enter a valid mobile number.")

        return value

    @field_validator("password")
    @classmethod
    def validate_password(cls, value):

        if len(value) < 8:
            raise ValueError("Password must contain at least 8 characters.")

        if not re.search(r"[A-Z]", value):
            raise ValueError("Password must contain at least one uppercase letter.")

        if not re.search(r"[a-z]", value):
            raise ValueError("Password must contain at least one lowercase letter.")

        if not re.search(r"[0-9]", value):
            raise ValueError("Password must contain at least one number.")

        if not re.search(r"[^A-Za-z0-9]", value):
            raise ValueError("Password must contain at least one special character.")

        return value


class ChangePasswordInput(BaseModel):
    current_password: str
    new_password: str = Field(min_length=8)

    @field_validator("new_password")
    @classmethod
    def validate_new_password(cls, value):

        if not re.search(r"[A-Z]", value):
            raise ValueError("Password must contain at least one uppercase letter.")

        if not re.search(r"[a-z]", value):
            raise ValueError("Password must contain at least one lowercase letter.")

        if not re.search(r"[0-9]", value):
            raise ValueError("Password must contain at least one number.")

        if not re.search(r"[^A-Za-z0-9]", value):
            raise ValueError("Password must contain at least one special character.")

        return value


class LoginInput(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    role: str


class ApplicantProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2)
    profile_photo: str | None = None
    date_of_birth: str | None = None
    nationality: str | None = None
    mobile_number: str | None = None
    house_number: str | None = None
    road_number: str | None = None
    area: str | None = None
    city: str | None = None
    country: str | None = None
    profession: str | None = None
    organization_name: str | None = None
    work_experience_months: int | None = Field(default=None, ge=0)


class AdminProfileUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2)
    profile_photo: str | None = None
    designation: str | None = None
    employee_id: str | None = None
    phone_number: str | None = None


class LoginInput(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    role: str


# =========================
# ROLE-BASED AUTHORIZATION
# =========================

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):

    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            JWT_SECRET_KEY,
            algorithms=[JWT_ALGORITHM]
        )

        user_id = int(payload.get("sub"))

    except (jwt.InvalidTokenError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token."
        )

    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is inactive or does not exist."
        )

    return user


def get_admin_user(
    current_user: User = Depends(get_current_user)
):

    if current_user.role != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required."
        )

    return current_user


def get_applicant_user(
    current_user: User = Depends(get_current_user)
):

    if current_user.role != "applicant":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Applicant access required."
        )

    return current_user


# =========================
# USER REGISTRATION
# =========================

@app.post("/api/v1/auth/register")
def register_applicant(
    data: ApplicantRegister,
    db: Session = Depends(get_db)
):

    # Check duplicate email
    existing_user = db.query(User).filter(
        User.email == data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="This email is already registered."
        )

    # Check duplicate mobile number
    if data.mobile_number:

        existing_mobile = db.query(ApplicantProfile).filter(
            ApplicantProfile.mobile_number == data.mobile_number
        ).first()

        if existing_mobile:
            raise HTTPException(
                status_code=409,
                detail="This mobile number is already registered."
            )

    try:

        # Create user account
        new_user = User(
            full_name=data.full_name,
            email=data.email,
            password_hash=hash_password(data.password),
            role="applicant",
            is_active=True
        )

        db.add(new_user)
        db.flush()

        # Create applicant profile
        new_profile = ApplicantProfile(
            user_id=new_user.id,
            mobile_number=data.mobile_number
        )

        db.add(new_profile)

        db.commit()
        db.refresh(new_user)

        return {
            "message": "Applicant registered successfully.",
            "user_id": new_user.id,
            "full_name": new_user.full_name,
            "email": new_user.email,
            "role": new_user.role
        }

    except IntegrityError:

        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="This email or mobile number is already registered."
        )

    except Exception:

        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Registration failed."
        )


# =========================
# USER LOGIN
# =========================

@app.post("/api/v1/auth/login", response_model=TokenResponse)
def login_user(
    data: LoginInput,
    db: Session = Depends(get_db)
):

    email = data.email.strip().lower()

    user = db.query(User).filter(
    User.email == email
    ).first()

    if not user or not verify_password(
        data.password,
        user.password_hash
    ):

        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password."
        )

    if not user.is_active:

        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is inactive."
        )

    token = create_access_token(
        user_id=user.id,
        role=user.role
    )

    return {
        "access_token": token,
        "token_type": "bearer",
        "role": user.role
    }


# =========================
# CURRENT USER INFORMATION
# =========================

@app.get("/api/v1/auth/me")
def get_my_account(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    result = {
        "user_id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role,
        "is_active": current_user.is_active
    }

    if current_user.role == "applicant":

        profile = db.query(ApplicantProfile).filter(
            ApplicantProfile.user_id == current_user.id
        ).first()

        result["profile"] = {
            "mobile_number": profile.mobile_number,
            "profile_photo": profile.profile_photo
        } if profile else None

    elif current_user.role == "admin":

        profile = db.query(AdminProfile).filter(
            AdminProfile.user_id == current_user.id
        ).first()

        result["profile"] = {
            "designation": profile.designation,
            "employee_id": profile.employee_id,
            "phone_number": profile.phone_number,
            "profile_photo": profile.profile_photo
        } if profile else None

    return result


@app.put("/api/v1/profile/applicant")
def update_applicant_profile(
    data: ApplicantProfileUpdate,
    current_user: User = Depends(get_applicant_user),
    db: Session = Depends(get_db)
):

    profile = db.query(ApplicantProfile).filter(
        ApplicantProfile.user_id == current_user.id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Applicant profile not found."
        )

    update_data = data.model_dump(exclude_unset=True)

    if "full_name" in update_data:
        current_user.full_name = update_data.pop("full_name")

    if "mobile_number" in update_data and update_data["mobile_number"]:

        existing_mobile = db.query(ApplicantProfile).filter(
            ApplicantProfile.mobile_number == update_data["mobile_number"],
            ApplicantProfile.user_id != current_user.id
        ).first()

        if existing_mobile:
            raise HTTPException(
                status_code=409,
                detail="This mobile number is already registered."
            )

    for key, value in update_data.items():
        setattr(profile, key, value)

    try:
        db.commit()
        db.refresh(profile)

        return {
            "message": "Applicant profile updated successfully.",
            "full_name": current_user.full_name,
            "email": current_user.email,
            "profile": {
                "profile_photo": profile.profile_photo,
                "date_of_birth": profile.date_of_birth,
                "nationality": profile.nationality,
                "mobile_number": profile.mobile_number,
                "profession": profile.profession,
                "organization_name": profile.organization_name,
                "work_experience_months": profile.work_experience_months
            }
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Profile information conflicts with existing data."
        )


@app.put("/api/v1/profile/admin")
def update_admin_profile(
    data: AdminProfileUpdate,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    profile = db.query(AdminProfile).filter(
        AdminProfile.user_id == current_user.id
    ).first()

    if not profile:
        raise HTTPException(
            status_code=404,
            detail="Admin profile not found."
        )

    update_data = data.model_dump(exclude_unset=True)

    if "full_name" in update_data:
        current_user.full_name = update_data.pop("full_name")

    if "employee_id" in update_data and update_data["employee_id"]:

        existing_employee = db.query(AdminProfile).filter(
            AdminProfile.employee_id == update_data["employee_id"],
            AdminProfile.user_id != current_user.id
        ).first()

        if existing_employee:
            raise HTTPException(
                status_code=409,
                detail="This employee ID is already in use."
            )

    for key, value in update_data.items():
        setattr(profile, key, value)

    try:
        db.commit()
        db.refresh(profile)

        return {
            "message": "Admin profile updated successfully.",
            "full_name": current_user.full_name,
            "email": current_user.email,
            "profile": {
                "profile_photo": profile.profile_photo,
                "designation": profile.designation,
                "employee_id": profile.employee_id,
                "phone_number": profile.phone_number
            }
        }

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Profile information conflicts with existing data."
        )


# =========================
# HOME API
# =========================

@app.get("/")
def home():
    return {
        "message": "Welcome to the Loan Risk Assessment System!",
        "status": "Backend is running successfully"
    }


# =========================
# APPLICANT CRUD
# =========================

# CREATE
@app.post("/api/v1/applicants/validate")
def validate_applicant(
    applicant: LoanApplicant,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):
    try:
        new_applicant = Applicant(**applicant.model_dump())

        db.add(new_applicant)
        db.commit()
        db.refresh(new_applicant)

        return {
            "message": "Applicant information saved successfully!",
            "applicant_id": new_applicant.id,
            "applicant_data": applicant.model_dump()
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to save applicant information."
        )


# READ ALL
@app.get("/api/v1/applicants")
def get_applicants(
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    applicants = db.query(Applicant).all()

    return {
        "total_applicants": len(applicants),
        "applicants": [
            {
                "id": applicant.id,
                "annual_income": applicant.annual_income,
                "loan_amount": applicant.loan_amount,
                "loan_term_months": applicant.loan_term_months,
                "employment_years": applicant.employment_years,
                "existing_monthly_debt": applicant.existing_monthly_debt,
                "credit_history_years": applicant.credit_history_years,
                "previous_defaults": applicant.previous_defaults,
                "previous_loan_count": applicant.previous_loan_count
            }
            for applicant in applicants
        ]
    }


# READ SINGLE
@app.get("/api/v1/applicants/{applicant_id}")
def get_applicant(
    applicant_id: int,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    applicant = db.query(Applicant).filter(
        Applicant.id == applicant_id
    ).first()

    if not applicant:
        raise HTTPException(
            status_code=404,
            detail="Applicant not found."
        )

    return {
        "id": applicant.id,
        "annual_income": applicant.annual_income,
        "loan_amount": applicant.loan_amount,
        "loan_term_months": applicant.loan_term_months,
        "employment_years": applicant.employment_years,
        "existing_monthly_debt": applicant.existing_monthly_debt,
        "credit_history_years": applicant.credit_history_years,
        "previous_defaults": applicant.previous_defaults,
        "previous_loan_count": applicant.previous_loan_count
    }


# UPDATE
@app.put("/api/v1/applicants/{applicant_id}")
def update_applicant(
    applicant_id: int,
    applicant_data: LoanApplicant,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    applicant = db.query(Applicant).filter(
        Applicant.id == applicant_id
    ).first()

    if not applicant:
        raise HTTPException(
            status_code=404,
            detail="Applicant not found."
        )

    for key, value in applicant_data.model_dump().items():
        setattr(applicant, key, value)

    db.commit()
    db.refresh(applicant)

    return {
        "message": "Applicant updated successfully!",
        "applicant_id": applicant.id
    }


# DELETE
@app.delete("/api/v1/applicants/{applicant_id}")
def delete_applicant(
    applicant_id: int,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    applicant = db.query(Applicant).filter(
        Applicant.id == applicant_id
    ).first()

    if not applicant:
        raise HTTPException(
            status_code=404,
            detail="Applicant not found."
        )

    db.delete(applicant)
    db.commit()

    return {
        "message": "Applicant deleted successfully!",
        "applicant_id": applicant_id
    }


# =========================
# AI LOAN PREDICTION
# =========================

@app.post("/api/v1/predict")
def predict_loan(
    data: LoanPredictionInput,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    # Prepare model input in training feature order
    input_data = pd.DataFrame(
        [data.model_dump()],
        columns=MODEL_FEATURES
    )

    # Predict default probability
    probability = float(
        model.predict_proba(input_data)[0][1]
    )

    # Apply selected threshold
    prediction = int(probability >= BEST_THRESHOLD)

    risk = "High Risk" if prediction == 1 else "Low Risk"

    # Save prediction to database
    new_prediction = LoanPrediction(
        age=data.Age,
        income=data.Income,
        loan_amount=data.LoanAmount,
        credit_score=data.CreditScore,
        default_probability=probability,
        threshold=BEST_THRESHOLD,
        prediction=prediction,
        risk=risk
    )

    db.add(new_prediction)
    db.commit()
    db.refresh(new_prediction)

    return {
        "id": new_prediction.id,
        "default_probability": round(probability, 4),
        "threshold": BEST_THRESHOLD,
        "prediction": prediction,
        "risk": risk,
        "message": "Prediction saved successfully"
    }



# =========================
# PREDICTION HISTORY
# =========================

@app.get("/api/v1/predictions")
def get_predictions(current_user: User = Depends(get_admin_user),db: Session = Depends(get_db)):

    predictions = (
        db.query(LoanPrediction)
        .order_by(LoanPrediction.created_at.desc())
        .all()
    )

    return {
        "total_predictions": len(predictions),
        "predictions": [
            {
                "id": item.id,
                "age": item.age,
                "income": item.income,
                "loan_amount": item.loan_amount,
                "credit_score": item.credit_score,
                "default_probability": item.default_probability,
                "threshold": item.threshold,
                "prediction": item.prediction,
                "risk": item.risk,
                "created_at": item.created_at.isoformat()
                if item.created_at else None
            }
            for item in predictions
        ]
    }


@app.get("/api/v1/predictions/{prediction_id}")
def get_prediction(
    prediction_id: int,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    prediction = db.query(LoanPrediction).filter(
        LoanPrediction.id == prediction_id
    ).first()

    if prediction is None:
        raise HTTPException(
            status_code=404,
            detail="Prediction not found"
        )

    return {
        "id": prediction.id,
        "age": prediction.age,
        "income": prediction.income,
        "loan_amount": prediction.loan_amount,
        "credit_score": prediction.credit_score,
        "default_probability": prediction.default_probability,
        "threshold": prediction.threshold,
        "prediction": prediction.prediction,
        "risk": prediction.risk,
        "created_at": prediction.created_at.isoformat()
        if prediction.created_at else None
    }


@app.delete("/api/v1/predictions/{prediction_id}")
def delete_prediction(
    prediction_id: int,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    prediction = db.query(LoanPrediction).filter(
        LoanPrediction.id == prediction_id
    ).first()

    if prediction is None:
        raise HTTPException(
            status_code=404,
            detail="Prediction not found"
        )

    db.delete(prediction)
    db.commit()

    return {
        "message": "Prediction deleted successfully",
        "id": prediction_id
    }


# =========================
# LOAN PRODUCT MANAGEMENT
# =========================


# =========================
# LOAN PRODUCT MANAGEMENT
# =========================


# CREATE PRODUCT
@app.post("/api/v1/products")
def create_loan_product(
    data: LoanProductCreate,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    if data.annual_interest_rate <= 0:
        raise HTTPException(400, "Interest rate must be greater than 0")

    if data.min_loan_amount <= 0 or data.max_loan_amount < data.min_loan_amount:
        raise HTTPException(400, "Invalid loan amount limits")

    if data.min_tenure_months <= 0 or data.max_tenure_months < data.min_tenure_months:
        raise HTTPException(400, "Invalid loan tenure limits")

    if data.processing_fee_percentage < 0:
        raise HTTPException(400, "Processing fee cannot be negative")

    existing_product = db.query(LoanProduct).filter(
        LoanProduct.product_name == data.product_name
    ).first()

    if existing_product:
        raise HTTPException(
            status_code=400,
            detail="Loan product already exists"
        )

    new_product = LoanProduct(
        product_name=data.product_name,
        description=data.description,
        annual_interest_rate=data.annual_interest_rate,
        min_loan_amount=data.min_loan_amount,
        max_loan_amount=data.max_loan_amount,
        min_tenure_months=data.min_tenure_months,
        max_tenure_months=data.max_tenure_months,
        processing_fee_percentage=data.processing_fee_percentage,
        is_active=True
    )

    db.add(new_product)
    db.commit()
    db.refresh(new_product)

    return {
        "message": "Loan product created successfully",
        "product": {
            "id": new_product.id,
            "product_name": new_product.product_name,
            "description": new_product.description,
            "annual_interest_rate": new_product.annual_interest_rate,
            "min_loan_amount": new_product.min_loan_amount,
            "max_loan_amount": new_product.max_loan_amount,
            "min_tenure_months": new_product.min_tenure_months,
            "max_tenure_months": new_product.max_tenure_months,
            "processing_fee_percentage": new_product.processing_fee_percentage,
            "is_active": new_product.is_active
        }
    }


# READ PRODUCTS
@app.get("/api/v1/products")
def get_loan_products(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    query = db.query(LoanProduct)

    # Admin can view all products.
    # Applicants can view active products only.
    if current_user.role != "admin":
        query = query.filter(LoanProduct.is_active == True)

    products = query.order_by(LoanProduct.id.desc()).all()

    return {
        "total_products": len(products),
        "products": [
            {
                "id": p.id,
                "product_name": p.product_name,
                "description": p.description,
                "annual_interest_rate": p.annual_interest_rate,
                "min_loan_amount": p.min_loan_amount,
                "max_loan_amount": p.max_loan_amount,
                "min_tenure_months": p.min_tenure_months,
                "max_tenure_months": p.max_tenure_months,
                "processing_fee_percentage": p.processing_fee_percentage,
                "is_active": p.is_active,
                "created_at": p.created_at,
                "updated_at": p.updated_at
            }
            for p in products
        ]
    }


# UPDATE PRODUCT
@app.put("/api/v1/products/{product_id}")
def update_loan_product(
    product_id: int,
    data: LoanProductUpdate,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    product = db.query(LoanProduct).filter(
        LoanProduct.id == product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Loan product not found"
        )

    update_data = data.dict(exclude_unset=True)

    if "product_name" in update_data:
        if not update_data["product_name"] or not update_data["product_name"].strip():
            raise HTTPException(400, "Product name cannot be empty")

        existing_product = db.query(LoanProduct).filter(
            LoanProduct.product_name == update_data["product_name"],
            LoanProduct.id != product_id
        ).first()

        if existing_product:
            raise HTTPException(400, "Product name already exists")

    new_interest_rate = update_data.get(
        "annual_interest_rate",
        product.annual_interest_rate
    )

    new_min_amount = update_data.get(
        "min_loan_amount",
        product.min_loan_amount
    )

    new_max_amount = update_data.get(
        "max_loan_amount",
        product.max_loan_amount
    )

    new_min_tenure = update_data.get(
        "min_tenure_months",
        product.min_tenure_months
    )

    new_max_tenure = update_data.get(
        "max_tenure_months",
        product.max_tenure_months
    )

    new_processing_fee = update_data.get(
        "processing_fee_percentage",
        product.processing_fee_percentage
    )

    if new_interest_rate is None or new_interest_rate <= 0:
        raise HTTPException(400, "Interest rate must be greater than 0")

    if (
        new_min_amount is None
        or new_max_amount is None
        or new_min_amount <= 0
        or new_max_amount < new_min_amount
    ):
        raise HTTPException(400, "Invalid loan amount limits")

    if (
        new_min_tenure is None
        or new_max_tenure is None
        or new_min_tenure <= 0
        or new_max_tenure < new_min_tenure
    ):
        raise HTTPException(400, "Invalid loan tenure limits")

    if new_processing_fee is None or new_processing_fee < 0:
        raise HTTPException(400, "Processing fee cannot be negative")

    for field, value in update_data.items():
        setattr(product, field, value)

    db.commit()
    db.refresh(product)

    return {
        "message": "Loan product updated successfully",
        "product": {
            "id": product.id,
            "product_name": product.product_name,
            "description": product.description,
            "annual_interest_rate": product.annual_interest_rate,
            "min_loan_amount": product.min_loan_amount,
            "max_loan_amount": product.max_loan_amount,
            "min_tenure_months": product.min_tenure_months,
            "max_tenure_months": product.max_tenure_months,
            "processing_fee_percentage": product.processing_fee_percentage,
            "is_active": product.is_active
        }
    }


# DEACTIVATE PRODUCT
@app.delete("/api/v1/products/{product_id}")
def deactivate_loan_product(
    product_id: int,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    product = db.query(LoanProduct).filter(
        LoanProduct.id == product_id
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Loan product not found"
        )

    if not product.is_active:
        raise HTTPException(
            status_code=400,
            detail="Loan product is already inactive"
        )

    # Soft delete: preserve historical loan applications.
    product.is_active = False

    db.commit()
    db.refresh(product)

    return {
        "message": "Loan product deactivated successfully",
        "id": product.id,
        "product_name": product.product_name,
        "is_active": product.is_active
    }



# =========================
# EMI AND DTI CALCULATOR
# =========================

@app.post("/api/v1/calculate-loan")
def calculate_loan(
    data: LoanCalculationInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    # Find selected active loan product
    product = db.query(LoanProduct).filter(
        LoanProduct.id == data.product_id,
        LoanProduct.is_active == True
    ).first()

    if not product:
        raise HTTPException(
            status_code=404,
            detail="Active loan product not found"
        )

    # Convert annual interest rate to monthly rate
    monthly_rate = product.annual_interest_rate / 100 / 12

    principal = data.loan_amount
    months = data.loan_term_months

    # Calculate monthly EMI
    if monthly_rate == 0:
        emi = principal / months
    else:
        emi = (
            principal
            * monthly_rate
            * (1 + monthly_rate) ** months
            / ((1 + monthly_rate) ** months - 1)
        )

    # Calculate DTI
    monthly_income = data.annual_income / 12

    total_monthly_debt = data.existing_monthly_debt + emi

    dti_ratio = total_monthly_debt / monthly_income
    dti_percentage = dti_ratio * 100

    return {
        "product_name": product.product_name,
        "annual_interest_rate": product.annual_interest_rate,
        "monthly_income": round(monthly_income, 2),
        "monthly_installment": round(emi, 2),
        "existing_monthly_debt": data.existing_monthly_debt,
        "total_monthly_debt": round(total_monthly_debt, 2),
        "dti_ratio": round(dti_ratio, 4),
        "dti_percentage": round(dti_percentage, 2)
    }




@app.post("/api/v1/loan-applications")
def create_loan_application(
    data: LoanApplicationCreate,
    current_user: User = Depends(get_applicant_user),
    db: Session = Depends(get_db)
):
    # Verify that the primary applicant belongs to the logged-in account
    primary_applicant = data.applicants[0]

    if primary_applicant.email.strip().lower() != current_user.email.strip().lower():
        raise HTTPException(
            status_code=403,
            detail="The primary applicant email must match your registered account email."
        )

    # Check selected loan product
    loan_product = db.query(LoanProduct).filter(
        LoanProduct.id == data.loan_product_id
    ).first()

    if not loan_product:
        raise HTTPException(
            status_code=404,
            detail="Loan product not found."
        )

    if not loan_product.is_active:
        raise HTTPException(
            status_code=400,
            detail="This loan product is currently unavailable."
        )

    try:
        # Create loan application
        new_application = LoanApplication(
            loan_product_id=data.loan_product_id,
            loan_amount=data.loan_amount,
            loan_term_months=data.loan_term_months,
            total_monthly_income=data.total_monthly_income,
            other_monthly_income=data.other_monthly_income,
            existing_monthly_installments=data.existing_monthly_installments,
            credit_card_limit=data.credit_card_limit,
            has_existing_loan=data.has_existing_loan
        )

        db.add(new_application)
        db.flush()

        # Save applicants
        primary_applicant_id = None

        for index, applicant_data in enumerate(data.applicants):

            new_applicant = ApplicationApplicant(
                application_id=new_application.id,
                **applicant_data.model_dump()
            )

            db.add(new_applicant)
            db.flush()

            if index == 0:
                primary_applicant_id = new_applicant.id

        # Link application to logged-in applicant account
        application_owner = LoanApplicationOwner(
            application_id=new_application.id,
            user_id=current_user.id,
            applicant_id=primary_applicant_id
        )

        db.add(application_owner)

        db.commit()
        db.refresh(new_application)

        return {
            "message": "Loan application submitted successfully.",
            "application_id": new_application.id,
            "status": new_application.status,
            "applicant_count": len(data.applicants)
        }

    except Exception:
        db.rollback()

        raise HTTPException(
            status_code=500,
            detail="Something went wrong while submitting the application."
        )



@app.get("/api/v1/loan-applications")
def get_loan_applications(current_user: User = Depends(get_admin_user), db: Session = Depends(get_db)):

    applications = (
        db.query(LoanApplication)
        .order_by(LoanApplication.created_at.desc())
        .all()
    )

    results = []

    for application in applications:

        applicants = db.query(ApplicationApplicant).filter(
            ApplicationApplicant.application_id == application.id
        ).all()

        results.append({
            "application_id": application.id,
            "loan_product_id": application.loan_product_id,
            "loan_amount": application.loan_amount,
            "loan_term_months": application.loan_term_months,
            "total_monthly_income": application.total_monthly_income,
            "other_monthly_income": application.other_monthly_income,
            "existing_monthly_installments": application.existing_monthly_installments,
            "credit_card_limit": application.credit_card_limit,
            "has_existing_loan": application.has_existing_loan,
            "status": application.status,
            "manager_decision": application.manager_decision,
            "manager_remarks": application.manager_remarks,
            "created_at": application.created_at.isoformat()
            if application.created_at else None,
            "applicants": [
                {
                    "id": applicant.id,
                    "full_name": applicant.full_name,
                    "date_of_birth": applicant.date_of_birth,
                    "nationality": applicant.nationality,
                    "house_number": applicant.house_number,
                    "road_number": applicant.road_number,
                    "area": applicant.area,
                    "city": applicant.city,
                    "country": applicant.country,
                    "profession": applicant.profession,
                    "organization_name": applicant.organization_name,
                    "work_experience_months": applicant.work_experience_months,
                    "mobile_number": applicant.mobile_number,
                    "email": applicant.email
                }
                for applicant in applicants
            ]
        })

    return {
        "total_applications": len(results),
        "applications": results
    }


@app.get("/api/v1/loan-applications/{application_id}")
def get_loan_application(
    application_id: int,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    application = db.query(LoanApplication).filter(
        LoanApplication.id == application_id
    ).first()

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Loan application not found."
        )

    applicants = db.query(ApplicationApplicant).filter(
        ApplicationApplicant.application_id == application_id
    ).all()

    return {
        "application_id": application.id,
        "loan_product_id": application.loan_product_id,
        "loan_amount": application.loan_amount,
        "loan_term_months": application.loan_term_months,
        "total_monthly_income": application.total_monthly_income,
        "other_monthly_income": application.other_monthly_income,
        "existing_monthly_installments": application.existing_monthly_installments,
        "credit_card_limit": application.credit_card_limit,
        "has_existing_loan": application.has_existing_loan,
        "status": application.status,
        "manager_decision": application.manager_decision,
        "manager_remarks": application.manager_remarks,
        "created_at": application.created_at.isoformat()
        if application.created_at else None,
        "applicants": [
            applicant.__dict__ | {"_sa_instance_state": None}
            for applicant in applicants
        ]
    }


@app.put("/api/v1/loan-applications/{application_id}/decision")
def update_loan_decision(
    application_id: int,
    data: ManagerDecisionInput,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    application = db.query(LoanApplication).filter(
        LoanApplication.id == application_id
    ).first()

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Loan application not found."
        )

    application.manager_decision = data.decision
    application.manager_remarks = data.remarks
    application.status = data.decision

    db.commit()
    db.refresh(application)

    return {
        "message": "Loan decision updated successfully.",
        "application_id": application.id,
        "manager_decision": application.manager_decision,
        "status": application.status,
        "manager_remarks": application.manager_remarks
    }

@app.get("/api/v1/dashboard/application-stats")
def get_application_stats(current_user: User = Depends(get_admin_user), db: Session = Depends(get_db)):

    total = db.query(LoanApplication).count()

    pending = db.query(LoanApplication).filter(
        LoanApplication.manager_decision == "Pending"
    ).count()

    approved = db.query(LoanApplication).filter(
        LoanApplication.manager_decision == "Approved"
    ).count()

    rejected = db.query(LoanApplication).filter(
        LoanApplication.manager_decision == "Rejected"
    ).count()

    further_review = db.query(LoanApplication).filter(
        LoanApplication.manager_decision == "Further Review Required"
    ).count()

    return {
        "total_applications": total,
        "pending_applications": pending,
        "approved_applications": approved,
        "rejected_applications": rejected,
        "further_review_applications": further_review
    }

# =========================
# LOAN APPLICATION AI ASSESSMENT
# =========================

@app.post("/api/v1/loan-applications/{application_id}/assessments")
def assess_loan_application(
    application_id: int,
    data: LoanApplicationAssessmentInput,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    # Step 1: Find loan application
    application = db.query(LoanApplication).filter(
        LoanApplication.id == application_id
    ).first()

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Loan application not found."
        )

    # Step 2: Verify applicant belongs to this application
    applicant = db.query(ApplicationApplicant).filter(
        ApplicationApplicant.id == data.applicant_id,
        ApplicationApplicant.application_id == application_id
    ).first()

    if not applicant:
        raise HTTPException(
            status_code=404,
            detail="Applicant not found in this loan application."
        )

    try:
        # Step 3: Prepare model input
        input_data = pd.DataFrame(
            [data.model_dump(exclude={"applicant_id"})],
            columns=MODEL_FEATURES
        )

        # Step 4: Predict default probability
        probability = float(
            model.predict_proba(input_data)[0][1]
        )

        # Step 5: Apply threshold
        prediction = int(probability >= BEST_THRESHOLD)

        risk = "High Risk" if prediction == 1 else "Low Risk"

        # Step 6: Save assessment
        new_assessment = LoanApplicationAssessment(
            application_id=application_id,
            applicant_id=data.applicant_id,
            input_data=data.model_dump(exclude={"applicant_id"}),
            default_probability=probability,
            threshold=BEST_THRESHOLD,
            prediction=prediction,
            risk=risk
        )

        db.add(new_assessment)
        db.commit()
        db.refresh(new_assessment)

        return {
            "message": "AI assessment completed successfully.",
            "assessment_id": new_assessment.id,
            "application_id": application_id,
            "applicant_id": data.applicant_id,
            "default_probability": round(probability, 4),
            "threshold": BEST_THRESHOLD,
            "prediction": prediction,
            "risk": risk,
            "created_at": new_assessment.created_at.isoformat()
        }

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Failed to complete AI assessment."
        )

# =========================
# GET APPLICATION ASSESSMENT HISTORY
# =========================

@app.get("/api/v1/loan-applications/{application_id}/assessments")
def get_application_assessments(
    application_id: int,
    current_user: User = Depends(get_admin_user),
    db: Session = Depends(get_db)
):

    application = db.query(LoanApplication).filter(
        LoanApplication.id == application_id
    ).first()

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Loan application not found."
        )

    assessments = (
        db.query(LoanApplicationAssessment)
        .filter(
            LoanApplicationAssessment.application_id == application_id
        )
        .order_by(LoanApplicationAssessment.created_at.desc())
        .all()
    )

    return {
        "application_id": application_id,
        "total_assessments": len(assessments),
        "assessments": [
            {
                "assessment_id": item.id,
                "applicant_id": item.applicant_id,
                "input_data": item.input_data,
                "default_probability": item.default_probability,
                "threshold": item.threshold,
                "prediction": item.prediction,
                "risk": item.risk,
                "created_at": item.created_at.isoformat()
                if item.created_at else None
            }
            for item in assessments
        ]
    }


@app.get("/api/v1/my/loan-applications")
def get_my_loan_applications(
    current_user: User = Depends(get_applicant_user),
    db: Session = Depends(get_db)
):

    applications = (
        db.query(LoanApplication)
        .join(
            LoanApplicationOwner,
            LoanApplicationOwner.application_id == LoanApplication.id
        )
        .filter(
            LoanApplicationOwner.user_id == current_user.id
        )
        .order_by(LoanApplication.created_at.desc())
        .all()
    )

    results = []

    for application in applications:

        applicants = db.query(ApplicationApplicant).filter(
            ApplicationApplicant.application_id == application.id
        ).all()

        results.append({
            "application_id": application.id,
            "loan_product_id": application.loan_product_id,
            "loan_amount": application.loan_amount,
            "loan_term_months": application.loan_term_months,
            "total_monthly_income": application.total_monthly_income,
            "other_monthly_income": application.other_monthly_income,
            "existing_monthly_installments": application.existing_monthly_installments,
            "credit_card_limit": application.credit_card_limit,
            "has_existing_loan": application.has_existing_loan,
            "status": application.status,
            "manager_decision": application.manager_decision,
            "manager_remarks": application.manager_remarks,
            "created_at": application.created_at.isoformat()
            if application.created_at else None,
            "applicants": [
                {
                    "id": applicant.id,
                    "full_name": applicant.full_name,
                    "email": applicant.email,
                    "mobile_number": applicant.mobile_number
                }
                for applicant in applicants
            ]
        })

    return {
        "total_applications": len(results),
        "applications": results
    }


@app.get("/api/v1/my/loan-applications/{application_id}")
def get_my_loan_application(
    application_id: int,
    current_user: User = Depends(get_applicant_user),
    db: Session = Depends(get_db)
):

    owner = db.query(LoanApplicationOwner).filter(
        LoanApplicationOwner.application_id == application_id,
        LoanApplicationOwner.user_id == current_user.id
    ).first()

    if not owner:
        raise HTTPException(
            status_code=404,
            detail="Loan application not found."
        )

    application = db.query(LoanApplication).filter(
        LoanApplication.id == application_id
    ).first()

    applicants = db.query(ApplicationApplicant).filter(
        ApplicationApplicant.application_id == application_id
    ).all()

    return {
        "application_id": application.id,
        "loan_product_id": application.loan_product_id,
        "loan_amount": application.loan_amount,
        "loan_term_months": application.loan_term_months,
        "total_monthly_income": application.total_monthly_income,
        "other_monthly_income": application.other_monthly_income,
        "existing_monthly_installments": application.existing_monthly_installments,
        "credit_card_limit": application.credit_card_limit,
        "has_existing_loan": application.has_existing_loan,
        "status": application.status,
        "manager_decision": application.manager_decision,
        "manager_remarks": application.manager_remarks,
        "created_at": application.created_at.isoformat()
        if application.created_at else None,
        "applicants": [
            {
                "id": applicant.id,
                "full_name": applicant.full_name,
                "date_of_birth": applicant.date_of_birth,
                "nationality": applicant.nationality,
                "house_number": applicant.house_number,
                "road_number": applicant.road_number,
                "area": applicant.area,
                "city": applicant.city,
                "country": applicant.country,
                "profession": applicant.profession,
                "organization_name": applicant.organization_name,
                "work_experience_months": applicant.work_experience_months,
                "mobile_number": applicant.mobile_number,
                "email": applicant.email
            }
            for applicant in applicants
        ]
    }



@app.put("/api/v1/auth/change-password")
def change_password(
    data: ChangePasswordInput,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):

    # Verify current password
    if not verify_password(
        data.current_password,
        current_user.password_hash
    ):
        raise HTTPException(
            status_code=400,
            detail="Current password is incorrect."
        )

    # Prevent using the same password
    if verify_password(
        data.new_password,
        current_user.password_hash
    ):
        raise HTTPException(
            status_code=400,
            detail="New password must be different from current password."
        )

    # Update password
    current_user.password_hash = hash_password(data.new_password)

    db.commit()

    return {
        "message": "Password changed successfully."
    }
