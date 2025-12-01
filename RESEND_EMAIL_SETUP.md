# Resend Email Setup Guide

## Environment Variables

Add these to your backend `.env` file:

```env
RESEND_API_KEY=re_P7tCEFFF_EauKdsKNN9fekLY8SNxiDPiW
RESEND_FROM_EMAIL="Welcome <welcome@xskill.com>"
FRONTEND_URL=http://localhost:3000
JWT_SECRET=your-secret-key-change-in-production
```

## Installation

1. Install the Resend package:

```bash
cd backend
pip install resend==2.0.0
```

Or if using requirements.txt:

```bash
pip install -r requirements.txt
```

## How It Works

1. **Signup Flow**:

   - User signs up with email/password
   - Backend creates user in Supabase
   - Backend generates JWT verification token
   - Backend sends verification email via Resend
   - User clicks link in email
   - Frontend verifies token with backend
   - User is redirected to dashboard

2. **Email Templates**:
   - Verification emails are sent with branded HTML templates
   - Includes verification button and fallback link
   - 24-hour expiration on verification links

## Testing

1. Sign up with a new email
2. Check your email inbox (and spam folder)
3. Click the verification link
4. You should be redirected to dashboard

## Troubleshooting

**Emails not sending:**

- Check RESEND_API_KEY is set correctly
- Verify Resend API key is active in Resend dashboard
- Check backend logs for error messages

**Verification link not working:**

- Ensure FRONTEND_URL matches your frontend URL
- Check JWT_SECRET is set (should be a strong random string)
- Verify token hasn't expired (24 hours)

**Email going to spam:**

- Verify your domain in Resend dashboard
- Set up SPF/DKIM records for your domain
- Use a verified sender email address

## Production Setup

1. **Domain Verification**:

   - Add your domain in Resend dashboard
   - Set up DNS records (SPF, DKIM)
   - Verify domain ownership

2. **Update Environment Variables**:

   ```env
   RESEND_FROM_EMAIL="XSkill <noreply@yourdomain.com>"
   FRONTEND_URL=https://yourdomain.com
   JWT_SECRET=your-strong-random-secret-key
   ```

3. **Test Email Delivery**:
   - Send test emails to multiple providers
   - Check deliverability rates
   - Monitor bounce rates

## Notes

- Resend has a free tier with generous limits
- Emails are sent asynchronously
- Failed email sends are logged but don't block user creation
- Verification tokens expire after 24 hours
