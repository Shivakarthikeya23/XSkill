# Email Verification Setup Guide

## Issue
Users are not receiving verification emails when they sign up.

## Solution

Email verification is handled by Supabase Auth. To ensure emails are sent properly, you need to configure email settings in your Supabase dashboard.

### Step 1: Configure Email Settings in Supabase

1. Go to your [Supabase Dashboard](https://app.supabase.com/)
2. Select your project
3. Navigate to **Authentication > Email Templates**
4. Ensure email templates are enabled and properly configured

### Step 2: Configure SMTP (Recommended for Production)

By default, Supabase uses their email service, but for production, you should configure your own SMTP:

1. In Supabase Dashboard, go to **Settings > Auth**
2. Scroll down to **SMTP Settings**
3. Configure your SMTP provider:
   - **SMTP Host**: Your SMTP server (e.g., `smtp.gmail.com`, `smtp.sendgrid.net`)
   - **SMTP Port**: Usually 587 for TLS or 465 for SSL
   - **SMTP User**: Your SMTP username
   - **SMTP Password**: Your SMTP password
   - **Sender Email**: The email address that will send verification emails
   - **Sender Name**: Display name for emails (e.g., "XSkill")

### Step 3: Verify Email Templates

1. Go to **Authentication > Email Templates**
2. Check the following templates:
   - **Confirm signup**: Sent when user signs up
   - **Magic Link**: For passwordless login
   - **Change Email Address**: For email changes
   - **Reset Password**: For password resets

3. Ensure the templates include:
   - `{{ .ConfirmationURL }}` for verification links
   - Proper redirect URLs

### Step 4: Configure Redirect URLs

1. Go to **Authentication > URL Configuration**
2. Set **Site URL** to your frontend URL:
   - Development: `http://localhost:3000`
   - Production: `https://yourdomain.com`

3. Add **Redirect URLs**:
   - `http://localhost:3000/auth/callback` (for development)
   - `https://yourdomain.com/auth/callback` (for production)

### Step 5: Test Email Verification

1. Try signing up with a new email address
2. Check your email inbox (and spam folder)
3. Click the verification link
4. You should be redirected back to your app

### Common Issues

**Emails going to spam:**
- Configure SPF, DKIM, and DMARC records for your domain
- Use a reputable SMTP provider (SendGrid, Mailgun, AWS SES)

**Emails not sending:**
- Check Supabase project limits (free tier has email sending limits)
- Verify SMTP credentials are correct
- Check Supabase logs for errors

**Verification link not working:**
- Ensure redirect URLs are properly configured
- Check that the callback route exists in your frontend (`/auth/callback`)

### Alternative: Disable Email Verification (Development Only)

For development/testing, you can disable email verification:

1. Go to **Authentication > Settings**
2. Under **Email Auth**, toggle off **Enable email confirmations**
3. ⚠️ **Warning**: Only do this for development. Never disable email verification in production.

### Production Checklist

- [ ] SMTP configured with production email service
- [ ] Email templates customized with your branding
- [ ] Redirect URLs configured for production domain
- [ ] Email verification enabled
- [ ] Tested email delivery
- [ ] SPF/DKIM records configured (if using custom domain)

## Need Help?

If emails still aren't working:
1. Check Supabase dashboard logs
2. Verify environment variables are set correctly
3. Test with a different email provider
4. Contact Supabase support if using their email service

