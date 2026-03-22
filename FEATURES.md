# SkillSwap — Features & App Flow

## What is SkillSwap?

A mobile-first platform where people exchange skills directly — no money, just mutual learning. You teach what you know, you learn what you want.

---

## Core Concept

Every user has:
- Skills they can **teach** (their offering)
- Skills they want to **learn** (their need)

A match happens when Person A can teach what Person B wants to learn, and Person B can teach what Person A wants to learn.

---

## App Flow

### 1. Onboarding
- 3-slide intro explaining the concept
- CTA leads to Register

### 2. Auth
- Register (email + password)
- Email verification
- Login
- Forgot / Reset password

### 3. Profile Setup (after first login)
- Step 1: Name + bio
- Step 2: Username
- Step 3: Skills to teach (multi-select + custom input)
- Redirects to Home after completion

### 4. Home Feed (Browse)
- Grid of profile cards (flip mechanic)
- Card front: avatar, name, username, skill badge (what they teach)
- Card back: post title, description, teach/want badges, like + message
- Filter: "Match my skills" toggle (default ON — only show posts where their `skill_to_learn` matches your `skills_to_teach`)
- Filter: skill chip row to browse by specific skill
- Only one card open at a time

### 5. Create Post
- Title (e.g. "Let's swap React for Spanish")
- Description
- Skill to teach (what you're offering in this swap)
- Skill to learn (what you want in return)
- One active post per user (can edit/delete)

### 6. Messaging
- Direct messages between users
- Initiated from a post card (message icon)
- Conversation list view + chat view
- Real-time via Supabase Realtime

### 7. Profile Page (own)
- Avatar, name, username, bio, role badge
- Skills to teach chips
- Rating (average from completed swaps)
- Posts count
- Edit profile button

### 8. Profile Page (other user)
- Same view but with Message button instead of Edit
- Shows their active post if any

### 9. Menu / Settings
- Edit profile
- Log out
- (future: notifications, blocked users, account deletion)

---

## Interaction Model

| Action | Where | Notes |
|---|---|---|
| Like a post | Card back | Bookmarks interest, not a quality signal |
| Message a user | Card back / profile | Starts a DM to negotiate the swap |
| Rate a user | After swap (future) | Star rating on the *person*, not the post |
| Comment on post | ❌ Not planned | Use messaging instead — keeps it clean |
| Rate a post | ❌ Not planned | Posts aren't products; rate the person after swapping |

### Why no post comments?
Comments on listings become noise fast ("interested!", "still available?"). SkillSwap uses direct messaging for all negotiation — it's more personal and keeps the feed clean.

### Why no post ratings?
You can't meaningfully rate a post before any interaction. Ratings belong on *users* after a completed skill exchange — like how Airbnb rates hosts, not listings.

### User ratings (planned)
- Triggered after a swap is marked complete (future feature)
- 1–5 stars + optional short review
- Displayed on profile as average score
- Builds trust and reputation over time

---

## Pages & Routes

| Route | Description |
|---|---|
| `/` | Onboarding |
| `/auth/login` | Login |
| `/auth/register` | Register |
| `/auth/verify` | Email verification |
| `/auth/forgot-password` | Forgot password |
| `/auth/reset-password` | Reset password |
| `/auth/details` | Profile setup (post-register) |
| `/home` | Feed / browse |
| `/create` | Create / edit post |
| `/message` | Conversations list |
| `/message?user=:id` | Chat with user |
| `/profile` | Own profile |
| `/profile/:id` | Other user's profile |
| `/menu` | Settings / menu |
| `/loading` | Auth loading screen |

---

## Data Model (Supabase)

### `profiles`
- id, first_name, last_name, username, bio, avatar_url, role, is_verified, skills_to_teach[], rating, posts_count

### `skill_swap_posts`
- id, user_id, title, description, skill_to_teach, skill_to_learn, created_at

### `post_likes`
- post_id, user_id (bookmark/interest signal)

### `messages` / `conversations`
- Real-time DMs between two users

### `user_ratings` (planned)
- rater_id, rated_id, rating (1–5), review, created_at
- Triggered post-swap, not post-post

---

## Design System

- Style: Neumorphism
- Base bg: `#f0f4f8`
- Primary: `#2563eb` (blue) — actions, CTAs, teach badges
- Accent: `#84cc16` (lime) — active states, learn badges, likes
- Font: Poppins
- No gradients, no dark backgrounds
- Mobile-first, max-width container

---

## What's Built

- [x] Onboarding
- [x] Auth (login, register, forgot/reset password, verify)
- [x] Profile setup (3-step)
- [x] Home feed with flip cards
- [x] Skill filter + match-my-skills toggle
- [x] Like on posts
- [x] Message button (opens DM)
- [x] BottomNav
- [x] Messaging (conversations + real-time chat)

## What's Next

- [ ] Create post page (UI)
- [ ] Edit / delete own post
- [ ] Own profile page
- [ ] Other user profile page
- [ ] User ratings (post-swap)
- [ ] Notifications
- [ ] Search by skill / username
