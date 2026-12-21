# IT HAWK_RW — Developer & Creative Designer Portfolio

A responsive portfolio website for **IT HAWK_RW**, built with semantic HTML, modern CSS and vanilla JavaScript. Supabase provides authentication, database content and media storage.

## Included

- Premium dark navy, purple and cyan visual identity.
- Responsive desktop, tablet and Android layouts.
- Hero, about, skills, services, projects, contact and social sections.
- Supabase-powered published project gallery with category filters.
- Private admin dashboard at `admin.html`.
- Admin sign-in, administrator allow-list verification and sign-out.
- Create, edit, publish, unpublish and delete project records.
- Upload project images/videos and a profile photo to Supabase Storage.
- Row Level Security policies for database and Storage access.

## A. Connect Supabase

1. Open your Supabase project (or create one).
2. Go to **Project Settings → API** / **API Keys**.
3. Copy the Project URL and the public anon/publishable key.
4. Edit `js/config.js` and replace:
   - `YOUR_SUPABASE_PROJECT_URL`
   - `YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY`
5. Save and commit the file.

**Never put a service-role key, database password, or private secret in frontend code.** The anon/publishable key is designed for browser use when RLS is correctly configured.

## B. Create tables, policies and Storage

1. Open **SQL Editor** in Supabase.
2. Open `supabase/schema.sql` in this repository.
3. Copy the complete SQL into the editor and run it.
4. Open **Authentication → Users** and create your administrator login.
5. Copy that user's UUID.
6. In SQL Editor, run this statement after replacing the UUID:

```sql
insert into public.portfolio_admins (user_id)
values ('YOUR-AUTH-USER-UUID')
on conflict do nothing;
```

The SQL creates the project/profile tables, RLS policies and the public-read `portfolio-media` Storage bucket. Upload, update and delete operations are restricted to approved administrators.

## C. Manage your portfolio

1. Open `admin.html` on your deployed website.
2. Sign in using the Auth account you added to `portfolio_admins`.
3. Add your project title, category, description and optional project URL.
4. Upload an image or video and choose whether to publish it.
5. Add your real profile/contact/social details in the profile section.

Projects marked as drafts remain hidden from public visitors. Do not publish work, images or personal contact details unless you intend them to be public.

## D. Deploy with Cloudflare Pages

1. In Cloudflare, open **Workers & Pages → Create → Pages → Connect to Git**.
2. Select `hawk1rw/IT-Hawk`.
3. Set the project root to the repository root.
4. Leave the build command empty; this is a static site.
5. Set the build output directory to `/` (the root directory setting).
6. Deploy and open the generated Pages URL.

Every commit to the connected production branch can trigger a new deployment.

## File map

| Path | Purpose |
|---|---|
| `index.html` | Public portfolio homepage |
| `css/style.css` | Main visual system and components |
| `css/responsive.css` | Mobile, tablet and desktop layouts |
| `js/config.js` | Public Supabase settings |
| `js/supabase.js` | Public Supabase client initialization |
| `js/main.js` | Navigation, profile and contact behavior |
| `js/projects.js` | Public project gallery and filters |
| `admin.html` | Private content manager interface |
| `css/admin.css` | Admin dashboard styling |
| `js/admin.js` | Admin auth, uploads and content management |
| `supabase/schema.sql` | Database, RLS and Storage setup |

## Important notes

- Real profile photos, social handles, email addresses and project samples must be supplied by you; this repository does not invent them.
- Public project media is served from the public Storage bucket. Do not upload private documents or sensitive files there.
- Upload limit is 100 MB per file in the dashboard code and bucket configuration.
- Deleting a project row does not automatically remove its Storage object. Clean up unused files in Supabase Storage when needed.
- If the site displays no projects, check that the project is marked Published, the Supabase URL/key are correct, and the SQL setup completed without errors.
- This is a static frontend. RLS is the security boundary; never rely on hiding admin buttons as access control.
