#!/bin/bash
# Prisma Sky kiosk setup for a Raspberry Pi touchscreen (FullPageOS).
#
#   sudo ./install.sh --url http://192.168.1.20:8080/   point FullPageOS at your dashboard and
#                                                       install the display helper
#   sudo ./install.sh                                   install the display helper (uses the
#                                                       address FullPageOS already opens)
#   sudo ./install.sh --uninstall                       remove the display helper
#   sudo ./install.sh --show-cursor                     keep the mouse pointer visible
#                                                       (it's hidden by default)
#   sudo ./install.sh --no-terminal                     don't add the Pi terminal
#   sudo ./install.sh --terminal-origin http://prisma.lan:8080
#                                                       also allow the Pi terminal from the
#                                                       admin page at another address
#
# The display helper turns the monitor off at night when Prisma Sky's sleep mode is set to
# "Turn the screen off" (Admin → Sleep & screensaver), wakes it with a touch, and stops the
# screen from blanking during the day.
#
# The Pi terminal (Admin → 🖥️ Pi terminal, shown only on this Pi) opens a shell on
# the Pi right on its screen, for when SSH over Wi-Fi drops. It listens on this Pi
# only (127.0.0.1) and answers only the Prisma Sky admin page.
#
# Or straight from GitHub:
#   curl -fsSL https://raw.githubusercontent.com/Averexs/prisma-sky/main/extras/raspberry-pi-kiosk/install.sh | sudo bash -s -- --url http://192.168.1.20:8080/
set -e

RAW="https://raw.githubusercontent.com/Averexs/prisma-sky/main/extras/raspberry-pi-kiosk"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]:-$0}")" 2>/dev/null && pwd || echo .)"
BIN=/usr/local/bin/prisma-sky-display
CONF=/etc/default/prisma-sky-display
UNIT=/etc/systemd/system/prisma-sky-display.service
TBIN=/usr/local/bin/prisma-sky-terminal
TCONF=/etc/default/prisma-sky-terminal
TUNIT=/etc/systemd/system/prisma-sky-terminal.service
POLICY_DIRS="/etc/chromium/policies/managed /etc/opt/chrome/policies/managed"

say() { printf '\033[1;35m▸\033[0m %s\n' "$*"; }
die() { printf '\033[1;31m✗ %s\033[0m\n' "$*" >&2; exit 1; }
[ "$(id -u)" = 0 ] || die "Run this with sudo."

URL=""; UNINSTALL=0; SHOWCURSOR=0; TERMINAL=1; TORIGINS=
CUNIT=/etc/systemd/system/prisma-sky-nocursor.service
while [ $# -gt 0 ]; do
  case "$1" in
    --url) URL="$2"; shift ;;
    --url=*) URL="${1#*=}" ;;
    --uninstall) UNINSTALL=1 ;;
    --show-cursor) SHOWCURSOR=1 ;;
    --no-terminal) TERMINAL=0 ;;
    --terminal-origin) TORIGINS="$TORIGINS $2"; shift ;;
    --terminal-origin=*) TORIGINS="$TORIGINS ${1#*=}" ;;
    -h|--help) sed -n '2,18p' "$0" 2>/dev/null | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) die "Unknown option: $1" ;;
  esac
  shift
done

if [ "$UNINSTALL" = 1 ]; then
  systemctl disable --now prisma-sky-display.service prisma-sky-nocursor.service prisma-sky-terminal.service 2>/dev/null || true
  rm -f "$UNIT" "$BIN" "$CONF" "$CUNIT" "$TUNIT" "$TBIN" "$TCONF"; systemctl daemon-reload
  for d in $POLICY_DIRS; do rm -f "$d/prisma-sky-terminal.json" "$d/prisma-sky-kiosk.json"; done
  say "Display helper removed."
  exit 0
fi

BOOT=/boot/firmware; [ -d "$BOOT" ] || BOOT=/boot
FPOS_TXT="$BOOT/fullpageos.txt"

# 1. Which page FullPageOS opens
if [ -n "$URL" ]; then
  case "$URL" in http://*|https://*) ;; *) URL="http://$URL" ;; esac
  if [ -f "$FPOS_TXT" ]; then
    [ -f "$FPOS_TXT.orig" ] || cp "$FPOS_TXT" "$FPOS_TXT.orig"
    printf '%s\n' "$URL" > "$FPOS_TXT"
    say "FullPageOS will open $URL"
  else
    say "FullPageOS not found ($FPOS_TXT is missing): only installing the display helper."
  fi
elif [ -f "$FPOS_TXT" ]; then
  URL=$(head -n 1 "$FPOS_TXT")
fi
[ -n "$URL" ] || die "Tell me your dashboard's address, e.g.:  sudo $0 --url http://192.168.1.20:8080/"
SERVER=$(printf '%s' "$URL" | sed -E 's#^(https?://[^/]+).*#\1#')

# 2. The desktop user that runs the browser
KUSER=$(ps -o user= -C chromium 2>/dev/null | head -1)
[ -n "$KUSER" ] || KUSER=$(ps -o user= -C chromium-browser 2>/dev/null | head -1)
[ -n "$KUSER" ] || KUSER=${SUDO_USER:-$(id -nu 1000 2>/dev/null)}
[ -n "$KUSER" ] && [ "$KUSER" != root ] || die "Couldn't work out which user runs the browser."
KHOME=$(getent passwd "$KUSER" | cut -d: -f6)

if [ -n "${WAYLAND_DISPLAY:-}" ] || pgrep -x labwc >/dev/null 2>&1 || pgrep -x wayfire >/dev/null 2>&1; then
  say "Note: this desktop uses Wayland. The display helper needs X11 (FullPageOS uses X11)."
fi

# 3. Tools: xset (x11-xserver-utils), xprintidle (time since the last touch), curl
missing=""
command -v xset >/dev/null || missing="$missing x11-xserver-utils"
command -v xprintidle >/dev/null || missing="$missing xprintidle"
command -v curl >/dev/null || missing="$missing curl"
if [ -n "$missing" ]; then
  say "Installing:$missing"
  apt-get update -qq && apt-get install -y -qq $missing >/dev/null
fi

# 4. The helper and its service
if [ -f "$HERE/prisma-sky-display" ]; then install -m 755 "$HERE/prisma-sky-display" "$BIN"
else curl -fsSL "$RAW/prisma-sky-display" -o "$BIN" && chmod 755 "$BIN"; fi
printf 'PRISMA_SKY_URL=%s\n' "$SERVER" > "$CONF"
cat > "$UNIT" <<UNIT
[Unit]
Description=Prisma Sky display helper (screen off at night)
After=network-online.target display-manager.service
Wants=network-online.target

[Service]
User=$KUSER
Environment=DISPLAY=:0
Environment=XAUTHORITY=$KHOME/.Xauthority
Environment=HOME=$KHOME
EnvironmentFile=$CONF
ExecStart=$BIN
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable prisma-sky-display.service >/dev/null 2>&1
systemctl restart prisma-sky-display.service

# 4. Hide the mouse pointer (a touch monitor often shows up as a mouse too)
if [ "$SHOWCURSOR" = 1 ]; then
  systemctl disable --now prisma-sky-nocursor.service 2>/dev/null || true
  rm -f "$CUNIT"; systemctl daemon-reload
  say "The mouse pointer stays visible."
else
  if ! command -v unclutter >/dev/null 2>&1; then
    say "Installing unclutter (hides the mouse pointer)…"
    (apt-get update -qq && DEBIAN_FRONTEND=noninteractive apt-get install -y -qq unclutter) >/dev/null 2>&1 || say "Couldn't install unclutter; the dashboard still hides the pointer by itself."
  fi
  if command -v unclutter >/dev/null 2>&1; then
    cat > "$CUNIT" <<CUNITEOF
[Unit]
Description=Prisma Sky: hide the mouse pointer on the touchscreen
After=display-manager.service

[Service]
User=$KUSER
Environment=DISPLAY=:0
Environment=XAUTHORITY=$KHOME/.Xauthority
ExecStart=$(command -v unclutter) -idle 0.1 -root
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
CUNITEOF
    systemctl daemon-reload
    systemctl enable prisma-sky-nocursor.service >/dev/null 2>&1
    systemctl restart prisma-sky-nocursor.service
    say "The mouse pointer is hidden (run with --show-cursor to bring it back)."
  fi
fi

# 5. The Pi terminal (Admin → 🖥️ Pi terminal on this Pi's screen)
if [ "$TERMINAL" = 0 ]; then
  if [ -f "$TUNIT" ]; then
    systemctl disable --now prisma-sky-terminal.service 2>/dev/null || true
    rm -f "$TUNIT" "$TBIN" "$TCONF"; systemctl daemon-reload
  fi
  for d in $POLICY_DIRS; do rm -f "$d/prisma-sky-terminal.json"; done
  say "No Pi terminal (--no-terminal)."
elif ! command -v python3 >/dev/null 2>&1; then
  say "Skipping the Pi terminal: python3 isn't installed (sudo apt install python3, then run this again)."
else
  if [ -f "$HERE/prisma-sky-terminal" ]; then install -m 755 "$HERE/prisma-sky-terminal" "$TBIN"
  else curl -fsSL "$RAW/prisma-sky-terminal" -o "$TBIN" && chmod 755 "$TBIN"; fi
  ORIGINS="$SERVER"
  for o in $TORIGINS; do
    case "$o" in http://*|https://*) ;; *) o="http://$o" ;; esac
    ORIGINS="$ORIGINS $(printf '%s' "$o" | sed -E 's#^(https?://[^/]+).*#\1#')"
  done
  printf 'PRISMA_TERMINAL_ORIGINS="%s"\n' "$ORIGINS" > "$TCONF"
  cat > "$TUNIT" <<TUNITEOF
[Unit]
Description=Prisma Sky: Pi terminal for the admin page (this Pi only)
After=network.target

[Service]
User=$KUSER
Environment=HOME=$KHOME
Environment=DISPLAY=:0
EnvironmentFile=$TCONF
ExecStart=$(command -v python3) $TBIN
KillMode=mixed
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
TUNITEOF
  systemctl daemon-reload
  systemctl enable prisma-sky-terminal.service >/dev/null 2>&1
  systemctl restart prisma-sky-terminal.service
  # Newer Chromium asks before a page may reach services on the Pi itself, and a
  # kiosk screen may never show that question. Allow it for the Prisma Sky
  # address only (other sites still can't).
  LIST=$(for o in $ORIGINS; do printf '"%s",' "$o"; done | sed 's/,$//')
  for d in $POLICY_DIRS; do
    case "$d" in /etc/opt/chrome/*) [ -d /etc/opt/chrome ] || command -v google-chrome >/dev/null 2>&1 || continue ;; esac
    mkdir -p "$d"
    printf '{\n  "LocalNetworkAccessAllowedForUrls": [%s],\n  "LoopbackNetworkAccessAllowedForUrls": [%s],\n  "LocalNetworkAllowedForUrls": [%s]\n}\n' "$LIST" "$LIST" "$LIST" > "$d/prisma-sky-terminal.json"
  done
  say "Pi terminal ready: Admin → 🖥️ Pi terminal, on this Pi's screen (run with --no-terminal to remove it)."
fi

# 5b. A wall screen shouldn't offer to fill in forms: no autofill suggestions,
#     saved addresses or cards, and no offers to save passwords.
for d in $POLICY_DIRS; do
  case "$d" in /etc/opt/chrome/*) [ -d /etc/opt/chrome ] || command -v google-chrome >/dev/null 2>&1 || continue ;; esac
  mkdir -p "$d"
  printf '{\n  "AutofillAddressEnabled": false,\n  "AutofillCreditCardEnabled": false,\n  "PasswordManagerEnabled": false,\n  "SearchSuggestEnabled": false\n}\n' > "$d/prisma-sky-kiosk.json"
done
say "Turned off Chromium's autofill and password prompts."

# 6. Use the same time zone as the Prisma Sky server (FullPageOS often starts on UTC)
STZ=$(curl -fsS --max-time 8 "$SERVER/api/display" 2>/dev/null | sed -n 's/.*"tz":"\([^"]*\)".*/\1/p')
if [ -n "$STZ" ] && command -v timedatectl >/dev/null 2>&1 && [ -e "/usr/share/zoneinfo/$STZ" ]; then
  CUR=$(timedatectl show -p Timezone --value 2>/dev/null)
  if [ "$CUR" != "$STZ" ]; then timedatectl set-timezone "$STZ" && say "Time zone set to $STZ (was ${CUR:-unknown}), the same as the server."; fi
fi

if curl -fsS --max-time 8 "$SERVER/api/display" >/dev/null 2>&1; then
  say "Connected to Prisma Sky at $SERVER."
else
  say "Couldn't reach $SERVER/api/display yet — check the address, and that Prisma Sky is version 1.12 or newer."
fi
say "Done. In Prisma Sky, open Admin → Sleep & screensaver and set “While asleep show” to “Turn the screen off”."
if [ -f "$FPOS_TXT" ] && [ -n "$URL" ]; then say "Restart the Pi to load the dashboard:  sudo reboot"
elif [ "$TERMINAL" = 1 ]; then say "Restart the Pi (sudo reboot) so the browser picks up the Pi terminal settings."; fi
exit 0
