"""
Email service using Resend API for XSkill
"""
import os
from dotenv import load_dotenv

load_dotenv()

try:
    import resend
    resend_available = True
except ImportError:
    resend_available = False
    print("Warning: resend package not installed")

# Initialize Resend
resend_api_key = os.getenv("RESEND_API_KEY")
resend_from_email = os.getenv("RESEND_FROM_EMAIL")

if resend_api_key and resend_available:
    resend.api_key = resend_api_key

async def send_verification_email(email: str, name: str, verification_token: str) -> bool:
    """Send email verification email using Resend"""
    if not resend_available:
        print("Resend package not installed")
        return False
    
    if not resend_api_key:
        print("Resend API key not configured")
        return False
    
    try:
        frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
        verification_link = f"{frontend_url}/verify-email?token={verification_token}"
        
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Verify Your Email - XSkill</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                <h1 style="color: white; margin: 0;">Welcome to XSkill!</h1>
            </div>
            <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                <p>Hi {name},</p>
                <p>Thank you for signing up for XSkill! Please verify your email address to complete your registration.</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{verification_link}" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">Verify Email Address</a>
                </div>
                <p>Or copy and paste this link into your browser:</p>
                <p style="word-break: break-all; color: #667eea; font-size: 12px;">{verification_link}</p>
                <p style="margin-top: 30px; font-size: 12px; color: #666;">This link will expire in 24 hours.</p>
                <p style="margin-top: 20px; font-size: 12px; color: #666;">If you didn't create an account, please ignore this email.</p>
            </div>
            <div style="text-align: center; margin-top: 20px; color: #666; font-size: 12px;">
                <p>© 2024 XSkill. All rights reserved.</p>
            </div>
        </body>
        </html>
        """
        
        params = {
            "from": resend_from_email,
            "to": [email],
            "subject": "Verify Your Email - XSkill",
            "html": html_content,
        }
        
        email_response = resend.Emails.send(params)
        print(f"Verification email sent successfully to {email}")
        return True
    except Exception as e:
        print(f"Error sending verification email to {email}: {str(e)}")
        return False

async def send_password_reset_email(email: str, reset_token: str) -> bool:
    """Send password reset email using Resend"""
    if not resend_available:
        print("Resend package not installed")
        return False
    
    if not resend_api_key:
        print("Resend API key not configured")
        return False
    
    try:
        frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
        reset_link = f"{frontend_url}/reset-password?token={reset_token}"
        
        html_content = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>Reset Your Password - XSkill</title>
        </head>
        <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
            <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
                <h1 style="color: white; margin: 0;">Reset Your Password</h1>
            </div>
            <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
                <p>You requested to reset your password for your XSkill account.</p>
                <div style="text-align: center; margin: 30px 0;">
                    <a href="{reset_link}" style="background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; display: inline-block; font-weight: bold;">Reset Password</a>
                </div>
                <p>Or copy and paste this link into your browser:</p>
                <p style="word-break: break-all; color: #667eea; font-size: 12px;">{reset_link}</p>
                <p style="margin-top: 30px; font-size: 12px; color: #666;">This link will expire in 1 hour.</p>
                <p style="margin-top: 20px; font-size: 12px; color: #666;">If you didn't request this, please ignore this email.</p>
            </div>
            <div style="text-align: center; margin-top: 20px; color: #666; font-size: 12px;">
                <p>© 2024 XSkill. All rights reserved.</p>
            </div>
        </body>
        </html>
        """
        
        params = {
            "from": resend_from_email,
            "to": [email],
            "subject": "Reset Your Password - XSkill",
            "html": html_content,
        }
        
        email_response = resend.Emails.send(params)
        print(f"Password reset email sent successfully to {email}")
        return True
    except Exception as e:
        print(f"Error sending password reset email to {email}: {str(e)}")
        return False

