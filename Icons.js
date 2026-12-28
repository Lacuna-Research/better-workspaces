.pragma library

// Which app a window belongs to, for the icons beside each workspace. The
// widget asks Quickshell first (DesktopEntries.heuristicLookup); these cover
// the windows whose class no desktop entry names.

// Chromium names a web app's window <browser>-<host>_<path>-<profile>, with
// every "/" in the path turned into "_". Omarchy's launchers always say
// "chrome", whichever browser runs them.
var WEB_APP = /^(chrome|chromium|brave|msedge|vivaldi|helium|opera)-(.*__.*)-(?:Default|Profile_\d+)$/

var BROWSER_IDS = {
  chrome: ["google-chrome"],
  chromium: ["chromium"],
  brave: ["brave-browser", "brave"],
  msedge: ["microsoft-edge"],
  vivaldi: ["vivaldi-stable", "vivaldi"],
  helium: ["helium"],
  opera: ["opera"]
}

function webAddress(className) {
  var match = WEB_APP.exec(String(className || ""))
  return match ? match[2] : ""
}

function webHost(address) {
  return address.slice(0, address.indexOf("__"))
}

// The desktop entry that launched the window, or null. A web app opened deeper
// in its site belongs to the only entry on that host; with several, such as
// iCloud's, there is no telling which. A terminal app carries the app id its
// launcher passed.
function claimingEntry(appId, entries) {
  var id = String(appId || "")
  if (!id) return null
  var address = webAddress(id)
  if (!address) {
    for (var i = 0; i < entries.length; i++) {
      if (String(entries[i].execString || "").split(/\s+/).indexOf("--app-id=" + id) !== -1) return entries[i]
    }
    return null
  }

  var host = webHost(address)
  var sameHost = []
  for (var j = 0; j < entries.length; j++) {
    var candidate = webAddress(entries[j].startupClass)
    if (candidate === address) return entries[j]
    if (host && candidate && webHost(candidate) === host) sameHost.push(entries[j])
  }
  return sameHost.length === 1 ? sameHost[0] : null
}

// Desktop entry ids of the browser running a web app's window.
function browserIds(appId) {
  var match = WEB_APP.exec(String(appId || ""))
  return match ? BROWSER_IDS[match[1]] : []
}

// One icon per app, in the order the apps come, and how many are left over.
// apps: [{ key, name, source }], one for each window.
function group(apps, limit) {
  var seen = {}
  var unique = apps.filter(function(app) {
    if (seen[app.key]) return false
    seen[app.key] = true
    return true
  })
  return {
    shown: unique.slice(0, limit),
    more: Math.max(0, unique.length - limit),
    names: unique.map(function(app) { return app.name }).join(", ")
  }
}
