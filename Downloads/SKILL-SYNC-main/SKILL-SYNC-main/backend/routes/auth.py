"""
Authentication routes
"""

import re
from flask import Blueprint, request, jsonify
from flask_jwt_extended import create_access_token, jwt_required, get_jwt_identity
from extensions import db
from models.user import User, Role
from models.analytics import SystemLog
from models.message import Message
from datetime import datetime

auth_bp = Blueprint('auth', __name__)

# Allowed email domain
ALLOWED_DOMAIN = 'srit.ac.in'

def validate_password_strength(password):
    """
    Validate password strength.
    Returns (is_valid, error_message).
    """
    if len(password) < 8:
        return False, 'Password must be at least 8 characters long.'
    if not re.search(r'[A-Z]', password):
        return False, 'Password must contain at least one uppercase letter.'
    if not re.search(r'[a-z]', password):
        return False, 'Password must contain at least one lowercase letter.'
    if not re.search(r'\d', password):
        return False, 'Password must contain at least one number.'
    if not re.search(r'[!@#$%^&*(),.?":{}|<>\-_=+\[\]\\\/;\'`~]', password):
        return False, 'Password must contain at least one special character (e.g. !@#$%^&*).'
    return True, None

def validate_email_domain(email):
    """
    Validate that email belongs to allowed domain.
    Returns (is_valid, error_message).
    """
    email = email.lower().strip()
    domain = email.split('@')[-1] if '@' in email else ''
    
    if domain != ALLOWED_DOMAIN:
        return False, f'Registration is only allowed for {ALLOWED_DOMAIN} email addresses.'
    
    return True, None


@auth_bp.route('/register', methods=['POST'])
def register():
    """
    Register a new user with mentor approval flow
    User will be created with 'pending' status and requires mentor approval
    """
    try:
        data = request.get_json()
        
        required_fields = ['email', 'password', 'first_name', 'last_name', 'role']
        for field in required_fields:
            if not data or field not in data or not str(data[field]).strip():
                return jsonify({'error': f'Missing required field: {field}'}), 400
        
        email = data['email'].lower().strip()
        
        is_valid, error = validate_email_domain(email)
        if not is_valid:
            return jsonify({'error': error}), 400
        
        is_valid, pw_error = validate_password_strength(data['password'])
        if not is_valid:
            return jsonify({'error': pw_error}), 400
        
        if User.query.filter_by(email=email).first():
            return jsonify({'error': 'Email already registered. Please log in.'}), 409
        
        role_name = data['role'].lower()
        if role_name not in ['student', 'mentor', 'admin']:
            return jsonify({'error': 'Invalid role. Must be student, mentor, or admin'}), 400
        
        role = Role.query.filter(db.func.lower(Role.name) == role_name).first()
        if not role:
            role = Role(name=role_name, description=f'{role_name.title()} user')
            db.session.add(role)
            db.session.flush()
        
        user = User(
            email=email,
            first_name=data['first_name'].strip(),
            last_name=data['last_name'].strip(),
            role_id=role.id,
            approval_status='pending',
            is_approved=False
        )
        user.set_password(data['password'])
        db.session.add(user)
        
        log = SystemLog(
            user_id=user.id,
            action='user_registered_pending',
            entity_type='user',
            entity_id=user.id,
            ip_address=request.remote_addr
        )
        db.session.add(log)
        
        admins_mentors = User.query.join(Role).filter(Role.name.in_(['admin', 'mentor'])).all()
        for admin in admins_mentors:
            notification = Message(
                sender_id=user.id,
                sender_role=role_name,
                receiver_id=admin.id,
                receiver_role=admin.role.name,
                content=f"New user registration: {user.first_name} {user.last_name} ({user.email}) - Role: {role_name}",
                type='registration'
            )
            db.session.add(notification)
        
        db.session.commit()
        
        return jsonify({
            'message': 'Registration submitted successfully. Please wait for mentor approval.',
            'approval_status': 'pending',
            'user': user.to_dict()
        }), 201
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@auth_bp.route('/login', methods=['POST'])
def login():
    """Login user"""
    try:
        data = request.get_json()
        
        if not data or not data.get('email') or not data.get('password'):
            return jsonify({'error': 'Email and password are required.'}), 400
        
        # Lookup user by email (case-insensitive)
        user = User.query.filter(db.func.lower(User.email) == data['email'].lower().strip()).first()
        
        if not user:
            return jsonify({'error': 'No account found with this email address.'}), 401
        
        if not user.check_password(data['password']):
            return jsonify({'error': 'Incorrect password. Please try again.'}), 401
        
        if not user.is_active:
            return jsonify({'error': 'Account is deactivated'}), 403
        
        if user.role.name not in ['admin', 'mentor'] and not user.is_approved:
            if user.approval_status == 'pending':
                return jsonify({'error': 'Your account is pending approval from a mentor. Please wait.'}), 403
            elif user.approval_status == 'rejected':
                return jsonify({'error': f'Your registration was rejected. Reason: {user.rejected_reason or "No reason provided"}'}), 403
        
        # Generate token (identity must be a string)
        access_token = create_access_token(identity=str(user.id))
        
        # Log login
        log = SystemLog(
            user_id=user.id,
            action='user_login',
            entity_type='user',
            entity_id=user.id,
            ip_address=request.remote_addr
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify({
            'message': 'Login successful',
            'access_token': access_token,
            'user': user.to_dict(include_profile=True)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@auth_bp.route('/me', methods=['GET'])
@jwt_required()
def get_current_user():
    """Get current authenticated user"""
    try:
        user_id = int(get_jwt_identity())  # Convert string to int for database query
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        return jsonify({
            'user': user.to_dict(include_profile=True)
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500
