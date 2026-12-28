.pragma library

// Lua the widget sends to the running Hyprland with `hyprctl eval`, so the
// plugin needs nothing in ~/.config/hypr. A Hyprland reload throws all of it
// away, so Workspaces.qml sends it again after every `configreloaded` event.
//
// Three-finger left/right swipes go to BetterWorkspaces.cycle, which reads its
// settings from the global table at swipe time: changing a setting only
// rewrites the table, and the gestures are registered once per Lua state.
//
// A wrapped swipe steps through what the bar's row lists, in its order: see
// workspaceIds in Workspaces.qml. o.workspaces.focus records a keybinding
// expression on every call, so its actions are kept in ws.focus and reused.

var presets = ["slide", "slidefade", "fade", "vertical", "snappy", "instant"]

function normalizedPreset(value) {
  var preset = String(value || "")
  if (preset === "off") preset = "instant"
  return presets.indexOf(preset) !== -1 ? preset : "slide"
}

function animationLua(preset) {
  switch (normalizedPreset(preset)) {
  case "slidefade": return 'hl.animation({ leaf = "workspaces", enabled = true, speed = 3.5, bezier = "easeOutQuint", style = "slidefade 20%" })'
  case "fade":      return 'hl.animation({ leaf = "workspaces", enabled = true, speed = 2.5, bezier = "almostLinear", style = "fade" })'
  case "vertical":  return 'hl.animation({ leaf = "workspaces", enabled = true, speed = 3, bezier = "easeOutQuint", style = "slidevert" })'
  case "snappy":    return 'hl.animation({ leaf = "workspaces", enabled = true, speed = 1.5, bezier = "easeOutQuint", style = "slide" })'
  case "instant":   return 'hl.animation({ leaf = "workspaces", enabled = false })'
  default:          return 'hl.animation({ leaf = "workspaces", enabled = true, speed = 3, bezier = "easeOutQuint", style = "slide" })'
  }
}

function clampCount(value) {
  var n = parseInt(value, 10)
  if (!isFinite(n)) n = 5
  return Math.max(1, Math.min(10, n))
}

// settings: { alwaysShown, wrapSwipes, reverseSwipes, animation }
function lua(settings) {
  var s = settings || {}
  var count = clampCount(s.alwaysShown)
  var wrap = s.wrapSwipes !== false
  var reverse = s.reverseSwipes === true
  return [
    "(function()",
    "  BetterWorkspaces = BetterWorkspaces or {}",
    "  local ws = BetterWorkspaces",
    "  ws.alwaysShown = " + count,
    "  ws.wrapSwipes = " + wrap,
    "  ws.reverseSwipes = " + reverse,
    "  ws.focus = ws.focus or {}",
    "  ws.cycle = function(step)",
    "    if ws.reverseSwipes then step = -step end",
    "    if not ws.wrapSwipes then",
    "      hl.dispatch(hl.dsp.focus({ workspace = step > 0 and \"r+1\" or \"r-1\" }))",
    "      return",
    "    end",
    "    local monitor = hl.get_active_monitor()",
    "    if not monitor then return end",
    "    local base = o.workspaces.workspace_id(monitor, 1) - 1",
    "    local listed, ids, guests = {}, {}, {}",
    "    for slot = 1, ws.alwaysShown do listed[slot] = true end",
    "    for _, w in ipairs(hl.get_workspaces()) do",
    "      if not w.special and w.id > 0 then",
    "        if w.id > base and w.id <= base + 10 then listed[w.id - base] = true",
    "        elseif w.monitor and w.monitor.name == monitor.name then guests[#guests + 1] = w.id end",
    "      end",
    "    end",
    "    for slot = 1, 10 do if listed[slot] then ids[#ids + 1] = base + slot end end",
    "    table.sort(guests)",
    "    for _, id in ipairs(guests) do ids[#ids + 1] = id end",
    "    local active = monitor.active_workspace",
    "    local index = step > 0 and 0 or #ids + 1",
    "    for i, id in ipairs(ids) do",
    "      if active and active.id == id then index = i end",
    "    end",
    "    local target = ids[(index - 1 + step) % #ids + 1]",
    "    local slot = target - base",
    "    if slot < 1 or slot > 10 then",
    "      hl.dispatch(hl.dsp.focus({ workspace = tostring(target) }))",
    "      return",
    "    end",
    "    ws.focus[slot] = ws.focus[slot] or o.workspaces.focus(slot)",
    "    ws.focus[slot]()",
    "  end",
    "  if not ws.installed then",
    "    ws.installed = true",
    "    pcall(hl.gesture, { fingers = 3, direction = \"left\", action = \"unset\" })",
    "    pcall(hl.gesture, { fingers = 3, direction = \"right\", action = \"unset\" })",
    "    hl.gesture({ fingers = 3, direction = \"left\", action = function() BetterWorkspaces.cycle(-1) end })",
    "    hl.gesture({ fingers = 3, direction = \"right\", action = function() BetterWorkspaces.cycle(1) end })",
    "  end",
    "  " + animationLua(s.animation),
    "end)()"
  ].join("\n")
}
