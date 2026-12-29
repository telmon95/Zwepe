# Test plan

## Unit

- Tabletop spin settles to heads or tails
- Same seed and flick reproduce the same face
- Both faces appear across seeds
- Outcome locks at spin
- Prediction cannot run before cover in tabletop mode
- Prediction cannot rewrite the locked face
- Correct guesser scores
- Spinner switches next round
- Best of 3 ends at two points
- Slam-only rejects a soft flick
- Uncovered settle is a foul
- Natural mode requires a call before the spin

## Browser

- Menu and How to play
- Local match: flick, cover, call, result
- Face stays hidden until reveal
- Score increments by one
- Sound toggle
- Mobile viewport project in Playwright

## Manual

- Swipe to flick
- Palm covers the coin and the face stays hidden
- Simple table surface can be selected
- Computer opponent can spin, cover, and call
