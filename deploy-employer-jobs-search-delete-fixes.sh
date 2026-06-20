set -e
cd /home/internship.interviewaxis.com
mkdir -p /root/internship-backups
backup="/root/internship-backups/employer-jobs-search-delete-fixes-$(date +%Y%m%d-%H%M%S).tar"
tar -cf "$backup" \
  apps/api/src/modules/users/users.service.ts \
  apps/api/src/modules/opportunities/opportunities.service.ts \
  apps/api/src/modules/opportunities/opportunities.controller.ts \
  apps/api/src/modules/admin/admin.service.ts \
  apps/api/src/modules/companies/companies.service.ts \
  apps/web/src/hooks/use-opportunities.ts \
  apps/web/src/app/\(dashboard\)/employer/jobs/page.tsx \
  apps/web/src/app/\(dashboard\)/employer/search/page.tsx
tar -xf /root/employer-jobs-search-delete-fixes.tar -C /home/internship.interviewaxis.com
docker compose -f docker-compose.prod.yml up -d --build api web
docker compose -f docker-compose.prod.yml ps api web
echo "BACKUP:$backup"
