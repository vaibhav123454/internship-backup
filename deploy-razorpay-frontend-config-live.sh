set -e
cd /home/internship.interviewaxis.com

backup="/root/internship-backups/razorpay-frontend-config-live-$(date +%Y%m%d-%H%M%S).tar"
mapfile -t archive_files < <(tar -tf /tmp/razorpay-frontend-config-live.tar)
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

tar -xf /tmp/razorpay-frontend-config-live.tar -C /home/internship.interviewaxis.com
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build web
docker compose --env-file .env.prod -f docker-compose.prod.yml ps web
