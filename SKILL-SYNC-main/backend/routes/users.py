"""
User management routes
"""

from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity
from extensions import db
from models.user import User, Role
from models.analytics import SystemLog
from utils.decorators import admin_required, mentor_or_admin_required
from datetime import datetime

users_bp = Blueprint('users', __name__)

@users_bp.route('', methods=['GET'])
@jwt_required()
@mentor_or_admin_required
def get_users():
    """Get all users (mentor/admin only)"""
    try:
        users = User.query.all()
        return jsonify({
            'users': [user.to_dict() for user in users]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@users_bp.route('/<int:user_id>', methods=['GET'])
@jwt_required()
def get_user(user_id):
    """Get user by ID"""
    try:
        current_user_id = int(get_jwt_identity())  # Convert string to int for database query
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        # Users can only view their own profile unless they're admin/mentor
        current_user = User.query.get(current_user_id)
        if user_id != current_user_id and current_user.role.name not in ['admin', 'mentor']:
            return jsonify({'error': 'Unauthorized'}), 403
        
        return jsonify({
            'user': user.to_dict(include_profile=True)
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@users_bp.route('/<int:user_id>/activate', methods=['POST'])
@jwt_required()
@admin_required
def activate_user(user_id):
    """Activate/deactivate user (admin only)"""
    try:
        user = User.query.get(user_id)
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        data = request.get_json()
        user.is_active = data.get('is_active', True)
        db.session.commit()
        
        return jsonify({
            'message': 'User status updated',
            'user': user.to_dict()
        }), 200
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@users_bp.route('/pending', methods=['GET'])
@jwt_required()
@mentor_or_admin_required
def get_pending_users():
    """Get all pending users (mentor/admin only)"""
    try:
        pending_users = User.query.filter_by(approval_status='pending').all()
        return jsonify({
            'users': [user.to_dict() for user in pending_users]
        }), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500


@users_bp.route('/<int:user_id>/approve', methods=['POST'])
@jwt_required()
@mentor_or_admin_required
def approve_user(user_id):
    """Approve a pending user (mentor/admin only)"""
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        if user.approval_status != 'pending':
            return jsonify({'error': 'User is not in pending status'}), 400
        
        user.approval_status = 'approved'
        user.is_approved = True
        user.approved_by = current_user_id
        user.approved_at = datetime.utcnow()
        
        log = SystemLog(
            user_id=user.id,
            action='user_approved',
            entity_type='user',
            entity_id=user.id,
            details=f'Approved by user ID: {current_user_id}'
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify({
            'message': 'User approved successfully',
            'user': user.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@users_bp.route('/<int:user_id>/reject', methods=['POST'])
@jwt_required()
@mentor_or_admin_required
def reject_user(user_id):
    """Reject a pending user (mentor/admin only)"""
    try:
        current_user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'error': 'User not found'}), 404
        
        if user.approval_status != 'pending':
            return jsonify({'error': 'User is not in pending status'}), 400
        
        data = request.get_json()
        reason = data.get('reason', '')
        
        user.approval_status = 'rejected'
        user.is_approved = False
        user.approved_by = current_user_id
        user.approved_at = datetime.utcnow()
        user.rejected_reason = reason
        
        log = SystemLog(
            user_id=user.id,
            action='user_rejected',
            entity_type='user',
            entity_id=user.id,
            details=f'Rejected by user ID: {current_user_id}. Reason: {reason}'
        )
        db.session.add(log)
        db.session.commit()
        
        return jsonify({
            'message': 'User rejected',
            'user': user.to_dict()
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500
