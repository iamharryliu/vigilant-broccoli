# Cheatsheet — Shell Aliases

Shell aliases and functions from `setup/dotfiles/`, available in any shell. Browse and run them with `cheatsheet` (the same picker as `pnpm cheatsheet`; the picked command runs in your current shell, so directory changes stick), or print them with `pnpm cheatsheet:aliases`.

```
🐚 SHELL
  initsh                      Reload the shell (source ~/.zshrc or ~/.bashrc)
  cheatsheet                  Browse, filter and run these aliases
  explain_shell '<cmd>'       Open the command on explainshell.com
  spellcheck                  Run codespell
  (on new shell)              Start `pnpm event-calendars:sync` in the background once a day, logging to ~/.vb-manager/event-calendars-sync.log (non-login failures retry hourly)

🤖 CODING AGENTS
  codexauto [args...]         Run Codex with workspace-write sandbox and automatic approval review
  codexotp                   Open the Codex device authentication page
  codexyolo [args...]         Run Codex with approvals and sandbox disabled
  qwencode [model] [args...]  Run Claude Code on a local Ollama model (default qwen3-coder:30b)

📁 FILES & DIRS
  la / lt / ltr               List all / by newest / by oldest
  lS / lSr                    List by largest / smallest
  .. / ... / ....             Up 1 / 2 / 3 directories
  mkcd <dir>                  Create directory and cd into it
  newfile <path>              Create file (with parents) and open in VS Code
  zipDirs <dir...>            Zip each directory into <dir>.zip
  killport <port>             Kill whatever is listening on a port

🔀 GIT
  gs                          git status
  gb                          List local branches, numbered
  gcon <n>                    Checkout branch by number
  cpgbn <n>                   Copy branch name by number to clipboard
  rmgbn <n>                   Delete branch by number (confirms)
  gco <ref> / gcob <new>      Checkout / create branch (gco- for previous)
  gstageall                   git add .
  gc <type> [scope] <msg>     Conventional commit (type(scope): msg)
  gcm <msg>                   git commit -m
  gamend                      Amend the last commit
  tmpcommit                   Commit staged work as 'tmp: tmp commit'
  undocommit / deletecommit   Reset last commit --soft / --hard
  removefromstaged            Unstage everything
  gstash / gpop               Stash / pop (gstashls, gstashclear)
  gpush / gpushf              Push / force push
  gpull / gpo / grebase       Pull --autostash --rebase / pull origin / rebase
  pushfile <file> <msg>       Find, add, commit and push a single file
  pushreadme / pushignore     Push README.md / .gitignore with a standard message
  pushtodo / pushcron         Push TODO.md / crontab with a standard message
  gitcleanup                  Sync main, then droplocalbranches and prune worktrees (confirms)
  droplocalbranches           Delete every local branch except main (+ worktrees)
  dropremotebranches          Delete every remote branch except origin/main (confirms)
  gtagls / rmgtag <tag>       List / delete tags
  gitstats                    Lines added/removed per author
  openrepo                    Open the current repo's GitHub page

🪟 TMUX & NVIM
  tmuxvb                      Start/attach the vb tmux session
  vibecode [dir] [-n name]    Vibe coding layout (claude + lazygit + shells)
  mktmuxw <name> [dir]        Create a named tmux window
  rmtmuxw <name>              Kill a named tmux window
  neovidetmuxvb               Launch Neovide attached to the vb session
  neovideterminal             Launch Neovide straight into :terminal
  fzfvim                      fzf-pick a file and open it in vim
  y [dir]                     Open yazi; cd to where you quit it
  pnpm cheatsheet:tmux-nvim   Print the tmux/nvim keybindings (from the repo)

📦 NODE
  initnpm                     Wipe node_modules + lockfile, reinstall
  initnpmserve                initnpm then npm run serve
  rmdist                      Remove dist/
  mynpmpackages               Open the npm packages page

🐍 PYTHON
  venvon                      Activate ./venv
  makevenv                    Recreate venv and install requirements.txt
  newvenv                     Recreate an empty venv and activate it
  revenv                      Deactivate, reload shell, reactivate venv
  rmenv                       Deactivate and delete venv
  pipdump                     Freeze deps into requirements.txt
  pipreinstall <pkg>          Uninstall then reinstall a package
  runvenv / flaskrun          Activate venv then run run.py / flask --debug

🏗️  TERRAFORM
  tfinit / tfplan / tfapply   terraform init / plan / apply
  tfdestroy                   terraform destroy
  tf{plan,apply,destroy}dev   Same, with -var-file=dev.tfvars
  tf{plan,apply,destroy}prod  Same, with -var-file=prod.tfvars
  tfapplydeva / tfapplyproda  Auto-approve apply (destroy: tfdestroydeva/proda)
  tfoutput                    terraform output

🔒 WIREGUARD & VPN
  wgls                        List WireGuard configs, numbered
  wgupn <n>                   Bring up a WireGuard interface by number
  wgkeygen                    Generate a WireGuard private/public keypair
  wg-status                   sudo wg show
  wg0-up / wg0-down           Bring wg0 up / down
  vb-up / vb-down             Bring the vb tunnel up / down

🐳 DOCKER
  dockeropen                  Open Docker Desktop
  killdockerdesktop           Quit Docker Desktop and its background processes
  dockercleanup               Run docker_cleanup.sh
  localcleanup                Remove all Claude worktrees instantly by renaming them to hidden `.trash-*` directories that are deleted in the background, uncommitted changes included (`--keep-dirty` skips dirty ones), and delete local branches except main and any still checked out, prune Docker images/build cache, clear npm/Yarn/Cypress/pip caches (plus the pnpm store on Linux), then print per-item reclaimed sizes and free disk before/after (confirms)

💾 BACKUP
  runbackup [-n]              Pick a plugged-in drive under /Volumes (arrows or number) and rsync ~/resilio-sync/backup to <drive>/backup and backup-media to <drive>/backup-media (-n previews; never deletes)
  vbbackup                    Back up secrets, the repo, the Gitea repos and the Spotify library

☁️  VB INFRA
  sshocivm [cmd]              SSH into the OCI VM (RabbitMQ) via its tunnel (Access login)
  vbvault                     Open the Vault UI
  cpvaulttoken                Copy the Vault root token to clipboard
  awsprofiles                 Open ~/.aws/credentials
  vbactions / vbnpm           Open the repo's Actions / npm packages

📂 VB DIRECTORIES
  cdvb / cdprojects / cdnx    cd to repo root / projects / nx-workspace
  cdgrind75[ts|py|go]         cd to grind-75 (optionally a language dir)
  cdjournal                   cd to ~/journal

⬆️  VB PUSH
  pushdocs / pushnotes        Commit and push docs/ / notes/
  pushtechnotes               Commit and push notes/tech/
  pushsoftwarenotes           Commit and push notes/tech/software/
  pushfoodnotes               Commit and push notes/hobbies/cooking/
  pushpersonalnotes           Commit and push notes/personal/
  pushcareernotes             Commit and push notes/career/
  pushworkflownotes           Commit and push notes/workflows/
  pushtravelnotes             Commit and push notes/travel/
  pushvbtodo / pushsnippets   Commit and push TODO.md / snippets
  pushactions / pushsetup     Commit and push workflows / setup scripts
  pushdotfiles / pushbruno    Commit and push dotfiles / bruno/
  pushleetcode                Commit and push grind-75
  pushjournal / pulljournal   Push / pull the journal repo

🧪 VB PROJECTS
  testgrind75                 Run grind-75 tests (py + ts + go)
  testgrind75py|ts|go         Run grind-75 tests for one language
  dldjmusic                   Download DJ music from Spotify playlists
  syncbooks                   Copy Apple Books (iCloud) into Resilio media/books (rsync, never deletes)

🍺 HOMEBREW & DEPS
  brewinit / brewup           Install from Brewfile / update + upgrade + cleanup
  brewsync / brewdump         Sync to Brewfile (uninstalls extras) / dump Brewfile
  npminit / npmdump           Install npmfile's pinned versions / dump installed name@version pins
  npmsync                     Uninstall globals not listed in npmfile
  depsdump / pushdeps         Dump both / dump both, commit and push
  pushbrew / pushnpm          Commit and push Brewfile / npmfile

🖥️  MACHINE SETUP
  reinstallsh                 Re-run the machine install.sh (mac/linux)
  setupdock                   Run setup_dock.sh
  setupdockstacks             Rebuild Dock Stacks folders (setup_dock_stacks.sh)
  setupmac                    Run setup_macos_preferences.sh
  toggledarkmode              Toggle macOS system dark mode
  changewallpaper             Run change_wallpaper.sh

🧰 MACOS UTILS
  alarm <min> <message>       Say a message after N minutes
  alertinterval <cron|off>    Cron a spoken time announcement (off to remove)
  cpsshpubkey                 Copy ~/.ssh/id_rsa.pub to clipboard
  openmail / clearmail        Open / clear local /var/mail

🌐 NETWORK
  pingtest                    Ping google.com
  check_network [-v]          Exit 0 if 8.8.8.8 is reachable (-v prints)

🔍 EDITORS & SEARCH
  fzfzed                      fzf-pick a file and open it in Zed
  zedwsls                     List saved workspace folder sets, numbered
  zedws [name] / zedwsn <n>   Open workspace folders in Zed by name / number
  fzfcode                     fzf-pick a file and open it in VS Code
  vswsls                      List VS Code workspaces, numbered
  vsws [name] / vswsn <n>     Open a workspace by name / number
  google|youtube|reddit <q>   Web search (also pinterest, amazon, chatgpt)
```
