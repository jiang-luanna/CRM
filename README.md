# WeChat CRM

Your personal WeChat relationship manager. Track contacts, log conversations, set follow-up reminders.

## Deploy to Vercel (free, 5 minutes)

### Option A — Drag & Drop (easiest)
1. Go to [vercel.com](https://vercel.com) and sign up free (use GitHub login)
2. On your dashboard, click **Add New → Project**
3. Drag this entire `wechat-crm` folder into the upload area
4. Click **Deploy**
5. Done — you'll get a URL like `your-name-crm.vercel.app`

### Option B — Via GitHub
1. Create a free account at [github.com](https://github.com)
2. Create a new repository, upload these 4 files
3. Go to [vercel.com](https://vercel.com), connect your GitHub
4. Import the repo → Deploy
5. Every time you push changes, it auto-redeploys

## How to use

- **Dashboard** — overview of all contacts, recent conversations, follow-ups due
- **All contacts** — full table, searchable
- **Follow-ups due** — contacts where the follow-up date has passed
- **Groups** — filter by Client, Partner, Lead, Friend
- **Contact detail** — log notes, update last WeChat message, set follow-up date, rate relationship

## WeChat workflow

Since WeChat doesn't allow external apps to read your messages:
1. Have a WeChat conversation
2. Open your CRM
3. Find the contact → paste their last message in "Update last message"
4. Add a quick note about what was discussed
5. Set a follow-up date if needed

This takes ~30 seconds and keeps your relationship history clean.

## Data storage

All data is saved in your browser's localStorage. It persists between sessions on the same browser/device.
To back up: open DevTools → Application → Local Storage → copy the `wechat_crm_v2` value.

## Files
- `index.html` — app structure
- `style.css` — all styling
- `app.js` — all logic and data
- `vercel.json` — deployment config
