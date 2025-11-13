# SwapSkill Setup Guide

## Prerequisites

- Node.js 18+ and npm/yarn
- Python 3.10+
- Supabase account (free tier works)

## Step 1: Supabase Setup

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the schema from `database/schema.sql`
3. (Optional) Run the seed data from `database/seed.sql` for testing
4. Go to **Storage** and create two buckets:
   - `profile-pics` (public)
   - `certificates` (public)
5. Go to **Settings > API** and copy:
   - Project URL
   - `anon` key
   - `service_role` key

## Step 2: Backend Setup

1. Navigate to backend directory:
```bash
cd backend
```

2. Create virtual environment:
```bash
python -m venv venv
# On Windows:
venv\Scripts\activate
# On Mac/Linux:
source venv/bin/activate
```

3. Install dependencies:
```bash
pip install -r requirements.txt
```

4. Create `.env` file:
```env
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_anon_key
SUPABASE_SERVICE_KEY=your_supabase_service_key
JWT_SECRET=your_random_secret_key_here
CORS_ORIGINS=http://localhost:3000,http://localhost:3001
FRONTEND_URL=http://localhost:3000
```

5. Run the server:
```bash
uvicorn main:app --reload
```

The API will be available at `http://localhost:8000`

## Step 3: Frontend Setup

1. Navigate to frontend directory:
```bash
cd frontend
```

2. Install dependencies:
```bash
npm install
```

3. Create `.env.local` file:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_API_URL=http://localhost:8000
```

4. Run the development server:
```bash
npm run dev
```

The app will be available at `http://localhost:3000`

## Step 4: Enable Google OAuth (Optional)

1. In Supabase dashboard, go to **Authentication > Providers**
2. Enable **Google** provider
3. Add your Google OAuth credentials:
   - Client ID
   - Client Secret
4. **IMPORTANT - Google OAuth Console Setup:**
   - Go to [Google Cloud Console](https://console.cloud.google.com/)
   - Navigate to **APIs & Services > Credentials**
   - Click on your OAuth 2.0 Client ID
   - Under **Authorized redirect URIs**, add:
     - `https://YOUR_SUPABASE_PROJECT.supabase.co/auth/v1/callback`
     - Replace `YOUR_SUPABASE_PROJECT` with your actual Supabase project reference (e.g., `ohdxhlecvxvegqhupkeo`)
   - Click **Save**
5. The redirect URL format should be: `https://[project-ref].supabase.co/auth/v1/callback`

## Step 5: Testing

1. Sign up a new account
2. Add skills to teach and learn in your profile
3. Search for teachers
4. Schedule a session
5. Complete and rate sessions
6. Check your credits and SWAP score

## Deployment

### Frontend (Vercel)

1. Push code to GitHub
2. Import project in Vercel
3. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_API_URL` (your backend URL)
4. Deploy

### Backend (Render/Railway)

#### Render:
1. Create new Web Service
2. Connect GitHub repository
3. Set build command: `pip install -r requirements.txt`
4. Set start command: `uvicorn main:app --host 0.0.0.0 --port $PORT`
5. Add environment variables
6. Deploy

#### Railway:
1. Create new project
2. Connect GitHub repository
3. Add environment variables
4. Deploy (Railway auto-detects Python)

## Troubleshooting

### Backend Issues

- **Import errors**: Make sure virtual environment is activated
- **Supabase connection**: Verify your environment variables
- **CORS errors**: Check `CORS_ORIGINS` in backend `.env`

### Frontend Issues

- **API connection**: Verify `NEXT_PUBLIC_API_URL` points to your backend
- **Auth errors**: Check Supabase credentials
- **Build errors**: Run `npm install` again

### Database Issues

- **Schema errors**: Make sure you ran `schema.sql` in Supabase SQL Editor
- **Permission errors**: Check RLS (Row Level Security) policies in Supabase

## Next Steps

- Set up email templates in Supabase
- Configure payment integration for credit purchases
- Add admin dashboard for certificate verification
- Set up monitoring and logging
- Configure CI/CD pipelines

