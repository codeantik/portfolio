# Portfolio

Portfolio of Ankit Singh: one page, told as a night of mystery under a crimson moon. Next.js 16, React 19, Tailwind CSS 4, three.js and Framer Motion.

## Run it

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm run start
npm run lint
```

Needs Node 20.9 or newer.

## Settings

Create `.env`:

```
NEXT_PUBLIC_SITE_URL=https://your-domain   # used by previews, the sitemap and search engines; set it before building
EMAIL_ADDRESS=                             # Gmail address that sends and receives the contact form
GMAIL_PASSKEY=                             # Gmail app password, not the account password
```

## Change the content

Text, projects and skills are plain JavaScript in `utils/data/`. The resume is `public/Ankit_Singh_Resume.pdf`.

## Docker

```bash
docker compose up dev
NEXT_PUBLIC_SITE_URL=https://your-domain docker compose up --build prod   # http://localhost:3005
```
