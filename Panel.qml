import QtQuick
import qs.Commons
import qs.Commons as Commons
import qs.Ui

// Better Workspaces: the settings for the workspace row, in a panel
// that grows out of the row. Workspaces.qml owns the settings and the bar
// slot; this panel only shows them and asks the widget to change them.
//
// Keys: Up/Down pick a row, Left/Right change it, Enter or Space flips a
// switch, 1-9 and 0 set how many workspaces always show, Esc closes.
Panel {
  id: root
  moduleName: "lacuna.workspaces"
  manageIpc: false

  property var anchorItem: null
  // The bar knows the widget in its slot, not this nested panel, so that
  // widget stands in for the panel wherever the bar identifies one.
  property var hostWidget: null
  readonly property var barIdentity: hostWidget || root

  readonly property int alwaysShown: hostWidget ? hostWidget.alwaysShown : 5
  readonly property bool wrapSwipes: hostWidget ? hostWidget.wrapSwipes : true
  readonly property bool reverseSwipes: hostWidget ? hostWidget.reverseSwipes : false
  readonly property bool wrapScroll: hostWidget ? hostWidget.wrapScroll : false
  readonly property string labels: hostWidget ? hostWidget.labels : "numbers"
  readonly property bool appIcons: hostWidget ? hostWidget.appIcons : false

  readonly property color foreground: bar ? bar.foreground : Commons.Color.foreground
  readonly property color accent: Commons.Color.accent
  readonly property string fontFamily: bar ? bar.fontFamily : Style.font.family

  readonly property int rowCount: 7
  property int cursor: 0

  Commons.Translations { id: strings; directory: Qt.resolvedUrl("i18n") }

  // ---- Workspace switch animation, a setting like the others; the widget
  //      sends it to Hyprland.
  readonly property var animationPresets: ["slide", "slidefade", "fade", "vertical", "snappy", "instant"]
  readonly property string animationPreset: hostWidget ? hostWidget.animation : "slide"

  function setAnimation(preset) {
    if (animationPresets.indexOf(preset) === -1 || preset === animationPreset) return
    set("animation", preset)
  }

  function stepAnimation(dx) {
    var i = animationPresets.indexOf(animationPreset)
    var n = animationPresets.length
    setAnimation(animationPresets[((i + dx) % n + n) % n])
  }

  function set(key, value) {
    if (hostWidget) hostWidget.setOption(key, value)
  }

  function setAlwaysShown(value) {
    set("alwaysShown", Math.max(1, Math.min(10, value)))
  }

  function activate(row) {
    if (row === 1) set("wrapSwipes", !wrapSwipes)
    else if (row === 2) set("reverseSwipes", !reverseSwipes)
    else if (row === 3) set("wrapScroll", !wrapScroll)
    else if (row === 4) set("appIcons", !appIcons)
    else if (row === 5) set("labels", labels === "dots" ? "numbers" : "dots")
    else if (row === 6 && panel.loadedContent) panel.loadedContent.animationDropdown.toggle()
  }

  function adjust(row, dx) {
    if (row === 0) setAlwaysShown(alwaysShown + dx)
    else if (row === 1) set("wrapSwipes", dx > 0)
    else if (row === 2) set("reverseSwipes", dx > 0)
    else if (row === 3) set("wrapScroll", dx > 0)
    else if (row === 4) set("appIcons", dx > 0)
    else if (row === 5) set("labels", dx > 0 ? "dots" : "numbers")
    else if (row === 6) stepAnimation(dx)
  }

  function open() {
    root.cursor = 0
    root.controller.show()
  }

  function close() {
    root.controller.hide()
  }

  function toggle() {
    if (root.opened) root.close()
    else root.open()
  }

  function switchPanel(direction) {
    if (root.bar && typeof root.bar.switchPanelFrom === "function")
      return root.bar.switchPanelFrom(root.barIdentity, direction)
    return false
  }

  KeyboardPanel {
    id: panel
    anchorItem: root.anchorItem
    owner: root.barIdentity
    bar: root.bar
    open: root.opened
    centerOnBar: false
    focusTarget: panel.loadedContent
    contentWidth: panel.fittedContentWidth(Style.space(420))
    contentHeight: panel.fittedContentHeight(panel.loadedContentHeight)

    content: PanelKeyCatcher {
      property alias animationDropdown: animationDropdown
      implicitHeight: column.implicitHeight
      anchors.fill: parent
      onMoveRequested: function(dx, dy) {
        if (dy !== 0) root.cursor = (root.cursor + dy + root.rowCount) % root.rowCount
        if (dx !== 0) root.adjust(root.cursor, dx * (Commons.I18n.rightToLeft ? -1 : 1))
      }
      onActivateRequested: root.activate(root.cursor)
      onCloseRequested: root.close()
      onTabRequested: function(direction) { root.switchPanel(direction) }
      onTextKey: function(t) {
        if (/^[0-9]$/.test(t)) root.setAlwaysShown(t === "0" ? 10 : parseInt(t, 10))
        else if (t === " ") root.activate(root.cursor)
      }

      Column {
        id: column
        width: parent.width
        spacing: Style.space(10)

        Column {
          width: parent.width
          spacing: Style.space(2)

          Text {
            textFormat: Text.PlainText
            text: strings.t("title")
            color: root.foreground
            font.family: root.fontFamily
            font.pixelSize: Style.font.subtitle
            font.bold: true
          }
          Text {
            width: parent.width
            textFormat: Text.PlainText
            text: strings.t("subtitle")
            color: Qt.rgba(root.foreground.r, root.foreground.g, root.foreground.b, 0.6)
            font.family: root.fontFamily
            font.pixelSize: Style.font.caption
            wrapMode: Text.WordWrap
          }
        }

        PanelSeparator { width: parent.width; foreground: root.foreground }

        // ---- Always-shown count
        Column {
          width: parent.width
          spacing: Style.space(4)

          NumberField {
            label: strings.t("alwaysShown")
            from: 1
            to: 10
            value: root.alwaysShown
            foreground: root.foreground
            accent: root.accent
            fontFamily: root.fontFamily
            hasCursor: root.cursor === 0
            onModified: function(v) { root.setAlwaysShown(v) }
            onHovered: function(on) { if (on) root.cursor = 0 }
          }
          Text {
            width: parent.width
            textFormat: Text.PlainText
            text: strings.t("alwaysShown.description")
            color: Qt.rgba(root.foreground.r, root.foreground.g, root.foreground.b, 0.6)
            font.family: root.fontFamily
            font.pixelSize: Style.font.caption
            wrapMode: Text.WordWrap
          }
        }

        Toggle {
          width: parent.width
          label: strings.t("wrapSwipes")
          description: strings.t(root.reverseSwipes ? "wrapSwipes.description.reversed" : "wrapSwipes.description")
          foreground: root.foreground
          accent: root.accent
          fontFamily: root.fontFamily
          checked: root.wrapSwipes
          hasCursor: root.cursor === 1
          onHovered: function(h) { if (h) root.cursor = 1 }
          onClicked: { root.cursor = 1; root.activate(1) }
        }

        Toggle {
          width: parent.width
          label: strings.t("reverseSwipes")
          description: strings.t("reverseSwipes.description")
          foreground: root.foreground
          accent: root.accent
          fontFamily: root.fontFamily
          checked: root.reverseSwipes
          hasCursor: root.cursor === 2
          onHovered: function(h) { if (h) root.cursor = 2 }
          onClicked: { root.cursor = 2; root.activate(2) }
        }

        Toggle {
          width: parent.width
          label: strings.t("wrapScroll")
          description: strings.t("wrapScroll.description")
          foreground: root.foreground
          accent: root.accent
          fontFamily: root.fontFamily
          checked: root.wrapScroll
          hasCursor: root.cursor === 3
          onHovered: function(h) { if (h) root.cursor = 3 }
          onClicked: { root.cursor = 3; root.activate(3) }
        }

        Toggle {
          width: parent.width
          label: strings.t("appIcons")
          description: strings.t("appIcons.description")
          foreground: root.foreground
          accent: root.accent
          fontFamily: root.fontFamily
          checked: root.appIcons
          hasCursor: root.cursor === 4
          onHovered: function(h) { if (h) root.cursor = 4 }
          onClicked: { root.cursor = 4; root.activate(4) }
        }

        // ---- Labels
        Item {
          width: parent.width
          implicitHeight: Math.max(labelsTitle.implicitHeight, labelsGroup.implicitHeight)

          Text {
            id: labelsTitle
            anchors.left: parent.left
            anchors.verticalCenter: parent.verticalCenter
            textFormat: Text.PlainText
            text: strings.t("labels")
            color: root.foreground
            font.family: root.fontFamily
            font.pixelSize: Style.font.subtitle
          }

          ButtonGroup {
            id: labelsGroup
            anchors.right: parent.right
            anchors.verticalCenter: parent.verticalCenter
            options: [
              { value: "numbers", label: strings.t("labels.numbers") },
              { value: "dots", label: strings.t("labels.dots") }
            ]
            value: root.labels
            foreground: root.foreground
            accent: root.accent
            fontFamily: root.fontFamily
            cursorIndex: root.cursor === 5 ? (root.labels === "dots" ? 1 : 0) : -1
            onChanged: function(v) { root.cursor = 5; root.set("labels", v) }
            onHovered: function(index, isHovered) { if (isHovered) root.cursor = 5 }
          }
        }

        // ---- Animation
        Item {
          width: parent.width
          implicitHeight: Math.max(animationTitle.implicitHeight, animationDropdown.implicitHeight)

          Text {
            id: animationTitle
            anchors.left: parent.left
            anchors.verticalCenter: parent.verticalCenter
            textFormat: Text.PlainText
            text: strings.t("animation")
            color: root.foreground
            font.family: root.fontFamily
            font.pixelSize: Style.font.subtitle
          }

          Dropdown {
            id: animationDropdown
            anchors.right: parent.right
            anchors.verticalCenter: parent.verticalCenter
            width: Style.spacing.dropdownWidth
            showLabel: false
            label: strings.t("animation")
            options: root.animationPresets.map(function(p) { return { value: p, label: strings.t("animation." + p) } })
            value: root.animationPreset
            foreground: root.foreground
            accent: root.accent
            fontFamily: root.fontFamily
            hasCursor: root.cursor === 6
            onHovered: function(h) { if (h) root.cursor = 6 }
            onChanged: function(v) { root.cursor = 6; root.setAnimation(v) }
          }
        }

        PanelSeparator { width: parent.width; foreground: root.foreground }

        // ---- Footer: who makes it, and where the code lives.
        Row {
          id: footer
          anchors.horizontalCenter: parent.horizontalCenter
          spacing: Style.space(14)

          Repeater {
            model: [
              { label: strings.t("link.website"), url: "https://lacunaresearch.com" },
              { label: strings.t("link.github"), url: "https://github.com/Lacuna-Research/better-workspaces" }
            ]

            Text {
              required property var modelData
              textFormat: Text.PlainText
              text: modelData.label
              color: linkMouse.containsMouse
                ? root.accent
                : Qt.rgba(root.foreground.r, root.foreground.g, root.foreground.b, 0.6)
              font.family: root.fontFamily
              font.pixelSize: Style.font.caption
              font.underline: linkMouse.containsMouse

              MouseArea {
                id: linkMouse
                anchors.fill: parent
                anchors.margins: -Style.space(4)
                hoverEnabled: true
                cursorShape: Qt.PointingHandCursor
                onClicked: {
                  Qt.openUrlExternally(modelData.url)
                  root.close()
                }
              }
            }
          }
        }
      }
    }
  }
}
