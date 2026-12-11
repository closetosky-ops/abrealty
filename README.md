# Anastasia Bohn · Chicagoland Real Estate

Source for Anastasia Bohn’s website, including Buy, Sell, Live Here, Events, About, and the owner’s Site editor.

## Publish a Live Here story

In **Site editor**, choose **Live Here stories → New story**. Add a title, a short description, the story, and its sources. When you use a licensed photo, enter the photographer, the original photo link, the license, and any changes you made to the photo. Choose **Save draft**, then **Preview story** to review it before publishing. Publishing adds the story to Live Here and the sitemap.

## Edit events on the current site

Open Site editor and choose **Events → New event**. You can save a draft with just a name. When the date and description are ready, add any RSVP link, venue, charity, or photo you want to share and choose **Publish event**.

After the last day in Chicago time, the event is listed under **Past events**. Edit the same entry to add a recap or a link to a photo gallery. Its website address stays the same.

## Hosting on Netlify

This branch is ready for a Netlify project connected to this GitHub repository. The root `netlify.toml` prepares the site’s pages and checklists with Node.js 24 and serves the editor through a Netlify Function. Netlify Database applies the schema in `netlify/database/migrations/` on a supported credit-based plan. Uploaded photos are stored in Netlify Blobs. [Netlify Database setup](https://docs.netlify.com/build/data-and-storage/netlify-database/getting-started/)

For the owner account, enable **Identity**, set registration to **Invite only**, and set the `AB_SITE_EDITOR_EMAIL` environment variable for Functions to the email you’ll invite. Accept the invitation on the Netlify site and set a password. Open `/studio/` to sign in. Event, story, and listing photos can be up to 4 MB. [Netlify Identity setup](https://docs.netlify.com/manage/security/secure-access-to-sites/identity/registration-login/)

Use `npm ci` to install the Netlify runtime packages and `npm run build` to prepare the assets locally. Start `netlify dev`, then run `netlify database migrations apply` in a second terminal to initialize the local database. Copy existing posts, uploaded photos, and guide requests through a private migration if you already have live data. The Netlify version also receives signed published-story updates from the original Live Here editorial connector. The source holds the signing key in its private runtime configuration, and Netlify verifies updates using the public key in `site/publication-sync.js`. The receiver stores only approved article content or a withdrawal, with monotonically increasing revisions, in the existing production database. Local studio entries retain priority if the same slug was manually edited there. Published connector stories are available on the homepage, journal, article routes, and sitemap. Source drafts and private editor access stay at the original host.

## Editorial connector cover delivery

The private LIVE HERE connector imports the exact licensed photo at draft save. A signature-authenticated, bounded HTTPS importer in the existing publication function resizes/re-encodes the photo for web display, returns image bytes to the private editor, and stores neither the draft nor its cover publicly. The editor records the optimized file in private R2 while preserving the original photo URL, creator credit, license/source links, and review revision. Approved publication sends the stored image bytes and their checksum through the existing signed channel into Netlify Blobs. The journal, article, homepage, and sharing metadata use the site's own media URL. Public media is available only while its associated record is published; conditional requests check that status again.

Existing linked covers can be repaired at their already-approved revision without rewriting the story or its dates. The same-revision receiver permits only the exact original source photo to become a local media object; it cannot modify the article text, credit or approval state. Invalid, unavailable, oversized or unsafe photo URLs fail before a draft is saved, so a broken hotlink is not silently published. No repository commit or redeployment is needed for each newly imported story. Run `npm test` to check the image importer and signed publication receiver.

## Search visibility

Netlify builds use the project's primary URL for canonical links, social previews, and the sitemap. If necessary, set `AB_SITE_URL` to the exact HTTPS origin of the custom domain in the build environment. Redeploy after configuring the domain, then open `/robots.txt` on the custom domain to confirm it lists `/sitemap.xml`. The sitemap includes public pages and published stories and events. Netlify preview URLs and the temporary Netlify address ask search engines to skip indexing. Submit the sitemap for the custom domain in Google Search Console when the site is ready.
