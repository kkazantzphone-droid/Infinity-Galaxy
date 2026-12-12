# Marta’s Home touch after a drag

On the previous 143-story candidate, Marta’s first Home tap sometimes left the ribbon open after the child moved the ladybird. The same tap now closes the story and returns keyboard focus to its card. [Original attempts and event traces](../5e2c2c47c9c7/README.md)

All four Greek 320px trials closed on the first Home tap. The two immediate trials measured harbour 156 ms, saved 157 ms from the end of the drag to the Home touch. After a canceled touch or release outside Home, both entrances kept the story open and the next tap closed it. The saved-map trials used a freshly exported three-beacon file. [Touch events](results.json) · [Cancellation and release outside](cancel.json)

All six maintained Marta routes passed on their first run. They covered touch, keyboard and mouse through both entrances. The full project passed formatting, lint, three TypeScript configurations, 767 unit tests and the portable build. These checks cover the portable game. [Route log](marta-ordinary.log) · [Build and counts](candidate.json)

Both finished ribbons were photographed after the corrected exit and re-entry. [Harbour ending](ribbon-trails-harbour-ending.png) · [Saved-map ending](ribbon-trails-saved-ending.png)

[Separate Windows verification](native-marta/README.md)
