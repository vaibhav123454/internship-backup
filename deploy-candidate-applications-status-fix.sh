set -e
cd /home/internship.interviewaxis.com
mkdir -p /root/internship-backups
backup="/root/internship-backups/candidate-applications-status-fix-$(date +%Y%m%d-%H%M%S).tar"
tar -cf "$backup" apps/api/src/modules/applications apps/web/src/hooks/use-applications.ts apps/web/src/app/\(dashboard\)/candidate/applications/page.tsx
tar -xf /root/candidate-applications-status-fix.tar -C /home/internship.interviewaxis.com
docker compose -f docker-compose.prod.yml up -d --build api web
docker compose -f docker-compose.prod.yml ps api web
echo "BACKUP:$backup"
