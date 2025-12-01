-- Sample data for XSkill
-- Run this after creating the schema

-- Insert sample users
INSERT INTO users (id, name, email, bio, credits, xscore, skills_to_teach, skills_to_learn, activity_type) VALUES
(
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  'Alice Johnson',
  'alice@example.com',
  'Experienced software developer and cooking enthusiast. Love teaching Python and sharing my passion for Italian cuisine.',
  25,
  8.5,
  '[{"skill": "Python", "experience_level": "Professional"}, {"skill": "Cooking", "experience_level": "Intermediate"}]'::jsonb,
  '["Guitar", "Photography"]'::jsonb,
  'swapper'
),
(
  'b1ffcd00-ad1c-5fg9-cc7e-7cc0ce491b22',
  'Bob Smith',
  'bob@example.com',
  'Music teacher and fitness coach. Professional guitarist with 10+ years of experience.',
  15,
  7.2,
  '[{"skill": "Guitar", "experience_level": "Professional"}, {"skill": "Fitness", "experience_level": "Intermediate"}]'::jsonb,
  '["Python", "Web Development"]'::jsonb,
  'teacher'
),
(
  'c2ggde11-be2d-6gh0-dd8f-8dd1df502c33',
  'Carol Williams',
  'carol@example.com',
  'Photography hobbyist and web developer. Always learning new skills!',
  20,
  6.8,
  '[{"skill": "Photography", "experience_level": "Intermediate"}, {"skill": "Web Development", "experience_level": "Beginner"}]'::jsonb,
  '["Cooking", "Fitness"]'::jsonb,
  'swapper'
),
(
  'd3hhef22-cf3e-7hi1-ee9g-9ee2eg613d44',
  'David Brown',
  'david@example.com',
  'Chef and fitness enthusiast. Love sharing cooking techniques and workout routines.',
  30,
  9.1,
  '[{"skill": "Cooking", "experience_level": "Professional"}, {"skill": "Fitness", "experience_level": "Professional"}]'::jsonb,
  '["Photography", "Guitar"]'::jsonb,
  'teacher'
),
(
  'e4iifg33-dg4f-8ij2-ff0h-0ff3fh724e55',
  'Emma Davis',
  'emma@example.com',
  'Full-stack developer and yoga instructor. Passionate about teaching and continuous learning.',
  18,
  7.9,
  '[{"skill": "Web Development", "experience_level": "Professional"}, {"skill": "Yoga", "experience_level": "Intermediate"}]'::jsonb,
  '["Python", "Photography"]'::jsonb,
  'swapper'
);

-- Insert sample sessions
INSERT INTO sessions (id, teacher_id, learner_id, skill, status, rating, credits_exchanged, scheduled_at, completed_at) VALUES
(
  'f5jjgh44-eh5g-9jk3-gg1i-1gg4gi835f66',
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  'b1ffcd00-ad1c-5fg9-cc7e-7cc0ce491b22',
  'Python',
  'completed',
  5,
  3,
  NOW() - INTERVAL '5 days',
  NOW() - INTERVAL '4 days'
),
(
  'g6kkhi55-fi6h-0kl4-hh2j-2hh5hj946g77',
  'b1ffcd00-ad1c-5fg9-cc7e-7cc0ce491b22',
  'c2ggde11-be2d-6gh0-dd8f-8dd1df502c33',
  'Guitar',
  'completed',
  4,
  3,
  NOW() - INTERVAL '3 days',
  NOW() - INTERVAL '2 days'
),
(
  'h7llij66-gj7i-1lm5-ii3k-3ii6ik057h88',
  'c2ggde11-be2d-6gh0-dd8f-8dd1df502c33',
  'd3hhef22-cf3e-7hi1-ee9g-9ee2eg613d44',
  'Photography',
  'scheduled',
  NULL,
  2,
  NOW() + INTERVAL '2 days',
  NULL
),
(
  'i8mmjk77-hk8j-2mn6-jj4l-4jj7jl168i99',
  'd3hhef22-cf3e-7hi1-ee9g-9ee2eg613d44',
  'e4iifg33-dg4f-8ij2-ff0h-0ff3fh724e55',
  'Cooking',
  'completed',
  5,
  3,
  NOW() - INTERVAL '7 days',
  NOW() - INTERVAL '6 days'
);

-- Insert sample transactions
INSERT INTO transactions (id, user_id, type, credits, description, session_id, timestamp) VALUES
(
  'j9nnkl88-il9k-3no7-kk5m-5kk8km279j00',
  'b1ffcd00-ad1c-5fg9-cc7e-7cc0ce491b22',
  'spend',
  -3,
  'Session scheduled: Python',
  'f5jjgh44-eh5g-9jk3-gg1i-1gg4gi835f66',
  NOW() - INTERVAL '5 days'
),
(
  'k0oolm99-jm0l-4op8-ll6n-6ll9ln380k11',
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  'earn',
  3,
  'Session completed: Python',
  'f5jjgh44-eh5g-9jk3-gg1i-1gg4gi835f66',
  NOW() - INTERVAL '4 days'
),
(
  'l1ppmn00-kn1m-5pq9-mm7o-7mm0mo491l22',
  'c2ggde11-be2d-6gh0-dd8f-8dd1df502c33',
  'spend',
  -3,
  'Session scheduled: Guitar',
  'g6kkhi55-fi6h-0kl4-hh2j-2hh5hj946g77',
  NOW() - INTERVAL '3 days'
),
(
  'm2qqno11-lo2n-6qr0-nn8p-8nn1np502m33',
  'b1ffcd00-ad1c-5fg9-cc7e-7cc0ce491b22',
  'earn',
  3,
  'Session completed: Guitar',
  'g6kkhi55-fi6h-0kl4-hh2j-2hh5hj946g77',
  NOW() - INTERVAL '2 days'
),
(
  'n3rrop22-mp3o-7rs1-oo9q-9oo2oq613n44',
  'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
  'buy',
  20,
  'Purchased 20 credits',
  NULL,
  NOW() - INTERVAL '10 days'
);

