# Visual pass (web)

Look at every screen in scope on desktop (1440 x 900) and mobile (390 x 844). Required for any web UI.

## 1. Get the app running

1. If the user gave a URL or the app is already running, use it. Otherwise start it with the project's own command.
2. **Login:** screens behind a login are in scope. Get in with section 2 before capturing.
3. **Data:** screens need realistic content, including long names and many items. Empty screens hide most slop.
4. On a production site, only look. Don't submit, save or delete anything.

## 2. Get past the login

Use the first way that works. Don't give up on these screens before trying all of them.

1. **Local app with mocks.** If the project's tests already fake the session or the API, reuse that with `--init FILE`, a script that runs before each page loads.
2. **Local app with a test account.** Look for one in the seeds, tests, README or `.env.example`. If there is none, create one in the local database through the sign-up screen or the seed script. Read one-time codes from the local mail catcher, log or database.
3. **The user's account.** For a deployed app, or when the above fail, ask the user for access, preferably to a test or staging account. Explain which screens need it.
   - Ask for email and password through the harness's private secret input, if it has one, so each value lands in a file. Otherwise ask the user to put each in a file or environment variable. Never ask for a password in the chat, and never write it in a command, the login file or the report.
   - For a one-time code, use `waitFile`: run the capture in the background, and when it prints "Waiting for the one-time code", ask for the code and write it to that file. It waits 10 minutes.
4. **Google, Apple or other social login, passkey or captcha.** Don't automate or work around these. Use email login, way 1 or way 2. If a shared browser is available, the user can sign in there, and you capture both sizes from it.

Write `login.json` with the real selectors of the login form:

```json
{
  "path": "/login",
  "steps": [
    { "fill": "#email", "file": "<temp folder>/email" },
    { "fill": "#password", "env": "TEST_PASSWORD" },
    { "click": "text=Sign in" },
    { "fill": "#code", "waitFile": "<temp folder>/code" }
  ],
  "done": "/dashboard"
}
```

Run with `--login login.json --profile ~/unslop-session`. Later captures need only `--profile`, until the session expires.

- **Roles:** if admin, customer or plan change what appears, capture once per role, each with its own account, profile and output folder.
- **Signed-out screens** (login, sign-up, password reset, landing): add `"anon": true` to them in `screens.json`.
- Leave the sign-out route out of the list, since opening it ends the session.
- If login fails, look at `login-failed.png` and fix the cause. Don't repeat a wrong password: the account may lock.
- Never weaken or remove the app's authentication to get in, and never use another person's account or session without the user's permission.
- **At the end, delete the profile folder and the secret files.** They give access to the account.

## 3. Capture everything

Needs Node 22+ and Chrome or Chromium:

```
node scripts/shots.mjs --base http://localhost:3000 --out <temp folder> --list screens.json
```

`screens.json` comes from the inventory, with every route. Use a real id for routes like `/orders/:id`. Add one entry with `js` for each modal, drawer, tab, menu or state that has no route:

```json
[
  "/",
  "/orders",
  { "name": "orders-new-modal", "path": "/orders", "js": "document.querySelector('#new-order').click()" }
]
```

- `NAME.desktop.png` and `NAME.mobile.png` are what the user sees first. `full-1`, `full-2`... are the rest of the page.
- If the app has dark mode, run again with `--dark` into another folder.
- Fix what the script flags: a redirect usually means missing login (section 2), and a failed or empty page was not captured.
- If the script can't run, use any browser tool available, at the same two sizes.
- Keep images out of the repository. They may show personal data, so don't publish them.

## 4. Look at the images

Open every image, including the `full-N` ones. Having the files is not having looked. For each screen, desktop then mobile:

1. **First impression:** what on it says "AI made this"? Note it before looking at the code.
2. **Repetition and weight:** badges on every row, too many boxes, colors or font sizes, several primary buttons.
3. **Alignment and space:** edges, groups, squeezed text, number columns.
4. **Only on mobile:** sideways scroll, text cut or wrapped into narrow columns, floating elements covering content, controls too small or too close, content or actions that disappeared, desktop tables squeezed in.
5. **Only on desktop:** mobile layout stretched, lines too long, large empty areas.

Then compare screens side by side in the same size (rules 38 to 41): title position, width, spacing, buttons.

Images don't show hover, focus, toasts or motion. Check those in the code or by using the page.

## 5. Record it

Note in the coverage table which image shows each screen. If a screen can't be seen in one of the sizes, mark it `blocked` with the reason and what would unblock it. For a login, say which ways you tried. Never count it as reviewed.
