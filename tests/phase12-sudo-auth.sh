#!/usr/bin/env bash
# Disposable GitHub-hosted runner only. Use the distribution's existing sudo
# group policy. No sudoers edits or passwordless configuration.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
test "${OWL_DISPOSABLE_SUDO_TEST:-}" = 1
test "$(id -u)" -ne 0
sudo -n -v
getent group sudo >/dev/null
auth=owl12auth
deny=owl12deny
if getent passwd "$auth" >/dev/null || getent passwd "$deny" >/dev/null; then echo 'Refusing to reuse test account' >&2; exit 1; fi
created_auth=0
created_deny=0
fixture=$(mktemp -d /tmp/owl12-sudo-auth.XXXXXX)
cleanup(){
  rm -rf -- "$fixture"
  if [ "$created_auth" = 1 ]; then sudo -n userdel -r "$auth" >/dev/null 2>&1 || true; fi
  if [ "$created_deny" = 1 ]; then sudo -n userdel -r "$deny" >/dev/null 2>&1 || true; fi
}
trap cleanup EXIT
sudo -n useradd --create-home --shell /bin/bash --groups sudo "$auth"
created_auth=1
sudo -n useradd --create-home --shell /bin/bash "$deny"
created_deny=1
auth_pass=$(openssl rand -hex 16)
deny_pass=$(openssl rand -hex 16)
# Never echo credentials to logs. Pipe into chpasswd and fixture stdin.
printf '%s:%s\n%s:%s\n' "$auth" "$auth_pass" "$deny" "$deny_pass" | sudo -n chpasswd
node_path=$(command -v node)
repo="$PWD"
# Runner home permissions are not changed. Stage only the required fixture files.
chmod 755 "$fixture"
install -d -m 755 "$fixture/tests" "$fixture/src/main/local"
install -m 644 "$repo/tests/phase12-sudo-auth.cjs" "$fixture/tests/"
install -m 644 "$repo/src/main/local/terminal.cjs" "$repo/src/main/local/pty-helper.py" "$fixture/src/main/local/"
mkdir -p test-diagnostics
{
  printf '%s\n' "$auth_pass" | sudo -n -H -u "$auth" "$node_path" "$fixture/tests/phase12-sudo-auth.cjs" auth
  printf '%s\n' "$deny_pass" | sudo -n -H -u "$deny" "$node_path" "$fixture/tests/phase12-sudo-auth.cjs" denied
} | tee test-diagnostics/phase12-sudo-auth.log
unset auth_pass deny_pass
