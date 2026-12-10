# Hardware

- The `/hardware` page (`SIDEBAR_ROUTE.HARDWARE`, Cpu icon in the right sidebar) is a scratchpad for USB hardware experiments. It shows an Arduino photoresistor (A0) and a thermistor (A1), each with a live value and a 200-sample (20 s) chart with gridlines.
- It reads the board straight from the browser with the Web Serial API (`hooks/useArduinoSerial.ts`), so there is no backend. Chrome or Edge only, on localhost or HTTPS; the Connect button must be clicked each visit because the browser asks which port to use.
- The sketch (`projects/arduino/light-and-temperature`, flashed as in [arduino.md](../../../../../../arduino/arduino.md)) prints one line per reading, `A0,A1`, at 9600 baud. The hook parses comma-separated integers per line, so more channels only need another component reading the next index.
- Photoresistor wiring: 5V → photoresistor → A0, and A0 → 10kΩ → GND. Higher means more light.
- Thermistor wiring: 5V → 100kΩ NTC thermistor → A1, and A1 → 10kΩ → GND. `thermistor.component.tsx` converts the reading with the Beta equation (B=3950, 100kΩ at 25°C); change `BETA` and the nominal constants for a different part. A 10kΩ series resistor leaves a 100kΩ thermistor at ADC ~87 near room temperature, so resolution is coarse; a 100kΩ series resistor centres the reading near 512.
- Only one program can hold the serial port: close the Arduino IDE Serial Monitor, and disconnect the page (or close its tab) before flashing from `arduino-cli`.
