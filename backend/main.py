from fastapi import FastAPI, HTTPException, Depends, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime
import os
from dotenv import load_dotenv
from supabase import create_client
import uuid
from jose import JWTError, jwt

load_dotenv()

app = FastAPI(title="SwapSkill API", version="1.0.0")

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
    bio: Optional[str] = None
    profile_pic: Optional[str] = None
    skills_to_teach: Optional[List[Dict[str, str]]] = None
    skills_to_learn: Optional[List[str]] = None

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
        if not user_response.user:
            raise HTTPException(status_code=401, detail="Invalid token")
        return user_response.user
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid authentication credentials")

def get_credits_for_experience(experience_level: str) -> int:
    """Calculate credits based on experience level"""
    credit_map = {
        "Beginner": 1,
        "Intermediate": 2,
        "Professional": 3
    }
    return credit_map.get(experience_level, 1)

def calculate_swap_score(user_id: str) -> float:
    """Calculate SWAP score for a user"""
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
        
        # Calculate SWAP score (weighted formula)
        swap_score = (
            avg_rating * 2.0 +  # Rating is most important (0-10)
            consistency * 3.0 +  # Consistency (0-3)
            credit_ratio * 1.0    # Credit balance (0-1)
        ) / 6.0 * 10  # Scale to 0-10
        
        return round(swap_score, 2)
    except Exception as e:
        print(f"Error calculating SWAP score: {e}")
        return 0.0

# Auth endpoints
@app.post("/api/auth/signup")
async def signup(user_data: UserCreate):
    """Sign up a new user"""
    try:
        # Create user in Supabase Auth
        auth_response = supabase.auth.sign_up({
            "email": user_data.email,
            "password": user_data.password,
            "options": {
                "data": {
                    "name": user_data.name
                }
            }
        })
        
        if not auth_response.user:
            raise HTTPException(status_code=400, detail="Failed to create user")
        
        # Create user profile in database
        profile_data = {
            "id": auth_response.user.id,
            "name": user_data.name,
            "email": user_data.email,
            "bio": user_data.bio or "",
            "credits": 10,  # Starting credits
            "swap_score": 0.0
        }
        
        supabase.table("users").insert(profile_data).execute()
        
        return {
            "user": auth_response.user,
            "access_token": auth_response.session.access_token if auth_response.session else None
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/auth/login")
async def login(email: EmailStr, password: str):
    """Login user"""
    try:
        response = supabase.auth.sign_in_with_password({
            "email": email,
            "password": password
        })
        
        if not response.user:
            raise HTTPException(status_code=401, detail="Invalid credentials")
        
        return {
            "user": response.user,
            "access_token": response.session.access_token
        }
    except Exception as e:
        raise HTTPException(status_code=401, detail="Invalid credentials")

@app.post("/api/auth/logout")
async def logout(user=Depends(get_user_from_token)):
    """Logout user"""
    try:
        supabase.auth.sign_out()
        return {"message": "Logged out successfully"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@app.post("/api/auth/forgot-password")
async def forgot_password(email: EmailStr):
    """Send password reset email"""
    try:
        supabase.auth.reset_password_for_email(email, {
            "redirect_to": f"{os.getenv('FRONTEND_URL', 'http://localhost:3000')}/reset-password"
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
        if not response.data:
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
                    "swap_score": 0.0,
                    "skills_to_teach": [],
                    "skills_to_learn": []
                }
                
                supabase.table("users").insert(profile_data).execute()
                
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
                    "swap_score": 0.0,
                    "skills_to_teach": [],
                    "skills_to_learn": []
                }
                try:
                    supabase.table("users").insert(profile_data).execute()
                    response = supabase.table("users").select("*").eq("id", user_id).execute()
                except Exception as insert_error:
                    raise HTTPException(status_code=400, detail=f"Failed to create profile: {str(insert_error)}")
        
        return response.data[0]
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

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
        response = supabase.table("sessions").select("*, teacher:users!sessions_teacher_id_fkey(*), learner:users!sessions_learner_id_fkey(*)").or_(f"teacher_id.eq.{user.id},learner_id.eq.{user.id}").order("created_at", desc=True).execute()
        return response.data if response.data else []
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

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
        
        # If completing session, transfer credits and update SWAP scores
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
        
        # If rating is provided, update SWAP score
        if update_data.get("rating"):
            update_data["rating"] = max(1, min(5, update_data["rating"]))  # Clamp to 1-5
        
        # Update session
        response = supabase.table("sessions").update(update_data).eq("id", session_id).execute()
        updated_session = response.data[0] if response.data else {}
        
        # Recalculate SWAP scores for both users
        if update_data.get("status") == "completed" or update_data.get("rating"):
            teacher_swap = calculate_swap_score(session.get("teacher_id"))
            learner_swap = calculate_swap_score(session.get("learner_id"))
            
            supabase.table("users").update({"swap_score": teacher_swap}).eq("id", session.get("teacher_id")).execute()
            supabase.table("users").update({"swap_score": learner_swap}).eq("id", session.get("learner_id")).execute()
        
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
    """Buy credits (simulated payment)"""
    try:
        # Get current credits
        user_response = supabase.table("users").select("credits").eq("id", user.id).execute()
        current_credits = user_response.data[0].get("credits", 0) if user_response.data else 0
        
        # Add credits
        new_credits = current_credits + credit_data.amount
        supabase.table("users").update({"credits": new_credits}).eq("id", user.id).execute()
        
        # Create transaction record
        transaction_record = {
            "user_id": user.id,
            "type": "buy",
            "credits": credit_data.amount,
            "description": f"Purchased {credit_data.amount} credits"
        }
        supabase.table("transactions").insert(transaction_record).execute()
        
        return {"credits": new_credits, "message": f"Successfully purchased {credit_data.amount} credits"}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# SWAP score
@app.get("/api/users/{user_id}/swap-score")
async def get_swap_score(user_id: str):
    """Get user's SWAP score"""
    try:
        response = supabase.table("users").select("swap_score").eq("id", user_id).execute()
        if not response.data:
            raise HTTPException(status_code=404, detail="User not found")
        return {"swap_score": response.data[0].get("swap_score", 0.0)}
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

@app.get("/")
async def root():
    return {"message": "SwapSkill API", "version": "1.0.0"}

