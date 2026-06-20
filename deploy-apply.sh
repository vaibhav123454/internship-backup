set -e
cd /home/internship.interviewaxis.com
mkdir -p /root/internship-backups
backup="/root/internship-backups/internship-predeploy-$(date +%Y%m%d-%H%M%S).tar"
mapfile -t archive_files < <(tar -tf /tmp/internship-deploy.tar)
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
tar -xf /tmp/internship-deploy.tar -C /home/internship.interviewaxis.com