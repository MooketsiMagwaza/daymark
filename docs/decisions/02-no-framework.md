# 2. Plain JavaScript, no framework

**Decided:** each screen is a function that turns the workspace into HTML. One small library, Idiomorph, changes only the parts that differ.

The same function runs while building and in the browser, so the first picture needs no script. There is one state and one way to change it. Nothing has to be upgraded because a framework moved on.

**The price:** what a framework gives for free has to be written: keeping focus, dragging, dialogs. Each is one file, and has tests.
