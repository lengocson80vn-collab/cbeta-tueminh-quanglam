#!/usr/bin/env bash
set -euo pipefail

echo "============================================================"
echo "  TRIỂN KHAI CHÍNH THỨC CBETA TUỆ MINH → https://quanglam.net"
echo "============================================================"

if [ ! -f .env ]; then
  cp .env.example .env
  RAND_SECRET=$(openssl rand -hex 32 2>/dev/null || head -c 32 /dev/urandom | xxd -p -c 64)
  sed -i "s|tueminh-cbeta-quanglam-net-change-me-2026|${RAND_SECRET}|g" .env
  echo "✓ Đã tạo file .env mới với SESSION_SECRET bảo mật ngẫu nhiên."
fi

docker compose up -d --build
echo ""
echo "✓ Hoàn tất! Sau khi bản ghi DNS A của quanglam.net trỏ về IP máy chủ này,"
echo "  Caddy sẽ tự động cấp chứng chỉ HTTPS (Let's Encrypt) cho https://quanglam.net"
