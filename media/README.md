# Still Here · English product demo

[Watch the 02:15 film](https://still-here-kyuminkim.vercel.app/pitch.mp4) · [Open the app](https://still-here-kyuminkim.vercel.app/) · [Transcript](script.en.md) · [Subtitles](captions.en.srt)

Historical OpenFour event. Synthetic groups and one local role renewal. No live chat connection.

The first 45 seconds show one continuous browser recording. The remaining scenes follow the checks and controls on the live site. The status label describes the source of each result. The last scene gives the site address and starting action. All spoken narration is synthetic English from OpenAI Sound. No background music is used.

The recording log is in [capture.json](capture.json). See [timeline.json](timeline.json) for the chapter boundaries and [qc.json](qc.json) for the export checks. The original raw capture and private speech files stay with the editor. For a new cut, supply the matching capture, script and narration inputs to the [render script](editor/r24/render.py) and run `python3 media/editor/r24/render.py 6` with FILM_WORK, FFMPEG, FFPROBE and FONTDIR set for the editing environment. Earlier editing sources document earlier editions.


## Source editions

The current edit uses [render.py](editor/r24/render.py). The JavaScript tools directly under `editor/` belong to the earlier recording. For those tools and the matching timeline, use the [previous revision](https://github.com/openai-lover/still-here/tree/2023f10d75e04ded5974f2d91e07531b16ae326c/media). The earlier screen captures in `editor/previous/review/` are archival only.
