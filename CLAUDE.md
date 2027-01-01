# Claude Instructions

## Git workflow (mandatory)

After every change, commit and push to GitHub. Do not wait to be asked.

- **Remote:** `https://github.com/zakisheriff/UIX.git`
- **Branch:** `main`
- **No co-author:** never add a `Co-Authored-By` line, and never mention Claude or any other AI tool in commit messages.
- **Commit messages:** use a conventional prefix and a short, specific description:
  - `feat:` new functionality
  - `fix:` bug fix
  - `style:` visual or formatting change
  - `refactor:`, `docs:`, `test:`, `chore:` where they fit better
- Never commit secrets such as `.env` files or API keys.

After each change:

```bash
git add <changed files>
git commit -m "feat: describe the change"
git push
```

First-time setup, only if the repository has no remote yet:

```bash
git remote add origin https://github.com/zakisheriff/UIX.git
git branch -M main
git push -u origin main
```
