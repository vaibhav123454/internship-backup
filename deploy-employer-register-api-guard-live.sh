set -e
cd /home/internship.interviewaxis.com

backup="/root/internship-backups/employer-register-api-guard-live-$(date +%Y%m%d-%H%M%S).tar"
mapfile -t archive_files < <(tar -tf /tmp/employer-register-api-guard-live.tar)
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

tar -xf /tmp/employer-register-api-guard-live.tar -C /home/internship.interviewaxis.com
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build api
