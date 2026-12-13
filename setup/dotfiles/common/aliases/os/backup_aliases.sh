_runbackup_nth() {
  shift "$1"
  printf '%s' "$1"
}

# Prints "enter", "other", "up"/"down", a digit, or "quit". bash 3.2 (macOS /bin/bash) only accepts whole-second `read -t`.
_runbackup_key() {
  local key rest
  if [ -n "$ZSH_VERSION" ]; then
    read -rsk1 key
  else
    IFS= read -rsn1 key
  fi
  case "$key" in
    $'\e')
      if [ -n "$ZSH_VERSION" ]; then
        read -rsk2 -t 0.05 rest 2>/dev/null
      else
        read -rsn2 -t 1 rest 2>/dev/null
      fi
      case "$rest" in
        '[A' | OA) printf up ;;
        '[B' | OB) printf down ;;
        *) printf quit ;;
      esac
      ;;
    k) printf up ;;
    j) printf down ;;
    q) printf quit ;;
    '' | $'\n') printf enter ;;
    [1-9]) printf '%s' "$key" ;;
    *) printf other ;;
  esac
}

_runbackup_draw() {
  local selected="$1" i=1
  shift
  local count=$(($# / 2))
  while [ "$i" -le "$count" ]; do
    local path label
    path=$(_runbackup_nth "$i" "$@")
    label=$(_runbackup_nth $((count + i)) "$@")
    if [ "$i" -eq "$selected" ]; then
      printf '\033[2K\033[7m> %d) %s  %s\033[0m\n' "$i" "$path" "$label"
    else
      printf '\033[2K  %d) %s  %s\n' "$i" "$path" "$label"
    fi
    i=$((i + 1))
  done
}

RUNBACKUP_SOURCE="$HOME/resilio-sync/backup"
RUNBACKUP_MEDIA_SOURCE="$HOME/resilio-sync/backup-media"

# -rt instead of -a: external drives are often exFAT, where owner and permission syncing fails. `.sync` is Resilio's own metadata; Finder's folder-icon file is named "Icon\r", so `Icon?` matches it.
_runbackup_sync() {
  local source="$1" destination="$2" dry_run="$3"
  echo "Backing up $source to $destination"
  rsync -rtv --progress --exclude='.sync' --exclude='.DS_Store' --exclude='Icon?' ${dry_run:+"$dry_run"} "$source/" "$destination/"
}

# Usage: runbackup [-n]  (-n previews the copy without writing). Never deletes files already on the drive.
runbackup() {
  local volume
  local -a volumes labels
  # The boot volume is a symlink to `/`, so only real mount points are plugged-in storage.
  for volume in /Volumes/*; do
    if [ -d "$volume" ] && [ ! -L "$volume" ]; then
      volumes+=("$volume")
      labels+=("$(df -h "$volume" | awk 'NR == 2 { print $4 " free of " $2 }')")
    fi
  done
  local count=${#volumes[@]}
  [ "$count" -eq 0 ] && echo "No external storage found under /Volumes." && return 1

  local selected=1 key
  if [ -t 0 ]; then
    echo "Select a drive to back up to (↑/↓ or j/k move, 1-9 picks, Enter confirms, q/Esc cancels):"
    _runbackup_draw "$selected" "${volumes[@]}" "${labels[@]}"
    while true; do
      key=$(_runbackup_key)
      case "$key" in
        up) [ "$selected" -gt 1 ] && selected=$((selected - 1)) ;;
        down) [ "$selected" -lt "$count" ] && selected=$((selected + 1)) ;;
        quit) echo "No drive selected." && return 1 ;;
        enter) break ;;
        other) ;;
        *) [ "$key" -le "$count" ] && selected=$key && break ;;
      esac
      printf '\033[%dA' "$count"
      _runbackup_draw "$selected" "${volumes[@]}" "${labels[@]}"
    done
  else
    _runbackup_draw 0 "${volumes[@]}" "${labels[@]}"
    printf 'Select a drive to back up to (number): '
    read -r selected
  fi

  volume=$(_runbackup_nth "$selected" "${volumes[@]}")
  [ -z "$volume" ] && echo "No drive selected." && return 1
  [ ! -w "$volume" ] && echo "$volume is read-only." && return 1
  echo "Selected backup destination: $volume"

  _runbackup_sync "$RUNBACKUP_SOURCE" "$volume/backup" "$1" &&
    _runbackup_sync "$RUNBACKUP_MEDIA_SOURCE" "$volume/backup-media" "$1"
}
