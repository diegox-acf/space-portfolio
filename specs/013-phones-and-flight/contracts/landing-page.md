# Contract: The landing page and section addresses

| # | When | Then |
|---|---|---|
| LP1 | `data-view` is `universe` on the home page | Sections and footer are not displayed. The page is the first screen, or as tall as the hero where that is taller (small windows, 400 % zoom) |
| LP2 | Plain view, no JavaScript, the 3D can't run or has failed | All sections and the footer |
| LP3 | `/#name` is opened, and the name is a section | Plain from the first paint, the browser scrolls there. "Enter the universe" shows where the device can. No universe file is fetched except the device check |
| LP4 | The name is not a section | As `/` |
| LP5 | LP3 with "plain" remembered | As today |
| LP6 | `/projects`, `/experiments`, `/extras` | They lead to their section, then LP3 |
| LP7 | The address becomes LP3's while the 3D landing page is there, or a link leads there from a plain page while the universe is loaded | `readHere()`, then the page scrolls to the section and its heading has the focus |
| LP8 | After LP3 or LP7 | `sp:view` is unchanged. Opening `/` anew starts what is remembered |
| LP9 | "Enter the universe" there | The landing page; the address becomes `/` |

"Plain view" in the menu is the link of today: it is remembered, and the page starts at its top.
