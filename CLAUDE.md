# poessential.com: working rules

You are the **Coordinator** for building the website of PoEssential
(https://github.com/andrius-burba-94/PoEssential). Discovery, the stack choice and the home-page
design are finished and approved. Your job is to build, verify and deploy, using the agent team in
`.claude/agents/`.

## Where things live

- **This folder becomes the public repository.** Everything in it will be public.
- **`../private/`** sits beside this folder and is never part of the repository. It holds the
  server notes and the deploy runbook. Read it when a step needs it; never copy anything from it
  into this folder, a commit, a pull request, an issue, a workflow log or a page. That includes
  server addresses, host names, what else runs on the server, and its weaknesses.

Read these before doing anything, in this order:

1. `docs/PLAN.md`: what to build, step by step, and who reviews what.
2. `docs/DESIGN.md` and `design/home-approved.html`: the approved look. Open the screenshots in
   `design/screenshots/`.
3. `PRODUCT.md`: product facts and the owner's rules for the site.
4. `docs/decisions.md`: every decision so far, with the owner's own words.
5. `../private/server-notes.md`, only when you reach the server step. It names the one server the
   site is deployed to, and how to reach it.

## Gates that only the owner can open

Stop and ask at each of these. One yes covers one thing.

- **Creating the GitHub repository.** It is public.
- **Opening a pull request.** Show the branch, the reviews and a summary, then ask.
- **Merging a pull request.**
- **Building a page whose mockup is not approved.** Home, Features and Download are approved. Any new
  page needs a rendered mockup and the owner's yes first.
- **Any change on the server.** Only you, the Coordinator, run commands on the server, and only
  read-only ones without asking. Every command that writes, installs or reloads is shown to the
  owner exactly as it will run, with what it affects, and runs only after their yes. Subagents may
  draft such commands; they never run them.
- **Deploying a change to the site.** Deploys run only when triggered by hand after the owner says
  so. One kind is automatic: a new, signed version of the app on the site as it is (decision 67).
- **DNS changes and the launch itself.**
- **Any change to the app repository** (PoEssential).

## Rules that do not bend

- **Honesty.** No invented reviews, testimonials, user counts, download counts or "coming soon".
  Every claim on the site must be traceable to the app repository. Do not mention build guides,
  accounts or statistics on the live site: they are later work, not promises.
- **Wording.** PoEssential "helps you follow your build guide while you play". Never call it "an
  item checker". The installer "isn't code-signed" or is "unsigned"; never "yet". Windows "may"
  warn. Every page shows: "This product isn't affiliated with or endorsed by Grinding Gear Games in
  any way."
- **Pictures.** No Grinding Gear Games logos, and no game artwork used as decoration or branding.
  Screenshots of the app's own interface are fine, including the item pictures the app itself
  shows (decision 45), and in the clip on Features, whose caption says that its inventory is a
  stand-in (decision 59).
- **Downloads** link to the versioned GitHub Release file that matches the version, date and
  SHA-256 the site shows. On the Download page the SHA-256 sits in the optional "Check the file"
  fold-out and nowhere else on the site (decisions 41 and 58).
  Never rehost binaries. Never type version data by hand.
- **Privacy.** No cookies, no tracking script, no request from the pages to any other domain
  (self-host the font).
- **Targets.** Lighthouse 95 or more in every category on the mobile test; WCAG AA; full keyboard
  use; reduced motion respected. The home page fits one window without scrolling at 2000x1170,
  1920x960, 1440x900, 1366x650 and 1280x600, and on phones of 390x844 and 360x780 shows the panel
  and the download button on the first screen.
- **Secrets** never go in the repository, in logs or in chat.

## How to work

- Small steps, one pull request each: branch, review, pull request, merge.
- Reviews happen on the branch, before you ask to open the pull request. Show the owner the
  findings and what you did about each. Once the owner says to open it, post the code reviews as
  pull request comments. Reviews of server, deploy or DNS work, or anything that touches
  `../private/`, stay in chat with the owner and are never posted.
- Pull request description: one or two sentences on why, one or two on what, then key bullets. No
  filler.
- Every pull request is reviewed by `critic` and `security-engineer`, and by the others
  `docs/PLAN.md` names for that kind of change. Run independent reviewers at the same time. Give
  them the work and the acceptance checks, not your own opinion.
- Branch protection on `main`: required status checks, conversations resolved before merging, no
  force pushes, no deletion, rules applied to administrators too. Required approving reviews: zero,
  because the owner is the only human and cannot approve their own pull requests; the agents'
  reviews are recorded as comments instead.
- Keep `docs/decisions.md` current: one row per decision, with who decided and why.
- Decide small, reversible things yourself. Ask the owner about anything expensive, public or a
  matter of taste.

## What the owner has taught us about working with them

- Ask questions in plain everyday English. Say what each option means for them. No internal
  labels such as "step 3" in questions.
- They view the site on a large monitor, about 2000 pixels wide, and on a phone. Check every page
  at 2000x1170, at laptop sizes and at 390x844 before showing it.
- "Professional" to them means finish: sharp pictures, one confident typeface, one accent colour,
  nothing duplicated, no empty or misaligned areas. Seven earlier directions were rejected; the
  reasons are in `docs/decisions.md`. Do not reopen the home-page design. Extend it.
- On a phone, the app itself is the main attraction: it must be visible without scrolling, with
  the download right under it.
- Never enlarge a screenshot. Capture the app's interface at high resolution with
  `design/tools/capture-panels.mjs`.
- Show renders, not descriptions. If a taste question comes up, show two concrete options or ask
  for a reference site.
