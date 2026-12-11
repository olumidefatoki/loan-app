#!/bin/sh
set -eu

DATA_DIR="${LENDING_DATA_DIR:-/var/lib/lending}"
CUSTOMER_DIR="${CUSTOMER_DOCUMENT_DIR:-$DATA_DIR/customer-documents}"
OFFER_DIR="${OFFER_DOCUMENT_DIR:-$DATA_DIR/agreements}"
EXPORT_DIR="${REPORT_EXPORT_DIR:-$DATA_DIR/exports}"

mkdir -p "$CUSTOMER_DIR" "$OFFER_DIR" "$EXPORT_DIR"

# Named volumes are root-owned on first mount; the JVM runs as lending.
if [ "$(id -u)" = "0" ]; then
  chown -R lending:lending "$DATA_DIR"
  exec su-exec lending java ${JAVA_OPTS:-} -jar /app/app.jar
fi

exec java ${JAVA_OPTS:-} -jar /app/app.jar
