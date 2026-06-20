set -e
cd /home/internship.interviewaxis.com
mkdir -p /root/internship-backups
backup="/root/internship-backups/users-controller-profile-route-fix-$(date +%Y%m%d-%H%M%S).tar"
tar -cf "$backup" \
  apps/api/src/modules/users/users.controller.ts \
  apps/api/src/modules/users/users.service.ts
tar -xf /root/users-controller-profile-route-fix.tar -C /home/internship.interviewaxis.com
docker compose -f docker-compose.prod.yml up -d --build api
docker compose -f docker-compose.prod.yml ps api
echo "BACKUP:$backup"
