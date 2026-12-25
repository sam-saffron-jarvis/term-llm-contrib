# Prompt cookbook

Copy these into the term-llm extension builder. Replace bracketed details with
your pet and preferences. Attach reference images only when you have permission
to use them. These prompts guide the process; they do not guarantee a perfect
render or replace testing.

## Start from a photo

> Build a small [species/breed] companion based on these photos. Its name is
> [name]. Preserve [distinctive markings] and [signature expression]. It should
> rest above the composer, move while the assistant works, and sleep when quiet.
> Inspect the actual enabled extensions and current UI source first. Use a new
> self-contained extension, local SVG/CSS/JS, and no build step. Don't change my
> theme, code readability, controls, focus, scrolling, or typing. Preserve the
> enabled list and request automatic activation when safe.

## Make it look like *my* pet

> Keep the current behaviours and layout. Refine only the artwork using the
> attached close-up: [longer muzzle], [darker ears], [white blaze], [soft beard].
> Prioritise silhouette and proportion at the installed size. Use curved fur
> strands rather than a jagged outline. Don't claim you saw the browser result
> unless you actually did.

## Add a signature pose

> Incorporate this [paws-up / chin-on-paws / belly-up] photo as one new pose.
> Keep the same baseline, viewBox and overall size. Show it during [greeting /
> winding down], not continuously. Keep transitions subtle and respect reduced
> motion. Don't rewrite the working mobile positioning.

## Give it realistic movement

> Review the existing gait. Use stance and swing phases, planted foot contacts,
> separately timed limbs and a small two-link rig. Match the cadence to actual
> travel speed. Add occasional short trots with smooth starts and edge pauses.
> Avoid skating, exaggerated crouching and constant bouncing. Keep the renderer
> bounded and dependency-free; don't add a game engine or import motion datasets.

## Correct a gait without disturbing the rest

> The [front/back/all] legs look too bent. Change only the joint silhouette and
> swing lift. Preserve the planted foot positions, stride scheduling, artwork
> size, iOS anchoring and typing queue. Make one measured adjustment, not another
> layer of overrides.

## React to typing without slowing it

> Let [name] notice activity in the composer. Use a passive input listener that
> only overwrites one timestamp; consume it on the existing pet tick. Do not read
> draft contents, intercept keyboard shortcuts, change focus, measure layout,
> render, or schedule work per keystroke inside the listener. Coalesce activity
> rather than building a queue. Keep the pet awake briefly after typing stops.

## Different places, different reactions

> Make interactions location-dependent. Tummy scratches should be affectionate,
> head/back pats friendly, and repeated nose pokes less welcome. Use native SVG
> hit regions enabled only on visible poses; do not reintroduce viewport math or
> global pointer tracking. Keep keyboard activation friendly. Affection should
> reset irritation, and barks must have a cooldown.

## Keep sound tasteful—or remove it

> Keep any sound short, quiet, local and triggered only by an explicit pet
> interaction. No microphone, autoplay, remote audio, tracking or storage changes.
> Prevent a delayed AudioContext resume from producing a stale bark. Always keep
> a visual equivalent when audio is blocked.

> Disable the audible bark only. Preserve the nose reaction, speech bubble,
> cooldown, all other behaviours and my current layout.

## Make an Easter egg genuinely rare

> Make [special behaviour] a 1-in-[N] chance per [greeting/wind-down]. Roll exactly
> once at that boundary and remember the result for the cycle. Do not roll each
> frame or each sleep tick. Keep it brief, skip motion-heavy behaviour under
> reduced motion, and add deterministic tests using an injected random source.

## Fix an iOS keyboard problem carefully

> With the iOS keyboard open, the pet is [missing/shifted/clipped]. Inspect the
> current positioning and current host CSS; don't assume z-index is the cause.
> Keep the pet anchored to the composer and avoid mixing getBoundingClientRect,
> visualViewport offsets and inferred keyboard heights. Check for leftover
> visibility/size heuristics too. Don't lock page scrolling or alter input focus,
> textarea height, selection or caret behaviour to fix a decorative pet. Explain
> what is known versus unverified, and request a screenshot/iOS version if needed.

## Fix layering without changing the app

> The pet appears above [sidebar/menu]. Inspect the complete stacking contexts,
> not just z-index numbers. Move or style only extension-owned elements. Preserve
> host-managed nodes, existing sidebar/menu layers and pointer behaviour. Keep
> the pet above its reserved composer space and below controls that cover it.

## Package your own pet for sharing

> Tidy this extension into a focused Git repository under the MIT license using
> copyright name [exact name]. Destination: [owner/repository]. Preserve current
> visuals, mobile behaviour and typing safety. Add a useful README, installation
> and recovery instructions, architecture notes, a build-your-own-pet tutorial,
> reusable prompts, tests and a publishing checklist. Exclude reference photos,
> credentials, local configuration and conversation screenshots. Tell me which
> checks you actually ran. If Git/shell access is unavailable, prepare the files
> and state clearly that no Git initialization, commit or push occurred.

## A useful final review prompt

> Audit this change against: no typing interception; bounded work; visible focus;
> reduced motion; keyboard-open iOS; sidebar/menu coverage; correct cleanup; no
> remote assets; no private media/config in Git. Identify regressions before
> adding more features. Keep known-good positioning untouched unless that is the
> issue being fixed.
