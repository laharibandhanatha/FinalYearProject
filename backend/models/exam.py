"""
Exam models for dynamic AI proctored exams.
"""

from extensions import db
from datetime import datetime

class ExamQuestion(db.Model):
    __tablename__ = 'exam_questions'

    id = db.Column(db.Integer, primary_key=True)
    skill = db.Column(db.String(100), nullable=False, index=True)
    title = db.Column(db.String(255), nullable=False)
    type = db.Column(db.String(50), nullable=False) # 'MCQ', 'Short Answer', 'Coding'
    problem_statement = db.Column(db.Text)
    
    # For MCQ
    options_json = db.Column(db.Text) # JSON: {"A": "...", "B": "..."}
    correct_answer = db.Column(db.String(10)) 
    
    # For Coding
    sample_input = db.Column(db.Text)
    sample_output = db.Column(db.Text)
    test_cases_json = db.Column(db.Text)
    
    status = db.Column(db.String(50), default='approved') # 'pending', 'approved', 'rejected'  (From AI)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def to_dict(self):
        import json
        return {
            'id': self.id,
            'skill': self.skill,
            'title': self.title,
            'type': self.type,
            'problem_statement': self.problem_statement,
            'options': json.loads(self.options_json) if self.options_json else None,
            'correct_answer': self.correct_answer,
            'sample_input': self.sample_input,
            'sample_output': self.sample_output,
            'test_cases': json.loads(self.test_cases_json) if self.test_cases_json else None,
            'status': self.status
        }

class ExamResult(db.Model):
    __tablename__ = 'exam_results'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    skill = db.Column(db.String(100), nullable=False)
    
    answers_json = db.Column(db.Text)  # JSON: {question_id: "answer"}
    score = db.Column(db.Float)
    
    proctoring_flags = db.Column(db.Integer, default=0)
    proctoring_logs_json = db.Column(db.Text) # JSON: [{"time": "...", "msg": "..."}]
    
    status = db.Column(db.String(50), default='Submitted') # 'In Progress', 'Submitted', 'Graded'
    overridden_score = db.Column(db.Float)
    mentor_feedback = db.Column(db.Text)
    
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship('User', foreign_keys=[user_id])

    def to_dict(self):
        import json
        return {
            'id': self.id,
            'user_id': self.user_id,
            'user_name': self.user.full_name if self.user else None,
            'skill': self.skill,
            'answers': json.loads(self.answers_json) if self.answers_json else None,
            'score': self.score,
            'proctoring_flags': self.proctoring_flags,
            'proctoring_logs': json.loads(self.proctoring_logs_json) if self.proctoring_logs_json else None,
            'status': self.status,
            'overridden_score': self.overridden_score,
            'mentor_feedback': self.mentor_feedback,
            'timestamp': self.timestamp.isoformat() if self.timestamp else None
        }
