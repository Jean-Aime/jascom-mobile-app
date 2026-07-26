@echo off
echo Adding Expo firewall rules...
netsh advfirewall firewall delete rule name="Expo Metro Bundler" >nul 2>&1
netsh advfirewall firewall delete rule name="Expo DevTools" >nul 2>&1
netsh advfirewall firewall add rule name="Expo Metro Bundler" dir=in action=allow protocol=TCP localport=8081
netsh advfirewall firewall add rule name="Expo DevTools" dir=in action=allow protocol=TCP localport=19000-19002
echo Done. Expo ports 8081 and 19000-19002 are now open.
pause
