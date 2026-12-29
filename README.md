# melusine-sprites

A Claude Code mod that puts Mélusine, a pixel-art witch, in a pane beside the chat. Her pose follows what Claude is doing:

| Claude is… | Mélusine… |
| --- | --- |
| thinking | turns her back, pondering |
| reading or searching files | walks (animated) |
| running a shell command | runs |
| editing files | casts a spell |
| dispatching a subagent | stands guard |
| done with a turn | celebrates, with a chime after long turns |
| hitting an error | gets hurt |
| idle for two minutes | falls asleep |

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install melusine-sprites --marketplace Ziirofan/melusine-sprites
```

Answer `y` to add the marketplace, then pick a scope.

From a shell:

```
claude plugin install melusine-sprites --marketplace Ziirofan/melusine-sprites
```

## Commands

- `/melusine` reopens the pane if you closed it.
- `/melusine-mute` toggles the end-of-task chime (remembered across sessions).
- `/melusine-mini` toggles a tiny half-block Mélusine floating above the prompt (fullscreen layout, needs 8 free rows). It is baked from `assets/mini.png` (12 × 16 px) by `scripts/make-mini.py`.
- `/melusine-diag` explains why the image does not show.

## Requirements

The sprite is drawn with terminal graphics: kitty or Ghostty, or iTerm2 3.5+ in fullscreen rendering (`CLAUDE_CODE_NO_FLICKER=1`). Elsewhere the pane shows a caption only.

Inside tmux, enable passthrough in `~/.tmux.conf`:

```
set -g allow-passthrough on
set -g focus-events on
```

The chime plays through `afplay`, so on macOS only.

## Credits

Sprites generated with Google Gemini. The chime is synthesized from sine tones. Released under the MIT license.
