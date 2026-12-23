# Electrical

## Table of Contents

- [Electrical Lingo](#electrical-lingo)
- [Electrical Components](#electrical-components)
  - [Output Components](#output-components)
  - [Resistors](#resistors)
    - [Resistor Color Guide](#resistor-color-guide)
    - [Common Resistor Values](#common-resistor-values)
- [Device Input and Output Ratings](#device-input-and-output-ratings)
- [Arduino](#arduino)
  - [Install](#install)
  - [Buzzer Wiring](#buzzer-wiring)
  - [Compile and Upload](#compile-and-upload)
  - [Troubleshooting](#troubleshooting)
  - [Uno Pins](#uno-pins)

## Electrical Lingo

| Term | Description |
| --- | --- |
| Current (A) | Device: the most it draws. Charger: the most it can supply. The device pulls only what it needs. |
| Plain DC adapters | Match voltage and polarity, and use equal or higher amps. Unregulated adapters output well above their label voltage at light load, so prefer regulated ones. |
| Polarity | Which of the barrel jack's center pin and sleeve is positive; a ⊖-C-⊕ symbol marks center-positive. |
| Regulated adapters | Have circuitry (usually a switch-mode supply) that holds the output at the label voltage whatever the load, with little ripple. Most modern, light adapters are regulated. |
| Unregulated adapters | Little more than a transformer, rectifier and capacitor, so the output voltage rises as the load drops: the label voltage is reached only at full rated load, and light loads can see far more. Often heavy transformer bricks. |
| USB chargers | USB PD and Quick Charge negotiate the voltage (5/9/15/20 V) with the device, so any compatible charger works and the device sets the level. Plain USB stays at 5 V. |
| Voltage (V) | The level the device is designed to run at. |
| Wall input | The label's `100-240V ~50/60Hz` means the device accepts any mains voltage in the range, so a plug adapter is enough. A single-voltage device (e.g. 120 V only) needs a voltage converter abroad, not just a plug adapter; see [power-connectors.md](./power-connectors.md). |
| Watts (W) | V × A; total power. Match volts first, then check the charger's watts cover the device's. |

## Electrical Components

| Component | Image | Internals | How to drive | Use | Hobby module |
| --- | --- | --- | --- | --- | --- |
| Breadboard |  | Plastic board with spring-clip sockets; rows of 5 holes are joined, and the long side rails are joined end to end | Push component legs and jumper wires into the holes; no soldering, no polarity | Prototypes circuits without soldering | White block with a grid of holes and red/blue rail lines |
| Ceramic Capacitor |  | Two plates separated by a ceramic dielectric | Across a supply or signal; no polarity | Decoupling and noise filtering; `104` is 100 nF, `22` is 22 pF | Small yellow-brown disc or block with two legs |
| Diode (1N4007) |  | PN junction that conducts one way | Anode to the positive side, the banded cathode end toward the load or ground | Rectifies AC and blocks reverse current, e.g. a flyback diode across a coil | Black cylinder with a silver band at the cathode end |
| Electrolytic Capacitor |  | Foil plates with an electrolyte; much larger capacitance, but polarized | Longer leg to positive, striped side to ground; stay under the voltage rating (e.g. 50 V) | Smooths power rails and stores charge | Blue or black can with a stripe marking the negative leg |
| Jumper Wire | ![Jumper Wire](https://commons.wikimedia.org/wiki/Special:FilePath/A_few_Jumper_Wires.jpg?width=150) | Insulated conductor with connector ends | Connects two points; no polarity, wire color is only a convention | Wires a breadboard to Arduino pins and parts | Dupont ends: male-male, male-female or female-female |
| NPN Transistor (PN2222) |  | Three-layer semiconductor; a small base current switches a larger collector-emitter current | Pin through a resistor (about 1 kΩ) to the base, emitter to GND, load between the supply and collector | Switches loads the pin cannot power directly, e.g. a motor, relay or buzzer | Black half-cylinder with a flat face and three legs (E, B, C) |
| Optocoupler (4N35) |  | LED and phototransistor in one chip, so the two sides share no electrical connection | Drive the input LED through a resistor; the output side switches like a transistor | Isolates a microcontroller from a higher-voltage or noisy circuit | Black 6-pin DIP chip with a notch or dot marking pin 1 |
| Photoresistor (LDR) | ![Photoresistor](https://commons.wikimedia.org/wiki/Special:FilePath/25mm_light-dependent_resistor_%28LDR%29_%281%29.jpg?width=150) | Light-sensitive resistive element; resistance falls as light increases | In a voltage divider with a fixed resistor (e.g. 10 kΩ) and read with `analogRead`; no polarity | Light sensing, e.g. automatic night lights | Small disc with a wavy track under a clear window |
| Pin Header |  | Row of metal pins in a plastic strip | Solder it to a board, or plug it into a breadboard or female wires; the strip snaps to length | Gives a board pins to plug into | Black strip of 40 pins (male) or sockets (female) |
| Potentiometer |  | Resistive track with a sliding wiper contact | Outer legs to 5 V and GND, middle leg to an analog pin and read with `analogRead` | Variable knob input, e.g. volume or brightness | Small blue block with a trim screw, or a knob on a shaft |
| Power Supply Module |  | Voltage regulator board that turns a barrel jack or USB input into 5 V and 3.3 V rails | Plug it into the breadboard rails and set each rail's jumper to 5 V or 3.3 V | Powers a breadboard separately from the Arduino | Small board that fits the end of a breadboard, with a barrel jack and power switch |
| Push Button |  | Momentary switch; the contacts connect while it is pressed | Wire one leg to a pin and the other to GND, with `INPUT_PULLUP`, so it reads LOW when pressed; no polarity | Manual input | Small square with four legs and a round cap |
| Resistor | ![Resistor](https://commons.wikimedia.org/wiki/Special:FilePath/Resistor.jpg?width=150) | Resistive element | In series with the load; no polarity | Limits current, e.g. for an LED | Small cylinder with color bands |
| Shift Register (74HC595) |  | 8-bit serial-in, parallel-out register chip | Send bits with `shiftOut` on three pins (data, clock, latch); outputs Q0-Q7 hold the byte | Turns 3 pins into 8 outputs, e.g. for LEDs or a display | Black 16-pin DIP chip with a notch marking pin 1 |
| Thermistor (NTC) | ![Thermistor](https://commons.wikimedia.org/wiki/Special:FilePath/NTC_bead.jpg?width=150) | Temperature-sensitive resistive element; resistance falls as temperature rises | In a voltage divider with a fixed resistor (match its 25 °C value, e.g. 10 kΩ) and read with `analogRead`; no polarity | Temperature sensing | Small black or dark epoxy bead on two legs |

### Output Components

| Component | Image | Internals | How to drive | Use | Hobby module |
| --- | --- | --- | --- | --- | --- |
| Active Buzzer |  | Transducer plus built-in oscillator | Apply DC voltage (`digitalWrite` HIGH); it makes one fixed-pitch tone | Simple on/off beeps, no pitch control | Black cylinder with a sealed bottom |
| LED |  | Diode that emits light when forward-biased | Anode (longer leg) toward the pin, cathode to GND, always with a series resistor (about 220 Ω at 5 V) | Indicator light | Clear or colored dome with a flat edge on the cathode side |
| Passive Buzzer |  | Transducer only, no oscillator | Needs a square wave (`tone(pin, frequency)`); the frequency sets the pitch | Variable pitch, so it can play melodies | Black cylinder with an exposed green circuit board |
| RGB LED |  | Red, green and blue LEDs in one package, usually with a shared cathode | Common leg to GND, each color leg through its own resistor to a PWM pin; `analogWrite` mixes colors | Mixes any color | Clear dome with four legs; the longest is the common leg |

### Resistors

#### Resistor Color Guide

| Color | Digit | Multiplier | Tolerance |
| --- | --- | --- | --- |
| ⚫ Black | 0 | ×1 |  |
| 🟤 Brown | 1 | ×10 | ±1% |
| 🔴 Red | 2 | ×100 | ±2% |
| 🟠 Orange | 3 | ×1k |  |
| 🟡 Yellow | 4 | ×10k |  |
| 🟢 Green | 5 | ×100k | ±0.5% |
| 🔵 Blue | 6 | ×1M | ±0.25% |
| 🟣 Violet | 7 | ×10M | ±0.1% |
| 🩶 Grey | 8 | ×100M | ±0.05% |
| ⚪ White | 9 | ×1G |  |
| 🟨 Gold |  | ×0.1 | ±5% |
| 🔘 Silver |  | ×0.01 | ±10% |

- 4-band: digit, digit, multiplier, tolerance. 5-band: digit, digit, digit, multiplier, tolerance.
- The tolerance band (gold or silver) sits slightly apart from the others; read from the opposite end.

#### Common Resistor Values

| Value | Visual | Bands (4-band) |
| --- | --- | --- |
| 100 Ω | 🟤⚫🟤 | Brown, Black, Brown |
| 220 Ω | 🔴🔴🟤 | Red, Red, Brown |
| 330 Ω | 🟠🟠🟤 | Orange, Orange, Brown |
| 470 Ω | 🟡🟣🟤 | Yellow, Violet, Brown |
| 1 kΩ | 🟤⚫🔴 | Brown, Black, Red |
| 2.2 kΩ | 🔴🔴🔴 | Red, Red, Red |
| 4.7 kΩ | 🟡🟣🔴 | Yellow, Violet, Red |
| 10 kΩ | 🟤⚫🟠 | Brown, Black, Orange |
| 47 kΩ | 🟡🟣🟠 | Yellow, Violet, Orange |
| 100 kΩ | 🟤⚫🟡 | Brown, Black, Yellow |
| 1 MΩ | 🟤⚫🟢 | Brown, Black, Green |

- Add a gold band after these for ±5%.

## Device Input and Output Ratings

A device's label states what it needs (input); a charger or adapter's label states what it supplies (output). Voltage must match; current only has to be enough.

| Rating | If too low | If too high |
| --- | --- | --- |
| Current (A) | Charger amps below the device's: slow charging, overheating or shutoffs under load. | Safe: the device draws only what it needs. |
| Polarity | Not applicable: polarity is either matched or reversed. Reversed: the device may not work or can be damaged. | Not applicable: see If too low. |
| Voltage (V) | Slightly low (about 5%): usually works. Lower: may not start, reboots or won't charge. | Slightly high (about 5%): usually works. Higher: risks overheating or permanent damage. |
| Watts (W) | Charger watts below the device's: slow charging or charging only while idle. | Safe: the device draws only what it needs. |

## Arduino

Setup for Arduino Uno sketches using `arduino-cli` on macOS.

### Install

```sh
brew install arduino-cli
arduino-cli core update-index
arduino-cli core install arduino:avr
```

### Buzzer Wiring

| Buzzer pin | Arduino pin |
| --- | --- |
| − (shorter leg) | GND |
| + (longer leg, or marked) | D8 |

A passive buzzer needs no resistor. An active buzzer has a built-in oscillator and only plays one pitch, so it cannot play melodies.

### Compile and Upload

Compile and flash onto a connected Uno in one step, auto-detecting the port:

```sh
arduino-cli compile --upload --fqbn arduino:avr:uno -p /dev/cu.usbmodem* path/to/sketch
```

Or step by step:

```sh
arduino-cli board list
arduino-cli compile --fqbn arduino:avr:uno path/to/sketch
arduino-cli upload --fqbn arduino:avr:uno -p /dev/cu.usbmodemXXXX path/to/sketch
```

- Replace `/dev/cu.usbmodemXXXX` with the port from `ls /dev/cu.usb*`.
- `board list` can print `No boards found` for a working Uno; pass `--fqbn` and `-p` explicitly.
- A sketch that only runs in `setup()` plays once on power-up; press the board's reset button to run it again.
- Use `arduino:avr:nano` for a Nano.

### Troubleshooting

| Symptom | Fix |
| --- | --- |
| `A4` or `A5` redefinition errors | Prefix note constants (`N_A4`); `A0`–`A5` are analog pin macros. |
| `programmer is not responding` | Unplug anything on pins 0 and 1, replug USB directly into the Mac (not a hub), press reset, retry. |
| No port listed | Use a data USB cable; clones with a CH340 chip need its driver. |
| Nano upload fails | Select the old bootloader: `arduino:avr:nano:cpu=atmega328old`. |
| Silent buzzer | Check polarity and that the buzzer is passive. |

### Uno Pins

| Pin | Type | Notes |
| --- | --- | --- |
| 5V | Power out | Regulated 5 V |
| 3.3V | Power out | Regulated 3.3 V, about 50 mA |
| GND | Ground | Several on the board; all connected |
| VIN | Power in/out | Raw supply voltage from the barrel jack |
| IOREF | Reference | Reports the board's logic voltage (5 V) |
| RESET | Control | Pull LOW to restart the board |
| A0-A5 | Analog in | 10-bit `analogRead` (0-1023); also usable as D14-D19 |
| A4 / A5 | I2C | SDA / SCL |
| D0 / D1 | Digital, serial | RX / TX; shared with USB, avoid while uploading |
| D2 | Digital | Interrupt 0 |
| D3 | Digital, PWM | Interrupt 1 |
| D4 | Digital |  |
| D5 | Digital, PWM |  |
| D6 | Digital, PWM |  |
| D7 | Digital |  |
| D8 | Digital |  |
| D9 | Digital, PWM |  |
| D10 | Digital, PWM | SPI SS |
| D11 | Digital, PWM | SPI MOSI |
| D12 | Digital | SPI MISO |
| D13 | Digital | SPI SCK; drives the on-board LED |

- Digital pins are 5 V logic; keep each pin to about 20 mA (40 mA absolute max), so use a resistor with LEDs.
- PWM pins are marked `~` on the board and output `analogWrite` values 0-255.
