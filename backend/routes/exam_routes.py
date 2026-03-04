from flask import Blueprint, request, jsonify
from extensions import db
from models.exam import ExamQuestion, ExamResult
from models.student_skill import StudentSkill
from flask_jwt_extended import jwt_required, get_jwt_identity
import json
from datetime import datetime
import json

exam_bp = Blueprint('exam', __name__)

@exam_bp.route('/questions', methods=['GET'])
@jwt_required()
def get_questions():
    skill = request.args.get('skill')
    if not skill:
        return jsonify({"error": "Skill required"}), 400
    
    # Get approved questions for this skill
    questions = ExamQuestion.query.filter_by(skill=skill, status='approved').all()
    if not questions:
        # For prototype, we generate mock ones if none exist in DB so the UI works smoothly.
        # But wait, mentor adds questions here. Let's return what we have.
        return jsonify([])
    return jsonify([q.to_dict() for q in questions])

@exam_bp.route('/questions', methods=['POST'])
@jwt_required()
def add_question():
    data = request.json
    
    q = ExamQuestion(
        skill=data.get('skill'),
        title=data.get('title'),
        type=data.get('type'),
        problem_statement=data.get('problem_statement', ''),
        options_json=json.dumps(data.get('options')) if data.get('options') else None,
        correct_answer=data.get('correct_answer'),
        sample_input=data.get('sample_input'),
        sample_output=data.get('sample_output'),
        test_cases_json=json.dumps(data.get('test_cases')) if data.get('test_cases') else None,
        status=data.get('status', 'approved')
    )
    db.session.add(q)
    db.session.commit()
    return jsonify(q.to_dict()), 201

@exam_bp.route('/submit', methods=['POST'])
@jwt_required()
def submit_exam():
    user_id = get_jwt_identity()
    data = request.json
    
    result = ExamResult(
        user_id=user_id,
        skill=data.get('skill'),
        answers_json=json.dumps(data.get('answers')),
        score=data.get('score'), # Auto-graded score from frontend or backend
        proctoring_flags=data.get('flags', 0),
        proctoring_logs_json=json.dumps(data.get('logs', [])),
        status='Submitted'
    )
    db.session.add(result)
    
    # Update StudentSkill
    score = data.get('score', 0)
    skill_name = data.get('skill')
    if skill_name:
        student_skill = StudentSkill.query.filter_by(user_id=user_id, skill_name=skill_name).first()
        if not student_skill:
            student_skill = StudentSkill(user_id=user_id, skill_name=skill_name)
            db.session.add(student_skill)
            
        student_skill.assessment_score = score
        student_skill.assessed_at = datetime.utcnow()
        try:
            student_skill.status = 'passed' if float(score) >= 60 else 'failed'
        except (ValueError, TypeError):
            student_skill.status = 'failed'

    db.session.commit()
    return jsonify(result.to_dict()), 201

@exam_bp.route('/results', methods=['GET'])
@jwt_required()
def get_results():
    # If mentor, get all. If student, get own.
    # In this prototype, we'll just return all for mentor page, and student fetches own via query
    user_id = get_jwt_identity()
    role = request.args.get('role')
    
    if role == 'mentor':
        results = ExamResult.query.all()
    else:
        results = ExamResult.query.filter_by(user_id=user_id).all()
        
    return jsonify([r.to_dict() for r in results])

@exam_bp.route('/evaluate/<int:result_id>', methods=['POST'])
@jwt_required()
def evaluate_result(result_id):
    result = ExamResult.query.get_or_404(result_id)
    data = request.json
    
    if 'overridden_score' in data:
        result.overridden_score = data['overridden_score']
    if 'feedback' in data:
        result.mentor_feedback = data['feedback']
    result.status = 'Graded'
    
    # Update StudentSkill if score overridden
    if 'overridden_score' in data:
        score = data['overridden_score']
        student_skill = StudentSkill.query.filter_by(user_id=result.user_id, skill_name=result.skill).first()
        if student_skill:
            student_skill.assessment_score = score
            try:
                student_skill.status = 'passed' if float(score) >= 60 else 'failed'
            except (ValueError, TypeError):
                student_skill.status = 'failed'
    
    db.session.commit()
    return jsonify(result.to_dict()), 200
