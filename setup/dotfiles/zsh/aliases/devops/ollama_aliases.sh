alias startollama='brew services start ollama'
alias stopollama='brew services stop ollama'
alias ollamastatus='curl -s http://localhost:11434'

# Claude Code against the local Ollama server; same env the agent sandbox's
# ollama runner sets. Start Ollama with OLLAMA_CONTEXT_LENGTH=65536 first:
# its small default context breaks the agent loop.
qwencode() {
  local model=qwen3-coder:30b
  if [ $# -gt 0 ] && [[ $1 != -* ]]; then
    model=$1
    shift
  fi
  ANTHROPIC_BASE_URL=http://localhost:11434 \
    ANTHROPIC_AUTH_TOKEN=ollama ANTHROPIC_API_KEY= \
    ANTHROPIC_DEFAULT_HAIKU_MODEL="$model" \
    ANTHROPIC_DEFAULT_SONNET_MODEL="$model" \
    ANTHROPIC_DEFAULT_OPUS_MODEL="$model" \
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 \
    claude --model "$model" "$@"
}
