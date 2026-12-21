# IT HAWK_RW — Portfolio

A responsive portfolio for **IT HAWK_RW**, built with HTML, CSS and vanilla JavaScript, with optional Supabase-powered content management.

## Features

- Responsive portfolio homepage and mobile navigation.
- Services, skills, contact and social sections.
- Projects loaded from Supabase when published.
- Supabase Auth-protected admin dashboard at `admin.html`.
- Upload project images/videos and profile image to Supabase Storage.
- Publish, unpublish, edit and delete project records.
- Row Level Security (RLS) and administrator allow-list.

## 1. Configure Supabase

1. Create or open your Supabase project.
2. Open **Project Settings → API** (or API Keys).
3. Copy the Project URL and the public anon/publishable key.
4. Edit `js/config.js` and replace:
   - `YOUR_SUPABASE_PROJECT_URL`
   - `YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY`
5. Never put a `service_role` key, database password, or other secret in browser JavaScript.

## 2. Create database and Storage

1. Open **SQL Editor** in the Supabase Dashboard.
2. Open `supabase/schema.sql` from this repository.
3. Paste the full SQL into the editor and run it.
4. In **Authentication → Users**, create your own login account.
5. Copy that user's UUID.
6. In SQL Editor, run the administrator grant statement at the bottom of `schema.sql`, replacing the placeholder UUID with your Auth user's UUID.

Only users listed in `portfolio_admins` can manage portfolio content. Do not grant admin access to public users.

## 3. Add content

- Open `admin.html` on your deployed site.
- Sign in with the Auth account you granted administrator access.
- Add projects, choose a category, upload an image/video, and publish.
- Add profile/contact/social details in the profile section.
- The public homepage reads published projects and profile information.

The Storage bucket `portfolio-media` is created by the SQL. The bucket is public for viewing media; upload/update/delete permissions are restricted to administrators.

## 4. Deploy with Cloudflare Pages

1. Connect the GitHub repository `hawk1rw/IT-Hawk` to Cloudflare Pages.
2. Use the repository root as the project root.
3. No build command is required for this static HTML project.
4. Leave the build output directory as the root directory (`/` or the Cloudflare Pages root setting).
5. Deploy and open the published URL.

## Project files

- `index.html` — public portfolio page.
- `css/style.css`, `css/responsive.css` — visual design and responsive layouts.
- `js/config.js` — public Supabase configuration.
- `js/supabase.js` — browser client initialization.
- `js/projects.js` — public project gallery.
- `js/main.js` — navigation and public profile behavior.
- `admin.html`, `css/admin.css`, `js/admin.js` — content manager.
- `supabase/schema.sql` — tables, RLS policies and Storage setup.

## Important notes

- A profile photo and social accounts are intentionally not fabricated. Add your real details in the admin dashboard.
- Project media uploads are limited to 100 MB by the dashboard code and Storage bucket.
- Deleting a project removes its database record; uploaded Storage files are not automatically deleted. Remove unused media from Supabase Storage manually.
- This is a static frontend. Keep all privileged operations behind Supabase RLS and never expose service-role credentials.
