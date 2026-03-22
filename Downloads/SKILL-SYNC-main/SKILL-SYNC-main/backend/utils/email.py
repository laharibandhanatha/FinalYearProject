"""
Email utility for sending OTP and other emails
"""

import os
import smtplib
import ssl
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from datetime import datetime
from flask import current_app


def send_email(to_email, subject, html_body, text_body=None, otp_code=None):
    """
    Send an email using SMTP
    
    Args:
        to_email: Recipient email address
        subject: Email subject
        html_body: HTML content of the email
        text_body: Plain text alternative (optional)
        otp_code: Optional OTP code for logging purposes
    
    Returns:
        tuple: (success, message)
    """
    mail_server = os.environ.get('MAIL_SERVER', 'smtp.gmail.com')
    mail_port = int(os.environ.get('MAIL_PORT', 587))
    mail_username = os.environ.get('MAIL_USERNAME') or 'bandhsrkr@gmail.com'
    mail_password = os.environ.get('MAIL_PASSWORD') or 'xnatbpvzksnoaidu'
    mail_sender = os.environ.get('MAIL_DEFAULT_SENDER', 'noreply@srit.ac.in')
    
    # If no SMTP credentials configured, log the email for development
    if not mail_username or not mail_password:
        print(f"\n{'='*60}")
        print(f"📧 EMAIL (Development Mode - Not Sent)")
        print(f"{'='*60}")
        print(f"To: {to_email}")
        print(f"Subject: {subject}")
        if otp_code:
            print(f"🔐 OTP Code: {otp_code}")
        print(f"\n--- Email Content ---")
        print(f"{text_body[:300]}..." if text_body else "No text body")
        print(f"{'='*60}")
        print(f"\n⚠️  TO SEND REAL EMAILS:")
        print(f"   1. Edit backend/.env file with your SMTP settings")
        print(f"   2. For Gmail: Use App Password (not regular password)")
        print(f"   3. Restart the backend server")
        print(f"{'='*60}\n")
        return True, "Email logged (SMTP not configured)"
    
    # Create message
    msg = MIMEMultipart('alternative')
    msg['From'] = mail_sender
    msg['To'] = to_email
    msg['Subject'] = subject
    msg['Date'] = datetime.now().strftime('%a, %d %b %Y %H:%M:%S %z')
    
    # Attach text and HTML parts
    if text_body:
        part1 = MIMEText(text_body, 'plain')
        msg.attach(part1)
    
    part2 = MIMEText(html_body, 'html')
    msg.attach(part2)
    
    print(f">>> Trying PORT 465 with SSL...")
    try:
        context = ssl.create_default_context()
        with smtplib.SMTP_SSL('smtp.gmail.com', 465, context=context) as server:
            print(f">>> LOGGING IN via SSL...")
            server.login(mail_username, mail_password)
            print(">>> SENDING MAIL via SSL...")
            server.sendmail(mail_sender, to_email, msg.as_string())
        return True, "Email sent successfully"
    except Exception as e:
        print(f">> SSL FAILED: {e}")
        
    # Fall back to original method
    print(">>> Trying PORT 587 with TLS...")
    
    try:
        # Create secure SSL context
        context = ssl.create_default_context()
        
        # Connect to server and send
        print(">>> CONNECTING TO SMTP...")
        with smtplib.SMTP(mail_server, mail_port) as server:
            print(">>> STARTING TLS...")
            server.starttls(context=context)  # Secure the connection
            print(f">>> LOGGING IN as {mail_username}...")
            server.login(mail_username, mail_password)
            print(">>> SENDING MAIL...")
            server.sendmail(mail_sender, to_email, msg.as_string())
        
        return True, "Email sent successfully"
        
    except Exception as e:
        return False, f"Failed to send email: {str(e)}"


def send_otp_email(email, otp_code, purpose='registration'):
    """
    Send OTP verification email
    
    Args:
        email: Recipient email
        otp_code: 6-digit OTP
        purpose: registration or password_reset
    
    Returns:
        tuple: (success, message)
    """
    if purpose == 'registration':
        subject = "Verify Your SKILLCREW Account - OTP"
        app_name = "SKILLCREW"
    else:
        subject = "Reset Your Password - OTP"
        app_name = "SKILLCREW"
    
    html_body = f"""
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #fdfbf7; margin: 0; padding: 20px;">
        <div style="max-width: 500px; margin: 0 auto; background-color: #ffffff; border-radius: 12px; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1); overflow: hidden;">
            <!-- Header -->
            <div style="background: linear-gradient(135deg, #b56f37 0%, #d98b45 100%); padding: 30px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: bold;">{app_name}</h1>
            </div>
            
            <!-- Content -->
            <div style="padding: 30px;">
                <h2 style="color: #563420; margin-top: 0;">Verify Your Email</h2>
                <p style="color: #6f563a; line-height: 1.6;">
                    Welcome to {app_name}! To complete your registration, please enter the following verification code:
                </p>
                
                <!-- OTP Code Box -->
                <div style="background-color: #faecd8; border: 2px dashed #d98b45; border-radius: 8px; padding: 20px; text-align: center; margin: 25px 0;">
                    <span style="font-size: 36px; font-weight: bold; color: #b56f37; letter-spacing: 8px;">{otp_code}</span>
                </div>
                
                <p style="color: #8b6f47; font-size: 14px;">
                    This code will expire in <strong>10 minutes</strong>.
                </p>
                
                <p style="color: #a88a58; font-size: 12px; margin-top: 25px;">
                    If you didn't request this code, please ignore this email. 
                    Your account will not be created until you verify your email.
                </p>
            </div>
            
            <!-- Footer -->
            <div style="background-color: #faf6ed; padding: 20px; text-align: center; border-top: 1px solid #e8d9b8;">
                <p style="color: #a88a58; font-size: 12px; margin: 0;">
                    © {datetime.now().year} {app_name}. All rights reserved.
                </p>
            </div>
        </div>
    </body>
    </html>
    """
    
    text_body = f"""
    Welcome to {app_name}!
    
    To complete your registration, please use the following verification code:
    
    {otp_code}
    
    This code will expire in 10 minutes.
    
    If you didn't request this code, please ignore this email.
    """
    
    return send_email(email, subject, html_body, text_body, otp_code)
