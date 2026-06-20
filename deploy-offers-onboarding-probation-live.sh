set -e
cd /home/internship.interviewaxis.com
mkdir -p /root/internship-backups
backup="/root/internship-backups/offers-onboarding-probation-live-$(date +%Y%m%d-%H%M%S).tar"
mapfile -t archive_files < <(tar -tf /root/offers-onboarding-probation-live.tar)
existing_files=()
for file in "${archive_files[@]}"; do
  if [ -f "$file" ]; then
    existing_files+=("$file")
  fi
done
if [ ${#existing_files[@]} -gt 0 ]; then
  tar -cf "$backup" "${existing_files[@]}"
  echo "$backup"
else
  echo "No existing files to back up"
fi
tar -xf /root/offers-onboarding-probation-live.tar -C /home/internship.interviewaxis.com
docker compose -f docker-compose.prod.yml up -d --build api web
docker compose -f docker-compose.prod.yml ps api web
curl -s -o /dev/null -w 'api_health=%{http_code}\n' http://127.0.0.1:4050/api/v1/health
curl -s -o /dev/null -w 'onboarding_api=%{http_code}\n' http://127.0.0.1:4050/api/v1/offers/onboarding/list
curl -s -o /dev/null -w 'probation_api=%{http_code}\n' http://127.0.0.1:4050/api/v1/offers/probation
curl -s -o /dev/null -w 'onboarding_page=%{http_code}\n' http://127.0.0.1:3050/employer/offers/onboarding
curl -s -o /dev/null -w 'probation_page=%{http_code}\n' http://127.0.0.1:3050/employer/offers/probation
