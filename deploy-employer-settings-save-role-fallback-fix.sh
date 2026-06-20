set -e
cd /home/internship.interviewaxis.com
mkdir -p /root/internship-backups
backup="/root/internship-backups/employer-settings-save-role-fallback-fix-$(date +%Y%m%d-%H%M%S).tar"
tar -cf "$backup" \
  apps/api/src/modules/users/users.service.ts \
  apps/web/src/app/\(dashboard\)/employer/settings/page.tsx
tar -xf /root/employer-settings-save-role-fallback-fix.tar -C /home/internship.interviewaxis.com
docker compose -f docker-compose.prod.yml up -d --build api web
docker compose -f docker-compose.prod.yml ps api web
echo "BACKUP:$backup"
