"""
Cybersecurity Training Platform - Backend Server
=================================================
Architecture:
- FastAPI REST API with JWT authentication
- MongoDB for persistent storage
- Gemini 3 Pro as autonomous agent (Lab Architect, Evaluator, Instructor)

Gemini Agent Roles:
1. LabArchitect: Interprets user intent, designs vulnerable scenarios
2. Evaluator: Scores submissions with detailed feedback
3. Instructor: Provides hints and guidance during labs
"""

from fastapi import FastAPI, APIRouter, HTTPException, Depends, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
from enum import Enum

# Gemini integration
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', 'default_secret_key')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 24

# Gemini Configuration
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

app = FastAPI(title="CyberSec Training Platform")
api_router = APIRouter(prefix="/api")
security = HTTPBearer(auto_error=False)

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ==================== ENUMS ====================
class VulnerabilityType(str, Enum):
    HTTP_REQUEST_SMUGGLING = "http_request_smuggling"
    AUTH_FLAWS = "auth_flaws"
    SQL_INJECTION = "sql_injection"
    XSS = "xss"
    IDOR = "idor"
    SSRF = "ssrf"

class Difficulty(str, Enum):
    BEGINNER = "beginner"
    INTERMEDIATE = "intermediate"
    ADVANCED = "advanced"
    EXPERT = "expert"

class LabStatus(str, Enum):
    CREATED = "created"
    IN_PROGRESS = "in_progress"
    SUBMITTED = "submitted"
    EVALUATED = "evaluated"
    COMPLETED = "completed"

# ==================== PYDANTIC MODELS ====================
class UserCreate(BaseModel):
    email: str
    password: str
    username: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    email: str
    username: str
    is_guest: bool = False
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class LabCreateRequest(BaseModel):
    intent: str  # Natural language: "I want to practice HTTP request smuggling"
    difficulty: Optional[Difficulty] = Difficulty.INTERMEDIATE

class LabScenario(BaseModel):
    tech_stack: str
    misconfigurations: List[str]
    attack_surface: str
    expected_exploit_paths: List[str]
    vulnerable_endpoint: str
    sample_request: str
    sample_response: str
    hints: List[str]

class LabObjective(BaseModel):
    id: str
    description: str
    points: int
    completed: bool = False

class LabResponse(BaseModel):
    id: str
    user_id: str
    title: str
    description: str
    vulnerability_type: str
    difficulty: str
    status: str
    scenario: Optional[LabScenario] = None
    objectives: List[LabObjective] = []
    time_limit_minutes: int = 30
    time_started: Optional[str] = None
    time_ended: Optional[str] = None
    score: Optional[int] = None
    max_score: int = 100
    attempts: int = 0
    created_at: str

class LabStartResponse(BaseModel):
    lab: LabResponse
    message: str

class RequestPayload(BaseModel):
    method: str = "GET"
    path: str = "/"
    headers: dict = {}
    body: str = ""

class SubmissionRequest(BaseModel):
    payload: RequestPayload
    methodology: str  # User's explanation of their approach
    notes: Optional[str] = None

class SimulatedResponse(BaseModel):
    status_code: int
    headers: dict
    body: str
    is_exploited: bool = False
    exploit_indicators: List[str] = []

class EvaluationResult(BaseModel):
    total_score: int
    max_score: int
    percentage: float
    objectives_completed: List[dict]
    feedback: str
    detailed_analysis: str
    methodology_score: int
    payload_effectiveness: int
    timing_bonus: int
    recommendations: List[str]

class LabHistoryItem(BaseModel):
    id: str
    title: str
    vulnerability_type: str
    difficulty: str
    status: str
    score: Optional[int]
    max_score: int
    time_taken_minutes: Optional[int]
    attempts: int
    created_at: str
    completed_at: Optional[str]

# ==================== AUTH UTILITIES ====================
def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_token(user_id: str, is_guest: bool = False) -> str:
    payload = {
        "user_id": user_id,
        "is_guest": is_guest,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return {"user_id": user_id, "is_guest": payload.get("is_guest", False)}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

async def get_optional_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    if not credentials:
        return None
    try:
        payload = jwt.decode(credentials.credentials, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        return {"user_id": payload.get("user_id"), "is_guest": payload.get("is_guest", False)}
    except:
        return None

# ==================== GEMINI AGENT SERVICE ====================
class GeminiAgentService:
    """
    Multi-role Gemini agent for cybersecurity lab orchestration.
    Roles: LabArchitect, Evaluator, Instructor
    """
    
    @staticmethod
    async def lab_architect(intent: str, difficulty: str) -> dict:
        """
        Interprets user intent and designs a vulnerable scenario.
        Returns lab configuration with scenario details.
        """
        system_prompt = """You are the LabArchitect, an expert cybersecurity instructor designing vulnerable application scenarios for training.

Your task: Given a user's natural language intent, design a realistic vulnerable application scenario.

RULES:
1. Create scenarios that are educational and ethical (training purposes only)
2. Include realistic tech stacks and misconfigurations
3. Design clear exploit paths that students can discover
4. Provide appropriate hints based on difficulty level
5. Generate simulated vulnerable endpoints with sample request/response pairs

OUTPUT FORMAT (JSON only, no markdown):
{
    "title": "Short descriptive title",
    "description": "2-3 sentence scenario description",
    "vulnerability_type": "http_request_smuggling|auth_flaws|sql_injection|xss|idor|ssrf",
    "scenario": {
        "tech_stack": "e.g., nginx reverse proxy -> Node.js backend",
        "misconfigurations": ["List of specific misconfigurations"],
        "attack_surface": "Description of attack surface",
        "expected_exploit_paths": ["Step by step exploit paths"],
        "vulnerable_endpoint": "/api/endpoint",
        "sample_request": "HTTP request example",
        "sample_response": "HTTP response example",
        "hints": ["Progressive hints from vague to specific"]
    },
    "objectives": [
        {"description": "Objective 1", "points": 25},
        {"description": "Objective 2", "points": 25},
        {"description": "Objective 3", "points": 25},
        {"description": "Objective 4", "points": 25}
    ],
    "time_limit_minutes": 30
}"""

        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"lab_architect_{uuid.uuid4()}",
            system_message=system_prompt
        ).with_model("gemini", "gemini-3-pro-preview")
        
        user_prompt = f"""Design a cybersecurity training lab based on this request:

User Intent: "{intent}"
Difficulty Level: {difficulty}

Generate a complete lab scenario. Return ONLY valid JSON, no additional text or markdown formatting."""
        
        response = await chat.send_message(UserMessage(text=user_prompt))
        
        # Parse JSON response
        import json
        try:
            # Clean response - remove markdown code blocks if present
            clean_response = response.strip()
            if clean_response.startswith("```"):
                clean_response = clean_response.split("```")[1]
                if clean_response.startswith("json"):
                    clean_response = clean_response[4:]
            clean_response = clean_response.strip()
            return json.loads(clean_response)
        except json.JSONDecodeError as e:
            logger.error(f"Failed to parse Gemini response: {e}")
            logger.error(f"Raw response: {response}")
            # Return a default scenario
            return GeminiAgentService._get_default_scenario(intent, difficulty)
    
    @staticmethod
    def _get_default_scenario(intent: str, difficulty: str) -> dict:
        """Fallback scenario if Gemini parsing fails"""
        if "smuggling" in intent.lower() or "http" in intent.lower():
            return {
                "title": "HTTP Request Smuggling Lab",
                "description": "Exploit a misconfigured nginx/apache reverse proxy to smuggle malicious requests to the backend server.",
                "vulnerability_type": "http_request_smuggling",
                "scenario": {
                    "tech_stack": "nginx (reverse proxy) -> Apache (backend)",
                    "misconfigurations": [
                        "nginx uses Content-Length while Apache uses Transfer-Encoding",
                        "No request validation between proxy and backend",
                        "Connection reuse enabled"
                    ],
                    "attack_surface": "The /api/transfer endpoint processes financial transactions",
                    "expected_exploit_paths": [
                        "1. Identify CL.TE or TE.CL vulnerability",
                        "2. Craft ambiguous request with conflicting headers",
                        "3. Smuggle request to access admin endpoint",
                        "4. Exfiltrate sensitive data or escalate privileges"
                    ],
                    "vulnerable_endpoint": "/api/transfer",
                    "sample_request": "POST /api/transfer HTTP/1.1\nHost: target.com\nContent-Type: application/json\nContent-Length: 45\n\n{\"from\": \"user1\", \"to\": \"user2\", \"amount\": 100}",
                    "sample_response": "HTTP/1.1 200 OK\nContent-Type: application/json\n\n{\"status\": \"success\", \"transaction_id\": \"TXN123\"}",
                    "hints": [
                        "Notice how the server handles Content-Length vs Transfer-Encoding",
                        "Try sending a request with both CL and TE headers",
                        "The backend might process requests differently than the proxy",
                        "CL.TE: Proxy uses Content-Length, backend uses Transfer-Encoding"
                    ]
                },
                "objectives": [
                    {"description": "Identify the request smuggling vulnerability type", "points": 25},
                    {"description": "Successfully craft a smuggled request", "points": 30},
                    {"description": "Access the restricted /admin endpoint", "points": 25},
                    {"description": "Document your methodology clearly", "points": 20}
                ],
                "time_limit_minutes": 30
            }
        else:  # auth_flaws default
            return {
                "title": "Authentication Bypass Lab",
                "description": "Exploit authentication flaws in a web application to gain unauthorized access to admin functionality.",
                "vulnerability_type": "auth_flaws",
                "scenario": {
                    "tech_stack": "Express.js backend with JWT authentication",
                    "misconfigurations": [
                        "JWT algorithm confusion vulnerability",
                        "No proper signature verification",
                        "Weak secret key"
                    ],
                    "attack_surface": "The /api/admin endpoint relies on JWT for authentication",
                    "expected_exploit_paths": [
                        "1. Analyze the JWT token structure",
                        "2. Identify algorithm confusion vulnerability",
                        "3. Craft a forged token with elevated privileges",
                        "4. Access admin functionality"
                    ],
                    "vulnerable_endpoint": "/api/admin/users",
                    "sample_request": "GET /api/admin/users HTTP/1.1\nHost: target.com\nAuthorization: Bearer eyJhbGciOiJSUzI1NiIsInR5cCI6IkpXVCJ9...",
                    "sample_response": "HTTP/1.1 401 Unauthorized\n\n{\"error\": \"Admin access required\"}",
                    "hints": [
                        "Examine the JWT header carefully",
                        "What happens if you change the algorithm?",
                        "Try switching from RS256 to HS256",
                        "The public key might be used as the HMAC secret"
                    ]
                },
                "objectives": [
                    {"description": "Decode and analyze the JWT token structure", "points": 20},
                    {"description": "Identify the authentication vulnerability", "points": 25},
                    {"description": "Forge a valid admin token", "points": 35},
                    {"description": "Successfully access admin endpoint", "points": 20}
                ],
                "time_limit_minutes": 30
            }
    
    @staticmethod
    async def simulate_response(lab_scenario: dict, request: RequestPayload) -> SimulatedResponse:
        """
        Simulates the vulnerable application's response to a request.
        Determines if the request exploits the vulnerability.
        """
        system_prompt = """You are a vulnerable application simulator. Given a lab scenario and a user's request, simulate the application's response.

RULES:
1. Behave as the vulnerable application would
2. If the request exploits the vulnerability, show signs of successful exploitation
3. Include realistic HTTP response details
4. Track exploitation indicators

OUTPUT FORMAT (JSON only, no markdown):
{
    "status_code": 200,
    "headers": {"Content-Type": "application/json"},
    "body": "Response body as string",
    "is_exploited": false,
    "exploit_indicators": []
}"""

        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"simulator_{uuid.uuid4()}",
            system_message=system_prompt
        ).with_model("gemini", "gemini-3-pro-preview")
        
        import json
        scenario_str = json.dumps(lab_scenario, indent=2)
        request_str = f"""Method: {request.method}
Path: {request.path}
Headers: {json.dumps(request.headers)}
Body: {request.body}"""
        
        user_prompt = f"""Scenario:
{scenario_str}

User's Request:
{request_str}

Simulate the vulnerable application's response. Return ONLY valid JSON."""
        
        response = await chat.send_message(UserMessage(text=user_prompt))
        
        try:
            clean_response = response.strip()
            if clean_response.startswith("```"):
                clean_response = clean_response.split("```")[1]
                if clean_response.startswith("json"):
                    clean_response = clean_response[4:]
            clean_response = clean_response.strip()
            data = json.loads(clean_response)
            return SimulatedResponse(**data)
        except:
            return SimulatedResponse(
                status_code=200,
                headers={"Content-Type": "application/json"},
                body='{"status": "processed"}',
                is_exploited=False,
                exploit_indicators=[]
            )
    
    @staticmethod
    async def evaluate_submission(lab: dict, submissions: List[dict], time_taken_minutes: int) -> EvaluationResult:
        """
        Evaluates the user's submissions with detailed scoring and feedback.
        """
        system_prompt = """You are an expert cybersecurity evaluator. Assess the student's lab submissions with detailed, constructive feedback.

SCORING CRITERIA:
1. Methodology (25 points): Clear explanation, logical approach, understanding of vulnerability
2. Payload Effectiveness (50 points): Did the exploit work? How well crafted?
3. Timing Bonus (25 points): Based on time taken vs time limit

OUTPUT FORMAT (JSON only, no markdown):
{
    "total_score": 85,
    "max_score": 100,
    "percentage": 85.0,
    "objectives_completed": [
        {"description": "Objective text", "completed": true, "points_earned": 25, "feedback": "Specific feedback"}
    ],
    "feedback": "Overall summary feedback",
    "detailed_analysis": "In-depth technical analysis of the submission",
    "methodology_score": 22,
    "payload_effectiveness": 45,
    "timing_bonus": 18,
    "recommendations": ["Recommendation 1", "Recommendation 2"]
}"""

        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"evaluator_{uuid.uuid4()}",
            system_message=system_prompt
        ).with_model("gemini", "gemini-3-pro-preview")
        
        import json
        lab_str = json.dumps(lab, indent=2)
        submissions_str = json.dumps(submissions, indent=2)
        
        user_prompt = f"""Lab Configuration:
{lab_str}

Student Submissions:
{submissions_str}

Time Taken: {time_taken_minutes} minutes
Time Limit: {lab.get('time_limit_minutes', 30)} minutes

Evaluate the student's performance. Return ONLY valid JSON."""
        
        response = await chat.send_message(UserMessage(text=user_prompt))
        
        try:
            clean_response = response.strip()
            if clean_response.startswith("```"):
                clean_response = clean_response.split("```")[1]
                if clean_response.startswith("json"):
                    clean_response = clean_response[4:]
            clean_response = clean_response.strip()
            data = json.loads(clean_response)
            return EvaluationResult(**data)
        except Exception as e:
            logger.error(f"Evaluation parsing failed: {e}")
            return EvaluationResult(
                total_score=50,
                max_score=100,
                percentage=50.0,
                objectives_completed=[],
                feedback="Evaluation completed. Please review your methodology and try again.",
                detailed_analysis="The submission was processed but automatic analysis encountered issues.",
                methodology_score=15,
                payload_effectiveness=25,
                timing_bonus=10,
                recommendations=["Review the vulnerability documentation", "Try a different exploit approach"]
            )

# ==================== AUTH ENDPOINTS ====================
@api_router.post("/auth/register", response_model=TokenResponse)
async def register(user: UserCreate):
    # Check if user exists
    existing = await db.users.find_one({"email": user.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "email": user.email,
        "username": user.username,
        "password_hash": hash_password(user.password),
        "is_guest": False,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    token = create_token(user_id)
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user_id,
            email=user.email,
            username=user.username,
            is_guest=False,
            created_at=user_doc["created_at"]
        )
    )

@api_router.post("/auth/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    user = await db.users.find_one({"email": credentials.email})
    if not user or not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_token(user["id"])
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=user["id"],
            email=user["email"],
            username=user["username"],
            is_guest=user.get("is_guest", False),
            created_at=user["created_at"]
        )
    )

@api_router.post("/auth/guest", response_model=TokenResponse)
async def guest_access():
    """Create a temporary guest account"""
    guest_id = str(uuid.uuid4())
    guest_username = f"Guest_{guest_id[:8]}"
    
    guest_doc = {
        "id": guest_id,
        "email": f"{guest_id}@guest.local",
        "username": guest_username,
        "password_hash": "",
        "is_guest": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(guest_doc)
    
    token = create_token(guest_id, is_guest=True)
    return TokenResponse(
        access_token=token,
        user=UserResponse(
            id=guest_id,
            email=guest_doc["email"],
            username=guest_username,
            is_guest=True,
            created_at=guest_doc["created_at"]
        )
    )

@api_router.get("/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user["user_id"]}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return UserResponse(**user)

# ==================== LAB ENDPOINTS ====================
@api_router.post("/labs", response_model=LabResponse)
async def create_lab(request: LabCreateRequest, current_user: dict = Depends(get_current_user)):
    """
    Create a new lab based on natural language intent.
    Gemini LabArchitect designs the vulnerable scenario.
    """
    logger.info(f"Creating lab for intent: {request.intent}")
    
    # Use Gemini to design the lab
    lab_design = await GeminiAgentService.lab_architect(request.intent, request.difficulty.value)
    
    lab_id = str(uuid.uuid4())
    objectives = [
        {"id": str(uuid.uuid4()), **obj, "completed": False}
        for obj in lab_design.get("objectives", [])
    ]
    
    lab_doc = {
        "id": lab_id,
        "user_id": current_user["user_id"],
        "title": lab_design.get("title", "Security Lab"),
        "description": lab_design.get("description", ""),
        "vulnerability_type": lab_design.get("vulnerability_type", "http_request_smuggling"),
        "difficulty": request.difficulty.value,
        "status": LabStatus.CREATED.value,
        "scenario": lab_design.get("scenario"),
        "objectives": objectives,
        "time_limit_minutes": lab_design.get("time_limit_minutes", 30),
        "time_started": None,
        "time_ended": None,
        "score": None,
        "max_score": sum(obj.get("points", 25) for obj in objectives),
        "attempts": 0,
        "submissions": [],
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.labs.insert_one(lab_doc)
    del lab_doc["_id"]
    del lab_doc["submissions"]
    
    return LabResponse(**lab_doc)

@api_router.get("/labs", response_model=List[LabResponse])
async def get_labs(current_user: dict = Depends(get_current_user)):
    """Get all labs for the current user"""
    labs = await db.labs.find(
        {"user_id": current_user["user_id"]},
        {"_id": 0, "submissions": 0}
    ).sort("created_at", -1).to_list(100)
    return [LabResponse(**lab) for lab in labs]

@api_router.get("/labs/{lab_id}", response_model=LabResponse)
async def get_lab(lab_id: str, current_user: dict = Depends(get_current_user)):
    """Get a specific lab by ID"""
    lab = await db.labs.find_one(
        {"id": lab_id, "user_id": current_user["user_id"]},
        {"_id": 0, "submissions": 0}
    )
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")
    return LabResponse(**lab)

@api_router.post("/labs/{lab_id}/start", response_model=LabStartResponse)
async def start_lab(lab_id: str, current_user: dict = Depends(get_current_user)):
    """Start a lab session - begins the timer"""
    lab = await db.labs.find_one({"id": lab_id, "user_id": current_user["user_id"]})
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")
    
    if lab["status"] not in [LabStatus.CREATED.value, LabStatus.COMPLETED.value]:
        if lab["status"] == LabStatus.IN_PROGRESS.value:
            # Already in progress, return current state
            del lab["_id"]
            del lab["submissions"]
            return LabStartResponse(lab=LabResponse(**lab), message="Lab already in progress")
    
    # Start or restart the lab
    update = {
        "status": LabStatus.IN_PROGRESS.value,
        "time_started": datetime.now(timezone.utc).isoformat(),
        "time_ended": None,
        "attempts": lab.get("attempts", 0) + 1,
        "submissions": []
    }
    
    await db.labs.update_one({"id": lab_id}, {"$set": update})
    
    lab.update(update)
    del lab["_id"]
    del lab["submissions"]
    
    return LabStartResponse(lab=LabResponse(**lab), message="Lab started successfully")

@api_router.post("/labs/{lab_id}/request", response_model=SimulatedResponse)
async def send_request(lab_id: str, request: RequestPayload, current_user: dict = Depends(get_current_user)):
    """
    Send a request to the simulated vulnerable application.
    Gemini simulates the response.
    """
    lab = await db.labs.find_one({"id": lab_id, "user_id": current_user["user_id"]})
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")
    
    if lab["status"] != LabStatus.IN_PROGRESS.value:
        raise HTTPException(status_code=400, detail="Lab is not in progress")
    
    # Simulate the response
    response = await GeminiAgentService.simulate_response(lab.get("scenario", {}), request)
    return response

@api_router.post("/labs/{lab_id}/submit")
async def submit_solution(lab_id: str, submission: SubmissionRequest, current_user: dict = Depends(get_current_user)):
    """Submit a payload and methodology for evaluation"""
    lab = await db.labs.find_one({"id": lab_id, "user_id": current_user["user_id"]})
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")
    
    if lab["status"] != LabStatus.IN_PROGRESS.value:
        raise HTTPException(status_code=400, detail="Lab is not in progress")
    
    submission_doc = {
        "id": str(uuid.uuid4()),
        "payload": submission.payload.model_dump(),
        "methodology": submission.methodology,
        "notes": submission.notes,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    
    await db.labs.update_one(
        {"id": lab_id},
        {
            "$push": {"submissions": submission_doc},
            "$set": {"status": LabStatus.SUBMITTED.value}
        }
    )
    
    return {"message": "Submission recorded", "submission_id": submission_doc["id"]}

@api_router.post("/labs/{lab_id}/evaluate", response_model=EvaluationResult)
async def evaluate_lab(lab_id: str, current_user: dict = Depends(get_current_user)):
    """
    Trigger Gemini evaluation of submissions.
    Ends the lab and provides detailed scoring.
    """
    lab = await db.labs.find_one({"id": lab_id, "user_id": current_user["user_id"]})
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")
    
    if lab["status"] not in [LabStatus.IN_PROGRESS.value, LabStatus.SUBMITTED.value]:
        raise HTTPException(status_code=400, detail="Lab cannot be evaluated in current state")
    
    time_ended = datetime.now(timezone.utc)
    time_started = datetime.fromisoformat(lab["time_started"]) if lab.get("time_started") else time_ended
    time_taken_minutes = int((time_ended - time_started).total_seconds() / 60)
    
    # Evaluate with Gemini
    evaluation = await GeminiAgentService.evaluate_submission(
        lab,
        lab.get("submissions", []),
        time_taken_minutes
    )
    
    # Update lab with results
    await db.labs.update_one(
        {"id": lab_id},
        {
            "$set": {
                "status": LabStatus.COMPLETED.value,
                "time_ended": time_ended.isoformat(),
                "score": evaluation.total_score,
                "evaluation": evaluation.model_dump()
            }
        }
    )
    
    return evaluation

@api_router.get("/labs/{lab_id}/evaluation", response_model=EvaluationResult)
async def get_evaluation(lab_id: str, current_user: dict = Depends(get_current_user)):
    """Get the evaluation results for a completed lab"""
    lab = await db.labs.find_one({"id": lab_id, "user_id": current_user["user_id"]})
    if not lab:
        raise HTTPException(status_code=404, detail="Lab not found")
    
    if lab["status"] != LabStatus.COMPLETED.value or "evaluation" not in lab:
        raise HTTPException(status_code=400, detail="Lab has not been evaluated")
    
    return EvaluationResult(**lab["evaluation"])

@api_router.get("/history", response_model=List[LabHistoryItem])
async def get_lab_history(current_user: dict = Depends(get_current_user)):
    """Get lab history with summary metadata"""
    labs = await db.labs.find(
        {"user_id": current_user["user_id"]},
        {"_id": 0, "submissions": 0, "scenario": 0, "evaluation": 0}
    ).sort("created_at", -1).to_list(100)
    
    history = []
    for lab in labs:
        time_taken = None
        if lab.get("time_started") and lab.get("time_ended"):
            start = datetime.fromisoformat(lab["time_started"])
            end = datetime.fromisoformat(lab["time_ended"])
            time_taken = int((end - start).total_seconds() / 60)
        
        history.append(LabHistoryItem(
            id=lab["id"],
            title=lab["title"],
            vulnerability_type=lab["vulnerability_type"],
            difficulty=lab["difficulty"],
            status=lab["status"],
            score=lab.get("score"),
            max_score=lab.get("max_score", 100),
            time_taken_minutes=time_taken,
            attempts=lab.get("attempts", 0),
            created_at=lab["created_at"],
            completed_at=lab.get("time_ended")
        ))
    
    return history

@api_router.get("/stats")
async def get_user_stats(current_user: dict = Depends(get_current_user)):
    """Get user statistics"""
    labs = await db.labs.find(
        {"user_id": current_user["user_id"]},
        {"_id": 0}
    ).to_list(1000)
    
    total_labs = len(labs)
    completed_labs = len([l for l in labs if l["status"] == LabStatus.COMPLETED.value])
    in_progress = len([l for l in labs if l["status"] == LabStatus.IN_PROGRESS.value])
    
    total_score = sum(l.get("score", 0) for l in labs if l.get("score"))
    max_possible = sum(l.get("max_score", 100) for l in labs if l["status"] == LabStatus.COMPLETED.value)
    avg_score = (total_score / max_possible * 100) if max_possible > 0 else 0
    
    vuln_breakdown = {}
    for lab in labs:
        vtype = lab.get("vulnerability_type", "unknown")
        if vtype not in vuln_breakdown:
            vuln_breakdown[vtype] = {"total": 0, "completed": 0, "avg_score": 0, "scores": []}
        vuln_breakdown[vtype]["total"] += 1
        if lab["status"] == LabStatus.COMPLETED.value:
            vuln_breakdown[vtype]["completed"] += 1
            if lab.get("score"):
                vuln_breakdown[vtype]["scores"].append(lab["score"])
    
    for vtype in vuln_breakdown:
        scores = vuln_breakdown[vtype]["scores"]
        vuln_breakdown[vtype]["avg_score"] = sum(scores) / len(scores) if scores else 0
        del vuln_breakdown[vtype]["scores"]
    
    return {
        "total_labs": total_labs,
        "completed_labs": completed_labs,
        "in_progress_labs": in_progress,
        "average_score": round(avg_score, 1),
        "vulnerability_breakdown": vuln_breakdown
    }

# ==================== ROOT ENDPOINT ====================
@api_router.get("/")
async def root():
    return {"message": "CyberSec Training Platform API", "version": "1.0.0"}

# Include router and middleware
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
