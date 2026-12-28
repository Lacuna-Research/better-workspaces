// Run with: node --test tests/*.test.mjs (needs lua on the PATH)
//
// Runs the Lua that Hypr.js generates against a small fake of Hyprland and of
// Omarchy's o.workspaces, and checks which workspace each swipe lands on.
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { test } from "node:test"
import vm from "node:vm"

const source = readFileSync(new URL("../Hypr.js", import.meta.url), "utf8").replace(/^\.pragma library$/m, "")
const Hypr = vm.runInNewContext(`${source}\n;({ lua, normalizedPreset })`)

const FAKE = `
local monitor = { name = "eDP-1", focused = true }
local other = { name = "DP-1", focused = false }
local world = {}
local function add(id, on, special) world[#world + 1] = { id = id, monitor = on, special = special or false } end
local function show(id)
  for _, w in ipairs(world) do if w.id == id then monitor.active_workspace = w return end end
  add(id, monitor)
  monitor.active_workspace = world[#world]
end

minted, relative, gestures, animation, base = 0, nil, {}, nil, 0
hl = {
  get_active_monitor = function() return monitor end,
  get_workspaces = function() return world end,
  dsp = { focus = function(target) return function()
    local id = tonumber(target.workspace)
    if id then show(id) else relative = target.workspace end
  end end },
  dispatch = function(action) action() end,
  gesture = function(g) if type(g.action) == "function" then gestures[g.direction] = g.action end end,
  animation = function(a) animation = a end,
}
-- Omarchy's focus() records a keybinding expression each time it is called.
o = { workspaces = {
  workspace_id = function(_, slot) return base + slot end,
  focus = function(slot) minted = minted + 1 return function() show(base + slot) end end,
} }
`

function run(settings, steps) {
  const script = `${FAKE}\n${Hypr.lua(settings)}\n${steps}`
  const result = spawnSync("lua", ["-"], { input: script, encoding: "utf8" })
  assert.equal(result.status, 0, result.error?.message ?? result.stderr)
  return result.stdout.trim()
}

const swipes = (direction, count) =>
  `for _ = 1, ${count} do gestures.${direction}() io.write(monitor.active_workspace.id, " ") end`

test("swiping right wraps from the last workspace to the first", () => {
  assert.equal(run({ alwaysShown: 3 }, `show(1) ${swipes("right", 4)}`), "2 3 1 2")
})

test("swiping left wraps from the first workspace to the last", () => {
  assert.equal(run({ alwaysShown: 3 }, `show(1) ${swipes("left", 3)}`), "3 2 1")
})

test("reversed swipes go the other way", () => {
  assert.equal(run({ alwaysShown: 3, reverseSwipes: true }, `show(1) ${swipes("left", 3)}`), "2 3 1")
})

test("an existing workspace past the always-shown ones is on the way", () => {
  assert.equal(run({ alwaysShown: 3 }, `add(7, monitor) show(3) ${swipes("right", 2)}`), "7 1")
})

test("swipes reach workspaces visiting from an unplugged monitor, after the monitor's own", () => {
  const visitors = "add(14, monitor) add(12, monitor) show(3)"
  assert.equal(run({ alwaysShown: 3 }, `${visitors} ${swipes("right", 4)}`), "12 14 1 2")
  assert.equal(run({ alwaysShown: 3 }, `${visitors} show(1) ${swipes("left", 3)}`), "14 12 3")
})

test("a second monitor's own workspaces come first, then visitors with lower and higher ids", () => {
  const setup = "base = 10 add(25, monitor) add(2, monitor) add(17, monitor) show(11)"
  assert.equal(run({ alwaysShown: 3 }, `${setup} ${swipes("right", 6)}`), "12 13 17 2 25 11")
})

test("swipes skip special workspaces and those on another monitor", () => {
  assert.equal(run({ alwaysShown: 2 }, `add(-99, monitor, true) add(12, other) show(2) ${swipes("right", 1)}`), "1")
})

test("swiping does not add a keybinding expression every time", () => {
  assert.equal(run({ alwaysShown: 3 }, `show(1) for _ = 1, 60 do gestures.right() end io.write(minted)`), "3")
})

test("without wrapping, swipes use Hyprland's own relative step", () => {
  assert.equal(run({ wrapSwipes: false }, `gestures.right() io.write(relative) gestures.left() io.write(relative)`), "r+1r-1")
})

test("changing a setting applies without registering the gestures again", () => {
  const again = Hypr.lua({ alwaysShown: 2 })
  assert.equal(run({ alwaysShown: 5 }, `local first = gestures.right;\n${again}\nshow(2) ${swipes("right", 1)} io.write(tostring(gestures.right == first))`), "1 true")
})

test("the instant preset turns the animation off, and an unknown one is a slide", () => {
  assert.equal(run({ animation: "instant" }, `io.write(tostring(animation.enabled))`), "false")
  assert.equal(run({ animation: "bogus" }, `io.write(animation.style)`), "slide")
})
