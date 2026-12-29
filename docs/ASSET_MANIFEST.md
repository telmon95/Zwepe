# Asset manifest

No third-party models, textures, or audio files are shipped in this MVP.

| Asset | Filename | Source | Licence | Use |
| --- | --- | --- | --- | --- |
| Coin geometry | generated in `src/rendering/scene.ts` | Procedural cylinder | Project original | R1/R2/R5 play pieces |
| Coin faces | generated in `src/rendering/textures.ts` | Procedural canvas | Project original | Heads/tails readability |
| Surfaces | generated in `src/rendering/textures.ts` | Procedural canvas | Project original | Concrete, desk, counter, simple table |
| Hand | generated in `src/rendering/handMesh.ts` | Procedural lofted palm, jointed fingers, thumb, nails | Project original | Cover and reveal |
| Stoep backdrop | generated in `src/rendering/scene.ts` | Procedural planes | Project original | Temporary environment |
| Sound effects | generated in `src/audio/sfx.ts` | Web Audio oscillators/noise | Project original | Spin, impact, palm, reveal, UI |
| Favicon | `public/favicon.svg` | Project original | Project original | Browser tab |
| Visit counter script | loaded from `https://gc.zgo.at/count.js` | GoatCounter | GoatCounter EUPL / site terms | Page-view counts on the hosted site |

Public specifications used as reference only: South African Mint / Reserve Bank published diameters and 2023 series motifs. Official coin artwork was not copied.

Later, if a detailed hand or township plate is added, record filename, source URL, licence, and attribution here before shipping.
