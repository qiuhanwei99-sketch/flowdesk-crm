# GitHub and Vercel Deployment

## 1. Publish to GitHub

Create an empty public repository named `flowdesk-crm` in your GitHub account. Do not initialize it with a README, `.gitignore`, or license because this local repository already has them.

After authenticating GitHub CLI, publish the local `main` branch:

```powershell
cd D:\CRM
gh auth login -h github.com
git remote add origin https://github.com/<your-account>/flowdesk-crm.git
git push -u origin main
```

The included GitHub Actions workflow runs linting, type checking, tests, and production build for every push and pull request.

## 2. Deploy to Vercel Hobby

1. Sign in to [Vercel](https://vercel.com/) with GitHub and choose **Add New → Project**.
2. Import the `flowdesk-crm` repository. Vercel recognizes Vite automatically; keep the detected build settings.
3. In **Environment Variables**, add these values for **Production** and **Preview**:

   ```text
   VITE_SUPABASE_URL=<your Supabase Project URL>
   VITE_SUPABASE_PUBLISHABLE_KEY=<your Supabase Publishable key>
   ```

4. Click **Deploy**. Never add a service-role key to Vercel or to the repository.
5. Copy the deployed `https://...vercel.app` URL and add it to Supabase Dashboard → **Authentication → URL Configuration**:
   - Site URL: your production Vercel URL
   - Redirect URLs: production URL and `https://<project>-git-*.vercel.app/**` for previews

## 3. Public-demo safeguards

- Anonymous sign-ins are useful for this portfolio demo but create permanent anonymous Auth users. Enable CAPTCHA in Supabase before sharing the public URL widely.
- Supabase Free projects may pause after inactivity. The first request after a pause can take longer; state this clearly in the portfolio description.
- Before a portfolio release, run `npm.cmd run verify:rls` locally and confirm GitHub Actions is green after push.

## Production URL

The current public demo is [https://flowdesk-crm-nine.vercel.app/](https://flowdesk-crm-nine.vercel.app/). Verify anonymous demo login after each production deployment.
