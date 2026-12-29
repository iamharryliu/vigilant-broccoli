// Prints "A0,A1" per line at 9600 baud for the local-manager /hardware page:
// photoresistor divider on A0, thermistor divider on A1.
void setup() {
  Serial.begin(9600);
}

void loop() {
  Serial.print(analogRead(A0));
  Serial.print(',');
  Serial.println(analogRead(A1));
  delay(100);
}
