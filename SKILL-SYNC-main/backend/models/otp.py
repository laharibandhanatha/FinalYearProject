"""
OTP Model for email and phone verification
"""

from extensions import db
from datetime import datetime, timedelta

class EmailVerification(db.Model):
    __tablename__ = 'email_verifications'

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), nullable=False, index=True)
    otp_code = db.Column(db.String(6), nullable=False)
    purpose = db.Column(db.String(50), default='registration')  # registration, password_reset
    expires_at = db.Column(db.DateTime, nullable=False)
    verified_at = db.Column(db.DateTime)
    attempts = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def is_valid(self):
        """Check if OTP is still valid"""
        return datetime.utcnow() < self.expires_at and self.verified_at is None

    def is_expired(self):
        """Check if OTP has expired"""
        return datetime.utcnow() >= self.expires_at

    def increment_attempts(self):
        """Increment failed attempts"""
        self.attempts += 1

    def mark_verified(self):
        """Mark OTP as verified"""
        self.verified_at = datetime.utcnow()

    @staticmethod
    def generate_otp():
        """Generate a 6-digit OTP"""
        import random
        return ''.join([str(random.randint(0, 9)) for _ in range(6)])

    @staticmethod
    def create_verification(email, purpose='registration', validity_minutes=10):
        """Create a new verification OTP"""
        # Delete any existing unverified OTPs for this email
        EmailVerification.query.filter_by(
            email=email.lower().strip(),
            purpose=purpose,
            verified_at=None
        ).delete()
        
        # Create new OTP
        verification = EmailVerification(
            email=email.lower().strip(),
            otp_code=EmailVerification.generate_otp(),
            purpose=purpose,
            expires_at=datetime.utcnow() + timedelta(minutes=validity_minutes)
        )
        db.session.add(verification)
        db.session.commit()
        return verification

    @staticmethod
    def verify_otp(email, otp_code, purpose='registration'):
        """Verify the OTP code"""
        verification = EmailVerification.query.filter_by(
            email=email.lower().strip(),
            otp_code=otp_code,
            purpose=purpose,
            verified_at=None
        ).first()

        if not verification:
            return False, "Invalid OTP code"

        if verification.is_expired():
            return False, "OTP has expired. Please request a new one"

        verification.increment_attempts()
        
        if verification.attempts >= 5:
            db.session.commit()
            return False, "Too many failed attempts. Please request a new OTP"

        verification.mark_verified()
        db.session.commit()
        
        return True, "Email verified successfully"


class PhoneVerification(db.Model):
    __tablename__ = 'phone_verifications'

    id = db.Column(db.Integer, primary_key=True)
    phone = db.Column(db.String(20), nullable=False, index=True)
    otp_code = db.Column(db.String(6), nullable=False)
    purpose = db.Column(db.String(50), default='registration')
    expires_at = db.Column(db.DateTime, nullable=False)
    verified_at = db.Column(db.DateTime)
    attempts = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def is_valid(self):
        return datetime.utcnow() < self.expires_at and self.verified_at is None

    def is_expired(self):
        return datetime.utcnow() >= self.expires_at

    def increment_attempts(self):
        self.attempts += 1

    def mark_verified(self):
        self.verified_at = datetime.utcnow()

    @staticmethod
    def generate_otp():
        import random
        return ''.join([str(random.randint(0, 9)) for _ in range(6)])

    @staticmethod
    def create_verification(phone, purpose='registration', validity_minutes=10):
        phone = phone.strip()
        PhoneVerification.query.filter_by(
            phone=phone,
            purpose=purpose,
            verified_at=None
        ).delete()
        
        verification = PhoneVerification(
            phone=phone,
            otp_code=PhoneVerification.generate_otp(),
            purpose=purpose,
            expires_at=datetime.utcnow() + timedelta(minutes=validity_minutes)
        )
        db.session.add(verification)
        db.session.commit()
        return verification

    @staticmethod
    def verify_otp(phone, otp_code, purpose='registration'):
        verification = PhoneVerification.query.filter_by(
            phone=phone.strip(),
            otp_code=otp_code,
            purpose=purpose,
            verified_at=None
        ).first()

        if not verification:
            return False, "Invalid OTP code"

        if verification.is_expired():
            return False, "OTP has expired. Please request a new one"

        verification.increment_attempts()
        
        if verification.attempts >= 5:
            db.session.commit()
            return False, "Too many failed attempts. Please request a new OTP"

        verification.mark_verified()
        db.session.commit()
        
        return True, "Phone verified successfully"
