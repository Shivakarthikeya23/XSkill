from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
import os
from dotenv import load_dotenv
from supabase import create_client
import uuid
from jose import JWTError, jwt
import secrets
# Import email service
try:
    from email_service import send_verification_email, send_password_reset_email
except ImportError as e:
    # Fallback if email_service module not found
    print(f"Warning: email_service module not found ({e}), using fallback")
    async def send_verification_email(email: str, name: str, token: str):
        print(f"Would send verification email to {email} with token {token[:10]}...")
        return False
    async def send_password_reset_email(email: str, token: str):
        print(f"Would send reset email to {email} with token {token[:10]}...")
        return False

load_dotenv()

app = FastAPI(title="XSkill API", version="1.0.0")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("CORS_ORIGINS", "http://localhost:3000").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Supabase clients
supabase = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_KEY")
)

# Admin client for operations requiring service key
supabase_admin = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_SERVICE_KEY", os.getenv("SUPABASE_KEY"))
)

# Resend email configuration
resend_api_key = os.getenv("RESEND_API_KEY")
resend_from_email = os.getenv("RESEND_FROM_EMAIL")

# JWT security
security = HTTPBearer()

# Pydantic models
class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str
    bio: Optional[str] = None

class UserUpdate(BaseModel):
    name: Optional[str] = None
    age: Optional[int] = None
    bio: Optional[str] = None
    profile_pic: Optional[str] = None
    skills_to_teach: Optional[List[Dict[str, str]]] = None
    skills_to_learn: Optional[List[str]] = None
    activity_type: Optional[str] = None

class SkillToTeach(BaseModel):
    skill: str
    experience_level: str  # Beginner, Intermediate, Professional

class SessionCreate(BaseModel):
    teacher_id: str
    skill: str
    scheduled_at: datetime

class SessionUpdate(BaseModel):
    status: Optional[str] = None
    rating: Optional[int] = None

class CreditPurchase(BaseModel):
    amount: int

class VerificationDocUpload(BaseModel):
    skill: str
    file_path: str

# Helper functions
def get_user_from_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    """Extract user from JWT token"""
    try:
        token = credentials.credentials
        # Verify token with Supabase
        user_response = supabase.auth.get_user(token)
        if not user_response or not user_response.user:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_response.user
    except HTTPException:
        raise
    except Exception as e:
        print(f"Auth error: {str(e)}")
        raise HTTPException(status_code=401, detail=f"Invalid authentication credentials: {str(e)}")

def get_credits_for_experience(experience_level: str) -> int:
    """Calculate credits based on experience level"""
    credit_map = {
        "Beginner": 1,
        "Intermediate": 2,
        "Professional": 3
    }
    return credit_map.get(experience_level, 1)


def calculate_xscore(user_id: str) -> float:
    """Calculate Xscore (exchange score) for a user"""
    try:
        # Get user's sessions
        sessions_response = supabase.table("sessions").select("*").or_(f"teacher_id.eq.{user_id},learner_id.eq.{user_id}").execute()
        sessions = sessions_response.data if sessions_response.data else []
        
        if not sessions:
            return 0.0
        
        completed_sessions = [s for s in sessions if s.get("status") == "completed"]
        if not completed_sessions:
            return 0.0
        
        # Average rating
        ratings = [s.get("rating") for s in completed_sessions if s.get("rating")]
        avg_rating = sum(ratings) / len(ratings) if ratings else 0
        
        # Consistency (sessions attended vs scheduled)
        total_scheduled = len([s for s in sessions if s.get("status") in ["scheduled", "completed"]])
        consistency = len(completed_sessions) / total_scheduled if total_scheduled > 0 else 0
        
        # Credit balance ratio (normalized)
        user_response = supabase.table("users").select("credits").eq("id", user_id).execute()
        credits = user_response.data[0].get("credits", 0) if user_response.data else 0
        credit_ratio = min(credits / 100, 1.0)  # Normalize to 0-1
        
        # Calculate Xscore (weighted formula)
        xscore = (
            avg_rating * 2.0 +  # Rating is most important (0-10)
            consistency * 3.0 +  # Consistency (0-3)
            credit_ratio * 1.0    # Credit balance (0-1)
        ) / 6.0 * 10  # Scale to 0-10
        
        return round(xscore, 2)
    except Exception as e:
        print(f"Error calculating Xscore: {e}")
        return 0.0

# Auth endpoints
@app.post("/api/auth/signup")
async def signup(user_data: UserCreate):
    """Sign up a new user"""
    try:
        # Create user in Supabase Auth (disable email confirmation since we'll handle it)
        auth_response = supabase.auth.sign_up({
            "email": user_data.email,
            "password": user_data.password,
            "options": {
                "data": {
                    "name": user_data.name
                },
                "email_redirect_to": f"{os.getenv('FRONTEND_URL', 'http://localhost:3000')}/verify-email"
            }
        })
        
        if not auth_response.user:
            raise HTTPException(status_code=400, detail="Failed to create user")
        
        # Create a JWT token for email verification
        jwt_secret = os.getenv("JWT_SECRET", "your-secret-key-change-in-production")
        token_data = {
            "user_id": auth_response.user.id,
            "email": user_data.email,
            "exp": int((datetime.now() + timedelta(hours=24)).timestamp())
        }
        try:
            confirmation_token = jwt.encode(token_data, jwt_secret, algorithm="HS256")
        except Exception as token_error:
            print(f"Token creation error: {token_error}")
            confirmation_token = secrets.token_urlsafe(32)
        
        # Create user profile in database
        profile_data = {
            "id": auth_response.user.id,
            "name": user_data.name,
            "email": user_data.email,
            "bio": user_data.bio or "",
            "credits": 10,  # Starting credits
        }
        
        # Add optional columns if they exist in schema
        try:
            # Try with new schema first
            profile_data["xscore"] = 0.0
            profile_data["activity_type"] = "learner"
            supabase.table("users").insert(profile_data).execute()
        except Exception as schema_error:
            # Fallback to old schema if new columns don't exist
            if "activity_type" in str(schema_error) or "xscore" in str(schema_error):
                profile_data_fallback = {
                    "id": auth_response.user.id,
                    "name": user_data.name,
                    "email": user_data.email,
                    "bio": user_data.bio or "",
                    "credits": 10,
                    "swap_score": 0.0  # Use old column name
                }
                supabase.table("users").insert(profile_data_fallback).execute()
            else:
                raise
        
        # Send verification email via Resend
        email_sent = await send_verification_email(
            user_data.email,
            user_data.name,
            confirmation_token
        )
        
        if not email_sent:
            print("Warning: Verification email could not be sent, but user was created")
        
        return {
            "user": auth_response.user,
            "access_token": auth_response.session.access_token if auth_response.session else None,
            "email_sent": email_sent,
            "message": "Account created! Please check your email to verify your account."
        }
    except Exception as e:
        print(f"Signup error: {str(e)}")
        raise HTTPException(status_code=400, detail=str(e))

class LoginRequest(BaseModel):
    email: EmailStr
    password: str

@app.post("/api/auth/login")
async def login(login_data: LoginRequest):
    """Login user"""
    try:
        response = supabase.auth.sign_in_with_password({
            "email": login_data.email,
            "password": login_data.password
        })
        
        if not response.user:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        # Ensure user profile exists
        try:
            profile_response = supabase.table("users").select("*").eq("id", response.user.id).execute()
            if not profile_response.data:
                # Create profile if missing
                user_metadata = response.user.user_metadata or {}
                name = (
                    user_metadata.get("name") or 
                    user_metadata.get("full_name") or 
                    (login_data.email.split("@")[0] if login_data.email else "User")
                )
                profile_data = {
                    "id": response.user.id,
                    "name": name,
                    "email": login_data.email,
                    "bio": "",
                    "credits": 10,
                    "skills_to_teach": [],
                    "skills_to_learn": []
                }
                
                # Try with new schema first
                try:
                    profile_data["xscore"] = 0.0
                    profile_data["activity_type"] = "learner"
                    supabase.table("users").insert(profile_data).execute()
                except Exception as schema_error:
                    # Fallback to old schema
                    if "activity_type" in str(schema_error) or "xscore" in str(schema_error):
                        profile_data_fallback = {
                            "id": response.user.id,
                            "name": name,
                            "email": login_data.email,
                            "bio": "",
                            "credits": 10,
                            "swap_score": 0.0,
                            "skills_to_teach": [],
                            "skills_to_learn": []
                        }
                        supabase.table("users").insert(profile_data_fallback).execute()
                    else:
                        raise
        except Exception as profile_error:
            print(f"Profile check error: {profile_error}")
        
        return {
            "user": response.user,
            "access_token": response.session.access_token
        }
    except Exception as e:
        print(f"Login error: {str(e)}")
        raise HTTPException(status_code=401, detail="Invalid credentials")

@app.post("/api/auth/logout")
async def logout(user=Depends(get_user_from_token)):
    """Logout user"""
    try:
        supabase.auth.sign_out()
        return {"message": "Logged out successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/auth/verify-email")
async def verify_email_token(token: str):
    """Verify email using JWT token"""
    try:
        jwt_secret = os.getenv("JWT_SECRET", "your-secret-key-change-in-production")
        
        # Decode token
        payload = jwt.decode(token, jwt_secret, algorithms=["HS256"])
        user_id = payload.get("user_id")
        email = payload.get("email")
        exp = payload.get("exp")
        
        # Check if token is expired
        if exp and datetime.now().timestamp() > exp:
            raise HTTPException(status_code=400, detail="Verification link has expired")
        
        if not user_id or not email:
            raise HTTPException(status_code=400, detail="Invalid verification token")
        
        # Mark user as verified in Supabase
        try:
            # Use admin client to confirm email
            admin_response = supabase_admin.auth.admin.update_user_by_id(
                user_id,
                {"email_confirm": True}
            )
            print(f"Email confirmed for user {user_id}")
        except Exception as admin_error:
            print(f"Admin update error (may need service key): {admin_error}")
            # Continue anyway - the token verification is valid
        
        return {
            "verified": True,
            "message": "Email verified successfully",
            "user_id": user_id,
            "email": email
        }
    except JWTError:
        raise HTTPException(status_code=400, detail="Invalid verification token")
    except Exception as e:
        print(f"Verification error: {str(e)}")
        raise HTTPException(status_code=400, detail=f"Verification failed: {str(e)}")

@app.post("/api/auth/forgot-password")
async def forgot_password(email: EmailStr):
    """Send password reset email"""
    try:
        # Generate reset token
        reset_token = secrets.token_urlsafe(32)
        frontend_url = os.getenv("FRONTEND_URL", "http://localhost:3000")
        reset_link = f"{frontend_url}/reset-password?token={reset_token}"
        
        # Send email via Resend
        await send_password_reset_email(email, reset_token)
        
        # Also use Supabase's built-in reset
        supabase.auth.reset_password_for_email(email, {
            "redirect_to": f"{frontend_url}/reset-password"
        })
        return {"message": "If the email exists, a password reset link has been sent"}
    except Exception as e:
        # Don't reveal if email exists or not for security
        return {"message": "If the email exists, a password reset link has been sent"}

# User endpoints
@app.get("/api/users/{user_id}")
async def get_user(user_id: str):
    """Get user profile - auto-creates profile if missing (for OAuth users)"""
    try:
        response = supabase.table("users").select("*").eq("id", user_id).execute()
        
        # If user profile doesn't exist, create it (for OAuth users)
        if not response.data or len(response.data) == 0:
            # Get user info from auth using admin client
            try:
                auth_user = supabase_admin.auth.admin.get_user_by_id(user_id)
                if not auth_user or not auth_user.user:
                    raise Exception("User not found in auth")
                
                user_metadata = auth_user.user.user_metadata or {}
                email = auth_user.user.email or ""
                # Try to get name from various sources
                name = (
                    user_metadata.get("name") or 
                    user_metadata.get("full_name") or 
                    user_metadata.get("preferred_username") or
                    (email.split("@")[0] if email else "User")
                )
                
                # Create profile
                profile_data = {
                    "id": user_id,
                    "name": name,
                    "email": email,
                    "bio": "",
                    "credits": 10,  # Starting credits
                    "skills_to_teach": [],
                    "skills_to_learn": []
                }
                
                # Try with new schema first
                try:
                    profile_data["xscore"] = 0.0
                    profile_data["activity_type"] = "learner"
                    supabase.table("users").insert(profile_data).execute()
                except Exception as schema_error:
                    # Fallback to old schema if new columns don't exist
                    if "activity_type" in str(schema_error) or "xscore" in str(schema_error):
                        profile_data_fallback = {
                            "id": user_id,
                            "name": name,
                            "email": email,
                            "bio": "",
                            "credits": 10,
                            "swap_score": 0.0,
                            "skills_to_teach": [],
                            "skills_to_learn": []
                        }
                        supabase.table("users").insert(profile_data_fallback).execute()
                    else:
                        raise
                
                # Fetch the newly created profile
                response = supabase.table("users").select("*").eq("id", user_id).execute()
                if not response.data:
                    raise HTTPException(status_code=500, detail="Failed to create user profile")
            except Exception as auth_error:
                # If we can't get auth user, create with minimal data
                profile_data = {
                    "id": user_id,
                    "name": "User",
                    "email": "",
                    "bio": "",
                    "credits": 10,
                    "skills_to_teach": [],
                    "skills_to_learn": []
                }
                try:
                    # Try with new schema first
                    try:
                        profile_data["xscore"] = 0.0
                        profile_data["activity_type"] = "learner"
                        supabase.table("users").insert(profile_data).execute()
                    except Exception as schema_error:
                        # Fallback to old schema
                        if "activity_type" in str(schema_error) or "xscore" in str(schema_error):
                            profile_data_fallback = {
                                "id": user_id,
                                "name": "User",
                                "email": "",
                                "bio": "",
                                "credits": 10,
                                "swap_score": 0.0,
                                "skills_to_teach": [],
                                "skills_to_learn": []
                            }
                            supabase.table("users").insert(profile_data_fallback).execute()
                        else:
                            raise
                    response = supabase.table("users").select("*").eq("id", user_id).execute()
                except Exception as insert_error:
                    raise HTTPException(status_code=400, detail=f"Failed to create profile: {str(insert_error)}")
        
        user_data = response.data[0] if response.data else None
        if not user_data:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Map swap_score to xscore if needed (for backward compatibility)
        if "swap_score" in user_data and "xscore" not in user_data:
            user_data["xscore"] = user_data.get("swap_score", 0.0)
        
        return user_data
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in get_user: {str(e)}")
        raise HTTPException(status_code=400, detail=f"Failed to get user: {str(e)}")

@app.patch("/api/users/{user_id}")
async def update_user(user_id: str, user_data: UserUpdate, user=Depends(get_user_from_token)):
    """Update user profile"""
    if user.id != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    try:
        update_data = user_data.dict(exclude_unset=True)
        response = supabase.table("users").update(update_data).eq("id", user_id).execute()
        return response.data[0] if response.data else {}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/users/{user_id}/upload-verification-doc")
async def upload_verification_doc(user_id: str, doc_data: VerificationDocUpload, user=Depends(get_user_from_token)):
    """Upload verification document"""
    if user.id != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    try:
        doc_record = {
            "user_id": user_id,
            "skill": doc_data.skill,
            "file_path": doc_data.file_path,
            "verified": False
        }
        response = supabase.table("verification_docs").insert(doc_record).execute()
        return response.data[0] if response.data else {}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Sessions endpoints
@app.get("/api/sessions")
async def get_sessions(user=Depends(get_user_from_token)):
    """Get user's sessions"""
    try:
        # Simplified query without foreign key joins
        response = supabase.table("sessions").select("*").or_(f"teacher_id.eq.{user.id},learner_id.eq.{user.id}").order("created_at", desc=True).execute()
        
        sessions = response.data if response.data else []
        # Fetch teacher and learner info separately
        for session in sessions:
            # Fetch teacher
            if session.get("teacher_id"):
                try:
                    teacher_response = supabase.table("users").select("*").eq("id", session["teacher_id"]).execute()
                    if teacher_response.data:
                        teacher = teacher_response.data[0]
                        if "swap_score" in teacher and "xscore" not in teacher:
                            teacher["xscore"] = teacher.get("swap_score", 0.0)
                        session["teacher"] = teacher
                except Exception:
                    session["teacher"] = None
            
            # Fetch learner
            if session.get("learner_id"):
                try:
                    learner_response = supabase.table("users").select("*").eq("id", session["learner_id"]).execute()
                    if learner_response.data:
                        learner = learner_response.data[0]
                        if "swap_score" in learner and "xscore" not in learner:
                            learner["xscore"] = learner.get("swap_score", 0.0)
                        session["learner"] = learner
                except Exception:
                    session["learner"] = None
        
        return sessions
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in get_sessions: {str(e)}")
        return []  # Return empty array instead of error

@app.post("/api/sessions")
async def create_session(session_data: SessionCreate, user=Depends(get_user_from_token)):
    """Schedule a new session"""
    if user.id == session_data.teacher_id:
        raise HTTPException(status_code=400, detail="Cannot schedule session with yourself")
    
    try:
        # Get teacher's experience level for the skill
        teacher_response = supabase.table("users").select("skills_to_teach").eq("id", session_data.teacher_id).execute()
        if not teacher_response.data:
            raise HTTPException(status_code=404, detail="Teacher not found")
        
        skills = teacher_response.data[0].get("skills_to_teach", [])
        skill_data = next((s for s in skills if s.get("skill") == session_data.skill), None)
        
        if not skill_data:
            raise HTTPException(status_code=400, detail="Teacher does not teach this skill")
        
        experience_level = skill_data.get("experience_level", "Beginner")
        credits_needed = get_credits_for_experience(experience_level)
        
        # Check learner has enough credits
        learner_response = supabase.table("users").select("credits").eq("id", user.id).execute()
        learner_credits = learner_response.data[0].get("credits", 0) if learner_response.data else 0
        
        if learner_credits < credits_needed:
            raise HTTPException(status_code=400, detail="Insufficient credits")
        
        # Create session
        session_record = {
            "teacher_id": session_data.teacher_id,
            "learner_id": user.id,
            "skill": session_data.skill,
            "status": "scheduled",
            "credits_exchanged": credits_needed,
            "scheduled_at": session_data.scheduled_at.isoformat()
        }
        
        session_response = supabase.table("sessions").insert(session_record).execute()
        session = session_response.data[0] if session_response.data else {}
        
        # Deduct credits from learner
        supabase.table("users").update({"credits": learner_credits - credits_needed}).eq("id", user.id).execute()
        
        # Create transaction record
        transaction_record = {
            "user_id": user.id,
            "type": "spend",
            "credits": -credits_needed,
            "description": f"Session scheduled: {session_data.skill}",
            "session_id": session.get("id")
        }
        supabase.table("transactions").insert(transaction_record).execute()
        
        return session
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.patch("/api/sessions/{session_id}")
async def update_session(session_id: str, session_data: SessionUpdate, user=Depends(get_user_from_token)):
    """Update session (complete, rate, etc.)"""
    try:
        # Get session
        session_response = supabase.table("sessions").select("*").eq("id", session_id).execute()
        if not session_response.data:
            raise HTTPException(status_code=404, detail="Session not found")
        
        session = session_response.data[0]
        
        # Check authorization
        if user.id not in [session.get("teacher_id"), session.get("learner_id")]:
            raise HTTPException(status_code=403, detail="Not authorized")
        
        update_data = session_data.dict(exclude_unset=True)
        
        # If completing session, transfer credits and update Xscores
        if update_data.get("status") == "completed":
            # Transfer credits to teacher
            teacher_id = session.get("teacher_id")
            teacher_response = supabase.table("users").select("credits").eq("id", teacher_id).execute()
            teacher_credits = teacher_response.data[0].get("credits", 0) if teacher_response.data else 0
            credits_earned = session.get("credits_exchanged", 0)
            
            supabase.table("users").update({"credits": teacher_credits + credits_earned}).eq("id", teacher_id).execute()
            
            # Create transaction for teacher
            transaction_record = {
                "user_id": teacher_id,
                "type": "earn",
                "credits": credits_earned,
                "description": f"Session completed: {session.get('skill')}",
                "session_id": session_id
            }
            supabase.table("transactions").insert(transaction_record).execute()
            
            update_data["completed_at"] = datetime.now().isoformat()
        
        # If rating is provided, update Xscore
        if update_data.get("rating"):
            update_data["rating"] = max(1, min(5, update_data["rating"]))  # Clamp to 1-5
        
        # Update session
        response = supabase.table("sessions").update(update_data).eq("id", session_id).execute()
        updated_session = response.data[0] if response.data else {}
        
        # Recalculate Xscores for both users
        if update_data.get("status") == "completed" or update_data.get("rating"):
            teacher_xscore = calculate_xscore(session.get("teacher_id"))
            learner_xscore = calculate_xscore(session.get("learner_id"))
            
            supabase.table("users").update({"xscore": teacher_xscore}).eq("id", session.get("teacher_id")).execute()
            supabase.table("users").update({"xscore": learner_xscore}).eq("id", session.get("learner_id")).execute()
        
        return updated_session
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Credits and transactions
@app.get("/api/transactions")
async def get_transactions(user=Depends(get_user_from_token)):
    """Get user's transaction history"""
    try:
        response = supabase.table("transactions").select("*").eq("user_id", user.id).order("timestamp", desc=True).execute()
        return response.data if response.data else []
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/credits/buy")
async def buy_credits(credit_data: CreditPurchase, user=Depends(get_user_from_token)):
    """Buy credits - each credit costs $9"""
    try:
        # Get current credits
        user_response = supabase.table("users").select("credits").eq("id", user.id).execute()
        current_credits = user_response.data[0].get("credits", 0) if user_response.data else 0
        
        # Add credits
        new_credits = current_credits + credit_data.amount
        supabase.table("users").update({"credits": new_credits}).eq("id", user.id).execute()
        
        # Calculate cost (each credit = $9)
        cost = credit_data.amount * 9
        
        # Create transaction record
        transaction_record = {
            "user_id": user.id,
            "type": "buy",
            "credits": credit_data.amount,
            "description": f"Purchased {credit_data.amount} credits (${cost})"
        }
        supabase.table("transactions").insert(transaction_record).execute()
        
        return {
            "credits": new_credits,
            "amount": credit_data.amount,
            "cost": cost,
            "message": f"Successfully purchased {credit_data.amount} credits for ${cost}"
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Xscore
@app.get("/api/users/{user_id}/xscore")
async def get_xscore(user_id: str):
    """Get user's Xscore (exchange score)"""
    try:
        response = supabase.table("users").select("xscore").eq("id", user_id).execute()
        if not response.data:
            raise HTTPException(status_code=404, detail="User not found")
        return {"xscore": response.data[0].get("xscore", 0.0)}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Matchmaking/search
@app.get("/api/users/search")
async def search_users(skill: Optional[str] = None, experience_level: Optional[str] = None):
    """Search for users by skill and experience level"""
    try:
        query = supabase.table("users").select("*")
        
        if skill:
            # Filter users who teach this skill
            if experience_level:
                query = query.contains("skills_to_teach", [{"skill": skill, "experience_level": experience_level}])
            else:
                query = query.contains("skills_to_teach", [{"skill": skill}])
        
        response = query.execute()
        return response.data if response.data else []
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Reviews endpoints
class ReviewCreate(BaseModel):
    session_id: str
    reviewee_id: str
    rating: int
    review_text: Optional[str] = None

@app.post("/api/reviews")
async def create_review(review_data: ReviewCreate, user=Depends(get_user_from_token)):
    """Create a review for a session"""
    try:
        review_record = {
            "session_id": review_data.session_id,
            "reviewer_id": user.id,
            "reviewee_id": review_data.reviewee_id,
            "rating": max(1, min(5, review_data.rating)),
            "review_text": review_data.review_text
        }
        response = supabase.table("reviews").insert(review_record).execute()
        
        # Recalculate Xscore for reviewee
        reviewee_xscore = calculate_xscore(review_data.reviewee_id)
        supabase.table("users").update({"xscore": reviewee_xscore}).eq("id", review_data.reviewee_id).execute()
        
        return response.data[0] if response.data else {}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/sessions/{session_id}/reviews")
async def get_session_reviews(session_id: str):
    """Get reviews for a session"""
    try:
        response = supabase.table("reviews").select("*, reviewer:users!reviews_reviewer_id_fkey(*)").eq("session_id", session_id).execute()
        return response.data if response.data else []
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Messages/Chat endpoints
class MessageCreate(BaseModel):
    session_id: str
    message_text: str

@app.post("/api/messages")
async def create_message(message_data: MessageCreate, user=Depends(get_user_from_token)):
    """Send a message in a session chat"""
    try:
        # Verify user is part of the session
        session_response = supabase.table("sessions").select("*").eq("id", message_data.session_id).execute()
        if not session_response.data:
            raise HTTPException(status_code=404, detail="Session not found")
        
        session = session_response.data[0]
        if user.id not in [session.get("teacher_id"), session.get("learner_id")]:
            raise HTTPException(status_code=403, detail="Not authorized")
        
        message_record = {
            "session_id": message_data.session_id,
            "sender_id": user.id,
            "message_text": message_data.message_text
        }
        response = supabase.table("messages").insert(message_record).execute()
        return response.data[0] if response.data else {}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.get("/api/sessions/{session_id}/messages")
async def get_session_messages(session_id: str, user=Depends(get_user_from_token)):
    """Get messages for a session"""
    try:
        # Verify user is part of the session
        session_response = supabase.table("sessions").select("*").eq("id", session_id).execute()
        if not session_response.data:
            raise HTTPException(status_code=404, detail="Session not found")
        
        session = session_response.data[0]
        if user.id not in [session.get("teacher_id"), session.get("learner_id")]:
            raise HTTPException(status_code=403, detail="Not authorized")
        
        response = supabase.table("messages").select("*, sender:users!messages_sender_id_fkey(*)").eq("session_id", session_id).order("created_at", desc=False).execute()
        return response.data if response.data else []
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Admin endpoints
@app.get("/api/admin/verification-docs")
async def get_verification_docs(user=Depends(get_user_from_token)):
    """Get all verification documents (admin only)"""
    try:
        # Check if user is admin (you can implement proper admin check)
        # For now, we'll return all docs
        response = supabase.table("verification_docs").select("*, user:users(*)").eq("verified", False).execute()
        return response.data if response.data else []
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.patch("/api/admin/verification-docs/{doc_id}")
async def verify_document(doc_id: str, verified: bool, user=Depends(get_user_from_token)):
    """Verify or reject a document (admin only)"""
    try:
        update_data = {"verified": verified, "reviewed_by": user.id}
        if verified:
            # Update user's is_certified status
            doc_response = supabase.table("verification_docs").select("user_id").eq("id", doc_id).execute()
            if doc_response.data:
                supabase.table("users").update({"is_certified": True}).eq("id", doc_response.data[0].get("user_id")).execute()
        
        response = supabase.table("verification_docs").update(update_data).eq("id", doc_id).execute()
        return response.data[0] if response.data else {}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# Home page data endpoints
@app.get("/api/home/recent-sessions")
async def get_recent_sessions(user=Depends(get_user_from_token)):
    """Get recently opted sessions"""
    try:
        # Simplified query without foreign key joins
        response = supabase.table("sessions").select("*").or_(f"teacher_id.eq.{user.id},learner_id.eq.{user.id}").order("created_at", desc=True).limit(6).execute()
        
        sessions = response.data if response.data else []
        # Fetch teacher and learner info separately
        for session in sessions:
            # Fetch teacher
            if session.get("teacher_id"):
                try:
                    teacher_response = supabase.table("users").select("*").eq("id", session["teacher_id"]).execute()
                    if teacher_response.data:
                        teacher = teacher_response.data[0]
                        if "swap_score" in teacher and "xscore" not in teacher:
                            teacher["xscore"] = teacher.get("swap_score", 0.0)
                        session["teacher"] = teacher
                except Exception:
                    session["teacher"] = None
            
            # Fetch learner
            if session.get("learner_id"):
                try:
                    learner_response = supabase.table("users").select("*").eq("id", session["learner_id"]).execute()
                    if learner_response.data:
                        learner = learner_response.data[0]
                        if "swap_score" in learner and "xscore" not in learner:
                            learner["xscore"] = learner.get("swap_score", 0.0)
                        session["learner"] = learner
                except Exception:
                    session["learner"] = None
        
        return sessions
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in get_recent_sessions: {str(e)}")
        return []  # Return empty array instead of error

@app.get("/api/home/available-sessions")
async def get_available_sessions():
    """Get available sessions for browsing"""
    try:
        # Simplified query without foreign key joins to avoid issues
        response = supabase.table("sessions").select("*").eq("status", "scheduled").order("created_at", desc=True).limit(10).execute()
        
        sessions = response.data if response.data else []
        # Fetch teacher info separately
        for session in sessions:
            if session.get("teacher_id"):
                try:
                    teacher_response = supabase.table("users").select("*").eq("id", session["teacher_id"]).execute()
                    if teacher_response.data:
                        teacher = teacher_response.data[0]
                        # Map swap_score to xscore if needed
                        if "swap_score" in teacher and "xscore" not in teacher:
                            teacher["xscore"] = teacher.get("swap_score", 0.0)
                        session["teacher"] = teacher
                except Exception:
                    session["teacher"] = None
        
        return sessions
    except Exception as e:
        print(f"Error in get_available_sessions: {str(e)}")
        return []  # Return empty array instead of error

@app.get("/api/home/highly-rated")
async def get_highly_rated_teachers():
    """Get highly rated teachers"""
    try:
        # Try with xscore first, fallback to swap_score if column doesn't exist yet
        try:
            response = supabase.table("users").select("*").gte("xscore", 7.0).order("xscore", desc=True).limit(10).execute()
        except Exception:
            # Fallback to swap_score if xscore column doesn't exist
            response = supabase.table("users").select("*").gte("swap_score", 7.0).order("swap_score", desc=True).limit(10).execute()
        
        # Map swap_score to xscore in response if needed
        data = response.data if response.data else []
        for user in data:
            if "swap_score" in user and "xscore" not in user:
                user["xscore"] = user.get("swap_score", 0.0)
        
        return data
    except Exception as e:
        print(f"Error in get_highly_rated_teachers: {str(e)}")
        return []  # Return empty array instead of error for better UX

@app.get("/api/home/suggestions")
async def get_suggestions(user=Depends(get_user_from_token)):
    """Get course suggestions based on user's skills to learn"""
    try:
        user_response = supabase.table("users").select("skills_to_learn").eq("id", user.id).execute()
        if not user_response.data or not user_response.data[0].get("skills_to_learn"):
            return []
        
        skills_to_learn = user_response.data[0].get("skills_to_learn", [])
        if not skills_to_learn:
            return []
        
        # Find teachers who teach these skills
        all_teachers = []
        for skill in skills_to_learn:
            try:
                teachers_response = supabase.table("users").select("*").contains("skills_to_teach", [{"skill": skill}]).limit(3).execute()
                if teachers_response.data:
                    all_teachers.extend(teachers_response.data)
            except Exception as e:
                print(f"Error finding teachers for skill {skill}: {str(e)}")
                continue
        
        # Remove duplicates and map swap_score to xscore
        seen = set()
        unique_teachers = []
        for teacher in all_teachers:
            if teacher["id"] not in seen and teacher["id"] != user.id:
                seen.add(teacher["id"])
                # Map swap_score to xscore if needed
                if "swap_score" in teacher and "xscore" not in teacher:
                    teacher["xscore"] = teacher.get("swap_score", 0.0)
                unique_teachers.append(teacher)
        
        return unique_teachers[:6]
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in get_suggestions: {str(e)}")
        return []  # Return empty array instead of error

@app.get("/")
async def root():
    return {"message": "XSkill API", "version": "1.0.0"}

