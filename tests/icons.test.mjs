// Run with: node --test tests/*.test.mjs
//
// Checks which desktop entry a window's class belongs to, and how a
// workspace's windows become icons. Classes and entries are real ones.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import vm from "node:vm"

const source = readFileSync(new URL("../Icons.js", import.meta.url), "utf8").replace(/^\.pragma library$/m, "")
const { claimingEntry, browserIds, iconNames, group } = vm.runInNewContext(`${source}\n;({ claimingEntry, browserIds, iconNames, group })`)

const entries = [
  { id: "brave-browser", startupClass: "brave-browser", execString: "brave %U" },
  { id: "X", startupClass: "chrome-x.com__-Default", execString: "omarchy-launch-webapp https://x.com/" },
  { id: "Google Messages", startupClass: "chrome-messages.google.com__web_conversations-Default", execString: "" },
  { id: "Reminders", startupClass: "chrome-www.icloud.com__reminders_-Default", execString: "" },
  { id: "Notes", startupClass: "chrome-www.icloud.com__notes_-Default", execString: "" },
  { id: "Disk Usage", startupClass: "", execString: "xdg-terminal-exec --app-id=TUI.disk -e dust -r" },
  { id: "Docker", startupClass: "", execString: "xdg-terminal-exec --app-id=TUI.float -e lazydocker" },
  { id: "Notes TUI", startupClass: "", execString: "xdg-terminal-exec --app-id=TUI.float -e notes" },
  { id: "btop", startupClass: "", execString: "btop", command: ["/usr/bin/btop"], runInTerminal: true },
  { id: "foo-gui", startupClass: "", execString: "foo", command: ["foo"], runInTerminal: false },
]
const claimed = appId => claimingEntry(appId, entries)?.id ?? null

test("a web app is matched whichever browser and profile runs it", () => {
  assert.equal(claimed("brave-x.com__-Default"), "X")
  assert.equal(claimed("chrome-x.com__-Profile_2"), "X")
})

test("a web app opened deeper in the site is matched by its host", () => {
  assert.equal(claimed("brave-messages.google.com__web_settings-Default"), "Google Messages")
})

test("apps that share a host are told apart by path, and never guessed", () => {
  assert.equal(claimed("brave-www.icloud.com__notes_-Default"), "Notes")
  assert.equal(claimed("brave-www.icloud.com__mail_-Default"), null)
})

test("a host is not confused with one that starts the same way", () => {
  assert.equal(claimed("brave-x.community__-Default"), null)
})

test("a terminal app is matched by the app id its launcher passes", () => {
  assert.equal(claimed("TUI.disk"), "Disk Usage")
  assert.equal(claimed("TUI"), null)
})

test("terminal apps that share an app id are never guessed", () => {
  assert.equal(claimed("TUI.float"), null)
})

test("a window Omarchy named after a command is matched to that terminal app", () => {
  assert.equal(claimed("org.omarchy.btop"), "btop")
  assert.equal(claimed("org.omarchy.foo"), null)
})

test("the entry's icon wins, and Omarchy's own windows end at its icon", () => {
  assert.deepEqual([...iconNames("signal", { icon: "signal-desktop" })], ["signal-desktop"])
  assert.deepEqual([...iconNames("signal", null)], ["signal"])
  assert.deepEqual([...iconNames("org.omarchy.wifi", null)], ["org.omarchy.wifi", "wifi", "omarchy"])
})

test("an ordinary window or a missing class claims nothing", () => {
  assert.equal(claimed("com.mitchellh.ghostty"), null)
  assert.equal(claimed(""), null)
  assert.equal(claimed(undefined), null)
})

test("an unmatched web app falls back to its browser", () => {
  const file = "brave-__home_me_Documents_cheat-sheet.html-Default"
  assert.equal(claimed(file), null)
  assert.deepEqual([...browserIds(file)], ["brave-browser", "brave"])
  assert.deepEqual([...browserIds("chrome-example.com__-Default")], ["google-chrome", "chromium"])
  assert.deepEqual([...browserIds("signal")], [])
  assert.deepEqual([...browserIds("brave-browser")], [])
})

const app = key => ({ key, name: key, source: `${key}.png` })
const shown = groups => groups.shown.map(a => a.key).join(" ")

test("windows of one app share an icon, in the order the apps opened", () => {
  const groups = group([app("ghostty"), app("brave"), app("ghostty")], 4)
  assert.equal(shown(groups), "ghostty brave")
  assert.equal(groups.more, 0)
  assert.equal(groups.names, "ghostty, brave")
})

test("apps past the limit are counted, and still named", () => {
  const groups = group(["a", "b", "c", "d", "e", "f"].map(app), 4)
  assert.equal(shown(groups), "a b c d")
  assert.equal(groups.more, 2)
  assert.equal(groups.names, "a, b, c, d, e, f")
})

test("an empty workspace has no icons", () => {
  assert.equal(shown(group([], 4)), "")
  assert.equal(group([], 4).more, 0)
})
