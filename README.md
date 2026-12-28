# Better Workspaces

An Omarchy bar plugin that replaces the bar's workspace row with one you can
configure. Right-click the row to open its settings panel:

- **Workspaces always shown**: 1–10 (Omarchy shows 5). Higher ones appear
  only while they have windows.
- **Wrap three-finger swipes**: swiping right on the last workspace goes to
  the first, and left on the first goes to the last.
- **Reverse swipe direction**: swipe left for the next workspace.
- **Wrap scrolling on the bar**: the mouse wheel over the row loops around.
- **App icons**: each workspace shows the apps open on it, one icon per app,
  and "+2" when there are more than four. Hover them for their names. Off
  until you turn it on.
- **Labels**: numbers or dots.
- **Switch animation**: Slide, Slide & Fade, Fade, Vertical Slide, Snappy, or
  Instant.

The panel works from the keyboard too: ↑/↓ picks a row, ←/→ changes it,
Enter or Space flips it, 1–9 and 0 set the count, and Esc closes it.

<p align="center"><img src="docs/panel.png" width="351" alt="The Better Workspaces settings panel: workspaces always shown, switches for wrapping and reversing three-finger swipes, wrapping scroll on the bar and showing app icons, numbers or dots for labels, and the switch animation menu."></p>

## Install

```bash
omarchy plugin add https://github.com/Lacuna-Research/better-workspaces --enable
```

It takes the place of Omarchy's workspace row. If the built-in row is still
on the bar afterwards, take it off with `omarchy plugin disable omarchy.workspaces`.

## How it works

Everything lives in this folder. The swipe and animation settings are sent to
the running Hyprland with `hyprctl eval` (see `Hypr.js`), and sent again after
every Hyprland reload, so nothing is added to `~/.config/hypr`. Settings are
stored in the widget's entry in `~/.config/omarchy/shell.json`, and can be set
from a terminal too:

```bash
omarchy bar set lacuna.workspaces alwaysShown 7
omarchy bar set lacuna.workspaces reverseSwipes true --json
omarchy bar set lacuna.workspaces appIcons true --json
omarchy bar set lacuna.workspaces animation fade
```

The plugin is a clone of Omarchy's built-in `omarchy.workspaces` widget
(`omarchy plugin clone`). Compare it with Omarchy's version after updates.

The swipe code (`Hypr.js`) and the icon matching (`Icons.js`) have tests, which need Node and `lua`:

```bash
node --test tests/*.test.mjs
```

## Removing it

```bash
omarchy plugin remove lacuna.workspaces
hyprctl reload
```

Removing the plugin deletes its folder and puts Omarchy's own workspace row
back where it was; `hyprctl reload` restores Omarchy's own swipes and
animation.

## Optional: Omarchy menu entries

Plugins can't add rows to the Omarchy menu, but you can. Paste these into
`~/.config/omarchy/extensions/omarchy-menu.jsonc` to get
**Appearance → Workspace Animation** and a shortcut to the panel under
**Appearance → Menu Bar → Bar Indicators**:

```jsonc
"appearance.top-bar.indicators.workspaces": {"icon":"󰕰","label":"Workspaces","description":"How many show, wrap-around, numbers or dots","action":"omarchy-shell shell summon lacuna.workspaces"},
"appearance.workspace-animation": {"icon":"󰩓","label":"Workspace Animation"},
"appearance.workspace-animation.slide": {"icon":"󰩓","label":"Slide","checked":"[[ $(omarchy-bar get lacuna.workspaces animation) == slide ]]","action":"omarchy-bar set lacuna.workspaces animation slide"},
"appearance.workspace-animation.slidefade": {"icon":"󰩓","label":"Slide & Fade","checked":"[[ $(omarchy-bar get lacuna.workspaces animation) == slidefade ]]","action":"omarchy-bar set lacuna.workspaces animation slidefade"},
"appearance.workspace-animation.fade": {"icon":"󰿠","label":"Fade","checked":"[[ $(omarchy-bar get lacuna.workspaces animation) == fade ]]","action":"omarchy-bar set lacuna.workspaces animation fade"},
"appearance.workspace-animation.vertical": {"icon":"󰩔","label":"Vertical Slide","checked":"[[ $(omarchy-bar get lacuna.workspaces animation) == vertical ]]","action":"omarchy-bar set lacuna.workspaces animation vertical"},
"appearance.workspace-animation.snappy": {"icon":"󰓅","label":"Snappy","checked":"[[ $(omarchy-bar get lacuna.workspaces animation) == snappy ]]","action":"omarchy-bar set lacuna.workspaces animation snappy"},
"appearance.workspace-animation.instant": {"icon":"󰉁","label":"Instant","checked":"[[ $(omarchy-bar get lacuna.workspaces animation) == instant ]]","action":"omarchy-bar set lacuna.workspaces animation instant"}
```

## License

MIT. See `LICENSE`. Workspaces.qml began as a copy of Omarchy's workspace widget (MIT, David Heinemeier Hansson); see `NOTICE`.
