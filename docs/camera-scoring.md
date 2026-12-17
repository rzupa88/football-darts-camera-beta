# Camera scoring beta (one offensive drive)

Run Football Darts camera beta and AutoDarts on the same Pi. The beta reads only
AutoDarts' local board state on port 3180. Open the beta at
`http://localhost:5175` on that Pi; an ordinary HTTP LAN URL might not support
the browser lock used to prevent two tabs from controlling the cameras.

1. Start detection in AutoDarts, then start a fresh beta game and an offensive drive.
2. Turn on **Camera scoring** with the physical board clear. Previously detected darts
   are ignored until the board reports zero.
3. Throw one at a time. Check that the play-by-play and field position update without
   a refresh. Take the first three darts out when AutoDarts requests it; verify the
   fourth dart still goes to the same football drive, not a fresh one.
4. Check that undo and manual selection switch camera scoring off. To resume,
   clear the board and re-enable it. Keep one tab and one Pi browser in control.

This is for standard offense only. A miss, correction, lost connection, uncertain
write, or changed drive stops scoring rather than replaying a write. Use manual
entry for punts, field goals, conversion attempts, bonus darts, and overtime.
No AutoDarts calibration, camera settings or database schema changes are required.

Run `npm test`, `npm run check` and `npm run build` before deploying. The tests
cover snapshot normalization, repeated/identical hits, clear-board arming and
the three-dart takeout. The full physical four-throw drive still needs a Pi test.
Do not commit local environment files or change the original Football Darts app.
