# JUNKPLAY — Don't throw it away. Play it.
Free, open-source browser arcade for spare electronics. Prototype v0.1. No accounts, backend or paid API.

## Start on Windows / macOS / Linux
Install Node.js 22, extract this archive, open a terminal in its folder:

```sh
npm install
npm run dev
```
Open the localhost URL printed by Vite. Play Sky Hopper, Junk Racer or Circuit Pong using keyboard/touch without a board. Use Chrome or Edge desktop for hardware. Run `npm test` and `npm run build` to check the project.

## Firmware assets (required for one-click flashing)
The archive contains firmware source, not compiled binaries. The simplest workflow without a local Arduino toolchain:
1. Create a GitHub repository, upload all files including `.github/workflows/firmware.yml`.
2. In Actions, open **Build firmware**, run it if needed, and download the `junkplay-firmware` artifact after a successful run.
3. Extract `uno.hex` and `esp32.bin` into `public/firmware/` and commit them to the repository. Alternatively select the matching local file in Hardware Lab.
4. Import the repository into Vercel (Vite framework, build `npm run build`, output `dist`). No environment variables are needed. The site becomes publicly accessible when you deploy it.

For local builds install Arduino CLI, then execute the following in Bash (Windows: Git Bash or WSL with Arduino CLI available):
```sh
arduino-cli core update-index --additional-urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core install arduino:avr@1.8.6
arduino-cli core install esp32:esp32@3.2.1 --additional-urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
bash scripts/build-firmware.sh
```
Alternatively open firmware/JunkPlay/JunkPlay.ino in Arduino IDE and upload it manually, then use Connect serial. For ESP32 select ESP32 Dev Module, classic ESP32 with 4 MB flash and default partition scheme. For Uno select Arduino Uno, ATmega328P with Optiboot. Other ESP32 variants and Nano are not supported by this release.

## Play with hardware
1. Choose a board and sensors, assign pins. Disconnect USB while wiring. Follow the wiring table and voltage limits. ESP32 HC-SR04 ECHO requires a divider (1k from ECHO to GPIO, 2k from GPIO to ground). Use a common ground. Confirm the module pin labels and voltage rating. Push button connects pin to ground. Potentiometer outer terminals connect to supply and ground, wiper to analog input. Power ESP32 analog modules at 3.3 V if supported or level-shift their outputs. Never feed 5 V into an ESP32 GPIO. Avoid attaching other peripherals to configured pins.
2. Attach a USB data cable, close Arduino IDE serial monitor. Flash firmware (overwrites prior sketch; ESP32 merged image also writes bootloader/partition sectors). Back up existing data/programs first. If ESP32 connection fails try holding BOOT during connection. Uno requires standard 115200 baud Optiboot.
3. Connect serial. The app sends configuration and waits for OK. Change pins with Apply pin configuration after reconnecting wiring safely; no reflash required. The configuration is stored in the browser and resent on connect, not stored in board EEPROM.
4. Look at readings; set min/max for each sensor, choose input in the game and start. Sensor mapping is continuous; push button produces two positions. Sky Hopper maps low to bottom/high to top, Racer maps low to left/high to right, Pong maps low to top/high to bottom. Distance is in cm, other analog readings 0–1023, button 0/1. Missing serial data pauses hardware gameplay. Keyboard controls are space, left/right, up/down respectively. Touch uses tap or drag.
5. Export JSON to share your pin configuration. Best scores are stored locally.

## Architecture
Vite + native JavaScript + Canvas, Web Serial API, esptool-js for ESP32, experimental STK500v1/Optiboot implementation for Uno, Arduino C++ common firmware. Serial 115200 8N1, newline-delimited ASCII: `CFG ultra,18,19;light,34`, `OK`, `DATA ultra=20;light=512`. No sensor data is sent to a server.

## Validation and limitations
Seven Node unit tests cover pin validation, protocol formatting, normalization and Intel HEX parsing. JavaScript syntax checked. Browser production build, firmware compilation and actual flashing have not been verified in the authoring environment. Test with real hardware before public release. The Uno flasher is experimental; use Arduino IDE as fallback. Keyboard games and UI need browser smoke testing. The firmware has five basic drivers, one instance each. No Chaos mode, automatic board detection, multiplayer, MPU6050 or community database yet. The wiring guide is a dynamic table, not a graphical circuit simulator.

## Roadmap
- Verify flashing and serial stability on ESP32 and Uno.
- Add visual wiring diagrams, sensor plots and auto-calibration.
- Add Chaos mode and multi-sensor cooperative games.
- Add additional board profiles and sensor drivers, community games and shared configurations.

## References
- https://developer.mozilla.org/en-US/docs/Web/API/Web_Serial_API
- https://github.com/espressif/esptool-js
- https://docs.arduino.cc/arduino-cli/commands-reference/arduino-cli_compile

MIT license for JunkPlay source; dependencies retain their respective licenses.
