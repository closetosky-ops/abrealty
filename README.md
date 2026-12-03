# Anastasia Bohn · Chicagoland Real Estate

Source for Anastasia Bohn’s website, including Buy, Sell, Live Here, Events, About, and the owner’s Site editor.

## Push the website to abrealty on GitHub

This folder is a local Git repository. The full website is committed on the main branch, and the remote points to [closetosky-ops/abrealty](https://github.com/closetosky-ops/abrealty).

1. Unzip the download and open GitHub Desktop. Sign in with the account that owns abrealty.
2. Choose **File → Add Local Repository**, select the **AB_Realty_GitHub_Desktop** folder, and click **Add Repository**. [Add a local repository in GitHub Desktop](https://docs.github.com/en/desktop/adding-and-cloning-repositories/adding-a-repository-from-your-local-computer-to-github-desktop)
3. Choose the visibility you want on GitHub. A public repository makes the source and images visible to everyone.
4. With **main** selected in GitHub Desktop, click **Publish branch**. If the toolbar shows **Push origin**, use that button. [Publish a branch in GitHub Desktop](https://docs.github.com/en/desktop/making-changes-in-a-branch/managing-branches-in-github-desktop#publishing-a-branch)

You can also push from Terminal inside this folder with `git push -u origin main`.

## Edit events on the current site

Open Site editor and choose **Events → New event**. You can save a draft with just a name. When the date and description are ready, add any RSVP link, venue, charity, or photo you want to share and choose **Publish event**.

After the last day in Chicago time, the event is listed under **Past events**. Edit the same entry to add a recap or a link to a photo gallery. Its website address stays the same.

## Build and hosting

Use Node.js 22.13 or later. Run `npm run install:ci` to install the locked dependencies and `npm run build` to build the app.

GitHub stores the source and its history. The full site needs a server for Site editor, Live Here publishing, event updates, listing edits, and guide requests. GitHub Pages hosts static files. [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)

The current deployment uses a Cloudflare Worker with the `DB` (D1) and `BUCKET` (R2) bindings, managed ChatGPT sign-in, and the owner email in `AB_SITE_EDITOR_EMAIL`. Database migrations are in `drizzle/`. Before moving to a new host, configure the database and photo storage, migrate any saved entries and uploads, and connect a trusted sign-in provider for the editor. The existing sign-in code expects identity headers supplied by the managed hosting service. An independent host must verify the identity itself and strip any identity headers supplied by visitors before accepting authenticated requests.

The source includes the starting copy, photos, and downloadable guides. Save any live entries and form submissions separately when migrating the site. The current source requests that search engines skip indexing while the site is being reviewed. Set the intended search visibility when launching.
