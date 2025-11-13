# SwapSkill - Project Summary

## Overview

SwapSkill is a full-stack web application that enables users to teach and learn skills from each other using a credits-based system. The platform features dynamic credit pricing based on teacher experience levels, session scheduling, rating systems, and a reputation metric called SWAP score.

## Architecture

### Frontend
- **Framework**: Next.js 14 with TypeScript
- **Styling**: Tailwind CSS
- **State Management**: React hooks
- **API Client**: Axios
- **Notifications**: React Hot Toast
- **Authentication**: Supabase Auth

### Backend
- **Framework**: FastAPI (Python)
- **Database**: Supabase PostgreSQL
- **Authentication**: JWT via Supabase
- **File Storage**: Supabase Storage
- **API Documentation**: Auto-generated OpenAPI/Swagger

### Database Schema

#### Tables:
1. **users** - User profiles with skills, credits, and SWAP scores
2. **sessions** - Scheduled and completed learning sessions
3. **transactions** - Credit transaction history
4. **verification_docs** - Uploaded certificates for skill verification

## Key Features

### 1. Authentication
- ✅ Email/password signup and login
- ✅ Google OAuth integration
- ✅ Password reset functionality
- ✅ JWT-based session management

### 2. User Profiles
- ✅ Profile management (name, bio, profile picture)
- ✅ Skills to teach (with experience levels: Beginner/Intermediate/Professional)
- ✅ Skills to learn (list)
- ✅ Certificate upload for skill verification
- ✅ Credits balance display
- ✅ SWAP score display

### 3. Dynamic Credits System
- ✅ Credit costs based on teacher experience:
  - Beginner: 1 credit
  - Intermediate: 2 credits
  - Professional: 3 credits
- ✅ Automatic credit deduction when scheduling sessions
- ✅ Credit earning when completing teaching sessions
- ✅ Credit purchase functionality (simulated)
- ✅ Transaction history tracking

### 4. Sessions & Matchmaking
- ✅ Search for teachers by skill and experience level
- ✅ Schedule sessions with teachers
- ✅ Session status management (scheduled/completed/canceled)
- ✅ Post-session rating system (1-5 stars)
- ✅ Automatic credit transfer on session completion
- ✅ SWAP score recalculation after ratings

### 5. SWAP Score Calculation
- ✅ Based on:
  - Average session ratings (weighted 2x)
  - Consistency (sessions completed vs scheduled) (weighted 3x)
  - Credit balance ratio (weighted 1x)
- ✅ Scaled to 0-10 range
- ✅ Automatic updates after session completion/rating

### 6. Dashboard
- ✅ Overview of credits, SWAP score, active sessions
- ✅ Skills summary (to teach and learn)
- ✅ Recent sessions list
- ✅ Recent transactions

## File Structure

```
SwapSkill/
├── backend/
│   ├── main.py                 # FastAPI application
│   ├── requirements.txt        # Python dependencies
│   ├── Dockerfile             # Docker configuration
│   ├── railway.json           # Railway deployment config
│   └── render.yaml            # Render deployment config
├── frontend/
│   ├── app/                   # Next.js app directory
│   │   ├── page.tsx          # Landing page
│   │   ├── login/            # Login page
│   │   ├── signup/           # Signup page
│   │   ├── dashboard/        # User dashboard
│   │   ├── profile/         # Profile management
│   │   ├── search/          # Teacher search/matchmaking
│   │   ├── sessions/        # Session management
│   │   └── credits/         # Credit purchase & history
│   ├── lib/
│   │   ├── supabase.ts      # Supabase client
│   │   └── api.ts           # API client
│   └── package.json
├── database/
│   ├── schema.sql           # Database schema
│   └── seed.sql            # Sample data
├── README.md               # Main documentation
├── SETUP.md               # Setup instructions
└── PROJECT_SUMMARY.md     # This file
```

## API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new account
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user
- `POST /api/auth/forgot-password` - Request password reset

### Users
- `GET /api/users/{id}` - Get user profile
- `PATCH /api/users/{id}` - Update user profile
- `POST /api/users/{id}/upload-verification-doc` - Upload certificate
- `GET /api/users/search` - Search users by skill/experience

### Sessions
- `GET /api/sessions` - Get user's sessions
- `POST /api/sessions` - Schedule new session
- `PATCH /api/sessions/{id}` - Update session (complete, rate, etc.)

### Credits & Transactions
- `GET /api/transactions` - Get transaction history
- `POST /api/credits/buy` - Purchase credits

### SWAP Score
- `GET /api/users/{id}/swap-score` - Get user's SWAP score

## Deployment

### Frontend (Vercel)
1. Connect GitHub repository
2. Set environment variables
3. Deploy automatically on push

### Backend (Render/Railway)
1. Connect GitHub repository
2. Set environment variables
3. Deploy with Docker or Python buildpack

### Database (Supabase)
- Already hosted on Supabase cloud
- Run schema.sql in SQL Editor
- Configure storage buckets

## Environment Variables

### Backend (.env)
```
SUPABASE_URL=your_supabase_url
SUPABASE_KEY=your_supabase_anon_key
SUPABASE_SERVICE_KEY=your_supabase_service_key
JWT_SECRET=your_jwt_secret
CORS_ORIGINS=http://localhost:3000
FRONTEND_URL=http://localhost:3000
```

### Frontend (.env.local)
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Testing

Sample data is provided in `database/seed.sql` with:
- 5 sample users
- Various skills and experience levels
- Sample sessions and transactions

## Future Enhancements

- [ ] Admin dashboard for certificate verification
- [ ] Real payment integration (Stripe/PayPal)
- [ ] In-app messaging/chat
- [ ] Video call integration
- [ ] Mobile app (PWA or native)
- [ ] Advanced search filters
- [ ] Skill categories and tags
- [ ] User reviews and testimonials
- [ ] Email notifications
- [ ] Push notifications
- [ ] Analytics dashboard

## Technologies Used

- **Frontend**: Next.js, React, TypeScript, Tailwind CSS
- **Backend**: Python, FastAPI, Pydantic
- **Database**: PostgreSQL (via Supabase)
- **Auth**: Supabase Auth
- **Storage**: Supabase Storage
- **Deployment**: Vercel, Render/Railway

## License

This project is ready for deployment and can be customized for your needs.

