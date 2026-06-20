set -e
cd /home/internship.interviewaxis.com
mkdir -p /root/internship-backups
backup="/root/internship-backups/dashboard-data-fix-$(date +%Y%m%d-%H%M%S).tar"
tar -cf "$backup" apps/web/src
tar -xf /root/dashboard-data-fix.tar -C /home/internship.interviewaxis.com
docker compose -f docker-compose.prod.yml up -d --build web
docker compose -f docker-compose.prod.yml ps web
echo "BACKUP:$backup"
