set -e

cd /home/internship.interviewaxis.com

mkdir -p /root/internship-backups
backup="/root/internship-backups/resume-direct-view-live-$(date +%Y%m%d-%H%M%S).tar"

mapfile -t archive_files < <(tar -tf /root/resume-direct-view-live-20260606.tar)
existing_files=()

for file in "${archive_files[@]}"; do
  if [ -e "$file" ]; then
    existing_files+=("$file")
  fi
done

if [ ${#existing_files[@]} -gt 0 ]; then
  tar -cf "$backup" "${existing_files[@]}"
  echo "Backup: $backup"
fi

tar -xf /root/resume-direct-view-live-20260606.tar -C /home/internship.interviewaxis.com
rm -rf /home/internship.interviewaxis.com/apps/web/src/app/[code]

docker compose -f docker-compose.prod.yml build web
docker compose -f docker-compose.prod.yml up -d web
docker compose -f docker-compose.prod.yml ps
