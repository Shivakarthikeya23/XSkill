# Quick Start Guide

Get SwapSkill running in 5 minutes!

## Prerequisites Check
- [ ] Node.js 18+ installed (`node --version`)
- [ ] Python 3.10+ installed (`python --version`)
- [ ] Supabase account (free at supabase.com)

## Step 1: Supabase Setup (2 minutes)

1. Go to [supabase.com](https://supabase.com) and create a project
2. In SQL Editor, paste and run `database/schema.sql`
3. In Storage, create buckets: `profile-pics` and `certificates` (both public)
4. Copy your project URL and API keys from Settings > API

## Step 2: Backend (1 minute)

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate
# Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
```

Create `backend/.env`:
```env
SUPABASE_URL=your_url_here
SUPABASE_KEY=your_anon_key
SUPABASE_SERVICE_KEY=your_service_key
JWT_SECRET=any_random_string
CORS_ORIGINS=http://localhost:3000
FRONTEND_URL=http://localhost:3000
```

Run:
```bash
uvicorn main:app --reload
```

✅ Backend running at http://localhost:8000

## Step 3: Frontend (1 minute)

```bash
cd frontend
npm install
```

Create `frontend/.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=your_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
NEXT_PUBLIC_API_URL=http://localhost:8000
```

Run:
```bash
npm run dev
```

✅ Frontend running at http://localhost:3000

## Step 4: Test It! (1 minute)

1. Open http://localhost:3000
2. Click "Sign Up"
3. Create an account
4. Go to Profile and add skills
5. Go to "Find Teachers" and search
6. Schedule a session!

## Troubleshooting

**Backend won't start?**
- Check your `.env` file has all variables
- Make sure virtual environment is activated
- Try `pip install -r requirements.txt` again

**Frontend won't start?**
- Check your `.env.local` file
- Try `npm install` again
- Check Node.js version: `node --version` (need 18+)

**Can't connect to Supabase?**
- Verify your API keys in Supabase dashboard
- Check you ran `schema.sql` in SQL Editor
- Make sure storage buckets are created

**Need help?** Check `SETUP.md` for detailed instructions!

