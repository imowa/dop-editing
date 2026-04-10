# Migration Walkthrough - Ubuntu Server

I've modified your local `docker-compose.yml` to remove the old CasaOS traces and safely point to a standalone `./data` folder. Since you are starting with a fresh database, you don't have to worry about transferring the old SQLite files or photos!

Here is your end-to-end command guide to copy the files directly from your Windows machine and spin up the server.

> [!IMPORTANT]
> Change the `<UBUNTU_IP>` beneath to your exact Ubuntu server IPv4 address, and switch `<UBUNTU_USER>` to your username on the Ubuntu Server (e.g. `root` or `john`).

### 1. Prepare Ubuntu Host (Run these on your **Ubuntu Server**)
SSH into your Ubuntu server and prepare the environment:
```bash
# Update packages
sudo apt update && sudo apt upgrade -y

# Install Docker engine and Docker Compose
sudo apt install docker.io docker-compose -y

# Make sure Docker starts on boot
sudo systemctl enable docker
sudo systemctl start docker

# Add your user to the docker group (avoids typing sudo all the time)
sudo usermod -aG docker $USER

# Apply the group change without logging out (or just log out and log back in)
newgrp docker

# Create the folder for your project
mkdir -p ~/projects/dop-editing

# Configure Firewall to allow the app ports
sudo ufw allow ssh
sudo ufw allow 8080/tcp
sudo ufw allow 3000/tcp
sudo ufw enable
```

### 2. Copy Code to Ubuntu (Run this on your **Windows PC**)
Open your PowerShell on Windows (where your files currently reside) and push the folder to your Ubuntu server using `scp`:
```powershell
# Navigate to the parent directory
cd c:\Users\lenov\Downloads

# Copy the entire dop-editing folder recursively to your server
scp -r dop-editing <UBUNTU_USER>@<UBUNTU_IP>:~/projects/
```

### 3. Deploy the App (Run this on your **Ubuntu Server**)
Switch back to your Ubuntu SSH connection to customize your ENV variables and launch the app:

```bash
cd ~/projects/dop-editing

# Edit docker-compose.yml to insert your static IP
nano docker-compose.yml
```
> [!CAUTION] 
> While inside the `nano` editor, look for the text `CORS_ORIGIN=http://YOUR_UBUNTU_IP:8080`. Replace `YOUR_UBUNTU_IP` with your actual local IP address (e.g., `192.168.1.100`). Save by hitting `Ctrl+O`, `Enter`, and exit with `Ctrl+X`. 
*(You can also set your new `ADMIN_PASSWORD` in the same lines if desired).*

### 4. Build and Launch
Once you've saved the config, type the magic command:
```bash
docker-compose up -d --build
```
This will compile the frontend and backend, pull the necessary underlying containers, and map the `./data` volume. Because you mapped it nicely, a shiny new empty database will automatically initialize.

### 5. Verification
Wait a few minutes for the build to finish, then go to any web browser on your Wi-Fi network and type:
`http://<UBUNTU_IP>:8080`

You should see your interface load perfectly!
To log in as an administrator:
`http://<UBUNTU_IP>:8080/admin/login` (Uses your `ADMIN_USERNAME` and `ADMIN_PASSWORD` values from the docker compose).
