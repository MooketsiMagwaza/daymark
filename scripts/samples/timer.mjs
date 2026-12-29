// The Darkroom timer project: a circuit, a data sheet, the parts, the measurements, and the program.
import { foot, head, sheet, table } from './kit.mjs';

const num = text => ({ text, num: true });
const label = (x, y, text, size = 8, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" ${extra}>${text}</text>`;
const wire = (d, extra = '') => `<path d="${d}" fill="none" stroke="#17161b" stroke-width="1.1" ${extra}/>`;
const resistor = (x, y, name) => `${wire(`M${x} ${y}h8`)}<rect x="${x + 8}" y="${y - 4}" width="24" height="8" fill="#fff" stroke="#17161b" stroke-width="1.1"/>${wire(`M${x + 32} ${y}h8`)}${label(x + 20, y - 6, name, 6, 'text-anchor="middle"')}`;
const digit = (x, y, n) => { const on = { 0: 'abcdef', 5: 'acdfg', 3: 'abcdg', 1: 'bc' }[n]; const bar = { a: [4, 0, 24, 5], b: [27, 4, 5, 24], c: [27, 32, 5, 24], d: [4, 55, 24, 5], e: [0, 32, 5, 24], f: [0, 4, 5, 24], g: [4, 27, 24, 5] }; return `<g transform="translate(${x} ${y})">${Object.entries(bar).map(([key, [a, b, w, h]]) => `<rect x="${a}" y="${b}" width="${w}" height="${h}" rx="2" fill="${on.includes(key) ? '#c4312b' : '#ececef'}"/>`).join('')}</g>`; };

function circuit() {
  const segments = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'];
  const rows = segments.map((name, i) => { const y = 78 + i * 24; return `${label(224, y + 3, `D${i + 2}`, 8, 'text-anchor="end"')}${wire(`M230 ${y}H262`)}${resistor(262, y, `R${i + 1}`)}${wire(`M302 ${y}H420`)}${label(428, y + 3, name, 8)}`; }).join('');
  // Each transistor sits on its own line, so a wire only ever crosses another at a right angle.
  const drivers = [0, 1, 2, 3].map(i => { const x = 470 + i * 66; const y = 300 + i * 34; return `${label(224, y + 3, `D${i + 10}`, 8, 'text-anchor="end"')}${wire(`M230 ${y}H262`)}${resistor(262, y, `R${i + 9}`)}${wire(`M302 ${y}H${x}`)}${wire(`M${x} ${y - 11}V${y + 11}`, 'stroke-width="2"')}${wire(`M${x} ${y - 4}L${x + 14} ${y - 13}V260M${x} ${y + 4}L${x + 14} ${y + 13}V440`)}<path d="M${x + 14} ${y + 13}l-8-1 4-6z" fill="#17161b"/>${label(x + 19, y + 3, `Q${i + 1}`, 8, 'font-weight="700"')}${label(x + 18, 254, `DIG${i + 1}`, 6.5)}`; }).join('');
  return `<svg viewBox="0 0 760 470"><rect x="150" y="54" width="80" height="370" rx="4" fill="#f5f5f7" stroke="#17161b" stroke-width="1.4"/>${label(190, 46, 'U1', 10, 'text-anchor="middle" font-weight="700"')}${label(190, 438, 'Nano, ATmega328P', 8, 'text-anchor="middle"')}
    ${rows}<rect x="420" y="54" width="300" height="206" rx="6" fill="#fff" stroke="#17161b" stroke-width="1.4"/>${label(570, 46, 'DS1 · four digits, red, common cathode', 9, 'text-anchor="middle" font-weight="700"')}${[0, 1, 3, 0].map((n, i) => digit(462 + i * 62, 118, n)).join('')}<circle cx="625" cy="175" r="3" fill="#c4312b"/>
    ${drivers}${wire('M484 440H682')}${wire('M583 440v10')}${wire('M571 450h24M575 455h16M580 460h6')}${label(602, 458, 'GND', 8)}
    ${label(156, 81, 'A0', 8)}${label(156, 105, 'A1', 8)}${label(156, 153, 'A2', 8)}${label(156, 201, 'A3', 8)}${label(156, 249, '5V', 8)}${label(156, 297, 'GND', 8)}
    ${wire('M150 78H104')}${wire('M150 102H104')}<circle cx="86" cy="90" r="20" fill="#fff" stroke="#17161b" stroke-width="1.4"/>${wire('M86 90L98 78')}${label(86, 124, 'SW1 dial, 2-bit', 8, 'text-anchor="middle"')}${wire('M66 90H40v216')}
    ${wire('M150 150H110l-14-9M92 150H40')}<circle cx="110" cy="150" r="1.8"/><circle cx="92" cy="150" r="1.8"/>${label(100, 166, 'SW2 start', 8, 'text-anchor="middle"')}
    ${wire('M150 198H120')}<rect x="66" y="184" width="54" height="28" rx="4" fill="#fff" stroke="#17161b" stroke-width="1.4"/>${label(93, 201, 'K1 lamp', 8, 'text-anchor="middle"')}${wire('M66 198H40')}
    ${wire('M150 246H60')}${label(20, 243, '+5 V, 1 A', 8)}${wire('M150 294H40v20')}${wire('M28 314h24M32 319h16M37 324h6')}${wire('M126 246v18M126 276v18')}${wire('M116 264h20M116 270h20', 'stroke-width="2"')}${label(108, 284, 'C1 100 µF', 7, 'text-anchor="end"')}</svg>`;
}
function front() {
  const line = (x1, y1, x2, y2, text, tx, ty) => `<g stroke="#5b5965" stroke-width=".7" fill="none"><path d="M${x1} ${y1}L${x2} ${y2}"/></g><circle cx="${x1}" cy="${y1}" r="1.6" fill="#5b5965"/><circle cx="${x2}" cy="${y2}" r="1.6" fill="#5b5965"/>${label(tx, ty, text, 8, 'text-anchor="middle"')}`;
  return `<svg viewBox="0 0 560 230"><rect x="30" y="30" width="290" height="150" rx="16" fill="#f5f5f7" stroke="#17161b" stroke-width="1.6"/><rect x="58" y="58" width="152" height="64" rx="4" fill="#17161b"/><g transform="translate(68 62) scale(.92)">${[0, 1, 3, 0].map((n, i) => digit(i * 36, 0, n).replace(/#ececef/g, '#2f2d36').replace(/#c4312b/g, '#ff6b5e')).join('')}<circle cx="106" cy="57" r="2.6" fill="#ff6b5e"/></g><circle cx="266" cy="92" r="36" fill="#fff" stroke="#17161b" stroke-width="1.6"/><path d="M266 92L290 68" stroke="#17161b" stroke-width="3"/><circle cx="134" cy="152" r="10" fill="#c4312b"/><rect x="380" y="30" width="112" height="150" rx="10" fill="#f5f5f7" stroke="#17161b" stroke-width="1.6"/>${line(30, 204, 320, 204, '182 mm', 175, 219)}${line(380, 204, 492, 204, '70 mm', 436, 219)}${line(16, 30, 16, 180, '', 0, 0)}<text transform="translate(9 105) rotate(-90)" font-size="8" text-anchor="middle">96 mm</text>${line(58, 48, 210, 48, 'Window 76 × 25 mm', 134, 44)}${label(266, 142, 'Dial Ø 44 mm', 8, 'text-anchor="middle"')}${label(154, 155, 'Start', 8)}${label(436, 110, 'Side', 9, 'text-anchor="middle"')}</svg>`;
}

export const timer = [
  { path: 'timer/display-board.pdf', wide: true, html: () => `${sheet(`${head('Display board', 'Darkroom timer · schematic, revision B', 'Nico Vance', 'Checked against the board')}<figure style="width:232mm;margin:0 auto">${circuit()}</figure><p class="quiet" style="margin-top:4mm">R1 to R8 330 Ω. R9 to R12 4.7 kΩ. Q1 to Q4 2N3904. Only one digit is lit at a time, for 4 ms, so each is lit 62 times a second.</p>${foot('Display board', 1, 2)}`, 'wide')}
    ${sheet(`${head('Display board', 'Darkroom timer · pins and first test', 'Nico Vance', 'Revision B')}<div class="two"><div><h2 style="margin-top:0">Pins</h2>${table(['Nano', 'Goes to', 'Through'], [['D2 to D8', 'Segments a to g', 'R1 to R7'], ['D9', 'Decimal point', 'R8'], ['D10 to D13', 'Digits 1 to 4', 'R9 to R12, Q1 to Q4'], ['A0, A1', 'Dial', 'Pull-up inside the chip'], ['A2', 'Start button', 'Pull-up inside the chip'], ['A3', 'Lamp relay module', ''], ['5V, GND', 'Supply', 'C1 beside the chip']])}</div>
    <div><h2 style="margin-top:0">Test, before it goes in the case</h2><ul><li>Measure between 5V and GND without power. It must not be a short.</li><li>Power it from USB. The current stays under 80 mA.</li><li>Light one digit at a time. All seven segments, the same brightness.</li><li>Digit 3 was dim: R3 was 3.3 kΩ and not 330 Ω. Read the rings, then measure.</li></ul><h2>Current</h2><p>A red segment drops about 1.9 V. (5.0 − 1.9 − 0.2) V ÷ 330 Ω ≈ 8.8 mA for each segment. With all eight on, one transistor carries about 70 mA. It may carry 200 mA.</p></div></div>
    <p class="box peach" style="margin-top:8mm"><b>Mains stays out of this board.</b> The lamp is switched by a closed relay module with its own fuse and cover. The board only gives it a 5 V signal.</p>${foot('Display board', 2, 2)}`, 'wide')}` },

  { path: 'timer/timer-datasheet.pdf', html: () => `${sheet(`${head('Data sheet', 'Darkroom timer DT-1', 'Revision 0.3', 'Rebuilt in the original case')}<h1>Counts down in the dark</h1><p class="lead" style="margin-top:4mm">Turns an enlarger lamp on for an exact time. Red digits that do not fog paper, and a dial that can be set without looking.</p><figure style="margin-top:8mm">${front()}</figure>
    <h2>In short</h2>${table(['', 'Value', 'Note'], [['Time', '0.5 to 99.5 s', 'Steps of 0.5 s'], ['Display', '4 digits, 14 mm, 630 nm red', 'Dims to a tenth'], ['Drift', 'About 1 s an hour', 'Measured. See drift-log.csv'], ['Supply', '5 V DC, 1 A', 'USB'], ['Used by the board', '65 mA typical, 80 mA most', 'Lamp not counted'], ['Lamp output', 'Relay module, 250 V, 5 A', 'Closed, with a fuse'], ['Size', '182 × 96 × 70 mm', 'Without the dial'], ['Weight', '410 g', '']])}${foot('Timer data sheet', 1, 2)}`)}
    ${sheet(`${head('Data sheet', 'Darkroom timer DT-1', 'Revision 0.3', 'Limits and use')}<h2 style="margin-top:0">Limits</h2>${table(['', num('Least'), num('Normal'), num('Most'), 'Unit'], [['Supply', num('4.7'), num('5.0'), num('5.3'), 'V'], ['Room temperature', num('5'), num('20'), num('40'), '°C'], ['Humidity, without dew', num(''), num('50'), num('85'), '%'], ['Lamp', num(''), num('75'), num('150'), 'W'], ['Between start and light', num(''), num('9'), num('14'), 'ms']])}
    <h2>What it does</h2>${table(['You', 'It'], [['Turn the dial', 'Changes the time by 0.5 s a click, by 5 s when turned fast'], ['Press Start', 'Lamp on, counts down, lamp off, goes back to the time you set'], ['Press Start while it counts', 'Lamp off. The rest of the time stays on the display'], ['Hold Start for 2 s', 'Lamp stays on, to focus. Press again to end it'], ['Do nothing for 10 minutes', 'Turns the display off']])}
    <h2>Drift</h2><svg viewBox="0 0 520 150">${[0, 2, 4, 6, 8].map(v => `<path d="M40 ${120 - v * 12}H500" stroke="#e4e4e9"/>${label(32, 123 - v * 12, v, 8, 'text-anchor="end"')}`).join('')}<path d="M40 120${[1.0, 1.9, 3.1, 4.0, 5.1, 6.0, 7.2, 8.1].map((v, i) => `L${40 + (i + 1) * 57} ${120 - v * 12}`).join('')}" fill="none" stroke="#6a4fc4" stroke-width="2.4"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(h => label(40 + h * 57, 134, h, 8, 'text-anchor="middle"')).join('')}${label(270, 148, 'Hours. The other axis is seconds behind the phone', 8, 'text-anchor="middle"')}</svg><p style="margin-top:3mm">The clock on the Nano is a ceramic one. For a print of 20 seconds the error is 6 milliseconds, less than the lamp takes to go out.</p>
    <h2>Care</h2><ul><li>Wipe it with a dry cloth. Fixer eats the contacts.</li><li>Pull the plug before opening the case.</li></ul>${foot('Timer data sheet', 2, 2)}`)}` },

  { path: 'timer/parts-list.csv', text: () => ['Ref,Part,Value,Count,Price each,Have', 'U1,Microcontroller board,"Nano, ATmega328P",1,6.40,yes', 'DS1,Display,"4 digits, red, common cathode",1,2.10,yes', 'R1-R8,Resistor,330 ohm 1/4 W,8,0.02,6', 'R9-R12,Resistor,4.7k 1/4 W,4,0.02,yes', 'Q1-Q4,Transistor,2N3904,4,0.06,yes', 'C1,Capacitor,100 uF 16 V,1,0.12,yes', 'SW1,Dial,"Rotary encoder, 24 steps",1,1.80,yes', 'SW2,Button,"Panel, 16 mm",1,1.20,yes', 'K1,Relay module,"5 V, closed, with fuse",1,7.90,yes', 'J1,Socket,USB-C power,1,0.95,yes', 'PCB1,Board,Hole board 50 x 70 mm,1,0.60,yes'].join('\n') + '\n' },
  { path: 'timer/drift-log.csv', text: () => ['Hour,Phone,Timer,Behind (s),Room (C)', ...[[0, 0], [1, 1.0], [2, 1.9], [3, 3.1], [4, 4.0], [5, 5.1], [6, 6.0], [7, 7.2], [8, 8.1]].map(([hour, behind]) => { const clock = (hour * 3600 - behind); const two = value => String(Math.floor(value)).padStart(2, '0'); return `${hour},${two(hour)}:00:00.0,${two(clock / 3600)}:${two(clock % 3600 / 60)}:${(clock % 60).toFixed(1).padStart(4, '0')},${behind.toFixed(1)},${[21, 21, 20, 20, 19, 19, 18, 18, 18][hour]}`; })].join('\n') + '\n' },
  { path: 'timer/case-measurements.txt', text: () => `Original case, measured with calipers. All in mm.

Outside            182 x 96 x 70
Wall               2.4
Inside, usable     176 x 90 x 61
Window             76 x 25, starts 18 from the left, 18 from the top
Dial hole          7.2, centre 148 from the left, 39 from the top
Start button hole  16.0, centre 65 from the left, 76 from the top
Screw posts        4, M3, 6 deep

The board is 70 x 50. It fits with 4 mm of air on the side of the posts.
The relay module goes on the other wall, as far from the board as possible.
The original screws are in the small tin.
` },
  { path: 'timer/firmware/timer.ino', text: () => `// Darkroom timer. Four digits, a dial, a start button, and a relay module for the lamp.
const byte segmentPins[8] = {2, 3, 4, 5, 6, 7, 8, 9};   // a b c d e f g dp
const byte digitPins[4] = {10, 11, 12, 13};
const byte dialA = A0, dialB = A1, startButton = A2, lamp = A3;

// One bit for each segment, a is the lowest.
const byte shapes[10] = {0x3F, 0x06, 0x5B, 0x4F, 0x66, 0x6D, 0x7D, 0x07, 0x7F, 0x6F};

const unsigned int stepMs = 500;
const unsigned long longestMs = 99500;

unsigned long setMs = 13000;
unsigned long startedAt = 0;
unsigned long leftMs = 13000;
bool running = false;
byte lastDial = HIGH;
bool wasPressed = false;
unsigned long pressedAt = 0;

void setup() {
  for (byte pin : segmentPins) pinMode(pin, OUTPUT);
  for (byte pin : digitPins) pinMode(pin, OUTPUT);
  pinMode(dialA, INPUT_PULLUP);
  pinMode(dialB, INPUT_PULLUP);
  pinMode(startButton, INPUT_PULLUP);
  digitalWrite(lamp, LOW);      // off before it becomes an output, so the lamp never blinks
  pinMode(lamp, OUTPUT);
}

void readDial() {
  byte now = digitalRead(dialA);
  if (lastDial == HIGH && now == LOW && !running) {
    bool up = digitalRead(dialB) == HIGH;
    if (up && setMs < longestMs) setMs += stepMs;
    if (!up && setMs > stepMs) setMs -= stepMs;
    leftMs = setMs;
  }
  lastDial = now;
}

void readStart() {
  bool pressed = digitalRead(startButton) == LOW;
  if (pressed != wasPressed && millis() - pressedAt > 30) {   // 30 ms, because contacts bounce
    pressedAt = millis();
    wasPressed = pressed;
    if (pressed && running) {                                 // stop early, keep the rest
      running = false;
      digitalWrite(lamp, LOW);
    } else if (pressed) {
      startedAt = millis() - (setMs - leftMs);
      running = true;
      digitalWrite(lamp, HIGH);
    }
  }
}

void count() {
  if (!running) return;
  unsigned long gone = millis() - startedAt;                  // right even when millis() starts again at 0
  if (gone >= setMs) {
    digitalWrite(lamp, LOW);
    running = false;
    leftMs = setMs;
  } else {
    leftMs = setMs - gone;
  }
}

// Lights one digit for 4 ms. Four of them make a steady picture.
void show() {
  static byte at = 0;
  static unsigned long since = 0;
  if (millis() - since < 4) return;
  since = millis();
  digitalWrite(digitPins[at], LOW);
  at = (at + 1) % 4;
  unsigned int tenths = (leftMs + 50) / 100;                  // 13.0 s is shown as 0130, with a point
  unsigned int divide[4] = {1000, 100, 10, 1};
  byte shape = shapes[tenths / divide[at] % 10] | (at == 2 ? 0x80 : 0);
  for (byte i = 0; i < 8; i++) digitalWrite(segmentPins[i], shape >> i & 1);
  digitalWrite(digitPins[at], HIGH);
}

void loop() {
  readDial();
  readStart();
  count();
  show();
}
` },
  { path: 'timer/firmware/README.md', text: () => `# Timer firmware

For a Nano (ATmega328P). It needs no libraries.

1. Open \`timer.ino\` in the Arduino IDE.
2. Board: Arduino Nano. Port: the one that appears when you plug it in.
3. Upload.

## Not done yet

- Hold Start for 2 s to focus
- 5 s steps when the dial is turned fast
- Turn the display off after 10 minutes

## Known

It drifts about a second an hour. That is the ceramic clock, and fine for prints.
` },
];
