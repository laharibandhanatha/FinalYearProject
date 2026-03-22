"""
SMS utility for sending OTP via phone
"""

import os

def send_sms(phone_number, message):
    """
    Send SMS using Twilio
    
    Required environment variables:
    - TWILIO_ACCOUNT_SID
    - TWILIO_AUTH_TOKEN
    - TWILIO_PHONE_NUMBER
    
    Args:
        phone_number: Recipient phone number (with country code, e.g., +1234567890)
        message: SMS message content
    
    Returns:
        tuple: (success, message)
    """
    try:
        from twilio.rest import Client
    except ImportError:
        print(">>> Twilio not installed. Install with: pip install twilio")
        return False, "SMS service not configured"
    
    account_sid = os.environ.get('TWILIO_ACCOUNT_SID')
    auth_token = os.environ.get('TWILIO_AUTH_TOKEN')
    twilio_phone = os.environ.get('TWILIO_PHONE_NUMBER')
    
    if not account_sid or not auth_token or not twilio_phone:
        print(">>> Twilio credentials not configured")
        return False, "SMS service not configured"
    
    try:
        client = Client(account_sid, auth_token)
        message = client.messages.create(
            body=message,
            from_=twilio_phone,
            to=phone_number
        )
        print(f">>> SMS sent successfully: {message.sid}")
        return True, "SMS sent successfully"
    except Exception as e:
        print(f">>> SMS FAILED: {e}")
        return False, f"Failed to send SMS: {str(e)}"


def send_otp_sms(phone_number, otp_code, purpose='registration'):
    """
    Send OTP via SMS
    
    Args:
        phone_number: Recipient phone number
        otp_code: 6-digit OTP
        purpose: registration or password_reset
    
    Returns:
        tuple: (success, message)
    """
    if purpose == 'registration':
        message = f"Your SKILLCREW verification code is: {otp_code}. This code expires in 10 minutes."
    else:
        message = f"Your SKILLCREW password reset code is: {otp_code}. This code expires in 10 minutes."
    
    return send_sms(phone_number, message)


def format_phone_number(phone):
    """
    Format phone number to include country code
    Assumes Indian numbers (+91) if not already included
    """
    phone = ''.join(filter(str.isdigit, phone))
    
    if not phone.startswith('+'):
        if len(phone) == 10:
            return f"+91{phone}"
        elif len(phone) == 12 and phone.startswith('91'):
            return f"+{phone}"
        return f"+{phone}"
    return f"+{phone}"