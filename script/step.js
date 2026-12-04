"use strict";

const { OfflineAudioContext } = require("../src");

const marks = [0, 2, 3, 8, 9, 43, 44, 69, 70];

function makeClick(ctx) {
  const buf = ctx.createBuffer(1, 16, 3000);
  buf.getChannelData(0)[0] = 1;
  return buf;
}

function run(label, x, y, z) {
  try {
    const ctx = new OfflineAudioContext(2, 128, 3000);
    const src = ctx.createBufferSource();
    src.buffer = makeClick(ctx);
    const panner = ctx.createPanner();
    panner.setPosition(x, y, z);
    src.connect(panner);
    panner.connect(ctx.destination);
    src.start(0);
    return ctx.startRendering().then((audio) => {
      const left = audio.getChannelData(0);
      const right = audio.getChannelData(1);
      console.log(label + "左", marks.map((i) => left[i]).join(" "));
      console.log(label + "右", marks.map((i) => right[i]).join(" "));
    }).catch((err) => {
      console.log(label, err && err.message ? err.message : err);
    });
  } catch (err) {
    console.log(label, err && err.message ? err.message : err);
    return Promise.resolve();
  }
}

run("贴身", 0, 0, -0.25)
  .then(() => run("门口", 0, 0, -1))
  .then(() => run("侧前", 4, 0, -3))
  .then(() => run("抬头", 0, 3, -4))
  .then(() => run("廊柱", 0, 0, -8));
