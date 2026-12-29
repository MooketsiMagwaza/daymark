// Darkroom timer. Four digits, a dial, a start button, and a relay module for the lamp.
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
