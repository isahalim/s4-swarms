# S⁴: Sophisticated Scaling of Spatiotemporal Swarms

Project website for S⁴. We teach a team of small AI models to edit one video together, and to look at each other's work instead of only talking.

The site is plain HTML, CSS and JavaScript. There is no build step.

## Run it locally

```sh
python3 -m http.server 8000
# then open http://localhost:8000
```

(Opening `index.html` straight from disk works too, but the results files only load through a server.)

## Results

The video, results, team size and cost sections are drawn from `results/results.json` and `results/videos.json`. Both start empty, and the page says so. They are filled only from real experiment runs. See [`results/README.md`](results/README.md) for the format.

## Publish with GitHub Pages

Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`. (Pages on a private repository needs a paid GitHub plan; otherwise make the repository public first.)

## Design credits

The layout follows the [s³ project page](https://scalingswarms.com/) (numbered sections, a moving dot logo, a colour-coded team score). The video gallery and sticky section bar follow the [VEFX-Bench page](https://xiangbogaobarry.github.io/VEFX-Bench/).
