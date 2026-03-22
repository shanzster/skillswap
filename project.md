# SkillSwap

A community platform for learning, teaching, and exchanging skills. Users create profiles showcasing what they can teach and want to learn, browse a feed of skill swap posts, and connect with others through real-time messaging.

---

## Tech Stack

- Next.js 16 + React 19 (TypeScript)
- Tailwind CSS 4
- Supabase (PostgreSQL, Auth, Storage, Realtime)

---

## Getting Started

### 1. Prerequisites

- Node.js 18+
- A [Supabase](https://supabase.com) project

### 2. Install dependencies

```bash
npm install
```

### 3. Environment variables

Create a `.env.local` file in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Both values are found in your Supabase project under **Settings → API**.

### 4. Database setup

Run the master SQL script in your Supabase **SQL Editor**:

1. Open `MASTER_SETUP_SQL.sql`
2. Copy the entire contents
3. Paste into Supabase SQL Editor and click **Run**

This creates all required tables, constraints, the `message-attachments` storage bucket, and RLS policies.

### 5. Run the dev server

```bash
npm run dev
```

App runs at [http://localhost:3000](http://localhost:3000).

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |

---

## Project Structure

```
app/
  auth/           # Login, register, email verify, profile setup
  home/           # Main skill swap feed
  create/         # Create a new post
  profile/        # View own profile
  profile/[id]/   # View another user's profile
  message/        # Real-time messaging with attachments
  edit-profile/   # Edit profile and skills
  menu/           # Navigation menu
  about/          # About page

components/
  PostCard.tsx          # Feed post card
  BottomNav.tsx         # Bottom navigation bar
  SkillsSelector.tsx    # Multi-select skills dropdown
  AuthenticatedImage.tsx # Secure image rendering
  ErrorDisplay.tsx      # Error UI

lib/
  supabase.js           # Supabase client
  profile.ts            # Profile helpers
  api/messaging.ts      # Messaging API
  api/realtime.ts       # Realtime subscriptions
  utils/fileUpload.ts   # File upload helpers
  utils/errors.ts       # Error handling
  types/messaging.ts    # TypeScript types
```

---

## Features

- Auth — email/password registration with email verification and profile completion flow
- Feed — browse skill swap posts with likes, comments, and ratings
- Profiles — view any user's skills, bio, and posts; message them directly
- Skills selector — pick from 20 predefined skills or add custom ones
- Messaging — real-time conversations with multi-file attachments (images and documents)
- Edit profile — update bio, skills, and profile picture

---

## Database Tables

| Table | Purpose |
|---|---|
| `profiles` | User info and skills array |
| `skill_swap_posts` | Posts with teach/learn skills |
| `post_likes` | Like tracking |
| `post_comments` | Comments on posts |
| `post_ratings` | Post ratings |
| `conversations` | Messaging threads |
| `messages` | Messages with attachment metadata |

Storage bucket: `message-attachments` (private, authenticated access only)

Supported attachment types:
- Images: JPEG, PNG, GIF, WebP (max 5 MB)
- Documents: PDF, Word, Excel, ZIP, TXT (max 10 MB)

---

## Authentication Flow

1. Register with email/password → email verification sent
2. Verify email → redirected to profile setup (`/auth/details`)
3. Complete profile (name, bio, skills) → redirected to home feed
4. Login → straight to home feed if profile is complete
