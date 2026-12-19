# Sevias Munashe Mbudaya — Portfolio

Static portfolio with interactive project previews and a password-gated CV viewer.

## Protected CV setup on Vercel

The CV is intentionally not stored in this repository. It must live in a **private Vercel Blob store** and is only returned by the server-side `/api/view-cv` function after password verification.

1. Import this project into Vercel.
2. In the Vercel project, create a Blob store and set its access to **Private**. Connect it to the project in the deployment environments.
3. Pull the linked Vercel environment variables into this local project:

   ```powershell
   npx vercel link
   npx vercel env pull .env.local
   ```

4. Install project dependencies, then upload the CV PDF from its existing location. The private Blob store must be connected to the Vercel project. The PDF stays out of Git:

   ```powershell
   npm install
   npm run upload:cv -- "C:\Users\ADMIN\Documents\Sevias Munashe Mbudaya Cv.pdf"
   ```

   The command prints the Blob pathname to use in the next step. It reads `BLOB_READ_WRITE_TOKEN` from `.env.local`.
5. In **Vercel Project → Settings → Environment Variables**, set:
   - `CV_PASSWORD` to the CV access password.
   - `CV_BLOB_PATHNAME` to the exact pathname printed by the upload command.
6. Redeploy after setting the variables.

   Set `CV_PASSWORD` to `Admin` to use the password you requested, or preferably replace it with a unique, high-entropy password before making the portfolio public. Do not add the CV PDF, `.env.local`, or any Blob token to Git.

## Local preview

Open `index.html` directly for the static portfolio and project previews. The protected CV API requires Vercel Functions and a connected private Blob store; use `npx vercel dev` after linking and configuring the environment to test that feature.
