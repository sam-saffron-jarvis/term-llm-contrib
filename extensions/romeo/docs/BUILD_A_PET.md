# Build a pet, step by step

A good companion is recognisable when still, expressive when moving, and almost
invisible to the performance and usability of the application around it.

## 1. Make a reference sheet

Choose 3–6 photographs: a face close-up, side view, sitting, sleeping, and one or
two characteristic expressions. Describe the details that survive at 80–110 px:

- Silhouette: compact terrier, long dachshund, round cat, upright rabbit?
- Markings: eye patch, white blaze, dark ears, speckled tummy?
- Hair: smooth, woolly, wiry, a beard, an uneven fringe?
- Posture: a head tilt, one lifted paw, chin on paws, belly-up sprawl?
- Personality: curious, sleepy, energetic, patient, easily offended?

Romeo's useful details were his tan head, dark folded ears, broad white muzzle,
wiry facial hair and expressive nose. More jagged outline points did **not**
automatically make the fur more realistic; softer contours and curved strands
worked better as a design direction.

Keep original photos private unless their owner explicitly approves publication.
Use the photos as reference, not as a reason to upload personal media to a public
repository. Crop away people, interiors and metadata when making public assets.

## 2. Inspect the host before drawing into it

In the term-llm extension builder, inspect `ui_extensions` status and list/read
relevant files with `ui_get_source`. Read the actual composer and stacking rules.
Don't assume a path, CSS selector, authentication mechanism, or server prefix.

Make a separate extension directory with its own `extension.yaml`. Preserve other
enabled extensions and their order. The enabled list lives outside your bundle.
Never edit generated frontend assets or the main application configuration just
to install a pet.

## 3. Begin with a static silhouette

Start with one idle SVG pose. At small sizes, proportion matters more than detail:
keep eyes distinguishable, paws on the baseline, and ears legible. Test against
both dark and light surfaces. Keep the code font and application theme unchanged.

Use named SVG groups for pieces you will animate: face, torso, near/far limbs,
tail, and collar tag. Keep a common baseline and viewBox across poses. Avoid
filters or thousands of fur strokes as substitutes for a readable silhouette.

An early review prompt:

> Keep the existing implementation and change only the silhouette. Make the
> muzzle longer and the eyebrows softer. Do not add new behaviours yet.

## 4. Reserve a small home for the pet

The pet needs room above the input, not on top of the text or send button.
Use a pointer-transparent layer; only deliberate targets like the dog, fetch
ledge and settings button should take clicks. Keep visible keyboard focus and an accessible name. Make sure sidebars,
composer menus, dialogs and recovery UI cover it appropriately.

Romeo uses a dedicated extension-owned mount attached to the composer box, with
an absolute zero-height layer at `bottom: 100%`. The button sits above that layer.
That is a deliberate integration trade-off: it avoids iOS viewport conversion,
but relies on the host allowing the extra extension-owned child. Review it when
upgrading term-llm. Never move or reparent the host's own Preact-managed nodes.

## 5. Give behaviour an explicit priority

Write down states before scattering timers through the DOM:

```text
nose reaction / bark
  > active tummy scratches
  > greeting
  > work or typing patrol
  > short alert pause
  > yawn / optional bedtime ritual / flop / belly-up / sleep
```

Use timestamps and a single update loop. Decide random behaviour once at an
appropriate boundary: a walk segment, greeting, or new wind-down. Do not roll
random chances on every animation frame. Distinguish a probability from an exact
counter: 1 in 30 does not mean “always on event 30.”

Give interactions a cooldown and let affection clear irritation. Repeated tummy
scratches should not accidentally share the nose-poke counter.

## 6. Protect the editor first

Typing is not an animation command stream. A passive listener should overwrite a
single activity timestamp and return. Let the existing pet tick consume it.

Do not read draft text, intercept keys, debounce the real input, capture pointer
movement globally, change focus, prevent scrolling, or force layout in that
listener. Pause rendering in hidden documents and stop listeners/timers on cleanup.
The extension's own button can handle its keyboard behaviour without touching
the composer's keyboard shortcuts.

## 7. Make movement support the feet

Sliding a whole sprite plus swinging four rigid legs looks like skating. Start
with these game-animation ideas, adapted to a small 2D illustration:

1. **Stance:** hold the foot's ledge-space position while the body moves forward.
2. **Swing:** lift the foot on an arc and bring it forward for the next contact.
3. **Joints:** solve a simple two-link leg rather than rotating one long shape.
4. **Gait:** use four staggered contacts for walking, diagonal pairs for trotting.
5. **Transitions:** adjust phase gradually and keep contacts stable across speed changes.
6. **Secondary motion:** a modest head movement, body lift, and delayed tag swing.

Romeo's original full IK bend looked too crouched at icon size. The final joint
silhouette is softened toward a straighter leg while keeping hip and foot
endpoints. That's an art-directed compromise, not a rigid anatomical simulation.

Do not import a game engine or an ML model for a tiny decorative companion.
References can teach principles without becoming runtime dependencies.

## 8. Use native hit regions

Put transparent SVG shapes over the tummy and nose. Enable them only for the
visible pose. Browser hit testing then follows mirroring and transforms without
subtracting viewport offsets—especially useful on iOS. Default unclassified
clicks to a friendly interaction, and make keyboard activation friendly too.

On mobile, favour a generous tummy target over anatomically exact pixel picking.
A finger is much larger than the drawn nose. Avoid pointer capture and long-press
handlers unless you have a specific accessible design for them.

## 9. Test the awkward cases early

Test while the keyboard opens/closes, after orientation changes, during streaming,
with a sidebar open, with a draft and attachment present, and with reduced motion.
Use an actual phone. Desktop viewport resizing does not reproduce all Safari
keyboard behaviour.

Romeo's iOS lesson was not “add another offset.” It was to stop mixing viewport
coordinates entirely, including hidden visibility and size checks that remained
after the visible position calculation had been removed.

## 10. Package the knowledge, not your private session

Use a focused repo containing the extension and documentation. Add a license,
small tests, recovery instructions, and honest compatibility notes. Keep source
photos, server config and credentials outside the repo. Commit one known-good
change at a time and verify the result before claiming it works.

See the [prompt cookbook](PROMPTS.md) and [Romeo tests](../README.md#development).
