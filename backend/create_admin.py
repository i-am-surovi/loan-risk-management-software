
from getpass import getpass

from .database import SessionLocal
from .models import User, AdminProfile
from .main import hash_password


def create_admin():

    db = SessionLocal()

    try:
        print("=== LoanAI Admin Account Creation ===")

        full_name = input("Admin Full Name: ").strip()
        email = input("Admin Email: ").strip().lower()
        designation = input("Designation: ").strip()
        employee_id = input("Employee ID: ").strip()
        phone_number = input("Phone Number: ").strip()

        password = getpass("Admin Password: ")
        confirm_password = getpass("Confirm Password: ")

        if not all([full_name, email, designation, employee_id]):
            print("Required fields cannot be empty.")
            return

        if password != confirm_password:
            print("Passwords do not match.")
            return

        if (
            len(password) < 8
            or not any(c.isupper() for c in password)
            or not any(c.islower() for c in password)
            or not any(c.isdigit() for c in password)
            or not any(not c.isalnum() for c in password)
        ):
            print("Password does not meet strong password requirements.")
            return

        existing_user = db.query(User).filter(
            User.email == email
        ).first()

        if existing_user:
            print("This email is already registered.")
            return

        existing_employee = db.query(AdminProfile).filter(
            AdminProfile.employee_id == employee_id
        ).first()

        if existing_employee:
            print("Employee ID already exists.")
            return

        admin = User(
            full_name=full_name,
            email=email,
            password_hash=hash_password(password),
            role="admin",
            is_active=True
        )

        db.add(admin)
        db.flush()

        profile = AdminProfile(
            user_id=admin.id,
            designation=designation,
            employee_id=employee_id,
            phone_number=phone_number
        )

        db.add(profile)
        db.commit()

        print("\nAdmin account created successfully!")
        print("Admin ID:", admin.id)
        print("Admin Email:", admin.email)

    except Exception as error:
        db.rollback()
        print("Error:", error)

    finally:
        db.close()


if __name__ == "__main__":
    create_admin()
