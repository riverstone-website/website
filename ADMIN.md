# Riverstone Studio Admin

Open `/studio-admin` on the Riverstone server and sign in with your own account.

## Edit and publish

1. Open **Site content** and choose a page or shared area. The search box can find the original wording or the current draft. Edit headings, body copy, button labels, contact information, and search metadata. Use **Hide on website** to hide a page or section. Hidden pages are removed from menus and the sitemap, and their direct URLs show the page-not-found screen.
2. Go to **Site content → Brand & contact** to change the logo, wordmark, website name or favicon. Leave the favicon empty to use the logo. If your uploaded logo includes the full wordmark, you can clear the separate name, punctuation and tagline.
3. In an image field, choose **Replace image** to pick from existing images or upload new ones. Add alt text and use the two position sliders to choose the visible part of a cropped photo. **Media library** shows bundled and uploaded images in one place. Individual uploads can be up to 15 MB.
4. Open **Categories** to add, rename, reorder or hide a category. Choose **Add images** to assign one or more images. Expand an image to change its title, alt text, crop, full-size image or thumbnail. **Use as category cover** moves it to the first position on the public catalog. Removing a photo from a category keeps it in the media library.
5. **Save draft** saves work for later. **Publish changes** applies it to the public website on the same server. Open the site in a new tab to check the result. The site checks for updates when brought back into focus and every 30 seconds while open.

To update the homepage Instagram section, open **Site content → Home → Instagram showcase**. Choose the photos and captions you want to feature. Paste a public Instagram post or Reel URL into a card’s optional link field to add a direct link for that photo.

## Add another admin

1. Sign in with the owner account and open **Accounts**.
2. Under **Add an admin**, enter their username and an initial password with at least 12 characters. Select **Create admin**.
3. Share the login link and password securely. Ask them to sign in and use **Accounts → Change my password**.
4. As the owner, use **Reset password**, **Disable access** or **Enable access** from **Existing accounts**. Resetting or disabling an account signs it out. Admins can edit and publish site content. Only the owner manages accounts.

## Run locally

Use Node.js 22.13 or later. From the repository directory:

```sh
npm ci
npm run build
npm run admin:init -- sourav
npm start
```

Run the setup command once and enter the owner password at the hidden prompt. With an existing account, skip the setup command. Open `http://localhost:4173/studio-admin`.

## Host the portal and public site

### Vercel

The public site and `/studio-admin` can run on the same Vercel project. The portal uses a Vercel Function and a private Vercel Blob store for accounts, published content, drafts and uploads. Vercel limits Hobby to [personal, non-commercial use](https://vercel.com/docs/limits/fair-use-guidelines#commercial-usage).

1. Open the Vercel project’s **Storage** tab and choose **Create Database → Blob → Private**. Connect the store to **Production**. The default OIDC connection supplies `BLOB_STORE_ID`. The portal also supports existing connections that use `BLOB_READ_WRITE_TOKEN`. Give previews a separate store if they need a working portal.
2. Set `RIVERSTONE_OWNER_USERNAME` and `RIVERSTONE_OWNER_PASSWORD_HASH` in the Production environment. Run `npm run admin:init -- --hash` in a private terminal to generate the hash from the hidden password prompt.
3. Deploy the branch configured for production with `vercel.json`. Open `/studio-admin` and sign in. The first admin request creates the owner when the store is empty. After confirming sign-in, you can remove the two owner setup variables.
4. Publish a small edit and refresh the public site to verify the connection. Leave the same private store connected for future deployments to retain accounts, edits and uploads.

### Netlify Free

The repository includes `netlify.toml` for hosting the public website and Studio Admin together on Netlify. Keep the site on the Free plan if you want a fixed monthly usage limit. The function stores data in a private, site-wide Netlify Blobs store and uses separate data for deploy previews.

In Netlify's project environment settings, set `RIVERSTONE_OWNER_USERNAME` and `RIVERSTONE_OWNER_PASSWORD_HASH` for the Production deploy context. The default scope on Free includes Functions. Run `npm run admin:init -- --hash` in a private local terminal to generate the hash from the hidden password prompt. Set the hash in Netlify's environment settings. After deploying with those variables, the first admin request creates the owner when the store is empty. You can remove the bootstrap variables after confirming sign-in.

Test `/studio-admin`, `GET /api/admin/session`, and a publish on the Netlify address before switching the custom domain. After the switch, use `https://www.riverstonegardendecor.com/studio-admin`. The SQLite file and photos are stored separately from the deploy output and survive redeploys.

### Persistent Node server

The Node server serves the built site and its same-origin admin API. Set up the existing domain to reach this server through an HTTPS reverse proxy or a Node hosting service. A host that only serves `dist` can display the static site but cannot store admin edits or provide login.

- Build with `npm ci` and `npm run build`, then start with `npm start`. Keep `src/content/fields.json` with the server, as it defines the editable fields.
- Set `NODE_ENV=production`, `RIVERSTONE_ORIGIN` to the exact public HTTPS origin, and `RIVERSTONE_DATA_DIR` to a directory on persistent storage. Set `PORT` and `HOST` for your host. The local defaults are port `4173` and `127.0.0.1`. A container typically uses `HOST=0.0.0.0` behind its HTTPS proxy.
- Create the production owner once using the same `RIVERSTONE_DATA_DIR` and the hidden password prompt. Keep passwords out of source control and deployment logs.
- Route the entire origin to the service, including `/studio-admin`, `/api`, and `/media`. Keep SQLite and uploads on the same persistent volume across deployments. Back up that volume and its SQLite database together using a host snapshot or a SQLite backup while writes are paused.

Once the domain is connected, use `https://www.riverstonegardendecor.com/studio-admin`.
