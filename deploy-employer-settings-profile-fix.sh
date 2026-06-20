set -e
cd /home/internship.interviewaxis.com
mkdir -p /root/internship-backups
backup="/root/internship-backups/employer-settings-profile-fix-$(date +%Y%m%d-%H%M%S).tar"
tar -cf "$backup" apps/api/src/modules/users/users.service.ts
tar -xf /root/employer-settings-profile-fix.tar -C /home/internship.interviewaxis.com
docker compose -f docker-compose.prod.yml up -d --build api
docker compose -f docker-compose.prod.yml ps api
echo "BACKUP:$backup"
