#!/usr/bin/env bash
set -euo pipefail
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/home/.pki/nssdb" "$tmp/home/.local/share" "$tmp/home/.config"
ln -s "$tmp/home/.pki" "$tmp/home/.local/share/pki"
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=Zero isolated test CA' -addext 'basicConstraints=critical,CA:TRUE' -addext 'keyUsage=critical,keyCertSign,cRLSign' -keyout "$tmp/ca.key" -out "$tmp/ca.crt" 2>/dev/null
for kind in valid mismatch; do
  san=IP:127.0.0.1
  if [[ $kind == mismatch ]]; then san=DNS:unrelated.invalid; fi
  openssl req -new -newkey rsa:2048 -nodes -subj '/CN=Zero fixture' -keyout "$tmp/$kind.key" -out "$tmp/$kind.csr" 2>/dev/null
  printf 'subjectAltName=%s\nextendedKeyUsage=serverAuth\nbasicConstraints=critical,CA:FALSE\n' "$san" > "$tmp/$kind.ext"
  openssl x509 -req -in "$tmp/$kind.csr" -CA "$tmp/ca.crt" -CAkey "$tmp/ca.key" -CAcreateserial -days 1 -extfile "$tmp/$kind.ext" -out "$tmp/$kind.crt" 2>/dev/null
done
# Sign a deliberately expired leaf under the same isolated CA.
mkdir "$tmp/newcerts"
touch "$tmp/index.txt"
printf '1000\n' > "$tmp/serial"
cat > "$tmp/ca.conf" <<EOF
[ca]
default_ca=local
[local]
database=$tmp/index.txt
serial=$tmp/serial
new_certs_dir=$tmp/newcerts
certificate=$tmp/ca.crt
private_key=$tmp/ca.key
default_md=sha256
policy=policy
[policy]
commonName=supplied
[extensions]
subjectAltName=IP:127.0.0.1
extendedKeyUsage=serverAuth
basicConstraints=critical,CA:FALSE
EOF
openssl req -new -newkey rsa:2048 -nodes -subj '/CN=Expired fixture' -keyout "$tmp/expired.key" -out "$tmp/expired.csr" 2>/dev/null
openssl ca -batch -config "$tmp/ca.conf" -extensions extensions -startdate 20000101000000Z -enddate 20000102000000Z -in "$tmp/expired.csr" -out "$tmp/expired.crt" -notext 2>/dev/null
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj '/CN=Untrusted fixture' -addext 'subjectAltName=IP:127.0.0.1' -keyout "$tmp/untrusted.key" -out "$tmp/untrusted.crt" 2>/dev/null
certutil -N --empty-password -d "sql:$tmp/home/.pki/nssdb"
certutil -A -d "sql:$tmp/home/.pki/nssdb" -n 'Zero fixture CA' -t 'C,,' -i "$tmp/ca.crt"
HOME="$tmp/home" XDG_DATA_HOME="$tmp/home/.local/share" XDG_CONFIG_HOME="$tmp/home/.config" ZERO_HTTPS_FIXTURE="$tmp" timeout --signal=TERM --kill-after=5s 90s ./node_modules/.bin/electron tests/https-fixture.cjs

# Trust removal is tested in a new process to avoid verifier/cache reuse.
certutil -D -d "sql:$tmp/home/.pki/nssdb" -n 'Zero fixture CA'
HOME="$tmp/home" XDG_DATA_HOME="$tmp/home/.local/share" XDG_CONFIG_HOME="$tmp/home/.config" ZERO_HTTPS_FIXTURE="$tmp" ZERO_HTTPS_TRUST_REMOVED=1 timeout --signal=TERM --kill-after=5s 90s ./node_modules/.bin/electron tests/https-fixture.cjs
