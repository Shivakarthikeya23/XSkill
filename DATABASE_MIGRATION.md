# Database Migration Guide

## Issue
The application is trying to use new columns (`xscore`, `activity_type`) that don't exist in your current database schema.

## Solution

You have two options:

### Option 1: Run the Updated Schema (Recommended)

Run this SQL in your Supabase SQL Editor to add the missing columns:

```sql
-- Add new columns to users table
ALTER TABLE users 
ADD COLUMN IF NOT EXISTS age INTEGER,
ADD COLUMN IF NOT EXISTS xscore FLOAT DEFAULT 0.0,
ADD COLUMN IF NOT EXISTS activity_type TEXT DEFAULT 'learner' CHECK (activity_type IN ('learner', 'teacher', 'swapper')),
ADD COLUMN IF NOT EXISTS is_certified BOOLEAN DEFAULT FALSE;

-- If you have swap_score column, you can migrate data:
UPDATE users SET xscore = swap_score WHERE xscore = 0.0 AND swap_score IS NOT NULL;

-- Create reviews table if it doesn't exist
CREATE TABLE IF NOT EXISTS reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    reviewee_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
    review_text TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create messages table if it doesn't exist
CREATE TABLE IF NOT EXISTS messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    message_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_reviews_session_id ON reviews(session_id);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee_id ON reviews(reviewee_id);
CREATE INDEX IF NOT EXISTS idx_messages_session_id ON messages(session_id);
```

### Option 2: Keep Using Old Schema

The backend has been updated to handle both old and new schemas. If you prefer to keep the old schema:

- The app will work with `swap_score` instead of `xscore`
- `activity_type` will default to 'learner' in the code
- Some new features (reviews, messages) won't work until you add those tables

## Verify Migration

After running the migration, verify it worked:

```sql
-- Check if columns exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name IN ('xscore', 'activity_type', 'age', 'is_certified');

-- Should return 4 rows
```

## Notes

- The backend code now handles both schemas gracefully
- If columns don't exist, it will use fallback values
- You can migrate gradually without breaking existing functionality

