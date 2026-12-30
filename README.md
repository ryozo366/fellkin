# FELLKIN: Crown of Albarrow

An original 3D creature-collecting RPG that runs in your browser. Explore the chalk hills of Albarrow, befriend wild fellkin, and walk out under the floodlights for the Albarrow Cup.

![Title screen](docs/media/title.jpg)

| | |
|---|---|
| ![The Wide Wold](docs/media/wold.jpg) | ![Choosing a first fellkin](docs/media/starter.jpg) |
| ![A wild battle](docs/media/battle.jpg) | ![A barrow raid](docs/media/raid.jpg) |

![A Surged giant in the stadium](docs/media/surge.jpg)

## Play

**[Play it in your browser](https://ryozo366.github.io/fellkin/)**

Use a desktop or laptop with a keyboard, in an up-to-date Chrome or Edge. It has not been tested in Firefox or Safari, and there are no touch controls. Your progress is saved in your own browser.

| Key | Does |
|---|---|
| W A S D | Walk |
| Shift | Sprint |
| Space | Jump |
| Mouse drag or arrow keys | Turn the camera |
| E or Enter | Talk, open, confirm |
| Q or Backspace | Back |
| Tab or Esc | Menu |
| N | Map |
| B | Bike, once you have it |
| R | Surge, in stadiums and barrows |
| T | Throw an orb |
| 1 to 4 | Pick a move |
| M | Sound on or off |
| F2 | Developer panel: travel, weather, cheats |

If it runs slowly, lower Detail and Shadows under Menu, Settings.

## Run it on your own computer

You need [Node.js](https://nodejs.org).

```
npm install
npm run build
npm start
```

On Windows you can double-click `PLAY.bat` instead.

## What is inside

- `src/`: the game, written with Three.js and plain JavaScript modules
- `blender/`: Python scripts that sculpt every creature, person and prop in Blender
- `public/models/`: the finished models
- `tests/`: rules, balance and data tests, plus a robot that plays the game
- `docs/DESIGN.md`: the game design

Music and sound effects are synthesised in the browser. The game is still being worked on.
