set -e
cd /home/internship.interviewaxis.com
mkdir -p /root/internship-backups
backup="/root/internship-backups/fetch-resilience-hotfix-$(date +%Y%m%d-%H%M%S).tar"
tar -cf "$backup" apps/web/src/lib/api.ts apps/web/src/components/providers.tsx
tar -xf /tmp/fetch-resilience-hotfix.tar -C /home/internship.interviewaxis.com
docker compose -f docker-compose.prod.yml up -d --build web
docker compose -f docker-compose.prod.yml ps web
echo "BACKUP:$backup"
