# XSkill - Skill Exchange Platform

A full-stack web application where users can teach and learn skills from each other using a credits-based system.

## Tech Stack

- **Frontend**: Next.js 14 + Tailwind CSS
- **Backend**: Python + FastAPI
- **Database**: Supabase PostgreSQL
- **Auth**: Supabase Auth (JWT-based)
- **File Storage**: Supabase Storage
- **Hosting**: Vercel (frontend), Render/Railway (backend)

## Project Structure

```
XSkill/
├── frontend/          # Next.js application
├── backend/           # FastAPI application
├── database/          # Database schema and migrations
└── README.md
```

## Setup Instructions

### Prerequisites

- Node.js 18+ and npm/yarn
- Python 3.10+
- Supabase account and project

### Backend Setup

1. Navigate to backend directory:

```bash
cd backend
```

2. Create virtual environment:

```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

3. Install dependencies:

```bash
pip install -r requirements.txt
```

4. Set up environment variables in `.env`:

```
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_anon_key
SUPABASE_SERVICE_KEY=your_supabase_service_key
JWT_SECRET=your_jwt_secret
```

5. Run the server:

```bash
uvicorn main:app --reload
```

### Frontend Setup

1. Navigate to frontend directory:

```bash
cd frontend
```

2. Install dependencies:

```bash
npm install
```

3. Set up environment variables in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_API_URL=http://localhost:8000
```

4. Run the development server:

```bash
npm run dev
```

### Database Setup

1. Create a Supabase project
2. Run the SQL schema from `database/schema.sql` in your Supabase SQL editor
3. Set up storage buckets for profile pictures and certificates

## Features

- User authentication (email/password + Google OAuth)
- User profiles with skills, certificates, credits, age, activity type (learner/teacher/swapper), and Xscore
- Dynamic credits system: Beginner=1 credit, Intermediate=2 credits, Professional=3 credits ($9 per credit)
- Session scheduling and matchmaking
- Credit transactions and history
- Xscore (exchange score) calculation based on ratings, consistency, and engagement
- Session chat functionality
- Reviews and ratings for sessions
- Admin dashboard for certificate verification
- Home page with recently opted sessions, suggestions, available sessions, and highly rated teachers

## Deployment

### Frontend (Vercel)

1. Connect your GitHub repository to Vercel
2. Set environment variables in Vercel dashboard
3. Deploy

### Backend (Render/Railway)

1. Connect your GitHub repository
2. Set environment variables
3. Deploy with Python buildpack
