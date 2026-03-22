"""
Migration script to add approval columns to users table and create admin user.
Run: python migrate_approval.py (from backend directory)
"""
import sqlite3
import os

def migrate():
    db_path = os.path.join(os.path.dirname(__file__), 'instance', 'synapselink.db')
    
    if not os.path.exists(db_path):
        print(f"Database not found at {db_path}")
        return
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # Check existing columns
    cursor.execute("PRAGMA table_info(users)")
    columns = [col[1] for col in cursor.fetchall()]
    print(f"Existing columns: {columns}")
    
    # Add new columns if they don't exist
    new_columns = [
        ("approval_status", "VARCHAR(20) DEFAULT 'pending'"),
        ("is_approved", "BOOLEAN DEFAULT 0"),
        ("approved_by", "INTEGER"),
        ("approved_at", "DATETIME"),
        ("rejected_reason", "VARCHAR(255)")
    ]
    
    for col_name, col_type in new_columns:
        if col_name not in columns:
            try:
                cursor.execute(f"ALTER TABLE users ADD COLUMN {col_name} {col_type}")
                print(f"Added column: {col_name}")
            except Exception as e:
                print(f"Error adding {col_name}: {e}")
        else:
            print(f"Column {col_name} already exists")
    
    conn.commit()
    
    # Create admin user
    import hashlib
    password_hash = hashlib.sha256('123456'.encode()).hexdigest()
    
    # Check if admin role exists
    cursor.execute("SELECT id FROM roles WHERE name = 'admin'")
    role = cursor.fetchone()
    if not role:
        cursor.execute("INSERT INTO roles (name, description) VALUES ('admin', 'Admin user')")
        cursor.execute("INSERT INTO roles (name, description) VALUES ('mentor', 'Mentor user')")
        cursor.execute("INSERT INTO roles (name, description) VALUES ('student', 'Student user')")
        conn.commit()
        cursor.execute("SELECT id FROM roles WHERE name = 'admin'")
        role = cursor.fetchone()
    
    role_id = role[0]
    
    # Check if user already exists
    cursor.execute("SELECT id FROM users WHERE email = '224g1a3244@srit.ac.in'")
    existing = cursor.fetchone()
    
    if existing:
        # Update existing user to admin
        cursor.execute("""
            UPDATE users SET 
                role_id = ?,
                approval_status = 'approved',
                is_approved = 1
            WHERE email = '224g1a3244@srit.ac.in'
        """, (role_id,))
        print("Updated existing user to admin")
    else:
        cursor.execute("""
            INSERT INTO users (email, password_hash, first_name, last_name, role_id, is_active, approval_status, is_approved)
            VALUES (?, ?, ?, ?, ?, 1, 'approved', 1)
        """, ('224g1a3244@srit.ac.in', password_hash, 'Admin', 'User', role_id))
        print("Created admin user")
    
    conn.commit()
    conn.close()
    print("\nDone! Admin user created with email 224g1a3244@srit.ac.in and password 123456")

if __name__ == '__main__':
    migrate()