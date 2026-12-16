# Ettarra Coffee Supper Club
bit n build project 

## Ettara Coffee Super Club

The site uses React and JavaScript for the guest experience, Express on Node.js for the API, and the MongoDB driver for storage. Vite serves the development interface and creates a production build. Both modes serve the interface and API on the same port.

### Vercel deployment

Deploy the repository root. `vercel.json` builds the Vite frontend in `dist` and routes `/api/*` to `api/handler.js` before the single-page app fallback. The function reuses the Express API and MongoDB connection pool. The local listener in `server/index.js` is only used when running the app yourself.

In Vercel → Project Settings → Environment Variables, set these server-only values for the deployment environment and redeploy after changes.

- `MONGODB_URI` connects to a hosted database accessible from Vercel. Include the database name and use a database account with read/write and index permissions. Localhost on Vercel cannot reach a developer laptop.
- `ADMIN_SIGNUP_CODE` is a single-use invitation, at least 16 characters. Keep both settings private and never prefix them with `VITE_`.

Check `/api/community/me` while signed out. A working deployment returns HTTP 200 with `{"member":null}`. The membership form is at `/#club`. If the API returns 503, inspect the function logs and verify the database configuration and network access. Keep preview deployments on a separate database when testing writes.

### Local setup on Windows

Use Node.js 24. On a fresh checkout, run `npm ci` in PowerShell. Run `npm run frontend` to open the site at [localhost:5173](http://localhost:5173) without MongoDB. You can navigate through booking and review, but saving requests and joining the club require the API.

For the full site with the API, start MongoDB and run these commands from the repository in PowerShell.

```powershell
Get-Service MongoDB
npm run dev
```

Open [the homepage](http://localhost:3000) or [the booking form](http://localhost:3000/#booking).
The server defaults to port 3000 and the local database `ettara`. To override either, set `PORT` or `MONGODB_URI` in an untracked `.env` file. Include a database name in the connection string.

### Checks and production build

```powershell
npm test
npm run test:api
npm run build
npm start
```

Stop the full development server with Ctrl+C before starting the production build on the same port. To preview only the built frontend, use `npm run preview` at [localhost:4173](http://localhost:4173). The API test uses its own randomly named database on local MongoDB and drops only that test database when finished.

### Club operations

Open [Join the club](http://localhost:3000/#club) on the full site. Choose a public display name, enter your email and choose a password of 10–128 characters. Returning members can select **Already a member? Sign in**. A member session lasts seven days. Use **My club** to sign out.

**Club updates** in the footer is a separate email subscription. Existing subscribers can register with the same address. Signing up does not link previous guest bookings. Email ownership verification and password reset are not implemented.

### Stories

Anyone can read and search [Stories](http://localhost:3000/#stories). Signed-in members can choose **Write a story**, add a title, event date and memory, select one of six covers and publish. The public feed shows the display name and story content. Posts go live immediately. Members supply the event date, with no booking or attendance check.

The development server adds three labeled examples to MongoDB on first startup. Set `NODE_ENV=production` before starting with a fresh production database to skip seeding. For a database that already has examples, staff can hide them under **Stories**. The frontend-only preview uses bundled sample posts.

### Staff dashboard

Open [the demo](http://localhost:5173/#admin-demo) with the frontend running. Sample changes disappear when you leave or reset the demo.

Set a random, private `ADMIN_SIGNUP_CODE` (at least 16 characters) on the server. Restart locally or redeploy on Vercel. Open [Staff sign up](http://localhost:3000/#admin-signup), supply the invitation, staff email and a new personal password (12–128 characters). One account can use each code. Remove the code after registration or replace it with a fresh random value for the next staff member. Existing staff use [Staff login](http://localhost:3000/#admin) with email and password. The old shared password is retired.

Select **Admin ↗** in the main navigation or expand the mobile menu. Member credentials cannot grant staff access.

- **Bookings & members** includes a **Members** view for accounts. Select **Mailing list** within it to see subscribers.
- **Tastings** lists private sessions from [Private tastings](http://localhost:3000/#tastings), stored separately in MongoDB.
- **Stories** lets staff hide or restore posts, including the sample stories.
- **Events & menu** edits the existing package and drink names, descriptions and whole-dollar drink prices. Save and revisit the site to see changes. Existing bookings retain their original totals. Capacity, waitlist rules, drink options and times remain defined in `shared/catalog.js`.

Sign out after use. The staff login uses a one-hour session stored in MongoDB so separate function instances can handle a visit. Use HTTPS and set `NODE_ENV=production` in deployment.

### Booking details

- Guests can choose a package, preferred Mumbai time, guest count and drink customizations. The private tasting link starts a Board Room request with a V60 flight. Masterclass requests go to the waitlist.
- The API saves event requests in `bookings` and newsletter email addresses in `members`. Use MongoDB Compass to review these collections locally. No guest records are listed publicly.
- A reference confirms receipt only. Staff handle availability, package quotes and follow-up. The site does not collect payments.

### Booking email

Verify a sending domain with [Resend](https://resend.com/docs/dashboard/domains/introduction). Set server-only `RESEND_API_KEY` and `EMAIL_FROM` (an address on that domain) locally or in Vercel and restart or redeploy. SMTP settings are unused. Events and private tastings send a receipt first. Staff changes send the new status, including final confirmation. A queued message means the provider accepted it. If email is unavailable, the request is still saved. Contact guests manually when delivery fails.
- Review the sample Mumbai venue details in `src/Landing.jsx` and the options, hours and USD menu prices in `shared/catalog.js` before launch.
- Keep the database private, set up TLS and request throttling at your hosting provider, and publish your privacy and retention terms before collecting live guest details.

### Design

Full menu photography from Unsplash includes [cappuccino](https://unsplash.com/photos/cappuccino-latte-art-T3SnWggaxWw), [orange](https://unsplash.com/photos/a-glass-of-orange-juice-sitting-on-top-of-a-table-O-3K6lWcnHo), [berry](https://unsplash.com/photos/strawberry-shake-in-clear-drinking-glass-exfRJKQGw-Q), [iced](https://unsplash.com/photos/refreshing-iced-coffee-in-a-glass-on-a-brown-surface-oiA8uLBQSJI).

Additional menu photography from Unsplash includes [Palm Latte](https://unsplash.com/photos/a-glass-of-iced-coffee-with-milk-and-espresso-LtnC0fZ_b-Q), [Short Wave](https://unsplash.com/photos/espresso-shot-with-crema-on-newspaper-zEjF6CrUz6k), [Lemon Drop](https://unsplash.com/photos/lemon-tea-glass-fpDHg0Sbpyc) and [Cloud Cocoa](https://unsplash.com/photos/a-cup-of-hot-chocolate-with-marshmallows-in-it-tTfNiqqvqyg).

The homepage and booking form adapt the Tropical Maximalist and Event Booking drafts. Style notes live in `.superdesign/design-system.md`. Photos are local copies of the Unsplash references, with replacement [chai](https://images.unsplash.com/photo-1544787219-7f47ccb76574) and [matcha](https://images.unsplash.com/photo-1515823064-d6e0c04616a7) photos.
