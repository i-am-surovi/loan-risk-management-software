
from .database import Base

from sqlalchemy import (
    Column,
    Integer,
    Float,
    String,
    Boolean,
    DateTime,
    ForeignKey,
    func,
    JSON,
    UniqueConstraint
)


# =========================
# USER AUTHENTICATION
# =========================

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    full_name = Column(String, nullable=False)
    email = Column(String, unique=True, index=True, nullable=False)

    password_hash = Column(String, nullable=False)

    role = Column(String, nullable=False, default="applicant")
    is_active = Column(Boolean, default=True, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )


# =========================
# APPLICANT PROFILE
# =========================

class ApplicantProfile(Base):
    __tablename__ = "applicant_profiles"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        unique=True,
        nullable=False
    )

    profile_photo = Column(String, nullable=True)

    date_of_birth = Column(String, nullable=True)
    nationality = Column(String, nullable=True)

    mobile_number = Column(
    String,
    unique=True,
    index=True,
    nullable=True
)

    house_number = Column(String, nullable=True)
    road_number = Column(String, nullable=True)
    area = Column(String, nullable=True)
    city = Column(String, nullable=True)
    country = Column(String, default="Bangladesh")

    profession = Column(String, nullable=True)
    organization_name = Column(String, nullable=True)
    work_experience_months = Column(Integer, nullable=True)


# =========================
# ADMIN PROFILE
# =========================

class AdminProfile(Base):
    __tablename__ = "admin_profiles"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        unique=True,
        nullable=False
    )

    profile_photo = Column(String, nullable=True)

    designation = Column(String, nullable=True)
    employee_id = Column(String, unique=True, nullable=True)

    phone_number = Column(String, nullable=True)


# =========================
# APPLICANT
# =========================

class Applicant(Base):
    __tablename__ = "applicants"

    id = Column(Integer, primary_key=True, index=True)

    annual_income = Column(Float, nullable=False)
    loan_amount = Column(Float, nullable=False)
    loan_term_months = Column(Integer, nullable=False)

    employment_years = Column(Float, nullable=False)
    existing_monthly_debt = Column(Float, nullable=False)
    credit_history_years = Column(Float, nullable=False)

    previous_defaults = Column(Integer, nullable=False)
    previous_loan_count = Column(Integer, nullable=False)


# =========================
# LOAN PREDICTIONS
# =========================

class LoanPrediction(Base):
    __tablename__ = "loan_predictions"

    id = Column(Integer, primary_key=True, index=True)

    age = Column(Integer, nullable=False)
    income = Column(Float, nullable=False)
    loan_amount = Column(Float, nullable=False)
    credit_score = Column(Integer, nullable=False)

    default_probability = Column(Float, nullable=False)
    threshold = Column(Float, nullable=False)

    prediction = Column(Integer, nullable=False)
    risk = Column(String, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )


# =========================
# LOAN PRODUCTS
# =========================

# =========================
# LOAN PRODUCTS
# =========================

class LoanProduct(Base):
    __tablename__ = "loan_products"

    id = Column(Integer, primary_key=True, index=True)

    product_name = Column(String, nullable=False, unique=True)
    description = Column(String, nullable=True)

    annual_interest_rate = Column(Float, nullable=False)

    min_loan_amount = Column(Float, nullable=False, default=10000)
    max_loan_amount = Column(Float, nullable=False, default=1000000)

    min_tenure_months = Column(Integer, nullable=False, default=6)
    max_tenure_months = Column(Integer, nullable=False, default=60)

    processing_fee_percentage = Column(Float, nullable=False, default=0)

    is_active = Column(Boolean, default=True, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False
    )


# =========================
# LOAN APPLICATIONS
# =========================

class LoanApplication(Base):
    __tablename__ = "loan_applications"

    id = Column(Integer, primary_key=True, index=True)

    loan_product_id = Column(
        Integer,
        ForeignKey("loan_products.id"),
        nullable=False
    )

    loan_amount = Column(Float, nullable=False)
    loan_term_months = Column(Integer, nullable=False)

    total_monthly_income = Column(Float, nullable=False)
    other_monthly_income = Column(Float, default=0)

    existing_monthly_installments = Column(Float, default=0)
    credit_card_limit = Column(Float, default=0)

    has_existing_loan = Column(Boolean, default=False)

    status = Column(String, default="Pending", nullable=False)
    manager_decision = Column(String, default="Pending", nullable=False)

    manager_remarks = Column(String, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )


# =========================
# APPLICATION APPLICANTS
# =========================

class ApplicationApplicant(Base):
    __tablename__ = "application_applicants"

    id = Column(Integer, primary_key=True, index=True)

    application_id = Column(
        Integer,
        ForeignKey("loan_applications.id"),
        nullable=False
    )

    full_name = Column(String, nullable=False)
    date_of_birth = Column(String, nullable=False)
    nationality = Column(String, nullable=False)

    house_number = Column(String, nullable=True)
    road_number = Column(String, nullable=True)

    area = Column(String, nullable=False)
    city = Column(String, nullable=False)
    country = Column(String, default="Bangladesh")

    profession = Column(String, nullable=False)
    organization_name = Column(String, nullable=True)

    work_experience_months = Column(Integer, nullable=True)

    mobile_number = Column(String, nullable=False)
    email = Column(String, nullable=False)


# =========================
# APPLICATION OWNERSHIP
# =========================

class LoanApplicationOwner(Base):
    __tablename__ = "loan_application_owners"

    id = Column(Integer, primary_key=True, index=True)

    application_id = Column(
        Integer,
        ForeignKey("loan_applications.id"),
        nullable=False,
        index=True
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True
    )

    applicant_id = Column(
        Integer,
        ForeignKey("application_applicants.id"),
        nullable=False
    )

    __table_args__ = (
        UniqueConstraint(
            "application_id",
            "user_id",
            name="unique_application_owner"
        ),
    )


# =========================
# LOAN APPLICATION AI ASSESSMENTS
# =========================

class LoanApplicationAssessment(Base):
    __tablename__ = "loan_application_assessments"

    id = Column(Integer, primary_key=True, index=True)

    application_id = Column(
        Integer,
        ForeignKey("loan_applications.id"),
        nullable=False,
        index=True
    )

    applicant_id = Column(
        Integer,
        ForeignKey("application_applicants.id"),
        nullable=False
    )

    input_data = Column(JSON, nullable=False)

    default_probability = Column(Float, nullable=False)
    threshold = Column(Float, nullable=False)

    prediction = Column(Integer, nullable=False)
    risk = Column(String, nullable=False)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
