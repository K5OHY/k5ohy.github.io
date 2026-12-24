# K5OHY home page

The front page for K5OHY's ham radio web apps, at **https://k5ohy.github.io/**.

It links to [Antenna Bench](https://k5ohy.github.io/antenna-bench/), [FarField Lab](https://farfieldlab.streamlit.app/), HF Terrain Lab, the [POTA terrain map](https://k5ohy.github.io/pota-terrain/), the [Ground Constants Estimator](https://k5ohy.github.io/Ground_Constants/) and the [Doublet Feedline Planner](https://k5ohy.github.io/doublet-planner/dist/).

It is one plain page, `index.html`, with its pictures in `img/`. `bar.js` is the top bar that all the apps load, so the app names, addresses and order are changed there, and in the links in `index.html`. There is nothing to build: a change pushed to `main` goes live in a few minutes.

`qso.js` runs the Morse code contact in the top picture: edit `QSO` in it to change what is said.
