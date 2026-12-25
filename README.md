# CubeArena v2

Node.js 20+ recommended. Run `npm install` then `npm start`; open http://localhost:3000 .

## Online
Deploy this repository as a Node web service (e.g. Render). Build command: `npm install`. Start command: `npm start`. The server uses the host's PORT environment variable. Share the HTTPS URL and room code with friends. Rooms are in memory and reset on restart. Use one server instance for this prototype.

## QiYi Bluetooth (experimental)
Use Chrome on a Bluetooth-capable computer, at localhost or HTTPS. Click Connect QiYi and select the timer. The adapter is based on the protocol used by csTimer, but has not been tested with physical hardware. Some devices may need a MAC address; browser support for advertisements varies. If connection fails, check the timer's advertised name and browser support. Disconnect before using keyboard timing. No automatic reconnect.

## Attribution
QiYi protocol reference: csTimer, https://github.com/cs0x7f/cstimer (GPLv3). See https://github.com/cs0x7f/cstimer/blob/master/src/js/hardware/qiyitimer.js . The Bluetooth adapter is adapted from this protocol implementation. This project is distributed under GPLv3; see LICENSE.
