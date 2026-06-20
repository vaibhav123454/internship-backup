set -e
cd /home/internship.interviewaxis.com
backup="/root/internship-backups/sidebar-saved-count-logo-fix-$(date +%Y%m%d-%H%M%S).tar"
mkdir -p /root/internship-backups
mapfile -t archive_files < <(tar -tf /tmp/sidebar-saved-count-logo-fix.tar)
existing_files=()
for file in "${archive_files[@]}"; do
  if [ -f "$file" ]; then
    existing_files+=("$file")
  fi
done
if [ ${#existing_files[@]} -gt 0 ]; then
  tar -cf "$backup" "${existing_files[@]}"
  echo "$backup"
fi
tar -xf /tmp/sidebar-saved-count-logo-fix.tar -C /home/internship.interviewaxis.com
docker compose -f docker-compose.prod.yml up -d --build web
