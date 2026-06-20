set -e
cd /home/internship.interviewaxis.com
backup="/root/internship-backups/apply-save-sync-hotfix-$(date +%Y%m%d-%H%M%S).tar"
mapfile -t archive_files < <(tar -tf /tmp/apply-save-sync-hotfix.tar)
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
tar -xf /tmp/apply-save-sync-hotfix.tar -C /home/internship.interviewaxis.com
docker compose -f docker-compose.prod.yml up -d --build web