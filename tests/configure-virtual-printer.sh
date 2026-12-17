#!/usr/bin/env bash
# Only run on an ephemeral GitHub-hosted Linux runner. Never change a physical printer.
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "${RUNNER_OS:-}" = Linux
test "${RUNNER_ENVIRONMENT:-}" = github-hosted
export LC_ALL=C
sudo systemctl start cups
for attempt in $(seq 1 15); do if lpstat -r | grep -q 'scheduler is running'; then break; fi; sleep 1; done
lpstat -r | grep -q 'scheduler is running'
# Direct installed PPD avoids flaky exhaustive lpinfo driver enumeration.
ppd=$(find /usr/share/ppd -type f \( -iname '*cups-pdf*opt.ppd' -o -iname '*cups-pdf*opt.ppd.gz' \) | sort | head -n 1)
if [[ -z "$ppd" ]]; then ppd=$(find /usr/share/ppd -type f \( -iname '*cups-pdf*.ppd' -o -iname '*cups-pdf*.ppd.gz' \) | sort | head -n 1); fi
test -n "$ppd"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
if [[ "$ppd" = *.gz ]]; then gzip -cd "$ppd" > "$tmp/OwlFixture.ppd"; else cp "$ppd" "$tmp/OwlFixture.ppd"; fi
for attempt in $(seq 1 3); do
  if sudo lpadmin -p OwlFixture -E -v cups-pdf:/ -P "$tmp/OwlFixture.ppd"; then break; fi
  sleep 2
done
sudo lpadmin -d OwlFixture
lpstat -p OwlFixture
lpstat -v OwlFixture | grep -F 'cups-pdf:/'
lpstat -d | grep -F 'OwlFixture'
mkdir -p "$HOME/PDF"
chmod 700 "$HOME/PDF"
test -z "$(find "$HOME/PDF" -maxdepth 1 -type f -print -quit)"
cat > "$tmp/preflight.ps" <<'PS'
%!PS-Adobe-3.0
%%Pages: 1
%%Page: 1 1
/Helvetica findfont 24 scalefont setfont
72 720 moveto (OWL CUPS PREFLIGHT 102) show
showpage
%%EOF
PS
lp -d OwlFixture -t OwlCupsPreflight "$tmp/preflight.ps"
mkdir -p test-diagnostics
found=
for attempt in $(seq 1 60); do
  while IFS= read -r -d '' file; do
    if pdftotext "$file" - 2>/dev/null | grep -Fq 'OWL CUPS PREFLIGHT 102'; then found="$file"; break; fi
  done < <(find "$HOME/PDF" -maxdepth 1 -type f -name '*.pdf' -print0)
  if [[ -n "$found" ]]; then break; fi
  sleep 1
done
lpstat -W all -o OwlFixture | tee test-diagnostics/cups-preflight-jobs.txt
if [[ -z "$found" ]]; then
  sudo journalctl -u cups --no-pager -n 80 > test-diagnostics/cups-preflight-journal.txt || true
  sudo tail -n 100 /var/log/cups/error_log > test-diagnostics/cups-preflight-errors.txt || true
  echo "Virtual printer did not produce the required PDF" >&2
  exit 1
fi
cp "$found" test-diagnostics/cups-preflight.pdf
rm -- "$found"
echo 'PHASE102_CUPS_PREFLIGHT verified synthetic PostScript converted to actual PDF'
echo "ZERO_PRINT_PDF_DIR=$HOME/PDF" >> "$GITHUB_ENV"
