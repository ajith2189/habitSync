# UI design: the psychology behind the decisions

Every important UI decision in HabitSync should be justified here before it
ships. Add a row when you add a feature. These are design rationales drawn
from well-known behavioural research. They are not guarantees: effect sizes in
real apps vary, so treat each one as a hypothesis to watch, not a fact.

## Where 21 and 66 days come from

- **66 days** comes from Lally et al. (2009, *European Journal of Social
  Psychology*). Participants took a median of 66 days for a new behaviour to
  feel automatic, with a wide range (18 to 254 days). It is an average, not a
  deadline.
- **21 days** is a popular belief that traces back to a 1960 plastic-surgeon
  anecdote (Maxwell Maltz), not to a controlled study. We use it for what it
  is good at: a short, achievable first milestone.
- So the product framing is: **21 days to build the habit, 66 days to make it
  automatic.** 21 is the default and the minimum; 66 is one click away.

## Decisions

| Decision | Principle | How it shows in the UI | Risk we guard against |
|---|---|---|---|
| 21 days preselected, only three choices | **Default effect** and **choice overload** (people accept sensible defaults; fewer options mean less decision fatigue) | Create dialog: 21 / 66 / Custom, 21 preselected | A custom option below 21 would let people pick goals too small to matter, so the minimum is enforced |
| "Day 10 of 66" plus a progress bar | **Goal-gradient effect** (effort rises as the finish line gets closer) | Counter and bar at the top of every card | A bar based on elapsed time rewards waiting, so it fills with **completed** days instead |
| Every day is a visible cell in a chain | **Self-perception** (we infer who we are from evidence of what we did) and **"don't break the chain"** | Grid of days per person, always visible on the dashboard | Hiding history behind a click makes the evidence easy to ignore |
| Completions cannot be backdated or typed in | **Credibility of evidence** | The chain is trustworthy because only the check-in action writes it, stamped with today's date by the server | If proof can be faked, it stops motivating |
| Missed days are neutral grey, never red | **What-the-hell effect** (one visible failure triggers "I've already blown it") | Missed cells are a quiet grey gap | Red or a broken-streak banner invites abandonment |
| "Never miss twice" message after one missed day | **Recovery framing**: a single miss is normal, a second in a row starts a new pattern (a coaching heuristic, not a lab result) | Amber message on the card | Guilt messaging, so the copy stays forward-looking |
| "Your 6-day streak is on the line" | **Loss aversion** (losses weigh more than equal gains) | Shown only when a streak exists and today is not done | Overuse becomes anxiety, so it is shown once per card and only when true |
| Partner's chain sits directly under yours | **Social accountability** and commitment to a person | One row per member, "You" first | Unhealthy comparison, so rows show effort (days done), never a score or rank |
| "Alice already checked in. Your turn." | **Social proof** | Nudge text when the partner has finished and you have not | Pressure, so the wording invites rather than demands |
| Day 21 cell is a circle, others are rounded squares | **Visible milestones** make a long goal feel like several short ones | Round cell marks the 21 and 66 day milestones | Colour alone is not accessible, so milestones use shape |
| Finishing 21 days offers "Extend to 66" | **Commitment escalation after success** (people who just succeeded are most open to a bigger goal) | Celebration card with a single button for the owner | Auto-extending would remove choice, so the owner decides |
| Check marks inside completed cells | **Accessibility** and clarity: state is not conveyed by colour alone | Check icon plus an accessible label such as "You: 7 of 66 days completed" | Colour-blind users would miss the chain |
| Warm, specific copy ("Day 1. Starting is the hardest part") | **Implementation intentions**: tiny first actions lower the barrier to start | Day-one message | Vague praise ("Great job!") that does not change behaviour |
| Archived habits live in a quiet, collapsed list that says "You completed 7 of 66 days" | **Identity protection** (labels like "failed" or "abandoned" threaten self-image and discourage returning) and **self-perception** (the effort you made stays on record) | Neutral word "Archived", effort summary, one-tap **Restore** | Hiding archived habits completely erases the evidence of effort and makes coming back feel like starting from zero |
| Invite links show "Expires in 6 days" and can be revoked | **Transparency and control** (people trust and use features whose rules they can see) | Expiry text on every link, one-click Revoke | Hidden expiry makes a dead link feel like the app is broken; no revoke makes sharing feel risky |
| Sign-in and sign-up share one screen; legacy accounts get a friendly "choose a password" step | **Friction reduction** and **continuity** (every extra screen costs sign-ups; people who already have history should feel welcomed back, not locked out) | A single form with a toggle between "Sign in" and "Create an account"; an existing account without a password sees "Welcome back... choose one to keep your habits" | A cold "account locked" message would make people abandon an account that holds their streak |
| Errors are specific and calm ("Wrong username or password.", "At least 8 characters") | **Error recovery** (clear, blame-free messages let people fix the problem and continue) | Inline alert under the fields, cleared on the next keystroke | Vague errors or red banners make people give up at the door |
| Login page leads with "Build the habit. Together." and a sample two-person chain, labelled "Example" | **Show, don't tell** and **social accountability** (people grasp a product faster from the thing itself than from a description) | Brand panel with one headline, one short sentence and a 21-day sample chain beside the form; stacked and without the sample on phones | Fake proof: the sample is explicitly labelled as an example and carries no invented numbers or testimonials |
| Warm paper background with a forest-green primary instead of lavender | **Colour associations** (green reads as growth and progress; warm neutrals feel calmer than stark white or generic purple) | Palette tokens in `index.css`, used by every component | Low contrast: text and primary-on-white were chosen to pass WCAG AA |
| A working dark theme, with the same hues and lower light | **Comfort and user control** (people check in at night; a bright screen is a reason to skip it) | The existing theme toggle now changes the whole app | Dark mode that only half applies, so every colour is a token |
| Reduced-motion users get no animation | **Accessibility** (motion can cause discomfort) | `prefers-reduced-motion` rule in `index.css` | Animations that carry information; none do |
| Analytics shows your own 30-day bars and "days active %", not a score or rank | **Self-monitoring** (seeing your own pattern is the strongest low-cost nudge) and **non-judgemental feedback** | Daily bar chart, four plain tiles, per-habit progress bar with streaks | Comparing with the partner or showing red "failed" days; empty days are a quiet grey bar, never red |
| Settings keeps account tasks (password, theme, sign out) on one calm page | **User control** and **error prevention** (people trust an app they can secure and adjust themselves) | Cards for Profile, Appearance, Password, Session; password change asks for the current password | Accidental lock-out: the form validates before sending and the response keeps this device signed in |

## Known trade-offs

- Archiving does not pause the clock: a restored habit keeps its original start
  date, so days spent archived show as gaps. A true "pause" would need a schema
  change (for example, paused days) and is not built yet.

## Rules for future UI work

1. Prefer showing **evidence of effort** over scores or rankings.
2. Never use red or shame for a missed day. Use neutral colour and a path back.
3. Anything that creates urgency (streak at risk) must be true and shown sparingly.
4. Keep rewards tied to **actions**, not elapsed time.
5. Never convey state by colour alone.
6. Keep partner visibility symmetrical: both people see the same information.
