#!/bin/bash
# Favoriten/Weggeklickte von der VM holen und committen
cd ~/code/namensfabrik && scp -q vm-namefab:site/votes.json data/votes.json && git add data/votes.json && git commit -qm "chore: Bewertungen (♥/✕) aus der Fabrik" && git push -q origin main && git push -q fintaro main
