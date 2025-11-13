# Fix Google OAuth Redirect URI Mismatch Error

## The Problem
Error: `redirect_uri_mismatch` - This happens when Google OAuth doesn't recognize the redirect URI that Supabase is using.

## The Solution

### Step 1: Add Supabase Callback URL to Google OAuth Console

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Select your project (or create one if needed)
3. Navigate to **APIs & Services > Credentials**
4. Find your **OAuth 2.0 Client ID** (the one you're using with Supabase)
5. Click on it to edit
6. Under **Authorized redirect URIs**, click **+ ADD URI**
7. Add this exact URL:
   ```
   https://ohdxhlecvxvegqhupkeo.supabase.co/auth/v1/callback
   ```
   ⚠️ **Important**: Use your actual Supabase project reference (the part before `.supabase.co`)
8. Click **SAVE**

### Step 2: Verify Supabase Settings

1. In Supabase dashboard, go to **Authentication > URL Configuration**
2. Make sure **Site URL** is set to your frontend URL (e.g., `http://localhost:3000` for dev)
3. Under **Redirect URLs**, add:
   - `http://localhost:3000/auth/callback` (for development)
   - `https://yourdomain.com/auth/callback` (for production)

### Step 3: Test

1. Try signing in with Google again
2. You should be redirected to Google, then back to your app

## Common Issues

**Still getting the error?**
- Make sure the URL in Google Console matches **exactly** (including `https://` and no trailing slash)
- Wait a few minutes after saving - Google sometimes takes time to propagate changes
- Clear your browser cache and try again

**Multiple redirect URIs?**
- You can add multiple redirect URIs in Google Console:
  - `https://ohdxhlecvxvegqhupkeo.supabase.co/auth/v1/callback` (for Supabase)
  - `http://localhost:3000/auth/callback` (for local dev, if needed)

## Code Changes Made

✅ Updated login page to use `/auth/callback` redirect
✅ Updated signup page to use `/auth/callback` redirect  
✅ Created `/auth/callback` page to handle OAuth completion

The code is now ready - you just need to configure Google OAuth Console!

