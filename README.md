# Gatherly – Meetup Management & Attendance System

A professional meetup management platform built with React, Tailwind CSS, and Supabase.

## Quick Start

### 1. Configure Supabase

Copy the example env file and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

You can find these in: **Supabase Dashboard → Project Settings → API**

### 2. Run the Database Schema

1. Open **Supabase Dashboard → SQL Editor → New Query**
2. Paste the entire contents of `supabase/schema.sql`
3. Click **Run**

> This creates all tables, RLS policies, the storage bucket, and an auto-profile trigger.

### 3. Make Yourself an Admin

In the SQL Editor, run:

```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'your-email@example.com';
```

### 4. Install & Run

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## Features

| Feature | Details |
|---|---|
| **Authentication** | Email/password via Supabase Auth |
| **Meetup Creation** | Banner upload, date/time, venue, capacity, deadline |
| **Meetup Listing** | Search, seats remaining, capacity bar |
| **Registration** | 3-question form, duplicate prevention, deadline + capacity enforcement |
| **Attendee Lists** | Registered members + live check-in view |
| **Check-In** | One-click check-in, status updates |
| **Analytics** | Total registrations, check-ins, attendance %, most active members |
| **CSV Export** | Attendee list + registration responses |
| **Roles** | admin (create meetups, view dashboard) / member (register, check in) |

## Project Structure

```
src/
  contexts/       Auth context
  components/     Navbar, MeetupCard, RegisterModal, route guards, UI
  pages/          Home, Login, Signup, MeetupDetails, CreateMeetup, Dashboard, Profile
  lib/            supabase.js, utils.js
supabase/
  schema.sql      Complete DB schema + RLS + storage policies
```

## Tech Stack

- React 19 + Vite 8
- Tailwind CSS v4
- Supabase (Auth, Database, Storage)
- React Router v6
- Lucide React (icons)
- date-fns (date formatting)
- react-hot-toast (notifications)
