# Flowblock
## Do first, track later.
**Version 1.0.0**

A minimal time-block tracker to plan less, do more, and understand where your time goes.

## 1. Product

### Why Flowblock?

Not everyone plans their day in advance. Sometimes you just start working, switch between tasks, and realise at the end of the day that you aren't quite sure where your time went.

Flowblock is built for both kinds of people: those who like planning their day and those who prefer tracking it as they go.

You can add what you plan to do, record what you're currently doing, or simply log something you've already completed. Organise activities into time blocks, update their status as your day progresses, and get a clearer picture of how you spend your time.

The goal isn't to create another complicated to-do list. It's to make everyday time tracking quick, flexible, and effortless.

### Features

- **Time Blocks:** Organise activities into morning, afternoon, and evening blocks.
- **Quick Task Management:** Add, edit, delete, and reschedule activities.
- **Flexible Status:** Track activities as To Do, Doing, or Done.
- **Priority Levels:** Assign Low, Medium, or High priority with visual colour indicators.
- **Drag and Drop:** Easily move activities between time blocks.
- **Progress Tracking:** View daily completion progress.
- **Persistent Storage:** Keep your activities saved across sessions.
- **Personal Accounts:** Sign in using your email and password.
- **Simple Interface:** Minimal, responsive design focused on quick interactions.

## 2. Technology & Setup

### Tech Stack

| Technology | Purpose |
|---|---|
| React + TypeScript | Frontend development |
| Vite | Development and build tooling |
| Tailwind CSS | Styling and responsive UI |
| dnd-kit | Drag-and-drop interactions |
| Supabase | Authentication and PostgreSQL database |
| Vercel | Deployment and hosting |

### Requirements

- Node.js and npm
- Git
- A Supabase account
- A GitHub account (for deployment)

### Run Locally

**1. Clone the repository**

```bash
git clone https://github.com/YOUR-USERNAME/flowblock.git
cd flowblock
```

**2. Install dependencies**

```bash
npm install
```

**3. Configure environment variables**

Create a `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_publishable_key
```

Get these values from your Supabase project settings.

**4. Set up the database**

- Create a Supabase project.
- Open the SQL Editor.
- Execute the SQL script provided in `supabase.sql`.

**5. Start the development server**

```bash
npm run dev
```

**6. Create a production build**

```bash
npm run build
```

### Deployment

The application can be deployed using Vercel.

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Add the required Supabase environment variables.
4. Deploy the application.

### Security Notes

- Never commit `.env.local` or private credentials.
- Database access should be protected using Supabase Row Level Security (RLS).
- Each authenticated user should only be able to access their own activities.

---

**Flowblock v1.0.0**  
*Plan it, track it, or just do it. Know where your time goes.*
